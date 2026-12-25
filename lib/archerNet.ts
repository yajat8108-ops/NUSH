'use client';

export type NetRole = 'host' | 'guest';
export type NetStatus = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'error';

export type DuelPacket =
  | {
      type: 'state';
      x: number;
      y: number;
      vx: number;
      angle: number;
      hp: number;
      maxHp: number;
      stamina: number;
      walkPhase: number;
      dragging: boolean;
      pullRatio: number;
    }
  | {
      type: 'fire';
      x: number;
      y: number;
      vx: number;
      vy: number;
      spell: string;
      dmg: number;
    }
  | { type: 'hit'; dmg: number; knockDir: number; knockForce: number; isHead: boolean; spell: string }
  | { type: 'ko'; winner: NetRole; reason: string }
  | { type: 'rematch' };

// Redundant STUN servers for fast NAT traversal across Wi-Fi / 4G / 5G
const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

type SignalMsg =
  | { kind: 'guest_ready'; sessionId: string }
  | { kind: 'offer'; sessionId: string; offer: RTCSessionDescriptionInit; candidates: RTCIceCandidateInit[] }
  | { kind: 'answer'; sessionId: string; answer: RTCSessionDescriptionInit; candidates: RTCIceCandidateInit[] };

function waitForIceComplete(pc: RTCPeerConnection, timeoutMs = 3500): Promise<RTCIceCandidateInit[]> {
  return new Promise((resolve) => {
    const collected: RTCIceCandidateInit[] = [];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(collected);
    };
    const timer = setTimeout(finish, timeoutMs);
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        collected.push(e.candidate.toJSON());
      } else {
        clearTimeout(timer);
        finish();
      }
    };
    pc.onicegatheringstatechange = () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timer);
        finish();
      }
    };
  });
}

function publishSignal(topic: string, msg: SignalMsg) {
  return fetch(`https://ntfy.sh/${topic}`, {
    method: 'POST',
    body: JSON.stringify(msg),
    headers: { 'Content-Type': 'text/plain' },
  }).catch(() => {});
}

export class ArcherNetSession {
  pc: RTCPeerConnection | null = null;
  dc: RTCDataChannel | null = null;
  role: NetRole = 'host';
  room = 'NUSH';
  private ws: WebSocket | null = null;
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private connectTimeout: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private sessionId = '';
  private answerSent = false;

  constructor(
    private onStatus: (status: NetStatus, detail?: string) => void,
    private onPacket: (pkt: DuelPacket) => void
  ) {}

  private topics(room: string) {
    const safe = room.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'nush';
    return {
      off: `nush-duel-v2-${safe}-off`,
      ans: `nush-duel-v2-${safe}-ans`,
    };
  }

  private bindChannel(ch: RTCDataChannel) {
    this.dc = ch;
    ch.onopen = () => {
      this.clearTimers();
      this.closeWs();
      this.onStatus('connected', `Room ${this.room} live!`);
    };
    ch.onmessage = (ev) => {
      try {
        const pkt = JSON.parse(ev.data) as DuelPacket;
        this.onPacket(pkt);
      } catch {
        // ignore malformed packet
      }
    };
    ch.onclose = () => {
      if (!this.closed) this.onStatus('idle', 'Opponent disconnected — tap Host/Join to reconnect');
    };
    ch.onerror = () => {
      if (!this.closed) this.onStatus('error', 'Connection error — tap Host/Join again');
    };
  }

  private closeWs() {
    try { this.ws?.close(); } catch {}
    this.ws = null;
  }

  private clearTimers() {
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.connectTimeout) {
      clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  send(pkt: DuelPacket) {
    if (this.dc && this.dc.readyState === 'open') {
      try {
        this.dc.send(JSON.stringify(pkt));
      } catch {}
    }
  }

  async host(roomCode: string) {
    this.close();
    this.closed = false;
    this.role = 'host';
    this.room = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    this.sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { off, ans } = this.topics(this.room);
    this.onStatus('creating', `Opening room ${this.room}...`);

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      this.pc = pc;
      pc.onconnectionstatechange = () => {
        if (this.closed) return;
        if (pc.connectionState === 'failed') {
          this.onStatus('error', 'P2P blocked by network — try same Wi-Fi or tap Host again');
        }
      };

      const ch = pc.createDataChannel('duel', { ordered: true });
      this.bindChannel(ch);

      const icePromise = waitForIceComplete(pc, 3500);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const candidates = await icePromise;

      const offerMsg: SignalMsg = {
        kind: 'offer',
        sessionId: this.sessionId,
        offer: pc.localDescription!,
        candidates,
      };

      // Subscribe to answer/guest_ready WebSocket in real time (<80ms!)
      const ws = new WebSocket(`wss://ntfy.sh/${ans}/ws`);
      this.ws = ws;

      ws.onmessage = async (ev) => {
        if (this.closed || !this.pc) return;
        try {
          const outer = JSON.parse(ev.data);
          if (outer?.event !== 'message' || !outer?.message) return;
          const msg = JSON.parse(outer.message) as SignalMsg;

          // If Guest opened Join after or before us, immediately re-send our Offer!
          if (msg.kind === 'guest_ready') {
            publishSignal(off, offerMsg);
            return;
          }

          if (msg.kind === 'answer' && msg.sessionId === this.sessionId && !this.pc.remoteDescription) {
            await this.pc.setRemoteDescription(new RTCSessionDescription(msg.answer));
            for (const c of msg.candidates || []) {
              try {
                await this.pc.addIceCandidate(new RTCIceCandidate(c));
              } catch {}
            }
            this.onStatus('waiting', 'Handshaking peer-to-peer...');
            this.connectTimeout = setTimeout(() => {
              if (!this.closed && (!this.dc || this.dc.readyState !== 'open')) {
                this.onStatus('error', 'P2P timed out — both tap Retry (same Wi-Fi works best)');
              }
            }, 10000);
          }
        } catch {}
      };

      ws.onopen = () => {
        publishSignal(off, offerMsg);
        this.onStatus('waiting', `Room ${this.room} live — tell Nush to tap Join!`);
        // Re-broadcast offer every 2.2s until connected so either player can click first!
        this.retryTimer = setInterval(() => {
          if (!this.closed && this.pc && !this.pc.remoteDescription) {
            publishSignal(off, offerMsg);
          }
        }, 2200);
      };

      ws.onerror = () => {
        if (!this.closed) this.onStatus('error', 'Signaling socket error — check internet & retry');
      };
    } catch (err) {
      this.onStatus('error', err instanceof Error ? err.message : String(err));
    }
  }

  async join(roomCode: string) {
    this.close();
    this.closed = false;
    this.answerSent = false;
    this.role = 'guest';
    this.room = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    const { off, ans } = this.topics(this.room);
    this.onStatus('joining', `Connecting to room ${this.room}...`);

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      this.pc = pc;
      pc.onconnectionstatechange = () => {
        if (this.closed) return;
        if (pc.connectionState === 'failed') {
          this.onStatus('error', 'P2P blocked by network — try same Wi-Fi or tap Join again');
        }
      };
      pc.ondatachannel = (ev) => this.bindChannel(ev.channel);

      const ws = new WebSocket(`wss://ntfy.sh/${off}/ws`);
      this.ws = ws;

      ws.onmessage = async (ev) => {
        if (this.closed || this.answerSent || !this.pc) return;
        try {
          const outer = JSON.parse(ev.data);
          if (outer?.event !== 'message' || !outer?.message) return;
          const msg = JSON.parse(outer.message) as SignalMsg;
          if (msg.kind !== 'offer' || !msg.offer) return;

          this.answerSent = true;
          this.sessionId = msg.sessionId;
          await this.pc.setRemoteDescription(new RTCSessionDescription(msg.offer));
          for (const c of msg.candidates || []) {
            try {
              await this.pc.addIceCandidate(new RTCIceCandidate(c));
            } catch {}
          }

          const icePromise = waitForIceComplete(this.pc, 3500);
          const answer = await this.pc.createAnswer();
          await this.pc.setLocalDescription(answer);
          const candidates = await icePromise;

          const answerMsg: SignalMsg = {
            kind: 'answer',
            sessionId: this.sessionId,
            answer: this.pc.localDescription!,
            candidates,
          };
          publishSignal(ans, answerMsg);
          // Send answer twice slightly apart just in case of packet loss
          setTimeout(() => {
            if (!this.closed && (!this.dc || this.dc.readyState !== 'open')) {
              publishSignal(ans, answerMsg);
            }
          }, 1200);

          this.clearTimers();
          this.onStatus('waiting', 'Connecting directly to Yajat...');
          this.connectTimeout = setTimeout(() => {
            if (!this.closed && (!this.dc || this.dc.readyState !== 'open')) {
              this.onStatus('error', 'P2P timed out — both tap Retry (same Wi-Fi works best)');
            }
          }, 10000);
        } catch {}
      };

      ws.onopen = () => {
        const ping: SignalMsg = { kind: 'guest_ready', sessionId: `g-${Date.now()}` };
        publishSignal(ans, ping);
        this.onStatus('waiting', `Waiting for Host in room ${this.room}...`);
        // Keep pinging Host every 2s until Offer arrives
        this.retryTimer = setInterval(() => {
          if (!this.closed && !this.answerSent) {
            publishSignal(ans, ping);
          }
        }, 2000);
      };

      ws.onerror = () => {
        if (!this.closed) this.onStatus('error', 'Signaling socket error — check internet & retry');
      };
    } catch (err) {
      this.onStatus('error', err instanceof Error ? err.message : String(err));
    }
  }

  close() {
    this.closed = true;
    this.clearTimers();
    this.closeWs();
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.dc = null;
    this.pc = null;
  }
}
