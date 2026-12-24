'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Snowflake, Zap, Pause, Play, ShoppingBag, RotateCcw, Anchor, Fan } from 'lucide-react';
import { SoundEngine } from '@/lib/audio';

/* ──────────────────────────────────────────────────────────────────────────
   SINGLE TUNING CONFIG — adjust any balance value here
   ────────────────────────────────────────────────────────────────────────── */
const CONFIG = {
  worldW: 1120,
  worldH: 600,
  gravity: 610,
  minSpeed: 390,
  maxSpeed: 1020,
  maxPullPx: 170,
  previewDots: 9,
  previewStepSec: 0.085,

  // Hitbox damage multipliers
  headMult: 2.5,
  bodyMult: 1.0,
  limbMult: 0.6,

  // Juice
  headshotSlowMoSec: 0.24,
  headshotSlowScale: 0.28,
  headshotShake: 10,
  bodyShake: 4.5,

  // Player base stats
  playerBaseHp: 120,
  playerBaseDmg: 28,
  playerX: 150,
  playerPlatY: 420,
  rapidFireDuration: 3.6,
  rapidFireCooldown: 14,
  rapidFireInterval: 0.22,

  // Spells
  spells: {
    ember: { name: 'Ember', cooldown: 6.5, dmgMult: 1.15, burnTicks: 4, burnInterval: 0.75, burnDmg: 8, color: '#F97316' },
    frost: { name: 'Frost', cooldown: 7.5, dmgMult: 0.95, slowSec: 4.5, slowFactor: 0.42, color: '#38BDF8' },
    storm: { name: 'Storm', cooldown: 9.0, dmgMult: 1.1, chainRange: 260, chainMult: 0.65, color: '#FACC15' },
    chainsaw: { name: 'Chainsaw', cooldown: 10.0, dmgMult: 1.35, color: '#F43F5E' },
    hook: { name: 'Hook', cooldown: 8.5, dmgMult: 0.9, pullX: 165, color: '#A78BFA' },
  },

  // Shop Gear
  gear: {
    bows: [
      { id: 'twig', name: 'Ashwood Bow', cost: 0, dmgBonus: 0, speedBonus: 0 },
      { id: 'recurve', name: 'Starlight Recurve', cost: 90, dmgBonus: 12, speedBonus: 0.08 },
      { id: 'phoenix', name: 'Phoenix Longbow', cost: 210, dmgBonus: 26, speedBonus: 0.16 },
      { id: 'astral', name: 'Astral Greatbow', cost: 380, dmgBonus: 44, speedBonus: 0.24 },
    ],
    hats: [
      { id: 'cloth', name: 'Apprentice Hat', cost: 0, hpBonus: 0, color: '#7C3AED' },
      { id: 'emerald', name: 'Sage Hood', cost: 80, hpBonus: 45, color: '#10B981' },
      { id: 'crimson', name: 'Ember Pointed Hat', cost: 190, hpBonus: 95, color: '#E11D48' },
      { id: 'gold', name: 'Crown of Twilight', cost: 340, hpBonus: 165, color: '#D6B98C' },
    ],
    robes: [
      { id: 'plain', name: 'Nightfall Cloak', cost: 0, cdReduction: 0, color: '#4F46E5' },
      { id: 'velvet', name: 'Rose Velvet Cape', cost: 100, cdReduction: 0.15, color: '#C77D91' },
      { id: 'frost', name: 'Glacier Mantle', cost: 220, cdReduction: 0.28, color: '#0EA5E9' },
      { id: 'sovereign', name: 'Archmage Shroud', cost: 400, cdReduction: 0.42, color: '#D97706' },
    ],
  },

  // Economy
  coinKillBase: 25,
  coinKillPerWave: 6,
  coinHeadshotBonus: 15,
  coinBossBonus: 90,

  // Save key
  storageKey: 'mage_archer_save_v1',
};

type SpellId = 'none' | 'ember' | 'frost' | 'storm' | 'chainsaw' | 'hook';
type EnemyKind = 'archer' | 'shield' | 'bat' | 'mage' | 'boss';
type ScreenState = 'title' | 'playing' | 'paused' | 'shop' | 'gameover';

interface SaveData {
  coins: number;
  bestWave: number;
  ownedBows: string[];
  ownedHats: string[];
  ownedRobes: string[];
  bowId: string;
  hatId: string;
  robeId: string;
}

const DEFAULT_SAVE: SaveData = {
  coins: 0,
  bestWave: 1,
  ownedBows: ['twig'],
  ownedHats: ['cloth'],
  ownedRobes: ['plain'],
  bowId: 'twig',
  hatId: 'cloth',
  robeId: 'plain',
};

function loadSave(): SaveData {
  try {
    if (typeof window === 'undefined') return DEFAULT_SAVE;
    const raw = window.localStorage.getItem(CONFIG.storageKey);
    if (!raw) return DEFAULT_SAVE;
    const p = JSON.parse(raw);
    return {
      ...DEFAULT_SAVE,
      ...p,
      ownedBows: Array.isArray(p.ownedBows) ? p.ownedBows : ['twig'],
      ownedHats: Array.isArray(p.ownedHats) ? p.ownedHats : ['cloth'],
      ownedRobes: Array.isArray(p.ownedRobes) ? p.ownedRobes : ['plain'],
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

function persistSave(data: SaveData) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(data));
    }
  } catch {
    // Ignore quota / privacy mode errors
  }
}

interface Platform {
  x: number;
  y: number;
  w: number;
}

interface StuckArrow {
  ox: number;
  oy: number;
  angle: number;
  color: string;
}

interface RagdollPart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  va: number;
  len: number;
  color: string;
  isHead?: boolean;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  baseY: number;
  platW: number;
  hp: number;
  maxHp: number;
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
}

interface Arrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 'player' | 'enemy';
  spell: SpellId;
  dmg: number;
  life: number;
  trail: { x: number; y: number }[];
}

interface HomingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface ChainBolt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

export default function StickmanArcherGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [save, setSave] = useState<SaveData>(DEFAULT_SAVE);
  const [screen, setScreen] = useState<ScreenState>('title');
  const [hud, setHud] = useState({
    hp: CONFIG.playerBaseHp,
    maxHp: CONFIG.playerBaseHp,
    wave: 1,
    coins: 0,
    kills: 0,
    activeSpell: 'none' as SpellId,
    cdEmber: 0,
    cdFrost: 0,
    cdStorm: 0,
    cdChainsaw: 0,
    cdHook: 0,
    cdRapid: 0,
    rapidActive: 0,
    bossHp: 0,
    bossMaxHp: 0,
  });

  useEffect(() => {
    const loaded = loadSave();
    setSave(loaded);
    setHud((h) => ({ ...h, coins: loaded.coins }));
  }, []);

  const saveRef = useRef(save);
  saveRef.current = save;

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  const getPlayerGear = (s: SaveData) => {
    const bow = CONFIG.gear.bows.find((b) => b.id === s.bowId) || CONFIG.gear.bows[0];
    const hat = CONFIG.gear.hats.find((h) => h.id === s.hatId) || CONFIG.gear.hats[0];
    const robe = CONFIG.gear.robes.find((r) => r.id === s.robeId) || CONFIG.gear.robes[0];
    return {
      bow,
      hat,
      robe,
      maxHp: CONFIG.playerBaseHp + hat.hpBonus,
      dmg: CONFIG.playerBaseDmg + bow.dmgBonus,
      speedMult: 1 + bow.speedBonus,
      cdMult: 1 - robe.cdReduction,
    };
  };

  const simRef = useRef({
    screen: 'title' as ScreenState,
    wave: 1,
    kills: 0,
    enemyId: 1,
    playerHp: CONFIG.playerBaseHp,
    playerMaxHp: CONFIG.playerBaseHp,
    playerAngle: -0.45,
    playerHitFlash: 0,
    playerStuck: [] as StuckArrow[],
    platforms: [] as Platform[],
    enemies: [] as Enemy[],
    arrows: [] as Arrow[],
    orbs: [] as HomingOrb[],
    ragdolls: [] as RagdollPart[],
    particles: [] as Particle[],
    texts: [] as FloatingText[],
    bolts: [] as ChainBolt[],
    activeSpell: 'none' as SpellId,
    cdEmber: 0,
    cdFrost: 0,
    cdStorm: 0,
    cdChainsaw: 0,
    cdHook: 0,
    cdRapid: 0,
    rapidTimer: 0,
    rapidFireTick: 0,
    dragging: false,
    dragStart: { x: 0, y: 0 },
    dragVec: { dx: -105, dy: 58 },
    camX: 0,
    camTargetX: 0,
    panning: false,
    shake: 0,
    slowMoTimer: 0,
    hudTimer: 0,
    time: 0,
  });

  const buildWave = useCallback((w: number) => {
    const sim = simRef.current;
    sim.wave = w;
    sim.arrows = [];
    sim.orbs = [];
    sim.enemies = [];
    sim.platforms = [{ x: CONFIG.playerX - 58, y: CONFIG.playerPlatY, w: 116 }];

    const isBoss = w % 5 === 0;
    if (isBoss) {
      const px = 790;
      const py = 400;
      sim.platforms.push({ x: px - 95, y: py, w: 190 });
      const bossHp = 260 + w * 48;
      sim.enemies.push({
        id: sim.enemyId++,
        kind: 'boss',
        x: px,
        y: py,
        baseY: py,
        platW: 190,
        hp: bossHp,
        maxHp: bossHp,
        atkCooldown: 1.5,
        atkInterval: Math.max(1.4, 2.2 - w * 0.04),
        patternFlip: 0,
        drawAngle: Math.PI - 0.35,
        burnTicks: 0,
        burnTimer: 0,
        slowTimer: 0,
        hitFlash: 0,
        bobPhase: 0,
        hatColor: '#D6B98C',
        capeColor: '#991B1B',
        stuckArrows: [],
      });
      // Add a helper bat on higher boss waves
      if (w >= 10) {
        sim.enemies.push({
          id: sim.enemyId++,
          kind: 'bat',
          x: 620,
          y: 190,
          baseY: 190,
          platW: 0,
          hp: 55 + w * 8,
          maxHp: 55 + w * 8,
          atkCooldown: 2.2,
          atkInterval: 2.6,
          patternFlip: 0,
          drawAngle: Math.PI,
          burnTicks: 0,
          burnTimer: 0,
          slowTimer: 0,
          hitFlash: 0,
          bobPhase: Math.random() * 6,
          hatColor: '#A855F7',
          capeColor: '#581C87',
          stuckArrows: [],
        });
      }
      return;
    }

    const count = Math.min(4, 1 + Math.floor((w + 1) / 2));
    const slots = [
      { x: 560, y: 440 },
      { x: 760, y: 315 },
      { x: 920, y: 430 },
      { x: 660, y: 215 },
    ];

    for (let i = 0; i < count; i++) {
      const slot = slots[i % slots.length];
      const jitterX = (Math.random() - 0.5) * 65;
      const jitterY = (Math.random() - 0.5) * 36;
      const ex = slot.x + jitterX;
      const ey = Math.max(175, Math.min(475, slot.y + jitterY));

      let kind: EnemyKind = 'archer';
      const r = Math.random();
      if (w >= 2 && r > 0.72) kind = 'bat';
      else if (w >= 2 && r > 0.45) kind = 'shield';
      else if (w >= 3 && r > 0.25 && i === count - 1) kind = 'mage';

      if (kind !== 'bat') {
        sim.platforms.push({ x: ex - 48, y: ey, w: 96 });
      }

      const hpBase =
        kind === 'shield' ? 95 : kind === 'mage' ? 70 : kind === 'bat' ? 48 : 65;
      const hp = Math.round(hpBase + (w - 1) * 16);

      sim.enemies.push({
        id: sim.enemyId++,
        kind,
        x: ex,
        y: ey,
        baseY: ey,
        platW: 96,
        hp,
        maxHp: hp,
        atkCooldown: 1.4 + i * 0.7 + Math.random() * 0.9,
        atkInterval: Math.max(1.5, 3.0 - w * 0.11),
        patternFlip: 0,
        drawAngle: Math.PI - 0.35,
        burnTicks: 0,
        burnTimer: 0,
        slowTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
        hatColor: kind === 'mage' ? '#38BDF8' : kind === 'shield' ? '#94A3B8' : '#E11D48',
        capeColor: kind === 'mage' ? '#1E3A8A' : kind === 'shield' ? '#475569' : '#881337',
        stuckArrows: [],
      });
    }
  }, []);

  const startNewGame = useCallback(() => {
    SoundEngine.pop();
    const g = getPlayerGear(saveRef.current);
    const sim = simRef.current;
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.playerHp = g.maxHp;
    sim.playerMaxHp = g.maxHp;
    sim.playerStuck = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.activeSpell = 'none';
    sim.cdEmber = 0;
    sim.cdFrost = 0;
    sim.cdStorm = 0;
    sim.cdRapid = 0;
    sim.rapidTimer = 0;
    sim.camX = 0;
    sim.camTargetX = 0;
    buildWave(1);
    setScreen('playing');
  }, [buildWave]);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.screen === 'playing') {
      sim.screen = 'paused';
      setScreen('paused');
    } else if (sim.screen === 'paused') {
      sim.screen = 'playing';
      setScreen('playing');
    }
  }, []);

  const triggerRapidFire = useCallback(() => {
    const sim = simRef.current;
    if (sim.screen !== 'playing' || sim.cdRapid > 0) return;
    SoundEngine.confettiPop();
    const g = getPlayerGear(saveRef.current);
    sim.rapidTimer = CONFIG.rapidFireDuration;
    sim.rapidFireTick = 0;
    sim.cdRapid = CONFIG.rapidFireCooldown * g.cdMult;
  }, []);

  const selectSpell = useCallback((spell: SpellId) => {
    const sim = simRef.current;
    if (sim.screen !== 'playing') return;
    if (spell === 'ember' && sim.cdEmber > 0) { SoundEngine.error(); return; }
    if (spell === 'frost' && sim.cdFrost > 0) { SoundEngine.error(); return; }
    if (spell === 'storm' && sim.cdStorm > 0) { SoundEngine.error(); return; }
    if (spell === 'chainsaw' && sim.cdChainsaw > 0) { SoundEngine.error(); return; }
    if (spell === 'hook' && sim.cdHook > 0) { SoundEngine.error(); return; }
    SoundEngine.click();
    sim.activeSpell = sim.activeSpell === spell ? 'none' : spell;
  }, []);

  // Keyboard shortcuts: B = rapid fire, 1/2/3/4/5 = spells, P/Esc = pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'b') triggerRapidFire();
      else if (k === '1') selectSpell('ember');
      else if (k === '2') selectSpell('frost');
      else if (k === '3') selectSpell('storm');
      else if (k === '4') selectSpell('chainsaw');
      else if (k === '5') selectSpell('hook');
      else if (k === 'p' || k === 'escape') togglePause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerRapidFire, selectSpell, togglePause]);

  // ── Main 60 FPS Delta-Time Simulation & Render Loop ──────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count = 12) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 180;
        sim.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 45,
          color,
          life: 0.4 + Math.random() * 0.35,
          maxLife: 0.75,
          size: 2.2 + Math.random() * 3.2,
        });
      }
    };

    const spawnText = (x: number, y: number, text: string, color: string) => {
      simRef.current.texts.push({ x, y, text, color, life: 0, maxLife: 1.0 });
    };

    const spawnRagdoll = (e: Enemy) => {
      const sim = simRef.current;
      const parts: RagdollPart[] = [
        { x: e.x, y: e.y - 56, vx: 60 + Math.random() * 90, vy: -180, angle: 0, va: 6, len: 9, color: e.hatColor, isHead: true },
        { x: e.x, y: e.y - 36, vx: 45 + Math.random() * 65, vy: -130, angle: 0.2, va: -5, len: 24, color: '#0b080d' },
        { x: e.x - 6, y: e.y - 14, vx: -40 + Math.random() * 90, vy: -90, angle: -0.4, va: 7, len: 22, color: '#0b080d' },
        { x: e.x + 6, y: e.y - 14, vx: 50 + Math.random() * 80, vy: -100, angle: 0.5, va: -8, len: 22, color: '#0b080d' },
      ];
      sim.ragdolls.push(...parts);
    };

    const firePlayerArrow = (angle: number, power: number, spellOverride?: SpellId) => {
      const sim = simRef.current;
      const g = getPlayerGear(saveRef.current);
      const sp = spellOverride ?? sim.activeSpell;
      const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * g.speedMult;

      let dmg = g.dmg;
      if (sp === 'ember') {
        dmg *= CONFIG.spells.ember.dmgMult;
        sim.cdEmber = CONFIG.spells.ember.cooldown * g.cdMult;
      } else if (sp === 'frost') {
        dmg *= CONFIG.spells.frost.dmgMult;
        sim.cdFrost = CONFIG.spells.frost.cooldown * g.cdMult;
      } else if (sp === 'storm') {
        dmg *= CONFIG.spells.storm.dmgMult;
        sim.cdStorm = CONFIG.spells.storm.cooldown * g.cdMult;
      }

      if (spellOverride === undefined && sp !== 'none') {
        sim.activeSpell = 'none';
      }

      SoundEngine.click();
      sim.arrows.push({
        x: CONFIG.playerX,
        y: CONFIG.playerPlatY - 46,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        owner: 'player',
        spell: sp,
        dmg,
        life: 0,
        trail: [],
      });
    };

    const damageEnemy = (e: Enemy, rawDmg: number, isHead: boolean, spell: SpellId, ox: number, oy: number, angle: number) => {
      const sim = simRef.current;
      const d = Math.max(1, Math.round(rawDmg));
      e.hp = Math.max(0, e.hp - d);
      e.hitFlash = 0.16;
      e.stuckArrows.push({
        ox: Math.max(-14, Math.min(14, ox)),
        oy: Math.max(-68, Math.min(-6, oy)),
        angle,
        color: spell === 'none' ? '#D6B98C' : CONFIG.spells[spell].color,
      });
      if (e.stuckArrows.length > 6) e.stuckArrows.shift();

      sim.shake = isHead ? CONFIG.headshotShake : CONFIG.bodyShake;
      if (isHead) {
        sim.slowMoTimer = CONFIG.headshotSlowMoSec;
        spawnText(e.x, e.y - 84, `HEADSHOT -${d}`, '#FACC15');
        spawnBurst(e.x, e.y - 60, '#FACC15', 16);
      } else {
        spawnText(e.x, e.y - 74, `-${d}`, '#FCA5A5');
        spawnBurst(e.x, e.y - 36, spell === 'none' ? '#D6B98C' : CONFIG.spells[spell].color, 10);
      }

      if (spell === 'ember') {
        e.burnTicks = CONFIG.spells.ember.burnTicks;
        e.burnTimer = CONFIG.spells.ember.burnInterval;
      } else if (spell === 'frost') {
        e.slowTimer = CONFIG.spells.frost.slowSec;
      } else if (spell === 'storm') {
        // Chain lightning to nearby enemies
        sim.enemies.forEach((other) => {
          if (other.id === e.id || other.hp <= 0) return;
          if (Math.hypot(other.x - e.x, other.y - e.y) <= CONFIG.spells.storm.chainRange) {
            const chainDmg = Math.round(d * CONFIG.spells.storm.chainMult);
            other.hp = Math.max(0, other.hp - chainDmg);
            other.hitFlash = 0.15;
            sim.bolts.push({ x1: e.x, y1: e.y - 40, x2: other.x, y2: other.y - 40, life: 0.25 });
            spawnText(other.x, other.y - 76, `⚡ -${chainDmg}`, '#FACC15');
            if (other.hp <= 0) killEnemy(other, false);
          }
        });
      } else if (spell === 'hook') {
        // Grappling hook pulls enemy toward player & staggers them!
        e.x = Math.max(CONFIG.playerX + 180, e.x - CONFIG.spells.hook.pullX);
        e.atkCooldown += 1.1;
        spawnText(e.x, e.y - 92, 'YANKED! 🪝', '#A78BFA');
        sim.bolts.push({ x1: CONFIG.playerX, y1: CONFIG.playerPlatY - 46, x2: e.x, y2: e.y - 40, life: 0.22 });
      } else if (spell === 'chainsaw') {
        // Spinning sawblade tears through with extra bleed sparks
        e.burnTicks = Math.max(e.burnTicks, 2);
        e.burnTimer = 0.4;
        spawnBurst(e.x, e.y - 40, '#F43F5E', 18);
        spawnText(e.x, e.y - 92, 'SHRED! 🪚', '#F43F5E');
      }

      if (e.hp <= 0) {
        killEnemy(e, isHead);
      } else {
        SoundEngine.pop();
      }
    };

    const killEnemy = (e: Enemy, wasHeadshot: boolean) => {
      const sim = simRef.current;
      SoundEngine.confettiPop();
      spawnRagdoll(e);
      sim.kills += 1;
      const reward =
        CONFIG.coinKillBase +
        sim.wave * CONFIG.coinKillPerWave +
        (wasHeadshot ? CONFIG.coinHeadshotBonus : 0) +
        (e.kind === 'boss' ? CONFIG.coinBossBonus : 0);
      spawnText(e.x, e.y - 96, `+${reward}🪙`, '#FACC15');
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        bestWave: Math.max(prev.bestWave, sim.wave),
      }));
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const rawDt = Math.min((now - last) / 1000, 0.033);
      last = now;

      const sim = simRef.current;
      const dt = sim.slowMoTimer > 0 ? rawDt * CONFIG.headshotSlowScale : rawDt;
      if (sim.slowMoTimer > 0) sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
      sim.time += dt;

      if (sim.screen === 'playing') {
        // Cooldowns
        sim.cdEmber = Math.max(0, sim.cdEmber - dt);
        sim.cdFrost = Math.max(0, sim.cdFrost - dt);
        sim.cdStorm = Math.max(0, sim.cdStorm - dt);
        sim.cdChainsaw = Math.max(0, sim.cdChainsaw - dt);
        sim.cdHook = Math.max(0, sim.cdHook - dt);
        sim.cdRapid = Math.max(0, sim.cdRapid - dt);
        sim.playerHitFlash = Math.max(0, sim.playerHitFlash - dt);

        // Rapid-fire ability
        if (sim.rapidTimer > 0) {
          sim.rapidTimer = Math.max(0, sim.rapidTimer - dt);
          sim.rapidFireTick -= dt;
          if (sim.rapidFireTick <= 0) {
            sim.rapidFireTick = CONFIG.rapidFireInterval;
            const spread = (Math.random() - 0.5) * 0.08;
            const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
            const power = Math.max(0.55, len / CONFIG.maxPullPx);
            firePlayerArrow(sim.playerAngle + spread, power, 'none');
          }
        }

        // Camera smooth pan back to 0 after wave clear
        sim.camX += (sim.camTargetX - sim.camX) * Math.min(1, rawDt * 4.5);

        // Enemies update
        for (const e of sim.enemies) {
          if (e.hp <= 0) continue;
          e.hitFlash = Math.max(0, e.hitFlash - dt);
          e.slowTimer = Math.max(0, e.slowTimer - dt);

          // Bat erratic flight
          if (e.kind === 'bat') {
            e.bobPhase += dt * 3.1;
            e.y = e.baseY + Math.sin(e.bobPhase) * 38 + Math.cos(e.bobPhase * 0.6) * 14;
            e.x += Math.sin(e.bobPhase * 0.5) * 36 * dt;
          }

          // Burn DoT
          if (e.burnTicks > 0) {
            e.burnTimer -= dt;
            if (e.burnTimer <= 0) {
              e.burnTicks -= 1;
              e.burnTimer = CONFIG.spells.ember.burnInterval;
              e.hp = Math.max(0, e.hp - CONFIG.spells.ember.burnDmg);
              spawnText(e.x, e.y - 72, `-${CONFIG.spells.ember.burnDmg}🔥`, '#F97316');
              if (e.hp <= 0) killEnemy(e, false);
            }
          }

          // Enemy attacks
          const speedScale = e.slowTimer > 0 ? CONFIG.spells.frost.slowFactor : 1;
          e.atkCooldown -= dt * speedScale;
          if (e.atkCooldown <= 0 && e.hp > 0) {
            e.atkCooldown = e.atkInterval + Math.random() * 0.55;
            const dx = CONFIG.playerX - e.x;
            const dy = (CONFIG.playerPlatY - 40) - (e.y - 40);
            const flightT = Math.max(0.8, Math.min(1.6, Math.abs(dx) / 520));
            const inaccuracy = Math.max(12, 74 - sim.wave * 5.2);
            const vx = dx / flightT + (Math.random() - 0.5) * inaccuracy;
            const vy = (dy - 0.5 * CONFIG.gravity * flightT * flightT) / flightT + (Math.random() - 0.5) * inaccuracy;
            e.drawAngle = Math.atan2(vy, vx);

            if (e.kind === 'mage') {
              sim.orbs.push({ x: e.x, y: e.y - 46, vx: -165, vy: -30, dmg: 14 + sim.wave * 2, life: 0, color: '#38BDF8' });
            } else if (e.kind === 'boss') {
              e.patternFlip = (e.patternFlip + 1) % 2;
              if (e.patternFlip === 0) {
                // Volley of 3 arrows
                [-0.08, 0, 0.08].forEach((offset) => {
                  const ang = Math.atan2(vy, vx) + offset;
                  const spd = Math.hypot(vx, vy);
                  sim.arrows.push({ x: e.x, y: e.y - 54, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, owner: 'enemy', spell: 'ember', dmg: 16 + sim.wave * 2, life: 0, trail: [] });
                });
              } else {
                // Twin homing orbs
                sim.orbs.push(
                  { x: e.x, y: e.y - 68, vx: -150, vy: -80, dmg: 18 + sim.wave * 2, life: 0, color: '#F97316' },
                  { x: e.x, y: e.y - 26, vx: -150, vy: 50, dmg: 18 + sim.wave * 2, life: 0, color: '#E11D48' }
                );
              }
            } else {
              sim.arrows.push({ x: e.x, y: e.y - 44, vx, vy, owner: 'enemy', spell: 'none', dmg: 10 + sim.wave * 1.8, life: 0, trail: [] });
            }
          }
        }

        // Update homing orbs (can be shot down!)
        for (let i = sim.orbs.length - 1; i >= 0; i--) {
          const o = sim.orbs[i];
          o.life += dt;
          const dx = CONFIG.playerX - o.x;
          const dy = (CONFIG.playerPlatY - 40) - o.y;
          const d = Math.hypot(dx, dy) || 1;
          const accel = 210;
          o.vx += (dx / d) * accel * dt;
          o.vy += (dy / d) * accel * dt;
          const sp = Math.hypot(o.vx, o.vy);
          if (sp > 235) { o.vx = (o.vx / sp) * 235; o.vy = (o.vy / sp) * 235; }
          o.x += o.vx * dt;
          o.y += o.vy * dt;

          if (d < 24) {
            sim.playerHp = Math.max(0, sim.playerHp - Math.round(o.dmg));
            sim.playerHitFlash = 0.2;
            sim.shake = 6;
            spawnText(CONFIG.playerX, CONFIG.playerPlatY - 82, `-${Math.round(o.dmg)}`, '#F87171');
            spawnBurst(o.x, o.y, o.color, 12);
            sim.orbs.splice(i, 1);
          } else if (o.life > 8) {
            sim.orbs.splice(i, 1);
          }
        }

        // Update arrows
        for (let i = sim.arrows.length - 1; i >= 0; i--) {
          const a = sim.arrows[i];
          a.life += dt;
          a.vy += CONFIG.gravity * dt;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.trail.push({ x: a.x, y: a.y });
          if (a.trail.length > 10) a.trail.shift();

          let remove = false;

          if (a.owner === 'player') {
            // Shoot down homing orbs!
            for (let j = sim.orbs.length - 1; j >= 0; j--) {
              const o = sim.orbs[j];
              if (Math.hypot(a.x - o.x, a.y - o.y) < 22) {
                spawnBurst(o.x, o.y, o.color, 12);
                spawnText(o.x, o.y - 16, 'DEFLECTED!', '#38BDF8');
                SoundEngine.chime();
                sim.orbs.splice(j, 1);
                remove = true;
                break;
              }
            }
            if (!remove) {
              for (const e of sim.enemies) {
                if (e.hp <= 0) continue;
                const scale = e.kind === 'boss' ? 1.45 : 1;
                const headDist = Math.hypot(a.x - e.x, a.y - (e.y - 60 * scale));
                const inBody = Math.abs(a.x - e.x) < 17 * scale && a.y >= e.y - 50 * scale && a.y <= e.y - 22 * scale;
                const inLegs = Math.abs(a.x - e.x) < 18 * scale && a.y > e.y - 22 * scale && a.y <= e.y + 4;

                // Shield Bearer blocks torso hits!
                if (e.kind === 'shield' && inBody && a.vx > 0) {
                  spawnText(e.x - 16, e.y - 44, 'BLOCKED', '#CBD5E1');
                  spawnBurst(a.x, a.y, '#CBD5E1', 7);
                  SoundEngine.click();
                  remove = true;
                  break;
                }

                const ang = Math.atan2(a.vy, a.vx);
                if (headDist < 15 * scale) {
                  damageEnemy(e, a.dmg * CONFIG.headMult, true, a.spell, a.x - e.x, a.y - e.y, ang);
                  remove = true;
                  break;
                } else if (inBody) {
                  damageEnemy(e, a.dmg * CONFIG.bodyMult, false, a.spell, a.x - e.x, a.y - e.y, ang);
                  remove = true;
                  break;
                } else if (inLegs) {
                  damageEnemy(e, a.dmg * CONFIG.limbMult, false, a.spell, a.x - e.x, a.y - e.y, ang);
                  remove = true;
                  break;
                }
              }
            }
          } else {
            // Enemy arrow hitting player
            const headDist = Math.hypot(a.x - CONFIG.playerX, a.y - (CONFIG.playerPlatY - 60));
            const bodyHit = Math.abs(a.x - CONFIG.playerX) < 16 && a.y >= CONFIG.playerPlatY - 52 && a.y <= CONFIG.playerPlatY;
            if (headDist < 14 || bodyHit) {
              const dmg = Math.round(a.dmg * (headDist < 14 ? 1.5 : 1));
              sim.playerHp = Math.max(0, sim.playerHp - dmg);
              sim.playerHitFlash = 0.2;
              sim.shake = 5;
              sim.playerStuck.push({ ox: a.x - CONFIG.playerX, oy: a.y - CONFIG.playerPlatY, angle: Math.atan2(a.vy, a.vx), color: '#E11D48' });
              if (sim.playerStuck.length > 5) sim.playerStuck.shift();
              spawnText(CONFIG.playerX, CONFIG.playerPlatY - 82, `-${dmg}`, '#F87171');
              remove = true;
            }
          }

          if (remove || a.x < -80 || a.x > CONFIG.worldW + 80 || a.y > CONFIG.worldH + 80 || a.life > 5) {
            sim.arrows.splice(i, 1);
          }
        }

        // Remove dead enemies & check wave clear / game over
        sim.enemies = sim.enemies.filter((e) => e.hp > 0);
        if (sim.playerHp <= 0) {
          sim.screen = 'gameover';
          setScreen('gameover');
        } else if (sim.enemies.length === 0) {
          const g = getPlayerGear(saveRef.current);
          sim.playerHp = Math.min(g.maxHp, sim.playerHp + 28);
          sim.playerMaxHp = g.maxHp;
          sim.camX = 140; // smooth pan-in feel
          sim.camTargetX = 0;
          buildWave(sim.wave + 1);
          sim.screen = 'shop';
          setScreen('shop');
        }

        // Push throttled HUD snapshot (~10fps)
        sim.hudTimer += rawDt;
        if (sim.hudTimer >= 0.09) {
          sim.hudTimer = 0;
          const boss = sim.enemies.find((e) => e.kind === 'boss');
          setHud({
            hp: Math.round(sim.playerHp),
            maxHp: sim.playerMaxHp,
            wave: sim.wave,
            coins: saveRef.current.coins,
            kills: sim.kills,
            activeSpell: sim.activeSpell,
            cdEmber: sim.cdEmber,
            cdFrost: sim.cdFrost,
            cdStorm: sim.cdStorm,
            cdChainsaw: sim.cdChainsaw,
            cdHook: sim.cdHook,
            cdRapid: sim.cdRapid,
            rapidActive: sim.rapidTimer,
            bossHp: boss ? Math.round(boss.hp) : 0,
            bossMaxHp: boss ? boss.maxHp : 0,
          });
        }
      }

      // Update ragdolls, particles, bolts, floating text
      for (let i = sim.ragdolls.length - 1; i >= 0; i--) {
        const p = sim.ragdolls[i];
        p.vy += CONFIG.gravity * 0.9 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.va * dt;
        if (p.y > CONFIG.worldH + 80) sim.ragdolls.splice(i, 1);
      }
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life -= dt;
        pt.vy += 300 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }
      for (let i = sim.texts.length - 1; i >= 0; i--) {
        const tx = sim.texts[i];
        tx.life += rawDt;
        tx.y -= 30 * rawDt;
        if (tx.life >= tx.maxLife) sim.texts.splice(i, 1);
      }
      for (let i = sim.bolts.length - 1; i >= 0; i--) {
        sim.bolts[i].life -= rawDt;
        if (sim.bolts[i].life <= 0) sim.bolts.splice(i, 1);
      }

      // ── Render Twilight Sky, Parallax Mountains & Scene ───────────────────
      ctx.save();
      if (sim.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
        sim.shake *= 0.85;
      }

      // Twilight gradient sky
      const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
      sky.addColorStop(0, '#120C1F');
      sky.addColorStop(0.45, '#2A1B36');
      sky.addColorStop(0.78, '#6B3448');
      sky.addColorStop(1, '#B46A62');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

      // Stars
      ctx.fillStyle = 'rgba(255,244,225,0.75)';
      for (let i = 0; i < 42; i++) {
        const sx = (i * 173 + sim.camX * -0.05) % CONFIG.worldW;
        const sy = (i * 79) % 240;
        ctx.globalAlpha = 0.35 + 0.5 * Math.sin(sim.time * 1.8 + i);
        ctx.fillRect(sx, sy, i % 4 === 0 ? 2.5 : 1.5, i % 4 === 0 ? 2.5 : 1.5);
      }
      ctx.globalAlpha = 1;

      // Glowing twilight moon
      const moon = ctx.createRadialGradient(840, 118, 12, 840, 118, 95);
      moon.addColorStop(0, 'rgba(255,240,210,0.95)');
      moon.addColorStop(0.35, 'rgba(214,185,140,0.45)');
      moon.addColorStop(1, 'rgba(214,185,140,0)');
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(840, 118, 95, 0, Math.PI * 2);
      ctx.fill();

      // Parallax Mountains Layer 1 (far)
      ctx.fillStyle = '#201324';
      ctx.beginPath();
      ctx.moveTo(0, CONFIG.worldH);
      for (let x = 0; x <= CONFIG.worldW; x += 140) {
        const mh = 290 + Math.sin(x * 0.008 + sim.camX * 0.002) * 55;
        ctx.lineTo(x, mh);
      }
      ctx.lineTo(CONFIG.worldW, CONFIG.worldH);
      ctx.closePath();
      ctx.fill();

      // Parallax Mountains Layer 2 (mid)
      ctx.fillStyle = '#180E1B';
      ctx.beginPath();
      ctx.moveTo(0, CONFIG.worldH);
      for (let x = 0; x <= CONFIG.worldW; x += 110) {
        const mh = 395 + Math.cos(x * 0.011 + sim.camX * 0.004) * 46;
        ctx.lineTo(x, mh);
      }
      ctx.lineTo(CONFIG.worldW, CONFIG.worldH);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(-sim.camX, 0);

      // Floating stone platforms
      sim.platforms.forEach((p) => {
        ctx.fillStyle = '#3B2F34';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, 22, 8);
        ctx.fill();
        ctx.fillStyle = '#57464C';
        ctx.fillRect(p.x + 4, p.y, p.w - 8, 5);
        ctx.fillStyle = '#241B1E';
        ctx.beginPath();
        ctx.moveTo(p.x + 12, p.y + 22);
        ctx.lineTo(p.x + p.w / 2, p.y + 42);
        ctx.lineTo(p.x + p.w - 12, p.y + 22);
        ctx.closePath();
        ctx.fill();
      });

      // Draw Player Mage Stick Figure
      const g = getPlayerGear(saveRef.current);
      const drawMageFigure = (x: number, y: number, angle: number, hatColor: string, capeColor: string, hp: number, maxHp: number, scale: number, flash: boolean, isShield: boolean, isBat: boolean, stuck: StuckArrow[]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);

        if (isBat) {
          const wing = Math.sin(sim.time * 16) * 14;
          ctx.fillStyle = '#09070B';
          ctx.beginPath();
          ctx.ellipse(0, -28, 13, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-8, -28);
          ctx.quadraticCurveTo(-28, -42 + wing, -34, -18 + wing);
          ctx.lineTo(-10, -20);
          ctx.moveTo(8, -28);
          ctx.quadraticCurveTo(28, -42 + wing, 34, -18 + wing);
          ctx.lineTo(10, -20);
          ctx.fill();
          ctx.fillStyle = '#F43F5E';
          ctx.fillRect(-5, -31, 3, 3);
          ctx.fillRect(2, -31, 3, 3);
        } else {
          // Flowing Cape
          ctx.fillStyle = capeColor;
          ctx.beginPath();
          ctx.moveTo(0, -48);
          ctx.lineTo(-22, -8 + Math.sin(sim.time * 4) * 3);
          ctx.lineTo(-6, -12);
          ctx.closePath();
          ctx.fill();

          // Black stick figure body
          ctx.strokeStyle = flash ? '#FFFFFF' : '#09070B';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -24); ctx.lineTo(-10, 0);
          ctx.moveTo(0, -24); ctx.lineTo(10, 0);
          ctx.moveTo(0, -24); ctx.lineTo(0, -52);
          ctx.stroke();

          // Head
          ctx.fillStyle = flash ? '#FFFFFF' : '#09070B';
          ctx.beginPath();
          ctx.arc(0, -61, 10, 0, Math.PI * 2);
          ctx.fill();

          // Colored Mage Pointed Hat
          ctx.fillStyle = hatColor;
          ctx.beginPath();
          ctx.moveTo(-16, -66);
          ctx.lineTo(16, -66);
          ctx.lineTo(0, -90);
          ctx.closePath();
          ctx.fill();

          // Shield Bearer front tower shield
          if (isShield) {
            ctx.fillStyle = '#64748B';
            ctx.fillRect(-20, -52, 8, 30);
            ctx.strokeStyle = '#E2E8F0';
            ctx.lineWidth = 2;
            ctx.strokeRect(-20, -52, 8, 30);
          }

          // Bow arm
          ctx.save();
          ctx.translate(0, -46);
          ctx.rotate(angle);
          ctx.strokeStyle = '#D6B98C';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(14, 0, 16, -1.25, 1.25);
          ctx.stroke();
          ctx.strokeStyle = '#F4ECE4';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(19, -15);
          ctx.lineTo(12, 0);
          ctx.lineTo(19, 15);
          ctx.stroke();
          ctx.restore();
        }

        // Stuck arrows
        stuck.forEach((sa) => {
          ctx.save();
          ctx.translate(sa.ox / scale, sa.oy / scale);
          ctx.rotate(sa.angle);
          ctx.strokeStyle = sa.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.lineTo(4, 0);
          ctx.stroke();
          ctx.restore();
        });

        // Overhead health bar
        const pct = Math.max(0, hp / Math.max(1, maxHp));
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(-24, isBat ? -56 : -104, 48, 6);
        ctx.fillStyle = pct > 0.5 ? '#22C55E' : pct > 0.25 ? '#F59E0B' : '#EF4444';
        ctx.fillRect(-24, isBat ? -56 : -104, 48 * pct, 6);
        ctx.restore();
      };

      drawMageFigure(CONFIG.playerX, CONFIG.playerPlatY, sim.playerAngle, g.hat.color, g.robe.color, sim.playerHp, sim.playerMaxHp, 1, sim.playerHitFlash > 0, false, false, sim.playerStuck);
      sim.enemies.forEach((e) => {
        drawMageFigure(e.x, e.y, e.drawAngle, e.hatColor, e.capeColor, e.hp, e.maxHp, e.kind === 'boss' ? 1.45 : 1, e.hitFlash > 0, e.kind === 'shield', e.kind === 'bat', e.stuckArrows);
      });

      // Short dotted trajectory preview while dragging
      if (sim.screen === 'playing' && sim.dragging) {
        const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
        const power = Math.max(0.2, len / CONFIG.maxPullPx);
        const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
        const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * g.speedMult;
        const pvx = Math.cos(ang) * speed;
        const pvy = Math.sin(ang) * speed;
        const col = sim.activeSpell === 'none' ? '#D6B98C' : CONFIG.spells[sim.activeSpell].color;

        for (let i = 1; i <= CONFIG.previewDots; i++) {
          const t = i * CONFIG.previewStepSec;
          const px = CONFIG.playerX + pvx * t;
          const py = CONFIG.playerPlatY - 46 + pvy * t + 0.5 * CONFIG.gravity * t * t;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2, 4.5 - i * 0.28), 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = Math.max(0.15, 0.9 - i * 0.08);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Flying arrows & glowing spell trails
      sim.arrows.forEach((a) => {
        const col = a.spell === 'none' ? '#D6B98C' : CONFIG.spells[a.spell].color;
        if (a.trail.length > 1) {
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = a.spell === 'none' ? 2.5 : 4.5;
          ctx.beginPath();
          a.trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));
        ctx.strokeStyle = '#F4ECE4';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(10, -5); ctx.lineTo(10, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      });

      // Homing Orbs
      sim.orbs.forEach((o) => {
        const og = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, 20);
        og.addColorStop(0, '#FFFFFF');
        og.addColorStop(0.4, o.color);
        og.addColorStop(1, 'transparent');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(o.x, o.y, 20, 0, Math.PI * 2); ctx.fill();
      });

      // Storm chain lightning bolts
      sim.bolts.forEach((b) => {
        ctx.strokeStyle = '#FACC15';
        ctx.globalAlpha = b.life * 4;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2 - 22);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Ragdoll collapse pieces
      sim.ragdolls.forEach((r) => {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);
        if (r.isHead) {
          ctx.fillStyle = r.color;
          ctx.beginPath(); ctx.arc(0, 0, r.len, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(-r.len / 2, 0); ctx.lineTo(r.len / 2, 0); ctx.stroke();
        }
        ctx.restore();
      });

      // Particles & Floating Damage Numbers
      sim.particles.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      sim.texts.forEach((tx) => {
        ctx.globalAlpha = Math.max(0, 1 - tx.life / tx.maxLife);
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      });
      ctx.globalAlpha = 1;

      ctx.restore();
      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [buildWave, updateSave]);

  const toWorldPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * CONFIG.worldW,
      y: ((e.clientY - r.top) / r.height) * CONFIG.worldH,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (sim.screen !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    sim.dragging = true;
    sim.dragStart = toWorldPoint(e);
    sim.dragVec = { dx: -95, dy: 52 };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    const p = toWorldPoint(e);
    const dx = p.x - sim.dragStart.x;
    const dy = p.y - sim.dragStart.y;
    const len = Math.hypot(dx, dy);
    if (len < 10) return;
    const cl = Math.min(len, CONFIG.maxPullPx);
    sim.dragVec = { dx: (dx / len) * cl, dy: (dy / len) * cl };
    sim.playerAngle = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
  };

  const onPointerUp = () => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    sim.dragging = false;
    const g = getPlayerGear(saveRef.current);
    const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
    const power = Math.max(0.22, len / CONFIG.maxPullPx);
    const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
    const sp = sim.activeSpell;
    const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * g.speedMult;

    let dmg = g.dmg;
    if (sp === 'ember') { dmg *= CONFIG.spells.ember.dmgMult; sim.cdEmber = CONFIG.spells.ember.cooldown * g.cdMult; }
    else if (sp === 'frost') { dmg *= CONFIG.spells.frost.dmgMult; sim.cdFrost = CONFIG.spells.frost.cooldown * g.cdMult; }
    else if (sp === 'storm') { dmg *= CONFIG.spells.storm.dmgMult; sim.cdStorm = CONFIG.spells.storm.cooldown * g.cdMult; }
    else if (sp === 'chainsaw') { dmg *= CONFIG.spells.chainsaw.dmgMult; sim.cdChainsaw = CONFIG.spells.chainsaw.cooldown * g.cdMult; }
    else if (sp === 'hook') { dmg *= CONFIG.spells.hook.dmgMult; sim.cdHook = CONFIG.spells.hook.cooldown * g.cdMult; }
    sim.activeSpell = 'none';

    SoundEngine.click();
    sim.arrows.push({
      x: CONFIG.playerX,
      y: CONFIG.playerPlatY - 46,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      owner: 'player',
      spell: sp,
      dmg,
      life: 0,
      trail: [],
    });
  };

  const buyGear = (cat: 'bows' | 'hats' | 'robes', itemId: string, cost: number) => {
    updateSave((prev) => {
      const ownedKey = cat === 'bows' ? 'ownedBows' : cat === 'hats' ? 'ownedHats' : 'ownedRobes';
      const equipKey = cat === 'bows' ? 'bowId' : cat === 'hats' ? 'hatId' : 'robeId';
      if (prev[ownedKey].includes(itemId)) {
        SoundEngine.click();
        return { ...prev, [equipKey]: itemId };
      }
      if (prev.coins < cost) {
        SoundEngine.error();
        return prev;
      }
      SoundEngine.confettiPop();
      return {
        ...prev,
        coins: prev.coins - cost,
        [ownedKey]: [...prev[ownedKey], itemId],
        [equipKey]: itemId,
      };
    });
  };

  const nextWaveFromShop = () => {
    const sim = simRef.current;
    const g = getPlayerGear(saveRef.current);
    sim.playerMaxHp = g.maxHp;
    sim.playerHp = Math.min(g.maxHp, sim.playerHp + 20);
    sim.screen = 'playing';
    setScreen('playing');
  };

  return (
    <div
      className="editorial-card rounded-3xl p-4 sm:p-5 space-y-3 select-none"
      style={{ background: 'var(--surface)', border: '1.5px solid var(--accent-strong)' }}
    >
      {/* Top Gameplay HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>
            ❤️ {hud.hp}/{hud.maxHp}
          </span>
          <span className="px-3 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>
            Wave {hud.wave}
          </span>
          <span className="px-3 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--accent-strong)' }}>
            🪙 {save.coins}
          </span>
        </div>

        {/* Spells + Rapid-Fire + Pause */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={() => selectSpell('ember')} className="px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer" style={{ background: hud.activeSpell === 'ember' ? '#F97316' : 'var(--bg-main)', color: hud.activeSpell === 'ember' ? '#fff' : '#F97316' }}>
            <Flame className="w-3.5 h-3.5" />{hud.cdEmber > 0 ? `${hud.cdEmber.toFixed(0)}s` : 'Ember'}
          </button>
          <button onClick={() => selectSpell('frost')} className="px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer" style={{ background: hud.activeSpell === 'frost' ? '#38BDF8' : 'var(--bg-main)', color: hud.activeSpell === 'frost' ? '#fff' : '#38BDF8' }}>
            <Snowflake className="w-3.5 h-3.5" />{hud.cdFrost > 0 ? `${hud.cdFrost.toFixed(0)}s` : 'Frost'}
          </button>
          <button onClick={() => selectSpell('storm')} className="px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer" style={{ background: hud.activeSpell === 'storm' ? '#FACC15' : 'var(--bg-main)', color: hud.activeSpell === 'storm' ? '#111' : '#EAB308' }}>
            <Zap className="w-3.5 h-3.5" />{hud.cdStorm > 0 ? `${hud.cdStorm.toFixed(0)}s` : 'Storm'}
          </button>
          <button onClick={() => selectSpell('chainsaw')} className="px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer" style={{ background: hud.activeSpell === 'chainsaw' ? '#F43F5E' : 'var(--bg-main)', color: hud.activeSpell === 'chainsaw' ? '#fff' : '#F43F5E' }}>
            <Fan className="w-3.5 h-3.5" />{hud.cdChainsaw > 0 ? `${hud.cdChainsaw.toFixed(0)}s` : 'Saw'}
          </button>
          <button onClick={() => selectSpell('hook')} className="px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer" style={{ background: hud.activeSpell === 'hook' ? '#A78BFA' : 'var(--bg-main)', color: hud.activeSpell === 'hook' ? '#fff' : '#A78BFA' }}>
            <Anchor className="w-3.5 h-3.5" />{hud.cdHook > 0 ? `${hud.cdHook.toFixed(0)}s` : 'Hook'}
          </button>
          <button onClick={triggerRapidFire} className="px-2.5 py-1.5 rounded-xl cursor-pointer" style={{ background: hud.rapidActive > 0 ? '#D6B98C' : 'var(--accent-strong)', color: 'var(--bg-main)' }}>
            {hud.cdRapid > 0 ? `B: ${hud.cdRapid.toFixed(0)}s` : 'Rapid [B]'}
          </button>
          {screen === 'playing' || screen === 'paused' ? (
            <button onClick={togglePause} className="p-2 rounded-xl cursor-pointer" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }} aria-label="Pause">
              {screen === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          ) : null}
        </div>
      </div>

      {/* Boss Health Bar */}
      {hud.bossMaxHp > 0 && screen === 'playing' && (
        <div className="space-y-1">
          <div className="flex justify-between font-mono text-[10px] font-bold text-[#D6B98C]">
            <span>👑 WAVE {hud.wave} BOSS</span>
            <span>{hud.bossHp} / {hud.bossMaxHp}</span>
          </div>
          <div className="h-2.5 rounded-full bg-black/40 overflow-hidden">
            <div className="h-full bg-rose-500 transition-[width] duration-100" style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Main Responsive Landscape Canvas */}
      <div className="relative rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--accent-strong)' }}>
        <canvas
          ref={canvasRef}
          width={CONFIG.worldW}
          height={CONFIG.worldH}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="w-full h-auto block cursor-crosshair touch-none"
        />

        <AnimatePresence>
          {screen === 'title' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4 bg-black/65 text-[#F4ECE4]">
              <h3 className="font-caveat text-5xl sm:text-6xl font-bold">Twilight Mage Archer</h3>
              <p className="font-mono text-xs text-[#D6B98C] max-w-md">
                Drag backward to aim &amp; release to fire. Headshots deal 2.5× crit + slow motion! Cast Ember, Frost, Storm &amp; Rapid-Fire [B].
              </p>
              <button onClick={startNewGame} className="px-7 py-3 rounded-full font-mono text-xs font-bold cursor-pointer" style={{ background: '#D6B98C', color: '#211713' }}>
                ▶ Start Wave 1 (Best: {save.bestWave})
              </button>
            </motion.div>
          )}

          {screen === 'paused' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-[#F4ECE4]">
              <h3 className="font-caveat text-5xl font-bold">Paused</h3>
              <button onClick={togglePause} className="px-6 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer" style={{ background: '#D6B98C', color: '#211713' }}>
                Resume
              </button>
            </motion.div>
          )}

          {screen === 'gameover' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/75 text-[#F4ECE4]">
              <h3 className="font-caveat text-5xl sm:text-6xl font-bold">Game Over</h3>
              <p className="font-mono text-xs text-[#D6B98C]">
                Reached Wave {hud.wave} · Kills {hud.kills} · Best Wave {save.bestWave}
              </p>
              <button onClick={startNewGame} className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-mono text-xs font-bold cursor-pointer" style={{ background: '#D6B98C', color: '#211713' }}>
                <RotateCcw className="w-4 h-4" /> Restart
              </button>
            </motion.div>
          )}

          {screen === 'shop' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-[#1B120F]/92 p-4 sm:p-6 overflow-y-auto text-[#F4ECE4] flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-[#D6B98C]/25 pb-2">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#D6B98C]" />
                  <h3 className="font-caveat text-3xl sm:text-4xl font-bold">Wave Cleared! Armory · {save.coins}🪙</h3>
                </div>
                <button onClick={nextWaveFromShop} className="px-5 py-2 rounded-full font-mono text-xs font-bold cursor-pointer" style={{ background: '#D6B98C', color: '#211713' }}>
                  Next Wave ({hud.wave}) →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                <div className="space-y-1.5">
                  <p className="text-[#D6B98C] uppercase tracking-widest">Bows (DMG &amp; Speed)</p>
                  {CONFIG.gear.bows.map((b) => {
                    const owned = save.ownedBows.includes(b.id);
                    const eq = save.bowId === b.id;
                    return (
                      <button key={b.id} onClick={() => buyGear('bows', b.id, b.cost)} className="w-full p-2.5 rounded-xl flex justify-between cursor-pointer" style={{ background: eq ? '#D6B98C' : '#2E1E18', color: eq ? '#211713' : '#F4ECE4' }}>
                        <span>{b.name} (+{b.dmgBonus})</span>
                        <span>{eq ? 'On' : owned ? 'Equip' : `${b.cost}🪙`}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[#D6B98C] uppercase tracking-widest">Hats (Max Health)</p>
                  {CONFIG.gear.hats.map((h) => {
                    const owned = save.ownedHats.includes(h.id);
                    const eq = save.hatId === h.id;
                    return (
                      <button key={h.id} onClick={() => buyGear('hats', h.id, h.cost)} className="w-full p-2.5 rounded-xl flex justify-between cursor-pointer" style={{ background: eq ? '#D6B98C' : '#2E1E18', color: eq ? '#211713' : '#F4ECE4' }}>
                        <span>{h.name} (+{h.hpBonus})</span>
                        <span>{eq ? 'On' : owned ? 'Equip' : `${h.cost}🪙`}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[#D6B98C] uppercase tracking-widest">Robes (Cooldowns)</p>
                  {CONFIG.gear.robes.map((r) => {
                    const owned = save.ownedRobes.includes(r.id);
                    const eq = save.robeId === r.id;
                    return (
                      <button key={r.id} onClick={() => buyGear('robes', r.id, r.cost)} className="w-full p-2.5 rounded-xl flex justify-between cursor-pointer" style={{ background: eq ? '#D6B98C' : '#2E1E18', color: eq ? '#211713' : '#F4ECE4' }}>
                        <span>{r.name} (-{Math.round(r.cdReduction * 100)}%)</span>
                        <span>{eq ? 'On' : owned ? 'Equip' : `${r.cost}🪙`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
