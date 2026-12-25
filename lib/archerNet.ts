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

// Redundant STUN servers (used first for direct P2P)
const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

type WireMsg =
  | { kind: 'guest_ready'; sessionId: string }
  | { kind: 'relay_go'; sessionId: string }
  | { kind: 'relay_pkt'; from: NetRole; pkt: DuelPacket }
  | { kind: 'offer'; sessionId: string; offer: RTCSessionDescriptionInit; candidates: RTCIceCandidateInit[] }
  | { kind: 'answer'; sessionId: string; answer: RTCSessionDescriptionInit; candidates: RTCIceCandidateInit[] };

function waitForIceComplete(pc: RTCPeerConnection, timeoutMs = 2800): Promise<RTCIceCandidateInit[]> {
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
      if (e.candidate) collected.push(e.candidate.toJSON());
      else {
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

function publishMsg(topic: string, msg: WireMsg) {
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
  private transport: 'none' | 'webrtc' | 'relay' = 'none';
  private ws: WebSocket | null = null;
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private sessionId = '';
  private answerSent = false;
  private lastRelayStateAt = 0;

  constructor(
    private onStatus: (status: NetStatus, detail?: string) => void,
    private onPacket: (pkt: DuelPacket) => void
  ) {}

  private topics(room: string) {
    const safe = room.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'nush';
    return {
      // Dedicated control/game channels over HTTPS port 443 — bypasses college Wi-Fi & 4G/5G NATs!
      toGuest: `nush-duel-v3-${safe}-h2g`,
      toHost: `nush-duel-v3-${safe}-g2h`,
    };
  }

  private activateRelay() {
    if (this.closed || this.transport !== 'none') return;
    this.transport = 'relay';
    this.clearTimers();
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.dc = null;
    this.pc = null;
    const { toGuest } = this.topics(this.room);
    if (this.role === 'host') {
      publishMsg(toGuest, { kind: 'relay_go', sessionId: this.sessionId });
    }
    this.onStatus('connected', `Room ${this.room} live (Cloud Relay)!`);
  }

  private bindChannel(ch: RTCDataChannel) {
    this.dc = ch;
    ch.onopen = () => {
      if (this.transport === 'relay') return;
      this.transport = 'webrtc';
      this.clearTimers();
      this.closeWs();
      this.onStatus('connected', `Room ${this.room} live (Direct P2P)!`);
    };
    ch.onmessage = (ev) => {
      try {
        this.onPacket(JSON.parse(ev.data) as DuelPacket);
      } catch {}
    };
    ch.onclose = () => {
      if (!this.closed && this.transport === 'webrtc') {
        this.onStatus('idle', 'Opponent disconnected — tap Host/Join to reconnect');
      }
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
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  send(pkt: DuelPacket) {
    if (this.transport === 'webrtc' && this.dc && this.dc.readyState === 'open') {
      try {
        this.dc.send(JSON.stringify(pkt));
      } catch {}
      return;
    }
    if (this.transport === 'relay') {
      // Gently throttle continuous state packets on relay (~5 Hz) while keeping arrows/hits INSTANT!
      if (pkt.type === 'state') {
        const now = Date.now();
        if (now - this.lastRelayStateAt < 180) return;
        this.lastRelayStateAt = now;
      }
      const { toGuest, toHost } = this.topics(this.room);
      const out = this.role === 'host' ? toGuest : toHost;
      publishMsg(out, { kind: 'relay_pkt', from: this.role, pkt });
    }
  }

  async host(roomCode: string) {
    this.close();
    this.closed = false;
    this.transport = 'none';
    this.role = 'host';
    this.room = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    this.sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { toGuest, toHost } = this.topics(this.room);
    this.onStatus('creating', `Opening room ${this.room}...`);

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      this.pc = pc;
      pc.onconnectionstatechange = () => {
        if (!this.closed && pc.connectionState === 'failed' && this.transport === 'none') {
          this.activateRelay();
        }
      };
      const ch = pc.createDataChannel('duel', { ordered: true });
      this.bindChannel(ch);

      const icePromise = waitForIceComplete(pc, 2800);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const candidates = await icePromise;

      const offerMsg: WireMsg = {
        kind: 'offer',
        sessionId: this.sessionId,
        offer: pc.localDescription!,
        candidates,
      };

      const ws = new WebSocket(`wss://ntfy.sh/${toHost}/ws`);
      this.ws = ws;

      ws.onmessage = async (ev) => {
        if (this.closed) return;
        try {
          const outer = JSON.parse(ev.data);
          if (outer?.event !== 'message' || !outer?.message) return;
          const msg = JSON.parse(outer.message) as WireMsg;

          if (msg.kind === 'relay_pkt' && msg.from !== this.role) {
            this.onPacket(msg.pkt);
            return;
          }
          if (msg.kind === 'guest_ready') {
            publishMsg(toGuest, offerMsg);
            return;
          }
          if (msg.kind === 'answer' && msg.sessionId === this.sessionId && this.pc && !this.pc.remoteDescription) {
            await this.pc.setRemoteDescription(new RTCSessionDescription(msg.answer));
            for (const c of msg.candidates || []) {
              try {
                await this.pc.addIceCandidate(new RTCIceCandidate(c));
              } catch {}
            }
            this.onStatus('waiting', 'Connecting (auto-switching to Cloud Relay if blocked)...');
            this.fallbackTimer = setTimeout(() => this.activateRelay(), 3200);
          }
        } catch {}
      };

      ws.onopen = () => {
        publishMsg(toGuest, offerMsg);
        this.onStatus('waiting', `Room ${this.room} live — tell Nush to tap Join!`);
        this.retryTimer = setInterval(() => {
          if (!this.closed && this.transport === 'none' && this.pc && !this.pc.remoteDescription) {
            publishMsg(toGuest, offerMsg);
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

  async join(roomCode: string) {
    this.close();
    this.closed = false;
    this.transport = 'none';
    this.answerSent = false;
    this.role = 'guest';
    this.room = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    const { toGuest, toHost } = this.topics(this.room);
    this.onStatus('joining', `Connecting to room ${this.room}...`);

    try {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      this.pc = pc;
      pc.onconnectionstatechange = () => {
        if (!this.closed && pc.connectionState === 'failed' && this.transport === 'none') {
          this.activateRelay();
        }
      };
      pc.ondatachannel = (ev) => this.bindChannel(ev.channel);

      const ws = new WebSocket(`wss://ntfy.sh/${toGuest}/ws`);
      this.ws = ws;

      ws.onmessage = async (ev) => {
        if (this.closed) return;
        try {
          const outer = JSON.parse(ev.data);
          if (outer?.event !== 'message' || !outer?.message) return;
          const msg = JSON.parse(outer.message) as WireMsg;

          if (msg.kind === 'relay_pkt' && msg.from !== this.role) {
            this.onPacket(msg.pkt);
            return;
          }
          if (msg.kind === 'relay_go') {
            this.activateRelay();
            return;
          }
          if (msg.kind === 'offer' && msg.offer && !this.answerSent && this.pc) {
            this.answerSent = true;
            this.sessionId = msg.sessionId;
            await this.pc.setRemoteDescription(new RTCSessionDescription(msg.offer));
            for (const c of msg.candidates || []) {
              try {
                await this.pc.addIceCandidate(new RTCIceCandidate(c));
              } catch {}
            }

            const icePromise = waitForIceComplete(this.pc, 2800);
            const answer = await this.pc.createAnswer();
            await this.pc.setLocalDescription(answer);
            const candidates = await icePromise;

            const answerMsg: WireMsg = {
              kind: 'answer',
              sessionId: this.sessionId,
              answer: this.pc.localDescription!,
              candidates,
            };
            publishMsg(toHost, answerMsg);
            this.clearTimers();
            this.onStatus('waiting', 'Connecting (auto-switching to Cloud Relay if blocked)...');
            this.fallbackTimer = setTimeout(() => this.activateRelay(), 3500);
          }
        } catch {}
      };

      ws.onopen = () => {
        const ping: WireMsg = { kind: 'guest_ready', sessionId: `g-${Date.now()}` };
        publishMsg(toHost, ping);
        this.onStatus('waiting', `Waiting for Host in room ${this.room}...`);
        this.retryTimer = setInterval(() => {
          if (!this.closed && !this.answerSent && this.transport === 'none') {
            publishMsg(toHost, ping);
          }
        }, 1800);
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
    this.transport = 'none';
    this.clearTimers();
    this.closeWs();
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.dc = null;
    this.pc = null;
  }
}
