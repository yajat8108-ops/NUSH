'use client';

export type NetRole = 'host' | 'guest';
export type NetMode = 'duel' | 'coop';
export type NetStatus = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'error';

export interface CoopEnemySnapshot {
  id: number;
  kind: 'archer' | 'mage' | 'shield' | 'bomber' | 'sniper' | 'healer' | 'bat' | 'boss';
  x: number;
  y: number;
  platX: number;
  platW: number;
  hp: number;
  maxHp: number;
  shieldHp?: number;
  hatColor: string;
  capeColor: string;
  atkInterval: number;
}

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
      maxStamina: number;
      armorLv: number;
      walkPhase: number;
      dragging: boolean;
      pullRatio: number;
      activeSpell?: string;
      burning?: boolean;
      slowed?: boolean;
      side?: 'left' | 'coop';
      helmetId?: string;
      capeId?: string;
      outfitId?: string;
    }
  | {
      type: 'fire';
      id?: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
      spell: string;
      dmg: number;
      side?: 'left' | 'coop';
    }
  | {
      type: 'hit';
      arrowId?: number;
      dmg: number;
      knockDir: number;
      knockForce: number;
      isHead: boolean;
      spell: string;
      ox?: number;
      oy?: number;
      angle?: number;
    }
  | {
      type: 'pickup';
      id: number;
      kind: 'apple' | 'maggi' | 'bomb' | 'shield' | 'berserk' | 'triple';
      x: number;
      targetY: number;
      vx: number;
      holdDuration: number;
    }
  | { type: 'emote'; emoji: string }
  | { type: 'ko'; winner: NetRole; reason: string }
  | { type: 'rematch'; equalStats?: boolean; coop?: boolean }
  | {
      type: 'coopSpawn';
      id: number;
      kind: 'archer' | 'mage' | 'shield' | 'bomber' | 'sniper' | 'healer' | 'bat' | 'boss';
      x: number;
      y: number;
      platX: number;
      platW: number;
      hp: number;
      maxHp: number;
      hatColor: string;
      capeColor: string;
      atkInterval: number;
      wave: number;
    }
  | { type: 'coopDmg'; enemyId: number; dmg: number; hp?: number; shieldHp?: number; burnTicks?: number; slowTimer?: number }
  | { type: 'coopKill'; enemyId: number }
  | { type: 'coopPickup'; id: number }
  | { type: 'parry'; id?: number; x: number; y: number }
  | { type: 'coopSync'; wave: number; enemies: CoopEnemySnapshot[] }
  | { type: 'coopReady' }
  | { type: 'coopRevive'; target: NetRole; tokens: number; bosses: number }
  | {
      type: 'coopEnemyFire';
      x: number;
      y: number;
      vx: number;
      vy: number;
      spell: string;
      dmg: number;
      isBombArrow?: boolean;
      isOrb?: boolean;
      color?: string;
    }
  | { type: 'coopOver'; wave: number; kills: number; reason: string };

// Firebase Realtime Database REST + Server-Sent Events (SSE) streaming transport.
// Zero extra npm packages, zero NAT/UDP blocks, zero 429 limits on Spark free tier.
const DEFAULT_RTDB_URL =
  'https://nush-app-d6465-default-rtdb.asia-southeast1.firebasedatabase.app';

const STALE_ROOM_MS = 30 * 1000;

function getRtdbBase(): string {
  const raw =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_FIREBASE_RTDB_URL) ||
    DEFAULT_RTDB_URL;
  return raw.replace(/\/+$/, '');
}

interface RtdbEventPayload {
  id: string;
  from: NetRole;
  ts: number;
  pkt: DuelPacket;
}

interface RtdbPlayerNode {
  ready?: boolean;
  sid?: string;
  state?: Extract<DuelPacket, { type: 'state' }>;
  updatedAt?: number;
}

interface RtdbRoomSnapshot {
  mode?: NetMode;
  host?: RtdbPlayerNode;
  guest?: RtdbPlayerNode;
  events?: Record<string, RtdbEventPayload>;
}

export class ArcherNetSession {
  role: NetRole = 'host';
  room = 'NUSH';
  roomMode: NetMode = 'duel';
  equalStats = false;
  private es: EventSource | null = null;
  private closed = false;
  private connected = false;
  private sid = '';
  private seenEvents = new Set<string>();
  private lastStateSentAt = 0;
  private stateInFlight = false;
  private startedAt = 0;
  private otherLastSeenAt = 0;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private roomData: RtdbRoomSnapshot = {};

  constructor(
    private onStatus: (status: NetStatus, detail?: string) => void,
    private onPacket: (pkt: DuelPacket) => void
  ) {}

  private roomUrl(subPath = ''): string {
    const safe = this.room.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    return `${getRtdbBase()}/archerRooms/${safe}${subPath}.json`;
  }

  private markConnected() {
    this.otherLastSeenAt = Date.now();
    if (this.connected || this.closed) return;
    this.connected = true;
    this.onStatus('connected', `Room ${this.room} LIVE!`);
    if (!this.heartbeatTimer) {
      this.heartbeatTimer = setInterval(() => {
        if (this.closed || !this.connected) return;
        if (Date.now() - this.otherLastSeenAt > 12_000) {
          this.connected = false;
          this.onStatus('idle', 'Partner disconnected');
          this.close(false);
        }
      }, 3000);
    }
  }

  private handleEvent(id: string, ev: RtdbEventPayload | null | undefined) {
    if (!ev || !ev.pkt || ev.from === this.role) return;
    if (ev.ts && ev.ts < this.startedAt - 60_000) return; // tolerate clock skew up to 60s while ignoring stale match events
    if (this.seenEvents.has(id)) return;
    this.seenEvents.add(id);
    if (this.seenEvents.size > 240) {
      const first = this.seenEvents.values().next().value;
      if (first) this.seenEvents.delete(first);
    }
    this.onPacket(ev.pkt);
  }

  private isFresh(updatedAt?: number): boolean {
    if (!updatedAt) return false;
    return Date.now() - updatedAt < STALE_ROOM_MS;
  }

  private applyRoomSnapshot(data: RtdbRoomSnapshot | null) {
    if (!data || typeof data !== 'object') return;
    this.roomData = data;
    if (data.mode === 'coop' || data.mode === 'duel') {
      this.roomMode = data.mode;
    }
    const otherRole: NetRole = this.role === 'host' ? 'guest' : 'host';
    const other = data[otherRole];

    if (other?.ready && this.isFresh(other.updatedAt)) {
      this.markConnected();
      if (other.state) {
        this.onPacket(other.state);
      }
    }
    if (data.events && typeof data.events === 'object') {
      for (const [id, ev] of Object.entries(data.events)) {
        this.handleEvent(id, ev);
      }
    }
  }

  private applyPatchAtPath(path: string, value: unknown) {
    const clean = path.replace(/^\/+|\/+$/g, '');
    if (!clean) {
      this.applyRoomSnapshot((value as RtdbRoomSnapshot) || null);
      return;
    }

    const parts = clean.split('/');
    const otherRole: NetRole = this.role === 'host' ? 'guest' : 'host';

    if (parts[0] === otherRole) {
      const prev: RtdbPlayerNode = this.roomData[otherRole] || {};
      if (parts.length === 1) {
        const next = (value as RtdbPlayerNode) || null;
        if (!next) {
          delete this.roomData[otherRole];
          if (this.connected && !this.closed) {
            this.connected = false;
            this.onStatus('idle', 'Partner disconnected');
          }
          return;
        }
        this.roomData[otherRole] = next;
        if (next.ready && (!next.updatedAt || this.isFresh(next.updatedAt))) {
          this.markConnected();
        }
        if (next.state && (!next.updatedAt || this.isFresh(next.updatedAt))) {
          this.onPacket(next.state);
        }
      } else if (parts[1] === 'state') {
        this.otherLastSeenAt = Date.now();
        if (parts.length === 2 && value && typeof value === 'object') {
          const st = value as Extract<DuelPacket, { type: 'state' }>;
          this.roomData[otherRole] = { ...prev, state: st, updatedAt: Date.now() };
          this.onPacket(st);
        } else if (parts.length >= 3 && prev.state) {
          // Handle nested SSE patches like /guest/state/hp
          const field = parts[2] as keyof Extract<DuelPacket, { type: 'state' }>;
          const updatedState = { ...prev.state, [field]: value } as Extract<
            DuelPacket,
            { type: 'state' }
          >;
          this.roomData[otherRole] = { ...prev, state: updatedState, updatedAt: Date.now() };
          this.onPacket(updatedState);
        }
      } else if (parts[1] === 'ready' && value === true) {
        this.roomData[otherRole] = { ...prev, ready: true, updatedAt: Date.now() };
        this.markConnected();
      } else if (parts[1] === 'updatedAt' && typeof value === 'number') {
        this.roomData[otherRole] = { ...prev, updatedAt: value };
      }
      return;
    }

    if (parts[0] === 'events') {
      if (parts.length === 1 && value && typeof value === 'object') {
        for (const [id, ev] of Object.entries(value as Record<string, RtdbEventPayload>)) {
          this.handleEvent(id, ev);
        }
      } else if (parts.length === 2 && value) {
        this.handleEvent(parts[1], value as RtdbEventPayload);
      }
    }
  }

  sendImmediateState(pkt: Extract<DuelPacket, { type: 'state' }>) {
    if (this.closed) return;
    const now = Date.now();
    this.lastStateSentAt = now;
    fetch(this.roomUrl(`/${this.role}`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ready: true, sid: this.sid, state: pkt, updatedAt: now }),
    }).catch(() => {});
  }

  send(pkt: DuelPacket) {
    if (this.closed || !this.connected) return;
    const now = Date.now();

    if (pkt.type === 'state') {
      // Smooth ~28 Hz live position/bow/HP sync on Firebase RTDB; drop stale overlapping PATCHes
      if (this.stateInFlight || now - this.lastStateSentAt < 35) return;
      this.lastStateSentAt = now;
      this.stateInFlight = true;
      fetch(this.roomUrl(`/${this.role}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ready: true, state: pkt, updatedAt: now }),
        keepalive: true,
      })
        .catch(() => {})
        .finally(() => {
          this.stateInFlight = false;
        });
      return;
    }

    // Discrete instant events: fire, hit, pickup, ko, rematch, coopDmg, coopKill, coopEnemyFire
    const id = `${this.role}-${now}-${Math.random().toString(36).slice(2, 6)}`;
    const payload: RtdbEventPayload = { id, from: this.role, ts: now, pkt };
    this.seenEvents.add(id);
    fetch(this.roomUrl(`/events/${id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }

  private async connect(role: NetRole, roomCode: string, mode: NetMode = 'duel', equalStats = false) {
    this.close();
    this.closed = false;
    this.connected = false;
    this.role = role;
    this.roomMode = mode;
    this.equalStats = equalStats;
    this.room = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
    this.sid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.startedAt = Date.now();
    this.seenEvents.clear();
    this.roomData = {};

    this.onStatus(role === 'host' ? 'creating' : 'joining', `Opening room ${this.room}...`);

    try {
      // Host clears old stale events, sets authoritative room mode, and clears stale guest
      if (role === 'host') {
        const delRes = await fetch(this.roomUrl('/events'), { method: 'DELETE' });
        if (delRes.status === 404) {
          this.onStatus(
            'error',
            'Firebase RTDB not created yet — enable Realtime Database in nush-app-d6465!'
          );
          return;
        }
        if (delRes.status === 401 || delRes.status === 403) {
          this.onStatus('error', 'Firebase RTDB rules denied — publish archerRooms read/write rules!');
          return;
        }
        // Write authoritative room mode & equalStats so Guest always joins with the exact same settings!
        await fetch(this.roomUrl('/mode'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(mode),
        }).catch(() => {});
        await fetch(this.roomUrl('/equalStats'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(equalStats),
        }).catch(() => {});
        // Clear any stale previous guest if older than 30s
        const gRes = await fetch(this.roomUrl('/guest'));
        if (gRes.ok) {
          const gData = (await gRes.json()) as RtdbPlayerNode | null;
          if (gData && !this.isFresh(gData.updatedAt)) {
            await fetch(this.roomUrl('/guest'), { method: 'DELETE' }).catch(() => {});
          }
        }
      } else {
        // Guest reads Host's authoritative room mode & equalStats before connecting (bypass HTTP cache)!
        const [mRes, eqRes] = await Promise.all([
          fetch(this.roomUrl('/mode'), { cache: 'no-store' }).catch(() => null),
          fetch(this.roomUrl('/equalStats'), { cache: 'no-store' }).catch(() => null),
        ]);
        if (mRes && mRes.ok) {
          const remoteMode = (await mRes.json()) as NetMode | null;
          if (remoteMode === 'coop' || remoteMode === 'duel') {
            this.roomMode = remoteMode;
          }
        }
        if (eqRes && eqRes.ok) {
          const remoteEq = await eqRes.json();
          if (typeof remoteEq === 'boolean') {
            this.equalStats = remoteEq;
          }
        }
      }

      const writeRes = await fetch(this.roomUrl(`/${role}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ready: true, sid: this.sid, updatedAt: Date.now() }),
      });

      if (writeRes.status === 404) {
        this.onStatus(
          'error',
          'Firebase RTDB not created yet — enable Realtime Database in nush-app-d6465!'
        );
        return;
      }
      if (!writeRes.ok) {
        this.onStatus('error', `Firebase RTDB error (HTTP ${writeRes.status})`);
        return;
      }

      // Open native HTTPS Server-Sent Events stream for instant <100ms updates!
      const es = new EventSource(this.roomUrl());
      this.es = es;

      es.addEventListener('put', (ev: MessageEvent) => {
        if (this.closed) return;
        try {
          const msg = JSON.parse(ev.data) as { path: string; data: unknown };
          this.applyPatchAtPath(msg.path || '/', msg.data);
        } catch {}
      });

      es.addEventListener('patch', (ev: MessageEvent) => {
        if (this.closed) return;
        try {
          const msg = JSON.parse(ev.data) as { path: string; data: Record<string, unknown> };
          if (msg.data && typeof msg.data === 'object') {
            const base = (msg.path || '/').replace(/\/+$/, '');
            for (const [k, v] of Object.entries(msg.data)) {
              this.applyPatchAtPath(`${base}/${k}`, v);
            }
          }
        } catch {}
      });

      es.onerror = () => {
        if (!this.closed && !this.connected) {
          this.onStatus('error', 'Firebase stream interrupted — check internet & tap retry');
        }
      };

      this.onStatus(
        'waiting',
        role === 'host'
          ? `Room ${this.room} ready — ask Nush to tap Join!`
          : `Waiting for Host in room ${this.room}...`
      );
    } catch {
      if (!this.closed) {
        this.onStatus('error', 'Could not reach Firebase RTDB — check URL & internet');
      }
    }
  }

  host(roomCode: string, mode: NetMode = 'duel', equalStats = false) {
    this.connect('host', roomCode, mode, equalStats);
  }

  join(roomCode: string, mode: NetMode = 'duel', equalStats = false) {
    this.connect('guest', roomCode, mode, equalStats);
  }

  clearEvents(): Promise<void> {
    if (this.closed || !this.connected) return Promise.resolve();
    return fetch(this.roomUrl('/events'), { method: 'DELETE' })
      .then(() => {})
      .catch(() => {});
  }

  close(clearNode = true) {
    const wasActive = !this.closed && this.sid !== '';
    const roleToClear = this.role;
    const clearUrl = this.roomUrl(`/${roleToClear}`);
    this.closed = true;
    this.connected = false;
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    try { this.es?.close(); } catch {}
    this.es = null;
    if (clearNode && wasActive) {
      fetch(clearUrl, { method: 'DELETE', keepalive: true }).catch(() => {});
    }
  }
}
