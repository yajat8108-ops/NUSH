import { BossArchetype, EnemyKind, PickupKind, SpellId } from '@/lib/archerConfig';

export interface Platform {
  x: number;
  y: number;
  w: number;
  isPlayerTower?: boolean;
  ownerId?: number;
  baseX?: number;
  baseY?: number;
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface StuckArrow {
  ox: number;
  oy: number;
  angle: number;
  color: string;
}

export interface RagdollPart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  va: number;
  len: number;
  color: string;
  isHead?: boolean;
  isShield?: boolean;
}

export interface RagdollRig {
  torsoA: number; torsoV: number;
  headA: number; headV: number;
  frontLegA: number; frontLegV: number;
  backLegA: number; backLegV: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseY: number;
  platX: number;
  platW: number;
  falling: boolean;
  fallRot: number;
  hp: number;
  maxHp: number;
  armorHp?: number;
  maxArmorHp?: number;
  shieldHp?: number;
  maxShieldHp?: number;
  atkCooldown: number;
  atkInterval: number;
  patternFlip: number;
  drawAngle: number;
  burnTicks: number;
  burnTimer: number;
  slowTimer: number;
  hitFlash: number;
  bobPhase: number;
  hatColor: string;
  capeColor: string;
  stuckArrows: StuckArrow[];
  rig?: RagdollRig;
  bossType?: BossArchetype;
  bossName?: string;
  laserTimer?: number;
  teleportTimer?: number;
  healTimer?: number;
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  life: number;
  maxLife: number;
  holdDuration: number;
}

export interface Arrow {
  id?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 'player' | 'partner' | 'enemy';
  spell: SpellId;
  dmg: number;
  life: number;
  trail: { x: number; y: number }[];
  carriedPickup?: 'apple' | 'maggi';
  didSplit?: boolean;
  isBombArrow?: boolean;
  abilityUsed?: boolean;
  hitIds?: number[];
  countedHit?: boolean;
}

export interface HomingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  gravityScale?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}

export interface ChainBolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color?: string;
}

export interface HookTether {
  from: 'player' | 'remote';
  targetKind: 'enemy' | 'player' | 'remote';
  targetId?: number;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
}

export interface EmoteBubble {
  who: 'player' | 'remote';
  text: string;
  life: number;
  maxLife: number;
}
