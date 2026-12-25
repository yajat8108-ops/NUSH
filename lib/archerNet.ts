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

// Ultra-compact (<100 byte) messages over HTTPS port 443 WebSockets.
// Bypasses symmetric NAT, Jio/Airtel CGNAT, college Wi-Fi UDP blocks, AND ntfy's 4KB limit!
type RelayMsg =
  | { k: 'ready'; from: NetRole; sid: string }
  | { k: 'go'; from: NetRole; sid: string }
  | { k: 'p'; from: NetRole; pkt: DuelPacket };

async function publishMsg(topic: string, msg: RelayMsg): Promise<{ ok: boolean; status: number }> {
  try {
    const res = await fetch(`https://ntfy.sh/${topic}`, {
      method: 'POST',
      body: JSON.stringify(msg),
      headers: { 'Content-Type': 'text/plain' },
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

export class ArcherNetSession {
  role: NetRole = 'host';
  room = 'NUSH';
  private ws: WebSocket | null = null;
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private closed = false;
  private connected = false;
  private sid = '';
  private lastStateSentAt = 0;

  constructor(
    private onStatus: (status: NetStatus, detail?: string) => void,
    private onPacket: (pkt: DuelPacket) => void
  ) {}

  private topics(room: string) {
    const safe = room.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'nush';
    return {
      toGuest: `nush-duel-v4-${safe}-h2g`,
      toHost: `nush-duel-v4-${safe}-g2h`,
    };
  }

  private clearTimers() {
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private markConnected() {
    if (this.connected || this.closed) return;
    this.connected = true;
    this.clearTimers();
    this.onStatus('connected', `Room ${this.room} LIVE!`);
  }

  send(pkt: DuelPacket) {
    if (this.closed || !this.connected) return;
    // Keep relay traffic crisp & under rate limits: ~3.5 Hz continuous state, INSTANT arrows/hits/KOs!
    if (pkt.type === 'state') {
      const now = Date.now();
      if (now - this.lastStateSentAt < 260) return;
      this.lastStateSentAt = now;
    }
    const { toGuest, toHost } = this.topics(this.room);
    const out = this.role === 'host' ? toGuest : toHost;
    publishMsg(out, { k: 'p', from: this.role, pkt });
  }

  private connect(role: NetRole, roomCode: string) {
    this.close();
    this.closed = false;
    this.connected = false;
    this.role = role;
    this.room = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    this.sid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const { toGuest, toHost } = this.topics(this.room);
    const listenTopic = role === 'host' ? toHost : toGuest;
    const sendTopic = role === 'host' ? toGuest : toHost;

    this.onStatus(role === 'host' ? 'creating' : 'joining', `Opening room ${this.room}...`);

    // ?since=30s catches any `ready` sent right before our socket finished opening!
    const ws = new WebSocket(`wss://ntfy.sh/${listenTopic}/ws?since=30s`);
    this.ws = ws;

    const sendReady = async () => {
      const readyMsg: RelayMsg = { k: 'ready', from: role, sid: this.sid };
      const r = await publishMsg(sendTopic, readyMsg);
      if (!this.closed && !this.connected && !r.ok) {
        this.onStatus('error', `Relay POST failed (HTTP ${r.status || 'blocked'}) — check adblock/network`);
      }
    };

    ws.onopen = () => {
      sendReady();
      this.onStatus(
        'waiting',
        role === 'host'
          ? `Room ${this.room} ready — ask Nush to tap Join!`
          : `Waiting for Host in room ${this.room}...`
      );
      // Gentle heartbeat every 2.5s until the other player answers (avoids 429 rate limits)
      this.retryTimer = setInterval(() => {
        if (!this.closed && !this.connected) {
          sendReady();
        }
      }, 2500);
    };

    ws.onmessage = (ev) => {
      if (this.closed) return;
      try {
        const outer = JSON.parse(ev.data);
        if (outer?.event !== 'message' || !outer?.message) return;
        const msg = JSON.parse(outer.message) as RelayMsg;
        if (!msg || msg.from === role) return;

        if (msg.k === 'ready') {
          publishMsg(sendTopic, { k: 'go', from: role, sid: this.sid });
          this.markConnected();
        } else if (msg.k === 'go') {
          this.markConnected();
        } else if (msg.k === 'p') {
          if (!this.connected) this.markConnected();
          this.onPacket(msg.pkt);
        }
      } catch {}
    };

    ws.onerror = () => {
      if (!this.closed && !this.connected) {
        this.onStatus('error', 'Socket error — check internet & tap Host/Join again');
      }
    };
  }

  host(roomCode: string) {
    this.connect('host', roomCode);
  }

  join(roomCode: string) {
    this.connect('guest', roomCode);
  }

  close() {
    this.closed = true;
    this.connected = false;
    this.clearTimers();
    try { this.ws?.close(); } catch {}
    this.ws = null;
  }
}
