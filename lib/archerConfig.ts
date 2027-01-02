'use client';

/* ──────────────────────────────────────────────────────────────────────────
   SINGLE TUNING CONFIG — Stickman Archer balance, upgrades & save data
   ────────────────────────────────────────────────────────────────────────── */
export const CONFIG = {
  worldW: 1120,
  worldH: 600,
  gravity: 610,
  minSpeed: 400,
  maxSpeed: 1050,
  maxPullPx: 170,
  previewDots: 12,
  previewStepSec: 0.078,

  // Hitbox damage multipliers
  headMult: 2.5,
  bodyMult: 1.0,
  limbMult: 0.6,

  // Juice
  headshotSlowMoSec: 0.24,
  headshotSlowScale: 0.26,
  headshotShake: 11,
  bodyShake: 5,

  // Player base stats (generous Ragdoll-Archers feel!)
  playerBaseHp: 320,
  playerBaseDmg: 30,
  playerBaseStamina: 240,
  playerBaseStaminaRegen: 11,
  playerBaseArmor: 5,
  playerShotStaminaCost: 20,
  playerHoldDrainBase: 14,
  playerHoldDrainPull: 14,
  playerJumpStaminaCost: 18,
  playerJumpVy: -395,
  playerX: 165,
  playerPlatY: 420,
  playerPlatW: 148,
  rapidFireDuration: 3.8,
  rapidFireCooldown: 13,
  rapidFireInterval: 0.21,

  // Physics: knockback & sliding
  slideFriction: 680,
  playerKnockbackScale: 1.0,
  enemyKnockbackScale: 1.15,

  // Spells (with authentic Ragdoll-Archers weight & stamina profiles!)
  spells: {
    ember: {
      name: 'Ember',
      short: 'FIRE',
      desc: 'Long burn DoT',
      cooldown: 5.5,
      dmgMult: 1.15,
      weight: 1.08,
      staminaCost: 24,
      burnTicks: 10,
      burnInterval: 0.65,
      burnDmg: 9,
      knockback: 235,
      color: '#F97316',
    },
    frost: {
      name: 'Frost',
      short: 'FROST',
      desc: 'Slows enemies',
      cooldown: 6.5,
      dmgMult: 0.95,
      weight: 0.96,
      staminaCost: 20,
      slowSec: 5.0,
      slowFactor: 0.4,
      knockback: 190,
      color: '#38BDF8',
    },
    storm: {
      name: 'Storm',
      short: 'ELECTRO',
      desc: 'Chains lightning',
      cooldown: 8.0,
      dmgMult: 1.1,
      weight: 0.92,
      staminaCost: 26,
      chainRange: 280,
      chainMult: 0.7,
      knockback: 265,
      color: '#FACC15',
    },
    chainsaw: {
      name: 'Chainsaw',
      short: 'SAW',
      desc: 'Heavy shred + bleed',
      cooldown: 9.0,
      dmgMult: 1.4,
      weight: 1.32,
      staminaCost: 32,
      knockback: 340,
      color: '#F43F5E',
    },
    hook: {
      name: 'Hook',
      short: 'HOOK',
      desc: 'Yanks off ledge!',
      cooldown: 6.0,
      dmgMult: 1.08,
      weight: 1.12,
      staminaCost: 24,
      pullVx: -560,
      color: '#A78BFA',
    },
    vortex: {
      name: 'Vortex',
      short: 'VORTEX',
      desc: 'Pulls foes inward',
      cooldown: 8.5,
      dmgMult: 0.9,
      weight: 1.05,
      staminaCost: 26,
      pullRadius: 230,
      knockback: -220,
      color: '#818CF8',
    },
    rail: {
      name: 'Rail',
      short: 'RAIL',
      desc: 'Pierces shield & wind',
      cooldown: 7.5,
      dmgMult: 1.35,
      weight: 0.4,
      staminaCost: 28,
      knockback: 310,
      color: '#22D3EE',
    },
    cluster: {
      name: 'Cluster',
      short: 'SPLIT',
      desc: 'Splits into 3 arrows',
      cooldown: 7.0,
      dmgMult: 0.72,
      weight: 0.96,
      staminaCost: 25,
      knockback: 160,
      color: '#34D399',
    },
  },

  // Floating Pickups (Apple, 2 AM Maggi, Bomb, Shield, Berserk, Triple)
  pickupBaseRadius: 24,
  pickupMinInterval: 3.2,
  pickupMaxInterval: 5.2,
  appleHeal: 55,
  maggiHeal: 40,
  bombRadius: 195,
  bombDamage: 88,
  bombKnockback: 440,
  berserkDuration: 8.0,
  tripleDuration: 8.0,
  dashCooldown: 2.2,
  dashSpeed: 540,
  dashDuration: 0.22,

  // Economy
  coinKillBase: 26,
  coinKillPerWave: 7,
  coinHeadshotBonus: 18,
  coinFallKoBonus: 24,
  coinBossBonus: 110,

  // Upgrades (Core + Combat/Mastery)
  upgrades: [
    { id: 'armor', label: 'ARMOR +4', baseCost: 80, stepCost: 65, color: '#F87171', maxLvl: 12, group: 'core' },
    { id: 'health', label: 'HEALTH +60', baseCost: 75, stepCost: 55, color: '#EF4444', maxLvl: 15, group: 'core' },
    { id: 'stamina', label: 'STAMINA +35', baseCost: 70, stepCost: 50, color: '#60A5FA', maxLvl: 12, group: 'core' },
    { id: 'regen', label: 'STAMINA REFRESH +2.5', baseCost: 65, stepCost: 45, color: '#38BDF8', maxLvl: 10, group: 'core' },
    { id: 'speed', label: 'PULL SPEED +8%', baseCost: 70, stepCost: 55, color: '#FACC15', maxLvl: 10, group: 'core' },
    { id: 'damage', label: 'DAMAGE +10', baseCost: 85, stepCost: 65, color: '#FB923C', maxLvl: 14, group: 'core' },
    { id: 'cooldown', label: 'COOLDOWN -7%', baseCost: 90, stepCost: 70, color: '#C084FC', maxLvl: 7, group: 'core' },
    // New Combat & Mastery Upgrades
    { id: 'crit', label: 'HEADSHOT +12%', baseCost: 110, stepCost: 85, color: '#FDE047', maxLvl: 6, group: 'mastery' },
    { id: 'knockback', label: 'KNOCKBACK +10%', baseCost: 100, stepCost: 75, color: '#A78BFA', maxLvl: 6, group: 'mastery' },
    { id: 'multishot', label: 'VOLLEY +12%', baseCost: 135, stepCost: 105, color: '#34D399', maxLvl: 5, group: 'mastery' },
    { id: 'bounty', label: 'GOLD BOUNTY +15%', baseCost: 95, stepCost: 75, color: '#FBBF24', maxLvl: 6, group: 'mastery' },
    { id: 'mastery', label: 'SPELL POWER +12%', baseCost: 125, stepCost: 95, color: '#FB7185', maxLvl: 6, group: 'mastery' },
  ] as const,

  storageKey: 'mage_archer_save_v2',
};

export type SpellId = 'none' | 'ember' | 'frost' | 'storm' | 'chainsaw' | 'hook' | 'vortex' | 'rail' | 'cluster';
export type ActiveSpellId = Exclude<SpellId, 'none'>;
export type UpgradeId = (typeof CONFIG.upgrades)[number]['id'];
export type EnemyKind = 'archer' | 'shield' | 'bat' | 'mage' | 'sniper' | 'bomber' | 'healer' | 'boss' | 'target';
export type BossArchetype = 'warlord' | 'wizard' | 'pyro';
export type WaveModifier = 'none' | 'bigheads' | 'lowgrav' | 'stormwind' | 'bombrain';
export type PickupKind = 'apple' | 'maggi' | 'bomb' | 'shield' | 'berserk' | 'triple';
export type ScreenState = 'home' | 'playing' | 'paused';

export const SPELL_UPGRADE_META: Record<
  ActiveSpellId,
  { baseCost: number; stepCost: number; maxLvl: number; perk: string }
> = {
  ember: { baseCost: 95, stepCost: 75, maxLvl: 5, perk: '+Burn & Dmg' },
  frost: { baseCost: 90, stepCost: 70, maxLvl: 5, perk: '+Slow & Dmg' },
  storm: { baseCost: 110, stepCost: 85, maxLvl: 5, perk: '+Chain & Dmg' },
  chainsaw: { baseCost: 115, stepCost: 90, maxLvl: 5, perk: '+Shred & KB' },
  hook: { baseCost: 95, stepCost: 75, maxLvl: 5, perk: '+Yank & CD' },
  vortex: { baseCost: 110, stepCost: 85, maxLvl: 5, perk: '+Pull & Radius' },
  rail: { baseCost: 120, stepCost: 90, maxLvl: 5, perk: '+Pierce & Dmg' },
  cluster: { baseCost: 105, stepCost: 80, maxLvl: 5, perk: '+Split Dmg' },
};

export const DEFAULT_SPELL_LEVELS: Record<ActiveSpellId, number> = {
  ember: 0,
  frost: 0,
  storm: 0,
  chainsaw: 0,
  hook: 0,
  vortex: 0,
  rail: 0,
  cluster: 0,
};

export const WAVE_MODIFIERS: Record<WaveModifier, { label: string; color: string; coinMult: number }> = {
  none: { label: '', color: '#FDE68A', coinMult: 1 },
  bigheads: { label: 'BIG HEADS · 1.35× GOLD', color: '#FACC15', coinMult: 1.35 },
  lowgrav: { label: 'LOW GRAVITY · 1.35× GOLD', color: '#38BDF8', coinMult: 1.35 },
  stormwind: { label: 'STORM WIND · 1.35× GOLD', color: '#A78BFA', coinMult: 1.35 },
  bombrain: { label: 'BOMB RAIN · 1.35× GOLD', color: '#FB7185', coinMult: 1.35 },
};

export const ARROW_TRAILS = [
  { id: 'classic', name: 'Classic', cost: 0, color: '#FDE68A', secondary: '#FFFFFF', kind: 'line' as const },
  { id: 'hearts', name: 'Heart Glow', cost: 120, color: '#FB7185', secondary: '#FFF1F2', kind: 'heart' as const },
  { id: 'petals', name: 'Sakura', cost: 140, color: '#F9A8D4', secondary: '#FBCFE8', kind: 'petal' as const },
  { id: 'gold', name: 'Gold Streak', cost: 160, color: '#FACC15', secondary: '#FEF08A', kind: 'spark' as const },
  { id: 'cyber', name: 'Neon Cyan', cost: 150, color: '#22D3EE', secondary: '#A5F3FC', kind: 'spark' as const },
];

export const BOW_SKINS = [
  { id: 'recurve', name: 'Golden Bow', cost: 0, color: '#D97706', accent: '#FDE047' },
  { id: 'rose', name: 'Rosewood', cost: 130, color: '#9F1239', accent: '#FDA4AF' },
  { id: 'ice', name: 'Frostbite', cost: 150, color: '#0284C7', accent: '#BAE6FD' },
  { id: 'void', name: 'Obsidian', cost: 170, color: '#312E81', accent: '#C4B5FD' },
  { id: 'cupid', name: 'Cupid Ivory', cost: 190, color: '#FFF1F2', accent: '#F43F5E' },
];

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  reward: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_blood', title: 'First Shot', desc: 'Defeat your first enemy', emoji: '🎯', reward: 40 },
  { id: 'wave_5', title: 'Warlord Slayer', desc: 'Reach Wave 5', emoji: '🛡️', reward: 100 },
  { id: 'wave_10', title: 'Storm Breaker', desc: 'Reach Wave 10', emoji: '⚡', reward: 220 },
  { id: 'headshot_10', title: 'Sharpshooter', desc: 'Land 10 total headshots', emoji: '💀', reward: 120 },
  { id: 'deflect_5', title: 'Parry Master', desc: 'Deflect 5 arrows or orbs', emoji: '✨', reward: 110 },
  { id: 'boss_1', title: 'Boss Hunter', desc: 'Defeat a Boss', emoji: '👑', reward: 150 },
  { id: 'pvp_win', title: 'Duel Champion', desc: 'Win a 2P Online duel', emoji: '🏆', reward: 160 },
  { id: 'combo_5', title: 'Unstoppable', desc: 'Hit a 5× combo streak', emoji: '🔥', reward: 130 },
];

export interface ChallengeProgress {
  id: string;
  label: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export const DEFAULT_CHALLENGES: ChallengeProgress[] = [
  { id: 'hs_3', label: 'Land 3 headshots', target: 3, progress: 0, reward: 85, claimed: false },
  { id: 'deflect_2', label: 'Deflect 2 arrows/orbs', target: 2, progress: 0, reward: 75, claimed: false },
  { id: 'kills_8', label: 'Defeat 8 enemies', target: 8, progress: 0, reward: 95, claimed: false },
];

export function getSpellUpgradeCost(spell: ActiveSpellId, currentLvl: number): number {
  const m = SPELL_UPGRADE_META[spell];
  return m.baseCost + currentLvl * m.stepCost;
}

export function getSpellEffectiveStats(spell: ActiveSpellId, lvl: number) {
  const base = CONFIG.spells[spell];
  const l = Math.max(0, lvl);
  return {
    dmgMult: base.dmgMult * (1 + l * 0.15),
    cooldown: spell === 'hook' ? Math.max(3.2, base.cooldown - l * 0.35) : Math.max(2.8, base.cooldown - l * 0.2),
    knockback: 'knockback' in base
      ? base.knockback < 0
        ? base.knockback - l * 22
        : base.knockback + (spell === 'chainsaw' ? l * 42 : l * 18)
      : 0,
    burnTicks: CONFIG.spells.ember.burnTicks + l * 2,
    burnDmg: CONFIG.spells.ember.burnDmg + l * 2,
    slowSec: CONFIG.spells.frost.slowSec + l * 0.85,
    slowFactor: Math.max(0.2, CONFIG.spells.frost.slowFactor - l * 0.035),
    chainRange: CONFIG.spells.storm.chainRange + l * 48,
    chainMult: Math.min(1.1, CONFIG.spells.storm.chainMult + l * 0.08),
    bleedTicks: 5 + l * 1,
    pullVx: CONFIG.spells.hook.pullVx - l * 75,
    pullRadius: CONFIG.spells.vortex.pullRadius + l * 32,
  };
}

export type CosmeticSlot = 'cape' | 'helmet' | 'outfit' | 'tower' | 'background';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  cost: number;
  color: string;
  secondary: string;
  trim?: string;
}

export const COSMETICS: Record<CosmeticSlot, CosmeticItem[]> = {
  cape: [
    { id: 'slate', slot: 'cape', name: 'Slate Cloak', cost: 0, color: '#3F3F46', secondary: '#71717A' },
    { id: 'crimson', slot: 'cape', name: 'Crimson Royal', cost: 90, color: '#9F1239', secondary: '#FB7185' },
    { id: 'starlight', slot: 'cape', name: 'Starlight', cost: 140, color: '#6D28D9', secondary: '#C4B5FD' },
    { id: 'gold', slot: 'cape', name: 'Sovereign Gold', cost: 220, color: '#D97706', secondary: '#FDE047' },
    // High-contrast Romantic Capes
    { id: 'rose_silk', slot: 'cape', name: 'Velvet Rose', cost: 160, color: '#E11D48', secondary: '#FFF1F2', trim: '#FDE047' },
    { id: 'cupid_wing', slot: 'cape', name: 'Cupid Ivory', cost: 180, color: '#FFF7ED', secondary: '#FB7185', trim: '#E11D48' },
    { id: 'midnight_love', slot: 'cape', name: 'Midnight Heart', cost: 190, color: '#09090B', secondary: '#F43F5E', trim: '#FDE047' },
  ],
  helmet: [
    { id: 'plume', slot: 'helmet', name: 'Classic Plume', cost: 0, color: '#D6B98C', secondary: '#EF4444' },
    { id: 'crown', slot: 'helmet', name: 'Royal Crown', cost: 160, color: '#FACC15', secondary: '#FB7185' },
    { id: 'samurai', slot: 'helmet', name: 'Ronin Horns', cost: 180, color: '#F43F5E', secondary: '#FDE68A' },
    { id: 'wizard', slot: 'helmet', name: 'Archmage Hat', cost: 150, color: '#38BDF8', secondary: '#E0F2FE' },
    // High-contrast Romantic Helmets
    { id: 'heart_crown', slot: 'helmet', name: 'Heart Tiara', cost: 190, color: '#FDA4AF', secondary: '#9F1239', trim: '#FFF1F2' },
    { id: 'cupid_halo', slot: 'helmet', name: 'Cupid Halo', cost: 210, color: '#FEF08A', secondary: '#F43F5E', trim: '#FFFFFF' },
    { id: 'rose_beret', slot: 'helmet', name: 'Rose Plume', cost: 170, color: '#FFF1F2', secondary: '#E11D48', trim: '#FDE047' },
  ],
  outfit: [
    { id: 'steel', slot: 'outfit', name: 'Iron Guard', cost: 0, color: '#52525B', secondary: '#71717A', trim: '#D6B98C' },
    { id: 'shadow', slot: 'outfit', name: 'Midnight Rogue', cost: 120, color: '#1E1B4B', secondary: '#312E81', trim: '#818CF8' },
    { id: 'rose', slot: 'outfit', name: 'Sakura Knight', cost: 140, color: '#831843', secondary: '#9D174D', trim: '#FDA4AF' },
    { id: 'paladin', slot: 'outfit', name: 'Solar Paladin', cost: 210, color: '#78350F', secondary: '#92400E', trim: '#FDE047' },
    // High-contrast Romantic Clothes / Outfits
    { id: 'velvet_date', slot: 'outfit', name: 'Velvet Tux', cost: 180, color: '#4C0519', secondary: '#9F1239', trim: '#FEF08A' },
    { id: 'ivory_vow', slot: 'outfit', name: 'Ivory Vow', cost: 200, color: '#F8FAFC', secondary: '#FB7185', trim: '#9F1239' },
    { id: 'stargaze_suit', slot: 'outfit', name: 'Starlight Vow', cost: 190, color: '#0F172A', secondary: '#F472B6', trim: '#38BDF8' },
  ],
  tower: [
    { id: 'stone', slot: 'tower', name: 'Castle Stone', cost: 0, color: '#52525B', secondary: '#3730A3', trim: '#D6B98C' },
    { id: 'obsidian', slot: 'tower', name: 'Obsidian Spire', cost: 150, color: '#1E1B4B', secondary: '#7C3AED', trim: '#C4B5FD' },
    { id: 'sandstone', slot: 'tower', name: 'Sun Citadel', cost: 170, color: '#92400E', secondary: '#DC2626', trim: '#FDE68A' },
    { id: 'sakura', slot: 'tower', name: 'Rose Keep', cost: 190, color: '#4C1D3D', secondary: '#DB2777', trim: '#FBCFE8' },
    // High-contrast Romantic Towers
    { id: 'rose_palace', slot: 'tower', name: 'Crimson Palace', cost: 210, color: '#FFF1F2', secondary: '#E11D48', trim: '#FDE047' },
    { id: 'moon_chapel', slot: 'tower', name: 'Moon Chapel', cost: 220, color: '#0F172A', secondary: '#F472B6', trim: '#E0F2FE' },
    { id: 'candle_villa', slot: 'tower', name: 'Candlelit Arch', cost: 200, color: '#7C2D12', secondary: '#F43F5E', trim: '#FEF08A' },
  ],
  background: [
    { id: 'twilight', slot: 'background', name: 'Twilight Ridge', cost: 0, color: '#1D142C', secondary: '#8E4952', trim: '#D6B98C' },
    { id: 'sakura_sunset', slot: 'background', name: 'Sakura Sunset', cost: 450, color: '#DB2777', secondary: '#FDBA74', trim: '#FBCFE8' },
    { id: 'rose_candle', slot: 'background', name: 'Rose Candlelight', cost: 550, color: '#4C0519', secondary: '#FBBF24', trim: '#FB7185' },
    { id: 'starlight_love', slot: 'background', name: 'Starlight Lovers', cost: 650, color: '#0F172A', secondary: '#DB2777', trim: '#FEF08A' },
    { id: 'paris_night', slot: 'background', name: 'Parisian Lights', cost: 800, color: '#1E1B4B', secondary: '#F59E0B', trim: '#FDA4AF' },
    { id: 'aurora_eternity', slot: 'background', name: 'Aurora Eternity', cost: 950, color: '#064E3B', secondary: '#EC4899', trim: '#FDE68A' },
  ],
};

export interface CosmeticPack {
  id: string;
  name: string;
  emoji: string;
  packCost: number;
  items: Record<CosmeticSlot, string>;
  accent: string;
  contrastBg: string;
  sceneTheme: 'rose_candle' | 'sakura_sunset' | 'starlight_love';
  sceneLabel: string;
}

export const COSMETIC_PACKS: CosmeticPack[] = [
  {
    id: 'velvet_romance',
    name: 'Velvet Romance Pack',
    emoji: '🌹',
    packCost: 480, // Individually: 160 + 190 + 180 + 200 = 730 (Save 250 / ~34%)
    items: {
      cape: 'rose_silk',
      helmet: 'heart_crown',
      outfit: 'velvet_date',
      tower: 'candle_villa',
      background: 'rose_candle',
    },
    accent: '#FB7185',
    contrastBg: '#2A0613',
    sceneTheme: 'rose_candle',
    sceneLabel: 'Candlelit Rose Sky + Hearts',
  },
  {
    id: 'cupid_ivory',
    name: 'Cupid Ivory Pack',
    emoji: '💘',
    packCost: 520, // Individually: 180 + 210 + 200 + 210 = 800 (Save 280 / 35%)
    items: {
      cape: 'cupid_wing',
      helmet: 'cupid_halo',
      outfit: 'ivory_vow',
      tower: 'rose_palace',
      background: 'sakura_sunset',
    },
    accent: '#FEF08A',
    contrastBg: '#1F0F1C',
    sceneTheme: 'sakura_sunset',
    sceneLabel: 'Sakura Sunset + Falling Petals',
  },
  {
    id: 'midnight_date',
    name: 'Midnight Date Pack',
    emoji: '🌙',
    packCost: 495, // Individually: 190 + 170 + 190 + 220 = 770 (Save 275 / ~36%)
    items: {
      cape: 'midnight_love',
      helmet: 'rose_beret',
      outfit: 'stargaze_suit',
      tower: 'moon_chapel',
      background: 'starlight_love',
    },
    accent: '#38BDF8',
    contrastBg: '#090D1F',
    sceneTheme: 'starlight_love',
    sceneLabel: 'Crescent Moon + Sky Lanterns',
  },
];

export function getPackIndividualCost(pack: CosmeticPack): number {
  return (
    getCosmetic('cape', pack.items.cape).cost +
    getCosmetic('helmet', pack.items.helmet).cost +
    getCosmetic('outfit', pack.items.outfit).cost +
    getCosmetic('tower', pack.items.tower).cost +
    getCosmetic('background', pack.items.background).cost
  );
}

export const DEFAULT_EQUIPPED: Record<CosmeticSlot, string> = {
  cape: 'slate',
  helmet: 'plume',
  outfit: 'steel',
  tower: 'stone',
  background: 'twilight',
};

export const DEFAULT_OWNED_COSMETICS: string[] = ['slate', 'plume', 'steel', 'stone', 'twilight'];

export function getCosmetic(slot: CosmeticSlot, id?: string): CosmeticItem {
  return COSMETICS[slot].find((c) => c.id === id) || COSMETICS[slot][0];
}

export interface SaveData {
  coins: number;
  bestWave: number;
  bestKills: number;
  pvpWins: number;
  pvpLosses: number;
  totalHeadshots: number;
  totalDeflects: number;
  totalBosses: number;
  bestCombo: number;
  achievements: string[];
  challenges: ChallengeProgress[];
  selectedTrail: string;
  selectedBow: string;
  ownedExtras: string[];
  levels: Record<UpgradeId, number>;
  spellLevels: Record<ActiveSpellId, number>;
  ownedCosmetics: string[];
  equipped: Record<CosmeticSlot, string>;
}

export const DEFAULT_LEVELS: Record<UpgradeId, number> = {
  armor: 0,
  health: 0,
  stamina: 0,
  regen: 0,
  speed: 0,
  damage: 0,
  cooldown: 0,
  crit: 0,
  knockback: 0,
  multishot: 0,
  bounty: 0,
  mastery: 0,
};

export const DEFAULT_SAVE: SaveData = {
  coins: 120,
  bestWave: 1,
  bestKills: 0,
  pvpWins: 0,
  pvpLosses: 0,
  totalHeadshots: 0,
  totalDeflects: 0,
  totalBosses: 0,
  bestCombo: 0,
  achievements: [],
  challenges: DEFAULT_CHALLENGES.map((c) => ({ ...c })),
  selectedTrail: 'classic',
  selectedBow: 'recurve',
  ownedExtras: ['classic', 'recurve'],
  levels: { ...DEFAULT_LEVELS },
  spellLevels: { ...DEFAULT_SPELL_LEVELS },
  ownedCosmetics: [...DEFAULT_OWNED_COSMETICS],
  equipped: { ...DEFAULT_EQUIPPED },
};

export function loadSave(): SaveData {
  try {
    if (typeof window === 'undefined') return DEFAULT_SAVE;
    const raw = window.localStorage.getItem(CONFIG.storageKey);
    if (!raw) return DEFAULT_SAVE;
    const p = JSON.parse(raw);
    return {
      coins: typeof p.coins === 'number' ? p.coins : DEFAULT_SAVE.coins,
      bestWave: typeof p.bestWave === 'number' ? p.bestWave : 1,
      bestKills: typeof p.bestKills === 'number' ? p.bestKills : 0,
      pvpWins: typeof p.pvpWins === 'number' ? p.pvpWins : 0,
      pvpLosses: typeof p.pvpLosses === 'number' ? p.pvpLosses : 0,
      totalHeadshots: typeof p.totalHeadshots === 'number' ? p.totalHeadshots : 0,
      totalDeflects: typeof p.totalDeflects === 'number' ? p.totalDeflects : 0,
      totalBosses: typeof p.totalBosses === 'number' ? p.totalBosses : 0,
      bestCombo: typeof p.bestCombo === 'number' ? p.bestCombo : 0,
      achievements: Array.isArray(p.achievements) ? p.achievements : [],
      challenges: Array.isArray(p.challenges) && p.challenges.length > 0
        ? p.challenges
        : DEFAULT_CHALLENGES.map((c) => ({ ...c })),
      selectedTrail: typeof p.selectedTrail === 'string' ? p.selectedTrail : 'classic',
      selectedBow: typeof p.selectedBow === 'string' ? p.selectedBow : 'recurve',
      ownedExtras: Array.isArray(p.ownedExtras)
        ? Array.from(new Set(['classic', 'recurve', ...p.ownedExtras]))
        : ['classic', 'recurve'],
      levels: { ...DEFAULT_LEVELS, ...(p.levels || {}) },
      spellLevels: { ...DEFAULT_SPELL_LEVELS, ...(p.spellLevels || {}) },
      ownedCosmetics: Array.isArray(p.ownedCosmetics)
        ? Array.from(new Set([...DEFAULT_OWNED_COSMETICS, ...p.ownedCosmetics]))
        : [...DEFAULT_OWNED_COSMETICS],
      equipped: { ...DEFAULT_EQUIPPED, ...(p.equipped || {}) },
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function persistSave(data: SaveData) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(data));
    }
  } catch {
    // ignore storage errors
  }
}

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const u = CONFIG.upgrades.find((item) => item.id === id)!;
  return u.baseCost + currentLevel * u.stepCost;
}

export interface ComputedStats {
  maxHp: number;
  maxStamina: number;
  staminaRegen: number;
  armor: number;
  dmg: number;
  speedMult: number;
  cdMult: number;
  headMult: number;
  knockMult: number;
  recoilMult: number;
  volleyChance: number;
  bountyMult: number;
  spellMult: number;
}

export function computeStats(s: SaveData, equalized = false): ComputedStats {
  const lv = equalized ? DEFAULT_LEVELS : s.levels;
  return {
    maxHp: CONFIG.playerBaseHp + lv.health * 60,
    maxStamina: CONFIG.playerBaseStamina + lv.stamina * 35,
    staminaRegen: CONFIG.playerBaseStaminaRegen + lv.regen * 2.5,
    armor: CONFIG.playerBaseArmor + lv.armor * 4,
    dmg: CONFIG.playerBaseDmg + lv.damage * 10,
    speedMult: 1 + lv.speed * 0.08,
    cdMult: Math.max(0.35, 1 - lv.cooldown * 0.07),
    headMult: CONFIG.headMult * (1 + lv.crit * 0.12),
    knockMult: 1 + lv.knockback * 0.1,
    recoilMult: Math.max(0.45, 1 - lv.knockback * 0.07),
    volleyChance: lv.multishot * 0.12,
    bountyMult: 1 + lv.bounty * 0.15,
    spellMult: 1 + lv.mastery * 0.12,
  };
}
