import type { CoopEnemySnapshot } from '@/lib/archerNet';

export type CoopSide = 'L' | 'R';

const ENEMY_POOLS: Record<number, CoopEnemySnapshot['kind'][]> = {
  1: ['archer'],
  2: ['archer', 'shield'],
  3: ['bomber', 'sniper', 'archer'],
};

const FULL_POOL: CoopEnemySnapshot['kind'][] = ['archer', 'shield', 'bomber', 'sniper', 'healer'];

/**
 * Generates a balanced host-authoritative Co-op pincer wave spawning from
 * both the left and right sides around the shared center tower.
 */
export function buildCoopWave(
  wave: number,
  worldW: number,
  basePlatY: number,
  allocateId: () => number
): CoopEnemySnapshot[] {
  const pool = ENEMY_POOLS[wave] || FULL_POOL;
  const countPerSide = wave <= 2 ? 1 : Math.min(2, 1 + Math.floor(wave / 3));
  const hasBoss = wave >= 3 && wave % 3 === 0;
  const bossSide: CoopSide = (wave / 3) % 2 === 1 ? 'R' : 'L';
  const out: CoopEnemySnapshot[] = [];

  for (const side of ['L', 'R'] as CoopSide[]) {
    for (let k = 0; k < countPerSide; k++) {
      const isBoss = hasBoss && side === bossSide && k === 0;
      const kind: CoopEnemySnapshot['kind'] = isBoss
        ? 'boss'
        : pool[(wave + k + (side === 'R' ? 1 : 0)) % pool.length];
      const offset = isBoss ? 125 : 95 + Math.random() * 120;
      const x = side === 'L' ? offset : worldW - offset;
      const y = basePlatY - 12 - k * 74 - (isBoss ? 10 : Math.random() * 32);
      const platW = isBoss ? 132 : 96;
      const hpMult = kind === 'boss' ? 3.2 : kind === 'shield' ? 1.25 : kind === 'sniper' ? 0.9 : 1;
      const maxHp = Math.round((62 + wave * 20) * hpMult);
      const shieldHp = kind === 'shield' ? 40 + wave * 10 : undefined;
      const hatColor =
        kind === 'boss' ? '#F59E0B'
        : kind === 'shield' ? '#94A3B8'
        : kind === 'bomber' ? '#F97316'
        : kind === 'sniper' ? '#A78BFA'
        : kind === 'healer' ? '#34D399'
        : side === 'L' ? '#38BDF8' : '#FB7185';
      const capeColor =
        kind === 'boss' ? '#991B1B'
        : kind === 'shield' ? '#475569'
        : kind === 'bomber' ? '#EA580C'
        : kind === 'sniper' ? '#7C3AED'
        : kind === 'healer' ? '#059669'
        : side === 'L' ? '#0EA5E9' : '#E11D48';

      out.push({
        id: allocateId(),
        kind,
        x,
        y,
        platX: x - platW / 2,
        platW,
        hp: maxHp,
        maxHp,
        shieldHp,
        hatColor,
        capeColor,
        atkInterval: isBoss ? Math.max(1.35, 2.2 - wave * 0.06) : Math.max(1.45, 2.65 - wave * 0.1),
      });
    }
  }
  return out;
}

/**
 * Picks the nearest living target X (local player or partner) so enemies
 * shoot consistently toward the shared center team.
 */
export function nearestCoopTargetX(
  enemyX: number,
  playerX: number,
  remoteX: number,
  remoteHasState: boolean,
  remoteHp: number,
  localHp = 1
): number {
  if (localHp <= 0 && remoteHasState && remoteHp > 0) return remoteX;
  if (!remoteHasState || remoteHp <= 0) return playerX;
  return Math.abs(enemyX - remoteX) < Math.abs(enemyX - playerX) ? remoteX : playerX;
}
