import type { RagdollRig } from './types';

export function createRig(): RagdollRig {
  return {
    torsoA: 0, torsoV: 0,
    headA: 0, headV: 0,
    frontLegA: 0, frontLegV: 0,
    backLegA: 0, backLegV: 0,
  };
}

export function stepRig(rig: RagdollRig, dt: number, vx: number, grounded: boolean): void {
  const solve = (a: number, v: number, target: number, k: number, damp: number) => {
    const acc = (target - a) * k - v * damp;
    const nv = v + acc * dt;
    const na = Math.max(-0.75, Math.min(0.75, a + nv * dt));
    return [na, nv] as const;
  };
  const torsoTarget = Math.max(-0.36, Math.min(0.36, vx * 0.0014));
  const airFlail = grounded ? 0 : Math.sin(performance.now() * 0.018) * 0.34;
  [rig.torsoA, rig.torsoV] = solve(rig.torsoA, rig.torsoV, torsoTarget, 95, 11);
  [rig.headA, rig.headV] = solve(rig.headA, rig.headV, -rig.torsoA * 0.45, 115, 10);
  [rig.frontLegA, rig.frontLegV] = solve(rig.frontLegA, rig.frontLegV, airFlail, 75, 9);
  [rig.backLegA, rig.backLegV] = solve(rig.backLegA, rig.backLegV, -airFlail, 75, 9);
}

export function impulseRig(
  rig: RagdollRig,
  zone: 'head' | 'body' | 'legs',
  dir: number,
  power = 1
): void {
  if (zone === 'head') {
    rig.headV += dir * 9.5 * power;
    rig.torsoV += dir * 4.2 * power;
  } else if (zone === 'legs') {
    rig.frontLegV += dir * 8.0 * power;
    rig.backLegV -= dir * 5.2 * power;
    rig.torsoV -= dir * 1.8 * power;
  } else {
    rig.torsoV += dir * 6.5 * power;
    rig.headV += dir * 3.8 * power;
    rig.frontLegV += dir * 4.4 * power;
    rig.backLegV -= dir * 3.6 * power;
  }
}

export type HitZone = 'head' | 'body' | 'legs' | null;

/**
 * Pure hitbox check for an arrow hitting a stickman figure standing with feet at `(tx, ty)`.
 */
export function checkStickmanHit(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  scale = 1,
  headBonus = 1
): HitZone {
  const headDist = Math.hypot(ax - tx, ay - (ty - 60 * scale));
  if (headDist < 15.5 * scale * headBonus) return 'head';
  if (Math.abs(ax - tx) < 18 * scale && ay >= ty - 50 * scale && ay <= ty - 22 * scale) return 'body';
  if (Math.abs(ax - tx) < 19 * scale && ay > ty - 22 * scale && ay <= ty + 4) return 'legs';
  return null;
}

export function checkCircleHit(
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  radius: number
): boolean {
  return Math.hypot(ax - cx, ay - cy) < radius;
}

export function stepProjectile(
  x: number,
  y: number,
  vx: number,
  vy: number,
  gravity: number,
  wind: number,
  weight: number,
  dt: number
): { x: number; y: number; vx: number; vy: number } {
  const nvx = vx + wind * dt;
  const nvy = vy + gravity * weight * dt;
  return {
    x: x + nvx * dt,
    y: y + nvy * dt,
    vx: nvx,
    vy: nvy,
  };
}
