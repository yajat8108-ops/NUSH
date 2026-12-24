'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Shield, Heart, Zap, Wind, ShoppingBag, RotateCcw, Users, Bot, X } from 'lucide-react';
import { SoundEngine } from '@/lib/audio';

type GameMode = 'ai' | '2p';
type ArrowId = 'standard' | 'heavy' | 'fire' | 'poison' | 'frost' | 'thunder';

interface ArrowDef {
  id: ArrowId;
  name: string;
  emoji: string;
  cost: number; // 0 = basic free
  stamina: number;
  dmgMult: number;
  speedMult: number;
  windFactor: number;
  color: string;
  trailColor: string;
  desc: string;
}

const ARROWS: ArrowDef[] = [
  {
    id: 'standard',
    name: 'Standard',
    emoji: '🏹',
    cost: 0,
    stamina: 20,
    dmgMult: 1.0,
    speedMult: 1.0,
    windFactor: 1.0,
    color: '#D6B98C',
    trailColor: 'rgba(214,185,140,0.45)',
    desc: 'Balanced classic arrow. Reliable arc.',
  },
  {
    id: 'heavy',
    name: 'Heavy Steel',
    emoji: '🗡️',
    cost: 0,
    stamina: 26,
    dmgMult: 1.25,
    speedMult: 0.92,
    windFactor: 0.45,
    color: '#94A3B8',
    trailColor: 'rgba(148,163,184,0.45)',
    desc: 'Resists wind & hits harder.',
  },
  {
    id: 'fire',
    name: 'Fire',
    emoji: '🔥',
    cost: 120,
    stamina: 30,
    dmgMult: 1.25,
    speedMult: 1.02,
    windFactor: 0.9,
    color: '#F97316',
    trailColor: 'rgba(249,115,22,0.55)',
    desc: 'Ignites enemy for 3 burn ticks.',
  },
  {
    id: 'poison',
    name: 'Poison',
    emoji: '☠️',
    cost: 160,
    stamina: 28,
    dmgMult: 0.85,
    speedMult: 0.98,
    windFactor: 1.05,
    color: '#22C55E',
    trailColor: 'rgba(34,197,94,0.55)',
    desc: '5 venom ticks + slows enemy draw.',
  },
  {
    id: 'frost',
    name: 'Frost',
    emoji: '❄️',
    cost: 220,
    stamina: 28,
    dmgMult: 1.0,
    speedMult: 1.0,
    windFactor: 0.85,
    color: '#38BDF8',
    trailColor: 'rgba(56,189,248,0.55)',
    desc: 'Chills target — heavy slow for 4s.',
  },
  {
    id: 'thunder',
    name: 'Thunder',
    emoji: '⚡',
    cost: 320,
    stamina: 34,
    dmgMult: 1.65,
    speedMult: 1.22,
    windFactor: 0.25,
    color: '#FACC15',
    trailColor: 'rgba(250,204,21,0.65)',
    desc: 'Fastest velocity, huge burst damage.',
  },
];

const ARROW_MAP: Record<ArrowId, ArrowDef> = ARROWS.reduce((acc, a) => {
  acc[a.id] = a;
  return acc;
}, {} as Record<ArrowId, ArrowDef>);

interface SaveState {
  points: number;
  bestWave: number;
  unlockedArrows: ArrowId[];
  loadout: [ArrowId, ArrowId];
  upgrades: {
    damage: number;
    armor: number;
    health: number;
    stamina: number;
  };
}

const DEFAULT_SAVE: SaveState = {
  points: 0,
  bestWave: 1,
  unlockedArrows: ['standard', 'heavy'],
  loadout: ['standard', 'heavy'],
  upgrades: {
    damage: 1,
    armor: 1,
    health: 1,
    stamina: 1,
  },
};

const STORAGE_KEY = 'nush_stickman_archer_v1';

const CANVAS_W = 960;
const CANVAS_H = 520;
const GRAVITY = 560;
const MIN_SPEED = 410;
const MAX_SPEED = 980;
const MAX_PULL_PX = 160;

interface Fighter {
  id: string;
  label: string;
  x: number;
  y: number; // feet y
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  armorPct: number;
  baseDmg: number;
  burnTicks: number;
  burnTimer: number;
  poisonTicks: number;
  poisonTimer: number;
  slowTimer: number;
  drawAngle: number;
  aiShootCooldown: number;
  isDrawing: boolean;
  hitFlash: number;
  isPlayer: boolean;
  color: string;
}

interface ActiveArrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: ArrowId;
  owner: string;
  baseDmg: number;
  life: number;
  trail: { x: number; y: number }[];
}

interface Pickup {
  id: number;
  kind: 'fruit' | 'maggi';
  x: number;
  y: number;
  vy: number;
  landedY: number;
  bobOffset: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

function getUpgradeCost(level: number, base: number) {
  return Math.round(base * Math.pow(1.55, level - 1));
}

export default function StickmanArcherGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [save, setSave] = useState<SaveState>(DEFAULT_SAVE);
  const [hydrated, setHydrated] = useState(false);

  const [mode, setMode] = useState<GameMode>('ai');
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [wave, setWave] = useState(1);
  const [kills, setKills] = useState(0);
  const [wind, setWind] = useState(0); // -140 to +140
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [turnOwner, setTurnOwner] = useState<'p1' | 'p2'>('p1');
  const [winnerLabel, setWinnerLabel] = useState<string | null>(null);

  // Read-only HUD snapshots updated throttled from game loop
  const [hud, setHud] = useState({
    p1Hp: 100,
    p1MaxHp: 100,
    p1Stam: 100,
    p1MaxStam: 100,
    p2Hp: 100,
    p2MaxHp: 100,
    p2Stam: 100,
    p2MaxStam: 100,
  });

  // Load saved progress from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setSave({
          ...DEFAULT_SAVE,
          ...parsed,
          upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades || {}) },
        });
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {}
  }, [save, hydrated]);

  // Mutable simulation refs (zero React re-renders per frame)
  const simRef = useRef<{
    running: boolean;
    mode: GameMode;
    wave: number;
    kills: number;
    wind: number;
    fighters: Fighter[];
    arrows: ActiveArrow[];
    pickups: Pickup[];
    texts: FloatingText[];
    particles: Particle[];
    dragging: boolean;
    dragStart: { x: number; y: number };
    dragVec: { dx: number; dy: number };
    pickupTimer: number;
    pickupId: number;
    turnOwner: 'p1' | 'p2';
    waitingTurnSwap: boolean;
    shake: number;
    themeDark: boolean;
    lastHudPush: number;
  }>({
    running: false,
    mode: 'ai',
    wave: 1,
    kills: 0,
    wind: 0,
    fighters: [],
    arrows: [],
    pickups: [],
    texts: [],
    particles: [],
    dragging: false,
    dragStart: { x: 0, y: 0 },
    dragVec: { dx: -90, dy: 45 },
    pickupTimer: 7,
    pickupId: 1,
    turnOwner: 'p1',
    waitingTurnSwap: false,
    shake: 0,
    themeDark: true,
    lastHudPush: 0,
  });

  const saveRef = useRef(save);
  saveRef.current = save;
  const activeSlotRef = useRef(activeSlot);
  activeSlotRef.current = activeSlot;

  const addPoints = useCallback((delta: number) => {
    setSave((prev) => ({ ...prev, points: prev.points + delta }));
  }, []);

  const getPlayerStats = useCallback((s: SaveState) => {
    const maxHp = 100 + (s.upgrades.health - 1) * 25;
    const baseDmg = 22 + (s.upgrades.damage - 1) * 7;
    const armorPct = Math.min(0.62, (s.upgrades.armor - 1) * 0.08);
    const maxStamina = 100 + (s.upgrades.stamina - 1) * 14;
    const stamRegen = 18 + (s.upgrades.stamina - 1) * 5;
    return { maxHp, baseDmg, armorPct, maxStamina, stamRegen };
  }, []);

  const spawnAIEnemy = useCallback((w: number, idx: number): Fighter => {
    const randX = 560 + Math.random() * 320;
    const onLedge = w >= 2 && Math.random() < 0.45;
    const randY = onLedge ? 290 + Math.random() * 110 : 458;
    const hp = Math.round(62 + (w - 1) * 18 + idx * 10);
    const armorPct = Math.min(0.45, (w - 1) * 0.045);
    const baseDmg = Math.round(13 + (w - 1) * 3.2);
    return {
      id: `ai-${Date.now()}-${idx}`,
      label: w >= 5 && idx === 0 ? `Elite Lv.${w}` : `Rival Lv.${w}`,
      x: randX,
      y: randY,
      facing: -1,
      hp,
      maxHp: hp,
      stamina: 100,
      maxStamina: 100,
      armorPct,
      baseDmg,
      burnTicks: 0,
      burnTimer: 0,
      poisonTicks: 0,
      poisonTimer: 0,
      slowTimer: 0,
      drawAngle: -Math.PI + 0.45,
      aiShootCooldown: 1.8 + Math.random() * 1.4,
      isDrawing: false,
      hitFlash: 0,
      isPlayer: false,
      color: '#C77D91',
    };
  }, []);

  const startWave = useCallback((w: number) => {
    const sim = simRef.current;
    sim.wave = w;
    setWave(w);

    const newWind = w >= 2 ? Math.round((Math.random() - 0.5) * Math.min(130, 40 + w * 14)) : 0;
    sim.wind = newWind;
    setWind(newWind);

    const enemyCount = w >= 4 && w % 2 === 0 ? 2 : 1;
    const enemies = Array.from({ length: enemyCount }).map((_, i) => spawnAIEnemy(w, i));
    const p1 = sim.fighters.find((f) => f.id === 'p1');
    sim.fighters = p1 ? [p1, ...enemies] : enemies;

    setSave((prev) => ({
      ...prev,
      bestWave: Math.max(prev.bestWave, w),
    }));
  }, [spawnAIEnemy]);

  const startMatch = useCallback((chosenMode: GameMode) => {
    SoundEngine.pop();
    const s = saveRef.current;
    const stats = getPlayerStats(s);
    const sim = simRef.current;

    sim.mode = chosenMode;
    sim.running = true;
    sim.wave = 1;
    sim.kills = 0;
    sim.arrows = [];
    sim.pickups = [];
    sim.texts = [];
    sim.particles = [];
    sim.dragging = false;
    sim.turnOwner = 'p1';
    sim.waitingTurnSwap = false;
    sim.pickupTimer = 6.5;

    setMode(chosenMode);
    setStarted(true);
    setGameOver(false);
    setWinnerLabel(null);
    setWave(1);
    setKills(0);
    setTurnOwner('p1');
    setShopOpen(false);

    const p1: Fighter = {
      id: 'p1',
      label: chosenMode === '2p' ? 'Yajat (P1)' : 'Yajat',
      x: 130,
      y: 458,
      facing: 1,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      stamina: stats.maxStamina,
      maxStamina: stats.maxStamina,
      armorPct: stats.armorPct,
      baseDmg: stats.baseDmg,
      burnTicks: 0,
      burnTimer: 0,
      poisonTicks: 0,
      poisonTimer: 0,
      slowTimer: 0,
      drawAngle: -0.45,
      aiShootCooldown: 99,
      isDrawing: false,
      hitFlash: 0,
      isPlayer: true,
      color: '#D6B98C',
    };

    if (chosenMode === 'ai') {
      sim.wind = 0;
      setWind(0);
      sim.fighters = [p1, spawnAIEnemy(1, 0)];
    } else {
      const wVal = Math.round((Math.random() - 0.5) * 110);
      sim.wind = wVal;
      setWind(wVal);
      const p2: Fighter = {
        id: 'p2',
        label: 'Nush (P2)',
        x: 820,
        y: 458,
        facing: -1,
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        stamina: stats.maxStamina,
        maxStamina: stats.maxStamina,
        armorPct: stats.armorPct,
        baseDmg: stats.baseDmg,
        burnTicks: 0,
        burnTimer: 0,
        poisonTicks: 0,
        poisonTimer: 0,
        slowTimer: 0,
        drawAngle: -Math.PI + 0.45,
        aiShootCooldown: 99,
        isDrawing: false,
        hitFlash: 0,
        isPlayer: true,
        color: '#C77D91',
      };
      sim.fighters = [p1, p2];
    }
  }, [getPlayerStats, spawnAIEnemy]);

  // Keyboard 1 / 2 to swap equipped arrows mid-fight
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') {
        SoundEngine.click();
        setActiveSlot(0);
      } else if (e.key === '2') {
        SoundEngine.click();
        setActiveSlot(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateTheme = () => {
      simRef.current.themeDark = document.documentElement.getAttribute('data-theme') === 'dark';
    };
    updateTheme();
    const mo = new MutationObserver(updateTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let rafId = 0;
    let last = performance.now();

    const spawnText = (x: number, y: number, text: string, color: string) => {
      simRef.current.texts.push({ x, y, text, color, life: 0, maxLife: 1.05 });
    };

    const spawnBurst = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 160;
        simRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          color,
          life: 0.45 + Math.random() * 0.3,
          size: 2.5 + Math.random() * 3,
        });
      }
    };

    const applyDamage = (target: Fighter, rawDmg: number, isHead: boolean, arrowType: ArrowId) => {
      const reduced = Math.max(4, Math.round(rawDmg * (1 - target.armorPct)));
      target.hp = Math.max(0, target.hp - reduced);
      target.hitFlash = 0.22;
      simRef.current.shake = isHead ? 9 : 4.5;

      spawnText(
        target.x,
        target.y - 78,
        isHead ? `HEADSHOT -${reduced}` : `-${reduced}`,
        isHead ? '#FACC15' : '#F87171'
      );
      spawnBurst(target.x, target.y - (isHead ? 58 : 38), ARROW_MAP[arrowType].color, isHead ? 18 : 10);

      if (arrowType === 'fire') {
        target.burnTicks = 3;
        target.burnTimer = 0.9;
      } else if (arrowType === 'poison') {
        target.poisonTicks = 5;
        target.poisonTimer = 0.85;
        target.slowTimer = Math.max(target.slowTimer, 4.0);
      } else if (arrowType === 'frost') {
        target.slowTimer = Math.max(target.slowTimer, 4.2);
      }

      if (simRef.current.mode === 'ai' && !target.isPlayer) {
        addPoints(isHead ? 40 : 15);
        if (target.hp <= 0) {
          SoundEngine.confettiPop();
          simRef.current.kills += 1;
          setKills(simRef.current.kills);
          addPoints(60 + simRef.current.wave * 15);
          spawnText(target.x, target.y - 98, `+${60 + simRef.current.wave * 15} pts`, '#D6B98C');
        } else {
          SoundEngine.pop();
        }
      } else {
        SoundEngine.pop();
      }
    };

    const drawStickman = (f: Fighter, isDark: boolean) => {
      const stroke = f.hitFlash > 0 ? '#FFFFFF' : f.isPlayer ? (isDark ? f.color : '#4A2430') : (isDark ? '#E193A8' : '#A65F73');
      ctx.save();
      ctx.translate(f.x, f.y);

      // Platform ledge under feet if elevated
      if (f.y < 450) {
        ctx.fillStyle = isDark ? '#493027' : '#C77D91';
        ctx.fillRect(-38, 0, 76, 12);
        ctx.fillStyle = isDark ? '#D6B98C' : '#F4D5DC';
        ctx.fillRect(-38, 0, 76, 3);
      }

      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Legs
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-10, 0);
      ctx.moveTo(0, -24);
      ctx.lineTo(10, 0);
      ctx.stroke();

      // Torso
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, -52);
      ctx.stroke();

      // Subtle Armour glow vest if upgraded or elite
      if (f.armorPct >= 0.08) {
        ctx.strokeStyle = f.isPlayer ? '#D6B98C' : '#C77D91';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(0, -49);
        ctx.stroke();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 4;
      }

      // Head
      ctx.beginPath();
      ctx.arc(0, -64, 10, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#211713' : '#FFF5F5';
      ctx.fill();
      ctx.stroke();

      // Slow / Poison / Burn status aura
      if (f.burnTicks > 0) {
        ctx.fillStyle = 'rgba(249,115,22,0.55)';
        ctx.beginPath();
        ctx.arc(0, -44, 16, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.poisonTicks > 0) {
        ctx.fillStyle = 'rgba(34,197,94,0.45)';
        ctx.beginPath();
        ctx.arc(0, -44, 16, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.slowTimer > 0) {
        ctx.fillStyle = 'rgba(56,189,248,0.42)';
        ctx.beginPath();
        ctx.arc(0, -44, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bow arm rotated toward drawAngle
      ctx.save();
      ctx.translate(0, -46);
      ctx.rotate(f.drawAngle);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();

      // Curved bow limbs
      ctx.strokeStyle = f.isPlayer ? '#D6B98C' : '#C77D91';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(14, 0, 17, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      // Bowstring
      ctx.strokeStyle = isDark ? '#F4ECE4' : '#4A2430';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(18, -16);
      ctx.lineTo(f.isDrawing ? 6 : 18, 0);
      ctx.lineTo(18, 16);
      ctx.stroke();
      ctx.restore();

      // Overhead compact HP Bar
      const bw = 46;
      const bh = 6;
      const pct = Math.max(0, f.hp / f.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-bw / 2, -88, bw, bh);
      ctx.fillStyle = pct > 0.5 ? '#22C55E' : pct > 0.25 ? '#F59E0B' : '#EF4444';
      ctx.fillRect(-bw / 2, -88, bw * pct, bh);

      // Tiny label
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = isDark ? '#F4ECE4' : '#3E1A26';
      ctx.fillText(f.label, 0, -94);

      ctx.restore();
    };

    const drawLoop = (now: number) => {
      rafId = requestAnimationFrame(drawLoop);
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;

      const sim = simRef.current;
      const isDark = sim.themeDark;

      // Update simulation when running
      if (sim.running) {
        const stats = getPlayerStats(saveRef.current);

        // Stamina regeneration + status DoT ticks
        sim.fighters.forEach((f) => {
          if (f.hp <= 0) return;
          if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
          if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);

          const isActiveShooter =
            sim.mode === 'ai'
              ? f.id === 'p1'
              : f.id === sim.turnOwner;
          if (!sim.dragging || !isActiveShooter) {
            const regenRate = f.isPlayer ? stats.stamRegen : 16;
            const slowMult = f.slowTimer > 0 ? 0.55 : 1;
            f.stamina = Math.min(f.maxStamina, f.stamina + regenRate * slowMult * dt);
          }

          if (f.burnTicks > 0) {
            f.burnTimer -= dt;
            if (f.burnTimer <= 0) {
              f.burnTicks -= 1;
              f.burnTimer = 0.9;
              const d = 5 + saveRef.current.upgrades.damage * 2;
              f.hp = Math.max(0, f.hp - d);
              spawnText(f.x, f.y - 72, `-${d} 🔥`, '#F97316');
              if (f.hp <= 0 && sim.mode === 'ai' && !f.isPlayer) {
                sim.kills += 1;
                setKills(sim.kills);
                addPoints(60 + sim.wave * 15);
              }
            }
          }

          if (f.poisonTicks > 0) {
            f.poisonTimer -= dt;
            if (f.poisonTimer <= 0) {
              f.poisonTicks -= 1;
              f.poisonTimer = 0.85;
              const d = 4 + saveRef.current.upgrades.damage * 1.5;
              f.hp = Math.max(0, f.hp - Math.round(d));
              spawnText(f.x, f.y - 68, `-${Math.round(d)} ☠️`, '#22C55E');
              if (f.hp <= 0 && sim.mode === 'ai' && !f.isPlayer) {
                sim.kills += 1;
                setKills(sim.kills);
                addPoints(60 + sim.wave * 15);
              }
            }
          }
        });

        // AI Enemy shooting logic
        if (sim.mode === 'ai') {
          const p1 = sim.fighters.find((f) => f.id === 'p1');
          if (p1 && p1.hp > 0) {
            sim.fighters.forEach((f) => {
              if (f.isPlayer || f.hp <= 0) return;
              const slowMult = f.slowTimer > 0 ? 1.55 : 1;
              f.aiShootCooldown -= dt;
              f.isDrawing = f.aiShootCooldown < 0.7;

              // Calculate approximate ballistic angle to hit player
              const dx = p1.x - f.x;
              const dy = (p1.y - 44) - (f.y - 44);
              const flightT = Math.max(0.75, Math.min(1.55, Math.abs(dx) / 520));
              const inaccuracy = Math.max(14, 72 - sim.wave * 6);
              const aimVx = (dx - 0.5 * sim.wind * flightT * flightT) / flightT + (Math.random() - 0.5) * inaccuracy;
              const aimVy = (dy - 0.5 * GRAVITY * flightT * flightT) / flightT + (Math.random() - 0.5) * inaccuracy;
              f.drawAngle = Math.atan2(aimVy, aimVx);

              if (f.aiShootCooldown <= 0) {
                f.aiShootCooldown = Math.max(1.4, (3.2 - sim.wave * 0.14)) * slowMult + Math.random() * 0.8;
                f.isDrawing = false;
                const aiType: ArrowId = sim.wave >= 4 && Math.random() < 0.35 ? 'fire' : 'standard';
                sim.arrows.push({
                  x: f.x,
                  y: f.y - 46,
                  vx: aimVx,
                  vy: aimVy,
                  type: aiType,
                  owner: f.id,
                  baseDmg: f.baseDmg,
                  life: 0,
                  trail: [],
                });
              }
            });
          }
        }

        // Spawn healing Apple or rare 2 AM Cheese Maggi!
        sim.pickupTimer -= dt;
        if (sim.pickupTimer <= 0 && sim.pickups.length < 2) {
          sim.pickupTimer = 9 + Math.random() * 6;
          const isMaggi = Math.random() < 0.28; // rare Maggi refill!
          sim.pickups.push({
            id: sim.pickupId++,
            kind: isMaggi ? 'maggi' : 'fruit',
            x: 280 + Math.random() * 400,
            y: 30,
            vy: 38,
            landedY: 165 + Math.random() * 210,
            bobOffset: Math.random() * Math.PI * 2,
          });
        }

        // Move pickups gently down
        sim.pickups.forEach((pk) => {
          if (pk.y < pk.landedY) pk.y = Math.min(pk.landedY, pk.y + pk.vy * dt);
        });

        // Update flying arrows with gravity + wind
        for (let i = sim.arrows.length - 1; i >= 0; i--) {
          const a = sim.arrows[i];
          const def = ARROW_MAP[a.type];
          a.life += dt;
          a.vx += sim.wind * def.windFactor * dt;
          a.vy += GRAVITY * dt;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.trail.push({ x: a.x, y: a.y });
          if (a.trail.length > 10) a.trail.shift();

          let hit = false;

          // Check pickup collision (shoot apple or rare 2 AM Cheese Maggi!)
          for (let j = sim.pickups.length - 1; j >= 0; j--) {
            const pk = sim.pickups[j];
            if (Math.hypot(a.x - pk.x, a.y - pk.y) < 28) {
              const shooter = sim.fighters.find((f) => f.id === a.owner);
              if (shooter) {
                if (pk.kind === 'maggi') {
                  shooter.hp = Math.min(shooter.maxHp, shooter.hp + 55);
                  shooter.stamina = shooter.maxStamina;
                  spawnText(pk.x, pk.y - 16, '+55 HP & MAX STAMINA 🍜', '#FACC15');
                  SoundEngine.confettiPop();
                } else {
                  shooter.hp = Math.min(shooter.maxHp, shooter.hp + 30);
                  spawnText(pk.x, pk.y - 16, '+30 HP 🍎', '#22C55E');
                  SoundEngine.chime();
                }
                if (shooter.id === 'p1' && sim.mode === 'ai') addPoints(10);
                spawnBurst(pk.x, pk.y, pk.kind === 'maggi' ? '#FACC15' : '#22C55E', 14);
              }
              sim.pickups.splice(j, 1);
              hit = true;
              break;
            }
          }

          // Check fighter collisions
          if (!hit) {
            for (const f of sim.fighters) {
              if (f.id === a.owner || f.hp <= 0) continue;
              const headDist = Math.hypot(a.x - f.x, a.y - (f.y - 64));
              const bodyHit = Math.abs(a.x - f.x) < 18 && a.y >= f.y - 54 && a.y <= f.y - 4;
              if (headDist < 15) {
                applyDamage(f, a.baseDmg * def.dmgMult * 2.0, true, a.type);
                hit = true;
                break;
              } else if (bodyHit) {
                applyDamage(f, a.baseDmg * def.dmgMult, false, a.type);
                hit = true;
                break;
              }
            }
          }

          if (hit || a.x < -60 || a.x > CANVAS_W + 60 || a.y > 470 || a.life > 5.5) {
            sim.arrows.splice(i, 1);
            // In 2P mode, advance turn after arrow resolves
            if (sim.mode === '2p' && sim.arrows.length === 0 && sim.waitingTurnSwap) {
              sim.waitingTurnSwap = false;
              const nextOwner = sim.turnOwner === 'p1' ? 'p2' : 'p1';
              sim.turnOwner = nextOwner;
              setTurnOwner(nextOwner);
              const nw = Math.round((Math.random() - 0.5) * 120);
              sim.wind = nw;
              setWind(nw);
            }
          }
        }

        // Remove dead AI fighters & check wave clear / victory
        const p1 = sim.fighters.find((f) => f.id === 'p1');
        if (sim.mode === 'ai') {
          sim.fighters = sim.fighters.filter((f) => f.isPlayer || f.hp > 0);
          const enemiesLeft = sim.fighters.filter((f) => !f.isPlayer).length;
          if (p1 && p1.hp <= 0) {
            sim.running = false;
            setGameOver(true);
            setWinnerLabel(`Fallen on Wave ${sim.wave}`);
          } else if (p1 && enemiesLeft === 0) {
            // Heal a tiny bit between waves
            p1.hp = Math.min(p1.maxHp, p1.hp + 15);
            p1.stamina = p1.maxStamina;
            startWave(sim.wave + 1);
            spawnText(CANVAS_W / 2, 160, `WAVE ${sim.wave}`, '#D6B98C');
          }
        } else {
          const p2 = sim.fighters.find((f) => f.id === 'p2');
          if (p1 && p1.hp <= 0) {
            sim.running = false;
            setGameOver(true);
            setWinnerLabel('Nush (P2) Wins! 👑');
          } else if (p2 && p2.hp <= 0) {
            sim.running = false;
            setGameOver(true);
            setWinnerLabel('Yajat (P1) Wins! 👑');
          }
        }

        // Push throttled HUD snapshot (~10fps)
        if (now - sim.lastHudPush > 95) {
          sim.lastHudPush = now;
          const p1f = sim.fighters.find((f) => f.id === 'p1');
          const p2f = sim.fighters.find((f) => !f.isPlayer || f.id === 'p2');
          setHud({
            p1Hp: p1f ? Math.round(p1f.hp) : 0,
            p1MaxHp: p1f ? p1f.maxHp : 100,
            p1Stam: p1f ? Math.round(p1f.stamina) : 0,
            p1MaxStam: p1f ? p1f.maxStamina : 100,
            p2Hp: p2f ? Math.round(p2f.hp) : 0,
            p2MaxHp: p2f ? p2f.maxHp : 100,
            p2Stam: p2f ? Math.round(p2f.stamina) : 0,
            p2MaxStam: p2f ? p2f.maxStamina : 100,
          });
        }
      }

      // Particles & floating texts
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life -= dt;
        pt.vy += 320 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }
      for (let i = sim.texts.length - 1; i >= 0; i--) {
        const tx = sim.texts[i];
        tx.life += dt;
        tx.y -= 28 * dt;
        if (tx.life >= tx.maxLife) sim.texts.splice(i, 1);
      }

      // ── Render Scene ──────────────────────────────────────────────────────
      ctx.save();
      if (sim.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
        sim.shake *= 0.85;
      }

      // Background matching Midnight Romance / Blush Romance
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      if (isDark) {
        bgGrad.addColorStop(0, '#1B120F');
        bgGrad.addColorStop(0.6, '#2E1E18');
        bgGrad.addColorStop(1, '#493027');
      } else {
        bgGrad.addColorStop(0, '#FFF5F5');
        bgGrad.addColorStop(0.6, '#F4D5DC');
        bgGrad.addColorStop(1, '#E8BAC6');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle atmospheric glow orb
      const orb = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.38, 30, CANVAS_W * 0.5, CANVAS_H * 0.38, 340);
      orb.addColorStop(0, isDark ? 'rgba(214,185,140,0.14)' : 'rgba(199,125,145,0.22)');
      orb.addColorStop(1, 'transparent');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Ground
      ctx.fillStyle = isDark ? '#211713' : '#C77D91';
      ctx.fillRect(0, 458, CANVAS_W, CANVAS_H - 458);
      ctx.fillStyle = isDark ? '#D6B98C' : '#FFF5F5';
      ctx.fillRect(0, 458, CANVAS_W, 3);

      // Draw pickups (Apple / Rare 2 AM Cheese Maggi)
      const tSec = now / 1000;
      sim.pickups.forEach((pk) => {
        const by = pk.y + Math.sin(tSec * 2.8 + pk.bobOffset) * 5;
        ctx.save();
        ctx.beginPath();
        ctx.arc(pk.x, by, 22, 0, Math.PI * 2);
        ctx.fillStyle = pk.kind === 'maggi' ? 'rgba(250,204,21,0.22)' : 'rgba(34,197,94,0.22)';
        ctx.fill();
        ctx.strokeStyle = pk.kind === 'maggi' ? '#FACC15' : '#22C55E';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '24px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pk.kind === 'maggi' ? '🍜' : '🍎', pk.x, by + 1);
        ctx.restore();
      });

      // Draw Fighters
      sim.fighters.forEach((f) => {
        if (f.hp > 0) drawStickman(f, isDark);
      });

      // Parabolic trajectory preview while pulling bowstring
      if (sim.running && sim.dragging) {
        const shooterId = sim.mode === 'ai' ? 'p1' : sim.turnOwner;
        const shooter = sim.fighters.find((f) => f.id === shooterId);
        if (shooter) {
          const arrowId = saveRef.current.loadout[activeSlotRef.current];
          const arrowDef = ARROW_MAP[arrowId];
          const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), MAX_PULL_PX);
          const power = Math.max(0.2, len / MAX_PULL_PX);
          const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
          const spd = (MIN_SPEED + power * (MAX_SPEED - MIN_SPEED)) * arrowDef.speedMult;
          const pvx = Math.cos(ang) * spd;
          const pvy = Math.sin(ang) * spd;

          for (let i = 1; i <= 11; i++) {
            const pt = i * 0.085;
            const px = shooter.x + pvx * pt + 0.5 * sim.wind * arrowDef.windFactor * pt * pt;
            const py = shooter.y - 46 + pvy * pt + 0.5 * GRAVITY * pt * pt;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(2, 4.4 - i * 0.2), 0, Math.PI * 2);
            ctx.fillStyle = arrowDef.color;
            ctx.globalAlpha = Math.max(0.15, 0.9 - i * 0.065);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Draw active arrows + trails
      sim.arrows.forEach((a) => {
        const def = ARROW_MAP[a.type];
        if (a.trail.length > 1) {
          ctx.strokeStyle = def.trailColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          a.trail.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        }
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));
        ctx.strokeStyle = isDark ? '#F4ECE4' : '#3E1A26';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(10, -5);
        ctx.lineTo(10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Draw particles
      sim.particles.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / 0.6);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Floating damage / reward text
      sim.texts.forEach((tx) => {
        ctx.globalAlpha = Math.max(0, 1 - tx.life / tx.maxLife);
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      });
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => {
      cancelAnimationFrame(rafId);
      mo.disconnect();
    };
  }, [addPoints, getPlayerStats, startWave]);

  // Pointer helpers mapped cleanly into canvas logical coords
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim.running || shopOpen) return;
    if (sim.mode === '2p' && sim.waitingTurnSwap) return;

    const shooterId = sim.mode === 'ai' ? 'p1' : sim.turnOwner;
    const shooter = sim.fighters.find((f) => f.id === shooterId);
    const arrowDef = ARROW_MAP[save.loadout[activeSlot]];
    if (!shooter || shooter.stamina < arrowDef.stamina) {
      SoundEngine.error();
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    sim.dragging = true;
    sim.dragStart = pt;
    shooter.isDrawing = true;
    sim.dragVec = shooter.facing === 1 ? { dx: -75, dy: 45 } : { dx: 75, dy: 45 };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    const pt = getCanvasPoint(e);
    const dx = pt.x - sim.dragStart.x;
    const dy = pt.y - sim.dragStart.y;
    const len = Math.hypot(dx, dy);
    if (len < 8) return;
    const clamped = Math.min(len, MAX_PULL_PX);
    sim.dragVec = { dx: (dx / len) * clamped, dy: (dy / len) * clamped };
    const shooterId = sim.mode === 'ai' ? 'p1' : sim.turnOwner;
    const shooter = sim.fighters.find((f) => f.id === shooterId);
    if (shooter) shooter.drawAngle = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
  };

  const handlePointerUp = () => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    sim.dragging = false;

    const shooterId = sim.mode === 'ai' ? 'p1' : sim.turnOwner;
    const shooter = sim.fighters.find((f) => f.id === shooterId);
    if (!shooter) return;
    shooter.isDrawing = false;

    const arrowId = save.loadout[activeSlot];
    const arrowDef = ARROW_MAP[arrowId];
    if (shooter.stamina < arrowDef.stamina) {
      SoundEngine.error();
      return;
    }
    shooter.stamina -= arrowDef.stamina;

    const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), MAX_PULL_PX);
    const power = Math.max(0.2, len / MAX_PULL_PX);
    const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
    const spd = (MIN_SPEED + power * (MAX_SPEED - MIN_SPEED)) * arrowDef.speedMult;

    SoundEngine.click();
    sim.arrows.push({
      x: shooter.x,
      y: shooter.y - 46,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      type: arrowId,
      owner: shooter.id,
      baseDmg: shooter.baseDmg,
      life: 0,
      trail: [],
    });

    if (sim.mode === '2p') {
      sim.waitingTurnSwap = true;
    }
  };

  // Shop actions
  const buyUpgrade = (key: keyof SaveState['upgrades'], baseCost: number) => {
    const lvl = save.upgrades[key];
    if (lvl >= 8) return;
    const cost = getUpgradeCost(lvl, baseCost);
    if (save.points < cost) {
      SoundEngine.error();
      return;
    }
    SoundEngine.chime();
    setSave((prev) => ({
      ...prev,
      points: prev.points - cost,
      upgrades: { ...prev.upgrades, [key]: prev.upgrades[key] + 1 },
    }));
  };

  const unlockOrEquipArrow = (arrow: ArrowDef) => {
    const unlocked = save.unlockedArrows.includes(arrow.id);
    if (!unlocked) {
      if (save.points < arrow.cost) {
        SoundEngine.error();
        return;
      }
      SoundEngine.confettiPop();
      setSave((prev) => ({
        ...prev,
        points: prev.points - arrow.cost,
        unlockedArrows: [...prev.unlockedArrows, arrow.id],
      }));
      return;
    }
    SoundEngine.click();
    setSave((prev) => {
      if (prev.loadout.includes(arrow.id)) return prev;
      const next: [ArrowId, ArrowId] = [...prev.loadout] as [ArrowId, ArrowId];
      next[activeSlot] = arrow.id;
      return { ...prev, loadout: next };
    });
  };

  return (
    <div
      className="editorial-card rounded-3xl p-4 sm:p-6 space-y-4 select-none"
      style={{ background: 'var(--surface)', border: '1.5px solid var(--accent-strong)' }}
    >
      {/* Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="px-3 py-1 rounded-full font-mono text-xs font-bold"
            style={{ background: 'var(--bg-main)', color: 'var(--accent-strong)', border: '1px solid var(--border-subtle)' }}
          >
            💰 {save.points} pts
          </span>
          <span
            className="px-3 py-1 rounded-full font-mono text-xs font-bold"
            style={{ background: 'var(--bg-main)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
          >
            {mode === 'ai' ? `Wave ${wave} · Kills ${kills}` : `Turn: ${turnOwner === 'p1' ? 'Yajat (P1)' : 'Nush (P2)'}`}
          </span>
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-xs font-bold"
            style={{ background: 'var(--bg-main)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
          >
            <Wind className="w-3.5 h-3.5" style={{ color: 'var(--accent-strong)' }} />
            <span>{wind === 0 ? 'Calm' : `${wind > 0 ? '→' : '←'} ${Math.abs(wind)}`}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShopOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-xs font-bold cursor-pointer"
            style={{ background: 'var(--accent-strong)', color: 'var(--bg-main)' }}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Armory &amp; Arrows</span>
          </button>
          <button
            onClick={() => startMatch(mode === 'ai' ? '2p' : 'ai')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-xs font-bold cursor-pointer"
            style={{ background: 'var(--bg-main)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
          >
            {mode === 'ai' ? <Users className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            <span>{mode === 'ai' ? '2P Duel' : 'AI Endless'}</span>
          </button>
          {started && (
            <button
              onClick={() => startMatch(mode)}
              className="p-2 rounded-full cursor-pointer"
              style={{ background: 'var(--bg-main)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              aria-label="Restart match"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Health & Stamina Bars + 2-Slot Arrow Loadout */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        {/* P1 Health + Stamina */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono font-bold" style={{ color: 'var(--text-main)' }}>
            <span>Yajat HP {hud.p1Hp}/{hud.p1MaxHp}</span>
            <span>Stamina {hud.p1Stam}</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden bg-black/25">
            <div className="h-full bg-emerald-500 transition-[width] duration-100" style={{ width: `${(hud.p1Hp / Math.max(1, hud.p1MaxHp)) * 100}%` }} />
          </div>
          <div className="h-1.5 rounded-full overflow-hidden bg-black/20">
            <div className="h-full transition-[width] duration-75" style={{ width: `${(hud.p1Stam / Math.max(1, hud.p1MaxStam)) * 100}%`, background: 'var(--accent-strong)' }} />
          </div>
        </div>

        {/* 2-Slot Equipped Arrow Switcher */}
        <div className="flex items-center justify-center gap-2">
          {([0, 1] as const).map((slot) => {
            const def = ARROW_MAP[save.loadout[slot]];
            const active = activeSlot === slot;
            return (
              <button
                key={slot}
                onClick={() => { SoundEngine.click(); setActiveSlot(slot); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-xs font-bold cursor-pointer"
                style={{
                  background: active ? 'var(--accent-strong)' : 'var(--bg-main)',
                  color: active ? 'var(--bg-main)' : 'var(--text-main)',
                  border: `1.5px solid ${active ? 'var(--accent-strong)' : 'var(--border-subtle)'}`,
                }}
              >
                <span>{def.emoji}</span>
                <span>{def.name}</span>
                <span className="opacity-65 text-[10px]">[{slot + 1}]</span>
              </button>
            );
          })}
        </div>

        {/* P2 / Enemy Health */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono font-bold" style={{ color: 'var(--text-main)' }}>
            <span>{mode === '2p' ? 'Nush HP' : 'Rival HP'} {hud.p2Hp}/{hud.p2MaxHp}</span>
            <span>{mode === 'ai' ? `Best W${save.bestWave}` : `Stam ${hud.p2Stam}`}</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden bg-black/25">
            <div className="h-full bg-rose-500 transition-[width] duration-100" style={{ width: `${(hud.p2Hp / Math.max(1, hud.p2MaxHp)) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Main Canvas Stage */}
      <div className="relative rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--accent-strong)' }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="w-full h-auto block cursor-crosshair touch-none"
        />

        {/* Start / Game Over Overlay */}
        {(!started || gameOver) && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4 backdrop-blur-sm"
            style={{ background: 'rgba(33, 23, 19, 0.78)', color: '#F4ECE4' }}
          >
            <h3 className="font-caveat text-5xl sm:text-6xl font-bold">
              {gameOver ? winnerLabel : 'Stickman Archer Duel'}
            </h3>
            <p className="font-mono text-xs text-[#D6B98C] max-w-md">
              Pull backward anywhere on the arena to aim &amp; arc with gravity + wind. Shoot 🍎 to heal &amp; rare 🍜 2 AM Cheese Maggi for HP + full stamina!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => startMatch('ai')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-mono text-xs font-bold cursor-pointer"
                style={{ background: '#D6B98C', color: '#211713' }}
              >
                <Bot className="w-4 h-4" />
                <span>Play Endless AI</span>
              </button>
              <button
                onClick={() => startMatch('2p')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-mono text-xs font-bold border border-[#D6B98C] text-[#F4ECE4] cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>2-Player Duel</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] font-mono text-center" style={{ color: 'var(--text-muted)' }}>
        Tip: Drag backward from anywhere to draw · Keys <strong style={{ color: 'var(--text-main)' }}>1 / 2</strong> swap your 2 equipped arrows · Shoot 🍎 (+30 HP) or 🍜 (+55 HP &amp; full stamina)
      </p>

      {/* Armory & Upgrades Modal */}
      <AnimatePresence>
        {shopOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShopOpen(false)}
            className="fixed inset-0 z-[99999] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="rounded-3xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-6"
              style={{
                background: 'var(--bg-main)',
                border: '2px solid var(--accent-strong)',
                color: 'var(--text-main)',
              }}
            >
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <h3 className="font-caveat text-4xl font-bold leading-none">Armory &amp; Upgrades</h3>
                  <p className="font-mono text-xs mt-1" style={{ color: 'var(--accent-strong)' }}>
                    Balance: {save.points} pts · Equip 2 arrows for Slot [{activeSlot + 1}]
                  </p>
                </div>
                <button
                  onClick={() => setShopOpen(false)}
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: 'var(--surface)', color: 'var(--text-main)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Arrow Unlocks & Loadout */}
              <div className="space-y-2">
                <h4 className="font-mono text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  Arrows (Buy &amp; Equip into Active Slot {activeSlot + 1})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ARROWS.map((a) => {
                    const unlocked = save.unlockedArrows.includes(a.id);
                    const equippedSlot = save.loadout.indexOf(a.id);
                    return (
                      <button
                        key={a.id}
                        onClick={() => unlockOrEquipArrow(a)}
                        className="p-3 rounded-2xl text-left flex items-center justify-between gap-2 cursor-pointer"
                        style={{
                          background: equippedSlot >= 0 ? 'var(--accent-strong)' : 'var(--surface)',
                          color: equippedSlot >= 0 ? 'var(--bg-main)' : 'var(--text-main)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div>
                          <p className="font-mono text-xs font-bold">
                            {a.emoji} {a.name}
                          </p>
                          <p className="text-[11px] opacity-80">{a.desc}</p>
                        </div>
                        <span className="font-mono text-[10px] font-bold shrink-0 px-2 py-1 rounded-full bg-black/15">
                          {equippedSlot >= 0 ? `Slot ${equippedSlot + 1}` : unlocked ? 'Equip' : `${a.cost} pts`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stat Upgrades */}
              <div className="space-y-2">
                <h4 className="font-mono text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  Stat Upgrades
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'damage' as const, label: 'Arrow Damage', base: 80, icon: <Flame className="w-4 h-4" /> },
                    { key: 'armor' as const, label: 'Armour', base: 90, icon: <Shield className="w-4 h-4" /> },
                    { key: 'health' as const, label: 'Max Health', base: 85, icon: <Heart className="w-4 h-4" /> },
                    { key: 'stamina' as const, label: 'Stamina Regen', base: 75, icon: <Zap className="w-4 h-4" /> },
                  ].map((up) => {
                    const lvl = save.upgrades[up.key];
                    const cost = getUpgradeCost(lvl, up.base);
                    return (
                      <button
                        key={up.key}
                        onClick={() => buyUpgrade(up.key, up.base)}
                        disabled={lvl >= 8}
                        className="p-3 rounded-2xl flex items-center justify-between cursor-pointer disabled:opacity-50"
                        style={{
                          background: 'var(--surface)',
                          color: 'var(--text-main)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="flex items-center gap-2 font-mono text-xs font-bold">
                          <span style={{ color: 'var(--accent-strong)' }}>{up.icon}</span>
                          <span>{up.label} · Lv.{lvl}</span>
                        </div>
                        <span className="font-mono text-[10px] font-bold px-2 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--accent-strong)' }}>
                          {lvl >= 8 ? 'MAX' : `${cost} pts`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
