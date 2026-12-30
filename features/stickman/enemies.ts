import type { BossArchetype, EnemyKind } from '@/lib/archerConfig';

export const BOSS_CYCLE: BossArchetype[] = ['warlord', 'wizard', 'pyro'];

export function getBossMeta(wave: number): {
  bossType: BossArchetype;
  bossName: string;
  hatColor: string;
  capeColor: string;
} {
  const bossType = BOSS_CYCLE[(Math.floor(wave / 5) - 1) % BOSS_CYCLE.length];
  const bossName =
    bossType === 'wizard' ? 'STORM WIZARD' : bossType === 'pyro' ? 'PYRO KING' : 'IRON WARLORD';
  const hatColor =
    bossType === 'wizard' ? '#38BDF8' : bossType === 'pyro' ? '#FB923C' : '#D6B98C';
  const capeColor =
    bossType === 'wizard' ? '#1E3A8A' : bossType === 'pyro' ? '#9A3412' : '#991B1B';
  return { bossType, bossName, hatColor, capeColor };
}

export function getEnemyHpBase(kind: EnemyKind): number {
  switch (kind) {
    case 'shield': return 84;
    case 'mage': return 64;
    case 'healer': return 58;
    case 'bomber': return 62;
    case 'sniper': return 54;
    case 'bat': return 44;
    case 'boss': return 240;
    case 'target': return 40;
    default: return 58;
  }
}

export function getEnemyColors(kind: EnemyKind): { hatColor: string; capeColor: string } {
  switch (kind) {
    case 'mage': return { hatColor: '#38BDF8', capeColor: '#1E3A8A' };
    case 'shield': return { hatColor: '#94A3B8', capeColor: '#475569' };
    case 'sniper': return { hatColor: '#F43F5E', capeColor: '#881337' };
    case 'bomber': return { hatColor: '#FB923C', capeColor: '#9A3412' };
    case 'healer': return { hatColor: '#34D399', capeColor: '#065F46' };
    case 'target': return { hatColor: '#EF4444', capeColor: '#FFF1F2' };
    default: return { hatColor: '#E11D48', capeColor: '#881337' };
  }
}
