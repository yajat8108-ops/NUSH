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

// Multiple redundant public STUN servers for better NAT traversal across Wi-Fi / 4G / 5G
const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

function waitForIceComplete(pc: RTCPeerConnection, timeoutMs = 4000): Promise<RTCIceCandidateInit[]> {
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

export class ArcherNetSession {
  pc: RTCPeerConnection | null = null;
  dc: RTCDataChannel | null = null;
  role: NetRole = 'host';
  room = 'NUSH';
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private connectTimeout: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private sessionId = '';
  private answerSent = false;

  constructor(
    private onStatus: (status: NetStatus, detail?: string) => void,
    private onPacket: (pkt: DuelPacket) => void
  ) {}

  private bindChannel(ch: RTCDataChannel) {
    this.dc = ch;
    ch.onopen = () => {
      this.clearTimers();
      this.onStatus('connected', `Room ${this.room} connected!`);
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
      if (!this.closed) this.onStatus('error', 'Connection error — try again or use a new room code');
    };
  }

  private clearTimers() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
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
    this.onStatus('creating', `Creating room ${this.room}...`);

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      this.pc = pc;
      pc.onconnectionstatechange = () => {
        if (this.closed) return;
        if (pc.connectionState === 'failed') {
          this.onStatus('error', 'Network blocked P2P — both try Wi-Fi or tap Host again');
        }
      };

      const ch = pc.createDataChannel('duel', { ordered: true });
      this.bindChannel(ch);

      const icePromise = waitForIceComplete(pc, 4000);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const candidates = await icePromise;

      const postRes = await fetch('/api/archer-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: this.room,
          sessionId: this.sessionId,
          action: 'offer',
          offer: pc.localDescription,
          candidates,
        }),
      });
      if (!postRes.ok) throw new Error('Signaling server rejected room offer');

      this.onStatus('waiting', `Room ${this.room} ready — ask Nush to tap Join!`);

      this.pollTimer = setInterval(async () => {
        if (this.closed || !this.pc || this.pc.remoteDescription) return;
        try {
          const res = await fetch(`/api/archer-room?room=${encodeURIComponent(this.room)}&t=${Date.now()}`, {
            cache: 'no-store',
          });
          const data = await res.json();
          const sig = data?.signal;
          // Ignore stale answers from previous sessions!
          if (!sig?.answer || sig.sessionId !== this.sessionId) return;

          await this.pc.setRemoteDescription(new RTCSessionDescription(sig.answer));
          if (Array.isArray(sig.guestCandidates)) {
            for (const c of sig.guestCandidates) {
              try {
                await this.pc.addIceCandidate(new RTCIceCandidate(c));
              } catch {}
            }
          }
          this.onStatus('waiting', 'Handshaking peer-to-peer...');
          this.connectTimeout = setTimeout(() => {
            if (!this.closed && (!this.dc || this.dc.readyState !== 'open')) {
              this.onStatus('error', 'P2P timed out — both tap Retry (same Wi-Fi works best)');
            }
          }, 10000);
        } catch {}
      }, 1200);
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
    this.onStatus('joining', `Looking for room ${this.room}...`);

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      this.pc = pc;
      pc.onconnectionstatechange = () => {
        if (this.closed) return;
        if (pc.connectionState === 'failed') {
          this.onStatus('error', 'Network blocked P2P — both try Wi-Fi or tap Join again');
        }
      };
      pc.ondatachannel = (ev) => this.bindChannel(ev.channel);

      const tryAnswer = async () => {
        if (this.closed || this.answerSent || !this.pc || this.pc.remoteDescription) return;
        const res = await fetch(`/api/archer-room?room=${encodeURIComponent(this.room)}&t=${Date.now()}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        const sig = data?.signal;
        if (!sig?.offer) return;

        this.answerSent = true;
        this.sessionId = sig.sessionId || '';
        await pc.setRemoteDescription(new RTCSessionDescription(sig.offer));
        if (Array.isArray(sig.hostCandidates)) {
          for (const c of sig.hostCandidates) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(c));
            } catch {}
          }
        }

        const icePromise = waitForIceComplete(pc, 4000);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        const candidates = await icePromise;

        await fetch('/api/archer-room', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            room: this.room,
            sessionId: this.sessionId,
            action: 'answer',
            answer: pc.localDescription,
            candidates,
          }),
        });

        if (this.pollTimer) {
          clearInterval(this.pollTimer);
          this.pollTimer = null;
        }
        this.onStatus('waiting', 'Connecting directly to Yajat...');
        this.connectTimeout = setTimeout(() => {
          if (!this.closed && (!this.dc || this.dc.readyState !== 'open')) {
            this.onStatus('error', 'P2P timed out — both tap Retry (same Wi-Fi works best)');
          }
        }, 10000);
      };

      await tryAnswer();
      if (!this.answerSent) {
        this.onStatus('waiting', `Waiting for Host to open room ${this.room}...`);
        this.pollTimer = setInterval(() => {
          tryAnswer().catch(() => {});
        }, 1200);
      }
    } catch (err) {
      this.onStatus('error', err instanceof Error ? err.message : String(err));
    }
  }

  close() {
    this.closed = true;
    this.clearTimers();
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.dc = null;
    this.pc = null;
  }
}
