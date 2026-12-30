'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type ChapterId = 'library' | 'escape' | 'kiss' | 'hackathon' | 'finale';
type Phase = 'title' | 'playing' | 'chapter_clear' | 'gameover' | 'victory';
type OutfitSet = 'auto' | 'samvitya' | 'traditional' | 'squid';

const OUTFIT_LABELS: Record<OutfitSet, string> = {
  auto: '✨ Auto Fit',
  samvitya: '🧥 Samvitya Puffers',
  traditional: '🪔 Traditional Fits',
  squid: '🟥 Squid Game Set',
};

interface ChapterMeta {
  id: ChapterId;
  num: number;
  title: string;
  date: string;
  subtitle: string;
  emoji: string;
  sticker: string;
  stickerDesc: string;
  accent: string;
}

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'library',
    num: 1,
    title: 'Central Library',
    date: 'Sept 2026',
    subtitle: '0% studying, 100% staring across the desk',
    emoji: '📚',
    sticker: 'Folded Note',
    stickerDesc: 'Fine: 100 forehead kisses',
    accent: '#f5b041',
  },
  {
    id: 'escape',
    num: 2,
    title: '8:00 PM Escape',
    date: 'Daily Mission',
    subtitle: 'Open Audi → AB-1 → Dr. Morphin → GB-1 → GB-2',
    emoji: '🚨',
    sticker: '2 AM Maggi',
    stickerDesc: 'Outran the 8 PM guards together',
    accent: '#ff7096',
  },
  {
    id: 'kiss',
    num: 3,
    title: 'Past AB-2',
    date: 'Aug 22, 2026',
    subtitle: 'The quiet walkway where time paused',
    emoji: '💋',
    sticker: 'Aug 22 Spark',
    stickerDesc: 'Our first sacred kiss',
    accent: '#e082ff',
  },
  {
    id: 'hackathon',
    num: 4,
    title: 'Indore Hackathon',
    date: 'Nov 2026 · 2:00 AM',
    subtitle: 'Acropolis Institute · Code, chai & 2 AM Maggi break!',
    emoji: '🏆',
    sticker: 'Squid Game Cutout',
    stickerDesc: 'First hackathon win + 2 AM Maggi!',
    accent: '#4cd9a9',
  },
  {
    id: 'finale',
    num: 5,
    title: 'Samvitya & Doomsday',
    date: 'Dec 2026',
    subtitle: 'Fairy lights, hibiscus & our first solo outing',
    emoji: '🎡',
    sticker: 'Doomsday Ticket',
    stickerDesc: 'Dec 25, just the two of us',
    accent: '#ffd166',
  },
];

const LOVE_QUOTES = [
  '“In boys, I don’t trust anyone but me.”',
  'Radio Nushi FM is playing live',
  '2 AM Maggi, extra cheese, no questions asked',
  'Teddy Yajat sends an emergency hug',
  '4:23 AM call: still not hanging up',
  '0% DSA studied, 100% admiring Nush',
  'Guards kicked us out, hearts stayed',
  'Even across galaxies, every star spells Nushi',
];

const SAVE_KEY = 'nush_stolen_minutes_v1';

interface SaveData {
  bestScore: number;
  stickers: string[];
  clearedAll: boolean;
}

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { bestScore: 0, stickers: [], clearedAll: false };
    const parsed = JSON.parse(raw);
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
      clearedAll: Boolean(parsed.clearedAll),
    };
  } catch {
    return { bestScore: 0, stickers: [], clearedAll: false };
  }
}

function persistSave(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

// Gentle Web Audio chime engine tuned to Haareya's G-major pentatonic scale
class StoryAudio {
  private ctx: AudioContext | null = null;
  muted = false;
  private noteIdx = 0;
  private scale = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99]; // G4 A4 B4 D5 E5 G5

  private ensure() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gainAmt: number, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    const jitter = 1 + (Math.random() - 0.5) * 0.04;
    osc.frequency.setValueAtTime(freq * jitter, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainAmt, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  collect() {
    const f = this.scale[this.noteIdx % this.scale.length];
    this.noteIdx++;
    this.tone(f, 0.24, 'triangle', 0.085);
    this.tone(f * 2, 0.14, 'sine', 0.03);
  }

  sparkle() {
    this.tone(587.33, 0.18, 'sine', 0.07);
    setTimeout(() => this.tone(783.99, 0.26, 'sine', 0.06), 70);
    setTimeout(() => this.tone(987.77, 0.35, 'triangle', 0.05), 140);
  }

  noteTick() {
    const f = this.scale[this.noteIdx % this.scale.length];
    this.noteIdx++;
    this.tone(f * 0.5, 0.1, 'sine', 0.035);
  }

  hit() {
    this.tone(190, 0.22, 'sawtooth', 0.065, 95);
  }

  dash() {
    this.tone(280, 0.14, 'sine', 0.045, 560);
  }

  chapterClear() {
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.45, 'triangle', 0.07), i * 80);
    });
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'heart' | 'spark';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface EscapeItem {
  x: number;
  y: number;
  kind: 'maggi' | 'teddy' | 'note';
  taken: boolean;
  bob: number;
}

interface Guard {
  x: number;
  y: number;
  baseY: number;
  speed: number;
  dir: number;
  angle: number;
  sweepBase: number;
  sweepAmp: number;
  sweepSpeed: number;
  distractedUntil: number;
}

interface FallingObj {
  x: number;
  y: number;
  vy: number;
  size: number;
  kind: 'code' | 'coffee' | 'maggi' | 'cheese' | 'bug' | 'sleep' | 'lantern' | 'hibiscus' | 'ticket';
  label: string;
  rot: number;
  vrot: number;
}

const LOGICAL_W = 800;
const LOGICAL_H = 460;

export default function StolenMinutesGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<StoryAudio | null>(null);
  if (!audioRef.current) audioRef.current = new StoryAudio();

  const [phase, setPhase] = useState<Phase>('title');
  const [chapterIdx, setChapterIdx] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(3);
  const [progress, setProgress] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [save, setSave] = useState<SaveData>({ bestScore: 0, stickers: [], clearedAll: false });
  const [lastQuote, setLastQuote] = useState<string>(LOVE_QUOTES[0]);
  const [singleChapterMode, setSingleChapterMode] = useState<boolean>(false);
  const [kissCount, setKissCount] = useState<number>(0);
  const [outfit, setOutfit] = useState<OutfitSet>('auto');

  useEffect(() => {
    setSave(loadSave());
  }, []);

  // Mutable simulation state held in ref for smooth 60fps loop with minimal React updates
  const simRef = useRef({
    phase: 'title' as Phase,
    chapterIdx: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hearts: 3,
    progress: 0,
    time: 0,
    shake: 0,
    hitstop: 0,
    flash: 0,
    flashColor: '#fff',
    invulnUntil: 0,
    singleChapterMode: false,
    outfit: 'auto' as OutfitSet,

    particles: [] as Particle[],
    floats: [] as FloatingText[],

    // Inputs
    keys: {} as Record<string, boolean>,
    holdAction: false,
    touchDirX: 0,
    touchDirY: 0,
    lastHudSync: 0,

    // Chapter 1: Library
    libMeter: 0,
    libStaring: false,
    libSweep: 0, // 0..1 where >0.68 means librarian is looking at table
    libCycleTime: 0,
    libNoteCooldown: 0,
    libNoteFlying: null as null | { t: number; caught: boolean },
    libStareSoundTimer: 0,
    libCaughtFlash: 0,

    // Chapter 2: 8 PM Escape
    escX: 70,
    escY: 230,
    escDashCd: 0,
    escDashTimer: 0,
    escShieldUntil: 0,
    escSpeedUntil: 0,
    escCamX: 0,
    escTimer: 52,
    escGuards: [] as Guard[],
    escItems: [] as EscapeItem[],
    escShadows: [] as { x: number; y: number; r: number }[],

    // Chapter 3: AB-2 Kiss Freeze
    kissPhase: 0,
    kissRadius: 120,
    kissHits: 0,
    kissTargetHits: 5,
    kissGlow: 0,
    kissCooldown: 0,

    // Chapter 4 & 5: Catch / Dodge
    catX: LOGICAL_W / 2,
    catObjs: [] as FallingObj[],
    catSpawnTimer: 0,
    catGoal: 100,
    catMeter: 0,
    catDoubleUntil: 0,
    catTimeLeft: 36,
  });

  const spawnParticles = useCallback((x: number, y: number, color: string, count: number, shape: Particle['shape'] = 'circle') => {
    const s = simRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 165;
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (shape === 'heart' ? 40 : 0),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        size: shape === 'heart' ? 7 + Math.random() * 6 : 3 + Math.random() * 4,
        color,
        shape,
      });
    }
  }, []);

  const addFloat = useCallback((x: number, y: number, text: string, color = '#fff') => {
    simRef.current.floats.push({ x, y, vy: -48, text, color, life: 0, maxLife: 1.05 });
  }, []);

  const syncHud = useCallback((force = false) => {
    const s = simRef.current;
    const now = performance.now();
    if (!force && now - s.lastHudSync < 80) return;
    s.lastHudSync = now;
    setScore(Math.round(s.score));
    setCombo(s.combo);
    setBestCombo(s.bestCombo);
    setHearts(s.hearts);
    setProgress(Math.max(0, Math.min(100, Math.round(s.progress))));
    setKissCount(s.kissHits);
  }, []);

  const unlockSticker = useCallback((id: string) => {
    setSave((prev) => {
      const next: SaveData = {
        bestScore: Math.max(prev.bestScore, Math.round(simRef.current.score)),
        stickers: prev.stickers.includes(id) ? prev.stickers : [...prev.stickers, id],
        clearedAll: prev.clearedAll,
      };
      persistSave(next);
      return next;
    });
  }, []);

  const setupChapter = useCallback((idx: number) => {
    const s = simRef.current;
    s.chapterIdx = idx;
    s.progress = 0;
    s.particles = [];
    s.floats = [];
    s.shake = 0;
    s.flash = 0;
    s.hitstop = 0;
    s.invulnUntil = s.time + 0.6;
    s.holdAction = false;

    if (idx === 0) {
      // Library
      s.libMeter = 0;
      s.libStaring = false;
      s.libSweep = 0;
      s.libCycleTime = 0;
      s.libNoteCooldown = 0;
      s.libNoteFlying = null;
      s.libCaughtFlash = 0;
    } else if (idx === 1) {
      // 8 PM Escape
      s.escX = 80;
      s.escY = 230;
      s.escDashCd = 0;
      s.escDashTimer = 0;
      s.escShieldUntil = 0;
      s.escSpeedUntil = 0;
      s.escTimer = 50;
      s.escShadows = [
        { x: 250, y: 120, r: 44 },
        { x: 430, y: 345, r: 46 },
        { x: 640, y: 135, r: 44 },
        { x: 870, y: 335, r: 48 },
        { x: 1090, y: 145, r: 46 },
        { x: 1290, y: 330, r: 44 },
      ];
      s.escGuards = [
        { x: 320, y: 200, baseY: 200, speed: 52, dir: 1, angle: Math.PI, sweepBase: Math.PI * 0.9, sweepAmp: 0.7, sweepSpeed: 1.5, distractedUntil: 0 },
        { x: 560, y: 270, baseY: 260, speed: 62, dir: -1, angle: Math.PI, sweepBase: Math.PI * 0.5, sweepAmp: 0.85, sweepSpeed: 1.75, distractedUntil: 0 },
        { x: 780, y: 185, baseY: 220, speed: 70, dir: 1, angle: Math.PI, sweepBase: Math.PI, sweepAmp: 0.75, sweepSpeed: 1.9, distractedUntil: 0 },
        { x: 1000, y: 265, baseY: 240, speed: 76, dir: -1, angle: Math.PI, sweepBase: -Math.PI * 0.5, sweepAmp: 0.8, sweepSpeed: 2.0, distractedUntil: 0 },
        { x: 1210, y: 210, baseY: 225, speed: 82, dir: 1, angle: Math.PI, sweepBase: Math.PI * 0.85, sweepAmp: 0.75, sweepSpeed: 2.1, distractedUntil: 0 },
      ];
      s.escItems = [
        { x: 215, y: 295, kind: 'note', taken: false, bob: 0.2 },
        { x: 390, y: 150, kind: 'maggi', taken: false, bob: 1.1 },
        { x: 520, y: 320, kind: 'note', taken: false, bob: 2.0 },
        { x: 690, y: 245, kind: 'teddy', taken: false, bob: 0.5 },
        { x: 840, y: 155, kind: 'note', taken: false, bob: 1.7 },
        { x: 960, y: 330, kind: 'maggi', taken: false, bob: 0.8 },
        { x: 1120, y: 230, kind: 'teddy', taken: false, bob: 2.4 },
        { x: 1265, y: 155, kind: 'note', taken: false, bob: 1.4 },
      ];
    } else if (idx === 2) {
      // AB-2 Kiss Freeze
      s.kissPhase = 0;
      s.kissRadius = 115;
      s.kissHits = 0;
      s.kissTargetHits = 5;
      s.kissGlow = 0;
      s.kissCooldown = 0;
    } else if (idx === 3) {
      // Hackathon
      s.catX = LOGICAL_W / 2;
      s.catObjs = [];
      s.catSpawnTimer = 0.2;
      s.catMeter = 0;
      s.catGoal = 100;
      s.catDoubleUntil = 0;
      s.catTimeLeft = 40;
    } else if (idx === 4) {
      // Samvitya & Doomsday Finale
      s.catX = LOGICAL_W / 2;
      s.catObjs = [];
      s.catSpawnTimer = 0.25;
      s.catMeter = 0;
      s.catGoal = 100;
      s.catDoubleUntil = 0;
      s.catTimeLeft = 38;
    }

    setChapterIdx(idx);
    setLastQuote(LOVE_QUOTES[(idx + Math.floor(Math.random() * 2)) % LOVE_QUOTES.length]);
    syncHud(true);
  }, [syncHud]);

  const startGame = useCallback((startIdx = 0, single = false) => {
    const s = simRef.current;
    s.score = 0;
    s.combo = 0;
    s.bestCombo = 0;
    s.hearts = 3;
    s.singleChapterMode = single;
    setSingleChapterMode(single);
    setupChapter(startIdx);
    s.phase = 'playing';
    setPhase('playing');
    audioRef.current?.sparkle();
  }, [setupChapter]);

  const nextChapter = useCallback(() => {
    const s = simRef.current;
    if (s.singleChapterMode || s.chapterIdx >= CHAPTERS.length - 1) {
      setSave((prev) => {
        const next: SaveData = {
          bestScore: Math.max(prev.bestScore, Math.round(s.score)),
          stickers: prev.stickers,
          clearedAll: prev.clearedAll || !s.singleChapterMode,
        };
        persistSave(next);
        return next;
      });
      s.phase = 'victory';
      setPhase('victory');
      audioRef.current?.chapterClear();
      return;
    }
    setupChapter(s.chapterIdx + 1);
    s.phase = 'playing';
    setPhase('playing');
  }, [setupChapter]);

  const triggerChapterClear = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'playing') return;
    s.score += 250 + s.hearts * 60;
    unlockSticker(CHAPTERS[s.chapterIdx].id);
    audioRef.current?.chapterClear();
    spawnParticles(LOGICAL_W / 2, LOGICAL_H / 2, CHAPTERS[s.chapterIdx].accent, 26, 'heart');
    setSave((prev) => {
      const next: SaveData = {
        bestScore: Math.max(prev.bestScore, Math.round(s.score)),
        stickers: prev.stickers.includes(CHAPTERS[s.chapterIdx].id)
          ? prev.stickers
          : [...prev.stickers, CHAPTERS[s.chapterIdx].id],
        clearedAll: prev.clearedAll || (!s.singleChapterMode && s.chapterIdx === CHAPTERS.length - 1),
      };
      persistSave(next);
      return next;
    });
    s.phase = 'chapter_clear';
    setPhase('chapter_clear');
    syncHud(true);
  }, [spawnParticles, syncHud, unlockSticker]);

  const takeDamage = useCallback((x: number, y: number, reason: string) => {
    const s = simRef.current;
    if (s.time < s.invulnUntil || s.phase !== 'playing') return;
    s.hearts -= 1;
    s.combo = 0;
    s.shake = 10;
    s.hitstop = 0.08;
    s.flash = 0.35;
    s.flashColor = '#ff5c8a';
    s.invulnUntil = s.time + 1.25;
    audioRef.current?.hit();
    addFloat(x, y - 24, reason, '#ff85a2');
    spawnParticles(x, y, '#ff5c8a', 12, 'circle');
    if (s.hearts <= 0) {
      setSave((prev) => {
        const next: SaveData = {
          bestScore: Math.max(prev.bestScore, Math.round(s.score)),
          stickers: prev.stickers,
          clearedAll: prev.clearedAll,
        };
        persistSave(next);
        return next;
      });
      s.phase = 'gameover';
      setPhase('gameover');
    }
    syncHud(true);
  }, [addFloat, spawnParticles, syncHud]);

  const triggerPrimaryAction = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'playing') return;

    if (s.chapterIdx === 0) {
      // Throw a folded note in library if not already flying
      if (!s.libNoteFlying && s.libNoteCooldown <= 0) {
        s.libNoteFlying = { t: 0, caught: false };
        s.libNoteCooldown = 0.65;
        audioRef.current?.dash();
      }
    } else if (s.chapterIdx === 1) {
      // Dash burst in 8 PM Escape
      if (s.escDashCd <= 0) {
        s.escDashTimer = 0.22;
        s.escDashCd = 1.35;
        audioRef.current?.dash();
        spawnParticles(s.escX, s.escY, '#ffd166', 8, 'spark');
      }
    } else if (s.chapterIdx === 2) {
      // Rhythm tap on AB-2 Kiss Freeze
      if (s.kissCooldown > 0) return;
      const dist = Math.abs(s.kissRadius - 52);
      if (dist <= 22) {
        s.kissHits += 1;
        s.combo += 1;
        s.bestCombo = Math.max(s.bestCombo, s.combo);
        const pts = dist <= 10 ? 150 : 95;
        s.score += pts;
        s.kissGlow = 1;
        s.kissCooldown = 0.28;
        s.progress = (s.kissHits / s.kissTargetHits) * 100;
        audioRef.current?.sparkle();
        spawnParticles(LOGICAL_W / 2, LOGICAL_H / 2 - 15, '#ff85c0', 18, 'heart');
        addFloat(LOGICAL_W / 2, LOGICAL_H / 2 - 75, dist <= 10 ? 'Perfect! +150 💋' : 'Sweet! +95 ✨', '#ffe0ef');
        if (s.kissHits >= s.kissTargetHits) {
          triggerChapterClear();
        }
      } else {
        s.kissCooldown = 0.22;
        s.combo = 0;
        addFloat(LOGICAL_W / 2, LOGICAL_H / 2 - 75, 'Wait for the glow ring…', '#f7c6ff');
        audioRef.current?.noteTick();
      }
      syncHud(true);
    }
  }, [addFloat, spawnParticles, syncHud, triggerChapterClear]);

  // Keyboard bindings
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && simRef.current.phase === 'playing') {
        e.preventDefault();
      }
      simRef.current.keys[k] = true;
      if (k === ' ' || k === 'enter' || k === 'shift') {
        simRef.current.holdAction = true;
        if (!e.repeat) {
          if (simRef.current.chapterIdx === 1 || simRef.current.chapterIdx === 2) {
            triggerPrimaryAction();
          }
        }
      }
      if (k === 'e' || k === 'f') {
        if (!e.repeat && simRef.current.chapterIdx === 0) {
          triggerPrimaryAction();
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      simRef.current.keys[k] = false;
      if (k === ' ' || k === 'enter' || k === 'shift') {
        simRef.current.holdAction = false;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [triggerPrimaryAction]);

  // Main Canvas 60fps Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let prev = performance.now();

    const drawHeart = (x: number, y: number, sz: number, color: string, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.35);
      ctx.bezierCurveTo(-sz * 0.6, -sz * 0.25, -sz, sz * 0.25, 0, sz);
      ctx.bezierCurveTo(sz, sz * 0.25, sz * 0.6, -sz * 0.25, 0, sz * 0.35);
      ctx.fill();
      ctx.restore();
    };

    const resolveOutfit = (): Exclude<OutfitSet, 'auto'> => {
      const s = simRef.current;
      if (s.outfit !== 'auto') return s.outfit;
      if (s.phase === 'title') return 'samvitya';
      if (s.chapterIdx === 3) return 'squid'; // Indore Hackathon photo
      if (s.chapterIdx === 2 || s.chapterIdx === 0) return 'traditional'; // Food Fest traditional fits
      return 'samvitya'; // Samvitya fairy lights & 8 PM escape matching puffers
    };

    const drawAvatar = (x: number, y: number, bodyColor: string, hairColor: string, label: string, blush = true) => {
      ctx.save();
      ctx.translate(x, y);
      const isYajat = label === 'Yajat' || bodyColor === '#3b5998';
      const isNush = label === 'Nush' || bodyColor === '#f06292';
      const fit = resolveOutfit();

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 24, 18, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rim glow behind character
      const rim = ctx.createRadialGradient(0, -4, 4, 0, -4, 30);
      rim.addColorStop(0, isNush ? 'rgba(255,155,195,0.22)' : 'rgba(255,210,130,0.2)');
      rim.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(0, -4, 30, 0, Math.PI * 2);
      ctx.fill();

      // Long flowing dark hair behind Nush (matches real photos)
      if (isNush && fit !== 'squid') {
        ctx.fillStyle = '#1d161b';
        ctx.beginPath();
        ctx.roundRect(-14, -14, 28, 30, 10);
        ctx.fill();
      }

      // ---- OUTFITS FROM REAL PHOTOS ----
      if (fit === 'squid') {
        // Indore Hackathon Squid Game cutout jumpsuit (#e02b20 with black zip & belt)
        ctx.fillStyle = '#e02b20';
        ctx.beginPath();
        ctx.roundRect(-14.5, -5, 29, 28, 10);
        ctx.fill();
        // Red hood rim behind head
        ctx.strokeStyle = '#e02b20';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, -11, 15.5, 0, Math.PI * 2);
        ctx.stroke();
        // Black center zipper & belt
        ctx.fillStyle = '#1a1518';
        ctx.fillRect(-1.5, -5, 3, 27);
        ctx.fillRect(-14.5, 9, 29, 3.2);
      } else if (fit === 'traditional') {
        if (isYajat) {
          // Cream kurta with colorful coral/mint/mustard vertical dashes (foodfest-traditional-golden.jpg)
          ctx.fillStyle = '#f4ead8';
          ctx.beginPath();
          ctx.roundRect(-14, -4, 28, 28, 9);
          ctx.fill();
          const dashCols = ['#d96b6b', '#6ab09b', '#d9a441', '#c77f99'];
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              ctx.fillStyle = dashCols[(r + c) % dashCols.length];
              ctx.fillRect(-10 + c * 6, -1 + r * 6, 2.2, 4);
            }
          }
          // Mandarin collar placket
          ctx.strokeStyle = '#d4c3a3';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -4); ctx.lineTo(0, 7);
          ctx.stroke();
        } else {
          // Yellow-gold & magenta embroidered kurti + blush-pink dupatta (foodfest-traditional-golden.jpg)
          ctx.fillStyle = '#e5b23a';
          ctx.beginPath();
          ctx.roundRect(-14, -4, 28, 28, 9);
          ctx.fill();
          // Embroidered pink center panel
          ctx.fillStyle = '#df5c82';
          ctx.fillRect(-5, -3, 10, 26);
          ctx.fillStyle = '#ffe599';
          for (let i = 0; i < 4; i++) {
            ctx.fillRect(-2, i * 6, 4, 2);
          }
          // Flowing blush-pink dupatta draped over shoulders
          ctx.fillStyle = 'rgba(242, 158, 176, 0.85)';
          ctx.beginPath();
          ctx.roundRect(-16, -2, 6.5, 24, 3);
          ctx.roundRect(9.5, -2, 6.5, 24, 3);
          ctx.fill();
        }
      } else {
        // Default: Samvitya Fairy Lights matching puffer jackets (samvitya-fairylights-1.jpg)
        if (isYajat) {
          // Cream hoodie base (#ebe5d8)
          ctx.fillStyle = '#ebe5d8';
          ctx.beginPath();
          ctx.roundRect(-14, -4, 28, 26, 9);
          ctx.fill();
          // Open mustard-gold puffer jacket sides (#c9973b) with horizontal seams
          ctx.fillStyle = '#c9973b';
          ctx.beginPath();
          ctx.roundRect(-15.5, -4, 10, 26, 5);
          ctx.roundRect(5.5, -4, 10, 26, 5);
          ctx.fill();
          ctx.strokeStyle = '#9c6e1f';
          ctx.lineWidth = 1;
          for (let s = 3; s <= 18; s += 5) {
            ctx.beginPath(); ctx.moveTo(-15, s); ctx.lineTo(-6, s); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(6, s); ctx.lineTo(15, s); ctx.stroke();
          }
          // Dark charcoal cuffs
          ctx.fillStyle = '#43454a';
          ctx.fillRect(-15.5, 19, 6, 3.5);
          ctx.fillRect(9.5, 19, 6, 3.5);
          // Cream hoodie collar buttons
          ctx.fillStyle = '#c9c1b2';
          ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, Math.PI * 2); ctx.arc(0, 4, 1.3, 0, Math.PI * 2); ctx.fill();
        } else {
          // Charcoal-graphite puffer jacket (#4f4b4d) over black top + grey jeans hem
          ctx.fillStyle = '#242124';
          ctx.beginPath();
          ctx.roundRect(-13.5, -4, 27, 25, 9);
          ctx.fill();
          ctx.fillStyle = '#524d50';
          ctx.beginPath();
          ctx.roundRect(-15, -4, 11.5, 22, 6);
          ctx.roundRect(3.5, -4, 11.5, 22, 6);
          ctx.fill();
          ctx.strokeStyle = '#363235';
          ctx.lineWidth = 1;
          for (let s = 2; s <= 14; s += 4.5) {
            ctx.beginPath(); ctx.moveTo(-14.5, s); ctx.lineTo(-4, s); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(4, s); ctx.lineTo(14.5, s); ctx.stroke();
          }
          // Grey jeans rim at bottom
          ctx.fillStyle = '#7e838c';
          ctx.beginPath();
          ctx.roundRect(-12, 18, 24, 6, 3);
          ctx.fill();
        }
      }

      // Head
      ctx.fillStyle = '#f2cbb0';
      ctx.beginPath();
      ctx.arc(0, -11, 13.5, 0, Math.PI * 2);
      ctx.fill();

      // Subtle light beard/stubble for Yajat
      if (isYajat) {
        ctx.fillStyle = 'rgba(42, 30, 28, 0.24)';
        ctx.beginPath();
        ctx.arc(0, -8.5, 11.5, 0.25, Math.PI - 0.25);
        ctx.fill();
      }

      // Hair
      ctx.fillStyle = '#1b141a';
      ctx.beginPath();
      ctx.arc(0, -14.5, 14, Math.PI, 0);
      ctx.fill();
      if (isYajat) {
        // Wavy parted tuft
        ctx.beginPath();
        ctx.ellipse(-6, -21, 8, 4.5, -0.25, 0, Math.PI * 2);
        ctx.ellipse(6, -21, 8, 4.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blinking eyes
      const blink = Math.sin(simRef.current.time * 0.9 + (isNush ? 2 : 0)) > 0.97;
      ctx.fillStyle = '#241822';
      if (blink) {
        ctx.fillRect(-6.5, -10.5, 4, 1.4);
        ctx.fillRect(2.5, -10.5, 4, 1.4);
      } else {
        ctx.beginPath();
        ctx.arc(-4.5, -10.5, 2, 0, Math.PI * 2);
        ctx.arc(4.5, -10.5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-3.8, -11.3, 0.8, 0, Math.PI * 2);
        ctx.arc(5.2, -11.3, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isYajat) {
        // Rectangular dark glasses (matches real photos)
        ctx.strokeStyle = 'rgba(28,22,30,0.9)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-8, -13.6, 6.6, 5.2);
        ctx.strokeRect(1.4, -13.6, 6.6, 5.2);
        ctx.beginPath();
        ctx.moveTo(-1.4, -11);
        ctx.lineTo(1.4, -11);
        ctx.stroke();
      }

      // Warm smile
      ctx.strokeStyle = '#7a4548';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -7.8, 3.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
      if (blush) {
        ctx.fillStyle = 'rgba(255,110,145,0.38)';
        ctx.beginPath();
        ctx.ellipse(-7.5, -7, 3, 1.6, 0, 0, Math.PI * 2);
        ctx.ellipse(7.5, -7, 3, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (label) {
        ctx.font = 'bold 10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillText(label, 0, -32);
      }
      ctx.restore();
    };

    const drawTitleBackdrop = (t: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      g.addColorStop(0, '#1e1430');
      g.addColorStop(0.55, '#3b1d45');
      g.addColorStop(1, '#1a1124');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Soft stars
      for (let i = 0; i < 42; i++) {
        const sx = (i * 197) % LOGICAL_W;
        const sy = (i * 89) % (LOGICAL_H * 0.7);
        const tw = 0.35 + 0.65 * Math.sin(t * 2 + i);
        ctx.fillStyle = `rgba(255,235,190,${tw * 0.65})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fairy light string
      ctx.strokeStyle = 'rgba(255,220,160,0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.quadraticCurveTo(LOGICAL_W * 0.25, 118 + Math.sin(t) * 4, LOGICAL_W * 0.5, 76);
      ctx.quadraticCurveTo(LOGICAL_W * 0.75, 122 - Math.sin(t) * 4, LOGICAL_W, 58);
      ctx.stroke();

      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const lx = u * LOGICAL_W;
        const ly = u < 0.5
          ? (1 - 2 * u) ** 2 * 62 + 2 * (1 - 2 * u) * (2 * u) * (118 + Math.sin(t) * 4) + (2 * u) ** 2 * 76
          : (1 - 2 * (u - 0.5)) ** 2 * 76 + 2 * (1 - 2 * (u - 0.5)) * (2 * (u - 0.5)) * (122 - Math.sin(t) * 4) + (2 * (u - 0.5)) ** 2 * 58;
        const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
        glow.addColorStop(0, 'rgba(255,225,130,0.95)');
        glow.addColorStop(1, 'rgba(255,180,80,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing hills
      ctx.fillStyle = '#241432';
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H);
      ctx.quadraticCurveTo(220, 325, 450, 370);
      ctx.quadraticCurveTo(660, 405, LOGICAL_W, 330);
      ctx.lineTo(LOGICAL_W, LOGICAL_H);
      ctx.closePath();
      ctx.fill();

      // Characters sitting together under the lights
      const bob = Math.sin(t * 2.2) * 2.5;
      drawAvatar(LOGICAL_W / 2 - 28, 345 + bob, '#3b5998', '#221728', 'Yajat');
      drawAvatar(LOGICAL_W / 2 + 28, 345 - bob, '#f06292', '#3a222a', 'Nush');
      drawHeart(LOGICAL_W / 2, 290 + Math.sin(t * 3) * 5, 11, '#ff7096', 0.9);
    };

    const updateAndDrawLibrary = (dt: number) => {
      const s = simRef.current;
      s.libCycleTime += dt;
      // Smooth wave cycle: 0..0.68 safe, 0.68..1.0 librarian watching
      const speed = 0.24 + (s.libMeter / 100) * 0.14;
      s.libSweep = (Math.sin(s.libCycleTime * speed * Math.PI * 2 - Math.PI / 2) + 1) * 0.5;
      const watching = s.libSweep > 0.72;
      const warning = s.libSweep > 0.56 && !watching;
      s.libStaring = s.holdAction;
      s.libNoteCooldown = Math.max(0, s.libNoteCooldown - dt);
      s.libCaughtFlash = Math.max(0, s.libCaughtFlash - dt * 2.2);

      if (s.libStaring) {
        if (watching) {
          s.libCaughtFlash = 1;
          takeDamage(LOGICAL_W / 2, 290, 'Caught staring! Fine: 100 kisses');
          s.holdAction = false;
        } else {
          s.libMeter += dt * 15.5;
          s.score += dt * 42;
          s.libStareSoundTimer -= dt;
          if (s.libStareSoundTimer <= 0) {
            s.libStareSoundTimer = 0.28;
            audioRef.current?.noteTick();
            spawnParticles(565, 255, '#ff8fb1', 1, 'heart');
          }
        }
      }

      if (s.libNoteFlying) {
        s.libNoteFlying.t += dt * 1.45;
        if (s.libNoteFlying.t >= 1) {
          if (watching) {
            takeDamage(400, 270, 'Librarian saw the sticky note!');
          } else {
            s.libMeter += 16;
            s.combo += 1;
            s.bestCombo = Math.max(s.bestCombo, s.combo);
            s.score += 120 + s.combo * 15;
            audioRef.current?.collect();
            spawnParticles(560, 265, '#ffd166', 10, 'spark');
            addFloat(560, 235, '+120 Note passed! 💌', '#ffe69a');
          }
          s.libNoteFlying = null;
        }
      }

      s.progress = Math.min(100, s.libMeter);
      if (s.libMeter >= 100) {
        triggerChapterClear();
        return;
      }

      // Draw warm Central Library scene
      const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      bg.addColorStop(0, '#1f1624');
      bg.addColorStop(1, '#32201c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Bookshelves
      for (let i = 0; i < 6; i++) {
        const bx = 40 + i * 124;
        ctx.fillStyle = '#291a16';
        ctx.fillRect(bx, 38, 96, 150);
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = '#1b110f';
          ctx.fillRect(bx + 6, 48 + r * 46, 84, 34);
          for (let b = 0; b < 7; b++) {
            const colors = ['#7c3f58', '#3c6e71', '#b5835a', '#4a4e69', '#9a8c98'];
            ctx.fillStyle = colors[(i + r + b) % colors.length];
            ctx.fillRect(bx + 8 + b * 11, 54 + r * 46, 9, 26);
          }
        }
      }

      // Warm banker lamp glow
      const lamp = ctx.createRadialGradient(LOGICAL_W / 2, 235, 20, LOGICAL_W / 2, 275, 280);
      lamp.addColorStop(0, 'rgba(255,200,115,0.28)');
      lamp.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Librarian desk in upper center
      const libColor = watching ? '#ff595e' : warning ? '#ffd166' : '#6f5c7a';
      ctx.fillStyle = '#3b2520';
      ctx.beginPath();
      ctx.roundRect(LOGICAL_W / 2 - 70, 128, 140, 32, 8);
      ctx.fill();
      // Librarian eye indicator
      ctx.fillStyle = libColor;
      ctx.beginPath();
      ctx.arc(LOGICAL_W / 2, 108, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(watching ? '👀' : warning ? '🤨' : '📖', LOGICAL_W / 2, 114);

      // Sweeping gaze cone when warning or watching
      if (warning || watching) {
        ctx.save();
        ctx.fillStyle = watching ? 'rgba(255,75,95,0.26)' : 'rgba(255,209,102,0.16)';
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W / 2, 112);
        ctx.lineTo(140, 410);
        ctx.lineTo(660, 410);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Study table
      ctx.fillStyle = '#5c3828';
      ctx.beginPath();
      ctx.roundRect(145, 295, 510, 105, 16);
      ctx.fill();
      ctx.strokeStyle = '#8b5e42';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Open books (unused!)
      ctx.fillStyle = '#f5ead6';
      ctx.fillRect(265, 315, 70, 44);
      ctx.fillRect(465, 315, 70, 44);
      ctx.strokeStyle = '#ccb898';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(300, 315); ctx.lineTo(300, 359);
      ctx.moveTo(500, 315); ctx.lineTo(500, 359);
      ctx.stroke();

      // Yajat & Nush across the desk
      drawAvatar(225, 275 + (s.libStaring ? -4 : 0), '#3b5998', '#221728', 'Yajat');
      drawAvatar(575, 275 + (s.libStaring ? -4 : 0), '#f06292', '#3a222a', 'Nush');

      // Heart beam when staring
      if (s.libStaring) {
        ctx.save();
        ctx.strokeStyle = watching ? 'rgba(255,90,120,0.8)' : 'rgba(255,170,200,0.65)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -s.time * 40;
        ctx.beginPath();
        ctx.moveTo(245, 265);
        ctx.quadraticCurveTo(400, 215, 555, 265);
        ctx.stroke();
        ctx.restore();
      }

      // Flying folded note
      if (s.libNoteFlying) {
        const u = s.libNoteFlying.t;
        const nx = 245 + (555 - 245) * u;
        const ny = 270 - Math.sin(u * Math.PI) * 95;
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(u * Math.PI * 3);
        ctx.fillStyle = '#ffe599';
        ctx.fillRect(-10, -7, 20, 14);
        ctx.strokeStyle = '#d4a017';
        ctx.strokeRect(-10, -7, 20, 14);
        ctx.restore();
      }

      // Status caption on canvas
      ctx.fillStyle = watching ? '#ff85a2' : warning ? '#ffe17d' : '#d8f3dc';
      ctx.font = 'bold 14px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(
        watching ? 'LIBRARIAN LOOKING — RELEASE!' : warning ? 'Careful… librarian turning!' : 'Hold SPACE / Button to stare · Press E / Note to pass sticky note',
        LOGICAL_W / 2,
        432
      );
    };

    const updateAndDrawEscape = (dt: number) => {
      const s = simRef.current;
      const worldW = 1480;
      const goalX = 1405;

      s.escTimer -= dt;
      if (s.escTimer <= 0) {
        takeDamage(s.escX, s.escY, '8:00 PM siren closed GB-2!');
        s.escTimer = 18;
      }

      s.escDashCd = Math.max(0, s.escDashCd - dt);
      s.escDashTimer = Math.max(0, s.escDashTimer - dt);

      let dx = s.touchDirX;
      let dy = s.touchDirY;
      if (s.keys['arrowleft'] || s.keys['a']) dx -= 1;
      if (s.keys['arrowright'] || s.keys['d']) dx += 1;
      if (s.keys['arrowup'] || s.keys['w']) dy -= 1;
      if (s.keys['arrowdown'] || s.keys['s']) dy += 1;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }

      const speedBoost = s.time < s.escSpeedUntil ? 1.38 : 1;
      const dashBoost = s.escDashTimer > 0 ? 2.15 : 1;
      const sp = 185 * speedBoost * dashBoost;
      s.escX = Math.max(36, Math.min(worldW - 36, s.escX + dx * sp * dt));
      s.escY = Math.max(92, Math.min(LOGICAL_H - 52, s.escY + dy * sp * dt));

      // Check if hidden inside a tree shadow
      let hidden = false;
      for (const sh of s.escShadows) {
        if (Math.hypot(s.escX - sh.x, s.escY - sh.y) < sh.r - 4) {
          hidden = true;
          break;
        }
      }

      // Items pickup
      for (const it of s.escItems) {
        if (it.taken) continue;
        if (Math.hypot(s.escX - it.x, s.escY - it.y) < 30) {
          it.taken = true;
          s.combo += 1;
          s.bestCombo = Math.max(s.bestCombo, s.combo);
          if (it.kind === 'maggi') {
            s.escSpeedUntil = s.time + 5;
            s.escShieldUntil = s.time + 5;
            s.score += 140;
            audioRef.current?.sparkle();
            addFloat(it.x, it.y - 16, '2 AM Maggi! Speed + Shield 🍜', '#ffd166');
            spawnParticles(it.x, it.y, '#ffd166', 14, 'spark');
          } else if (it.kind === 'teddy') {
            // Distract nearest guard
            let best: Guard | null = null;
            let bd = 99999;
            for (const g of s.escGuards) {
              const d = Math.hypot(g.x - it.x, g.y - it.y);
              if (d < bd) { bd = d; best = g; }
            }
            if (best) best.distractedUntil = s.time + 4.5;
            s.score += 130;
            audioRef.current?.collect();
            addFloat(it.x, it.y - 16, 'Teddy Yajat distracted a guard! 🧸', '#f8a5c2');
            spawnParticles(it.x, it.y, '#f8a5c2', 12, 'heart');
          } else {
            s.score += 80;
            audioRef.current?.collect();
            addFloat(it.x, it.y - 16, '+80 Love Note', '#fff3b0');
            spawnParticles(it.x, it.y, '#fff3b0', 8, 'circle');
          }
        }
      }

      // Guards patrol & vision cone check
      for (const g of s.escGuards) {
        if (s.time < g.distractedUntil) {
          g.angle += dt * 4.5;
          continue;
        }
        g.y += g.speed * g.dir * dt;
        if (g.y < 120 || g.y > LOGICAL_H - 95) g.dir *= -1;
        g.angle = g.sweepBase + Math.sin(s.time * g.sweepSpeed) * g.sweepAmp;

        const vx = s.escX - g.x;
        const vy = s.escY - g.y;
        const dist = Math.hypot(vx, vy);
        const coneLen = 148;
        if (!hidden && s.time > s.escShieldUntil && dist < coneLen) {
          const ang = Math.atan2(vy, vx);
          let diff = ang - g.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < 0.34) {
            takeDamage(s.escX, s.escY, 'Guard spotlight! Run!');
          }
        }
      }

      // Camera smooth follow
      const targetCam = Math.max(0, Math.min(worldW - LOGICAL_W, s.escX - LOGICAL_W * 0.32));
      s.escCamX += (targetCam - s.escCamX) * Math.min(1, dt * 6);

      s.progress = Math.min(100, ((s.escX - 80) / (goalX - 80)) * 100);
      if (s.escX >= goalX) {
        triggerChapterClear();
        return;
      }

      // Render Campus twilight map
      const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      sky.addColorStop(0, '#141936');
      sky.addColorStop(1, '#26213e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      ctx.save();
      ctx.translate(-s.escCamX, 0);

      // Walkway strip
      ctx.fillStyle = '#332d48';
      ctx.fillRect(0, 96, worldW, LOGICAL_H - 150);
      ctx.strokeStyle = 'rgba(255,215,150,0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 16]);
      ctx.beginPath();
      ctx.moveTo(40, LOGICAL_H / 2);
      ctx.lineTo(worldW - 40, LOGICAL_H / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Campus landmark signs
      const landmarks = [
        { x: 90, label: 'OPEN AUDI' },
        { x: 400, label: 'AB-1' },
        { x: 720, label: 'DR. MORPHIN' },
        { x: 1060, label: 'GB-1' },
        { x: 1385, label: 'GB-2 GATE ❤️' },
      ];
      for (const lm of landmarks) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.roundRect(lm.x - 48, 52, 96, 26, 8);
        ctx.fill();
        ctx.fillStyle = '#ffe5b4';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lm.label, lm.x, 69);
      }

      // Shadow hiding spots (tree canopies)
      for (const sh of s.escShadows) {
        ctx.fillStyle = 'rgba(20, 48, 42, 0.72)';
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(110, 215, 165, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(180,255,220,0.55)';
        ctx.font = '10px ui-sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('hide', sh.x, sh.y + 4);
      }

      // Goal portal at GB-2
      const pulse = 0.7 + 0.3 * Math.sin(s.time * 5);
      const goalGlow = ctx.createRadialGradient(goalX, LOGICAL_H / 2, 10, goalX, LOGICAL_H / 2, 65);
      goalGlow.addColorStop(0, `rgba(255, 120, 165, ${0.85 * pulse})`);
      goalGlow.addColorStop(1, 'rgba(255, 120, 165, 0)');
      ctx.fillStyle = goalGlow;
      ctx.beginPath();
      ctx.arc(goalX, LOGICAL_H / 2, 65, 0, Math.PI * 2);
      ctx.fill();
      drawHeart(goalX, LOGICAL_H / 2 - 12, 20, '#ff7096', 1);

      // Items
      for (const it of s.escItems) {
        if (it.taken) continue;
        const by = it.y + Math.sin(s.time * 3.5 + it.bob) * 5;
        ctx.font = '24px serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.kind === 'maggi' ? '🍜' : it.kind === 'teddy' ? '🧸' : '💌', it.x, by + 8);
      }

      // Guard flashlight cones & bodies
      for (const g of s.escGuards) {
        const distracted = s.time < g.distractedUntil;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.angle);
        ctx.fillStyle = distracted ? 'rgba(255, 200, 100, 0.14)' : 'rgba(255, 240, 150, 0.25)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 148, -0.34, 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = distracted ? '#f4a261' : '#ef476f';
        ctx.beginPath();
        ctx.arc(g.x, g.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '15px serif';
        ctx.textAlign = 'center';
        ctx.fillText(distracted ? '😵' : '👮', g.x, g.y + 6);
      }

      // Player pair holding hands
      if (s.time < s.escShieldUntil) {
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.escX, s.escY, 30, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = hidden ? 0.55 : 1;
      drawAvatar(s.escX - 12, s.escY, '#3b5998', '#221728', '');
      drawAvatar(s.escX + 12, s.escY + 3, '#f06292', '#3a222a', '');
      ctx.globalAlpha = 1;

      ctx.restore();

      // Timer badge
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(LOGICAL_W - 122, 12, 108, 28, 14);
      ctx.fill();
      ctx.fillStyle = s.escTimer < 12 ? '#ff7096' : '#ffe69a';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`⏰ ${Math.max(0, Math.ceil(s.escTimer))}s left`, LOGICAL_W - 68, 30);

      ctx.fillStyle = hidden ? '#80ed99' : '#e2d9f3';
      ctx.font = 'bold 13px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(hidden ? 'Hidden in tree shadow!' : 'WASD / Arrows to run · SPACE to dash · Hide in green shadows', LOGICAL_W / 2, 438);
    };

    const updateAndDrawKiss = (dt: number) => {
      const s = simRef.current;
      s.kissCooldown = Math.max(0, s.kissCooldown - dt);
      s.kissGlow = Math.max(0, s.kissGlow - dt * 2.2);
      s.kissRadius -= dt * (62 + s.kissHits * 7);
      if (s.kissRadius < 18) {
        s.kissRadius = 128;
      }

      // Romantic dusk sky
      const g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      g.addColorStop(0, '#241132');
      g.addColorStop(0.55, '#592350');
      g.addColorStop(1, '#2b1429');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Fireflies
      for (let i = 0; i < 24; i++) {
        const fx = (i * 113 + Math.sin(s.time * 0.7 + i) * 35) % LOGICAL_W;
        const fy = 60 + ((i * 71 + Math.cos(s.time * 0.9 + i) * 28) % 300);
        const alpha = 0.25 + 0.55 * (Math.sin(s.time * 2.5 + i) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(255,220,145,${alpha})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Target glow ring
      const cx = LOGICAL_W / 2;
      const cy = LOGICAL_H / 2 - 15;
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130 + s.kissGlow * 35);
      glow.addColorStop(0, `rgba(255,140,190,${0.32 + s.kissGlow * 0.35})`);
      glow.addColorStop(1, 'rgba(255,140,190,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 130 + s.kissGlow * 35, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 224, 240, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking beat ring
      const close = Math.abs(s.kissRadius - 52) <= 20;
      ctx.strokeStyle = close ? '#ffd166' : 'rgba(255, 130, 180, 0.85)';
      ctx.lineWidth = close ? 6 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, s.kissRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Silhouettes leaning closer with each beat
      const gap = Math.max(18, 48 - s.kissHits * 6);
      drawAvatar(cx - gap, cy + 125, '#3b5998', '#221728', '');
      drawAvatar(cx + gap, cy + 125, '#f06292', '#3a222a', '');

      ctx.fillStyle = '#fff0f6';
      ctx.font = 'bold 20px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(`Aug 22 · Past AB-2  (${s.kissHits}/${s.kissTargetHits})`, cx, 62);
      ctx.font = '14px ui-sans-serif, system-ui';
      ctx.fillStyle = close ? '#ffe17d' : '#f3c6df';
      ctx.fillText(close ? 'NOW! Tap SPACE / Canvas!' : 'Tap when the glowing ring meets the white circle', cx, 428);
    };

    const updateAndDrawCatcher = (dt: number, isFinale: boolean) => {
      const s = simRef.current;
      s.catTimeLeft -= dt;
      if (s.catTimeLeft <= 0) {
        if (s.catMeter >= 65) {
          triggerChapterClear();
          return;
        }
        takeDamage(s.catX, LOGICAL_H - 65, isFinale ? 'Lights dimmed too early!' : 'Hackathon clock ran out!');
        s.catTimeLeft = 18;
      }

      let dx = s.touchDirX;
      if (s.keys['arrowleft'] || s.keys['a']) dx -= 1;
      if (s.keys['arrowright'] || s.keys['d']) dx += 1;
      s.catX = Math.max(42, Math.min(LOGICAL_W - 42, s.catX + dx * 340 * dt));

      s.catSpawnTimer -= dt;
      if (s.catSpawnTimer <= 0) {
        s.catSpawnTimer = isFinale ? 0.52 : 0.46;
        const r = Math.random();
        let obj: FallingObj;
        const x = 44 + Math.random() * (LOGICAL_W - 88);
        if (!isFinale) {
          if (r < 0.30) obj = { x, y: -24, vy: 165 + Math.random() * 85, size: 22, kind: 'code', label: '{ }', rot: 0, vrot: (Math.random() - 0.5) * 2 };
          else if (r < 0.44) obj = { x, y: -24, vy: 155 + Math.random() * 65, size: 25, kind: 'maggi', label: '🍜', rot: 0, vrot: (Math.random() - 0.5) * 0.6 };
          else if (r < 0.54) obj = { x, y: -24, vy: 170 + Math.random() * 65, size: 24, kind: 'cheese', label: '🧀', rot: 0, vrot: (Math.random() - 0.5) * 1.4 };
          else if (r < 0.65) obj = { x, y: -24, vy: 175 + Math.random() * 65, size: 24, kind: 'coffee', label: '☕', rot: 0, vrot: 0 };
          else if (r < 0.85) obj = { x, y: -24, vy: 195 + Math.random() * 90, size: 22, kind: 'bug', label: '🐛', rot: 0, vrot: 0 };
          else obj = { x, y: -24, vy: 155 + Math.random() * 75, size: 24, kind: 'sleep', label: '💤', rot: 0, vrot: 0 };
        } else {
          if (r < 0.52) obj = { x, y: -24, vy: 155 + Math.random() * 80, size: 24, kind: 'lantern', label: '🏮', rot: 0, vrot: 0 };
          else if (r < 0.78) obj = { x, y: -24, vy: 170 + Math.random() * 75, size: 24, kind: 'hibiscus', label: '🌺', rot: 0, vrot: (Math.random() - 0.5) * 2 };
          else obj = { x, y: -24, vy: 190 + Math.random() * 70, size: 24, kind: 'ticket', label: '🎬', rot: 0, vrot: 0 };
        }
        s.catObjs.push(obj);
      }

      const mult = s.time < s.catDoubleUntil ? 2 : 1;
      for (let i = s.catObjs.length - 1; i >= 0; i--) {
        const o = s.catObjs[i];
        o.y += o.vy * dt;
        o.rot += o.vrot * dt;

        if (Math.hypot(o.x - s.catX, o.y - (LOGICAL_H - 72)) < 44) {
          s.catObjs.splice(i, 1);
          if (o.kind === 'bug' || o.kind === 'sleep') {
            takeDamage(s.catX, LOGICAL_H - 80, o.kind === 'bug' ? 'Runtime Bug! 🐛' : 'Fell asleep! 💤');
          } else {
            s.combo += 1;
            s.bestCombo = Math.max(s.bestCombo, s.combo);
            const gain = o.kind === 'ticket' ? 18 : o.kind === 'maggi' ? 16 : o.kind === 'cheese' ? 13 : o.kind === 'coffee' ? 12 : o.kind === 'hibiscus' ? 14 : 11;
            s.catMeter += gain * (o.kind === 'hibiscus' || o.kind === 'maggi' ? 1 : mult > 1 ? 1.35 : 1);
            s.score += (o.kind === 'ticket' ? 160 : o.kind === 'maggi' ? 150 : o.kind === 'cheese' ? 110 : 85) * mult;
            if (o.kind === 'maggi') {
              s.catDoubleUntil = s.time + 5.5;
              s.catTimeLeft = Math.min(45, s.catTimeLeft + 4);
              if (s.hearts < 3) s.hearts += 1;
              addFloat(o.x, LOGICAL_H - 115, '2 AM Maggi Break! ×2 +4s 🍜', '#ffd166');
              spawnParticles(o.x, LOGICAL_H - 76, '#ffd166', 14, 'spark');
            } else if (o.kind === 'cheese') {
              addFloat(o.x, LOGICAL_H - 110, 'Extra Cheese! +110 🧀', '#ffe999');
            } else if (o.kind === 'hibiscus') {
              s.catDoubleUntil = s.time + 5;
              addFloat(o.x, LOGICAL_H - 110, 'Hibiscus x2! 🌺', '#ff99c8');
            } else if (o.kind === 'ticket') {
              addFloat(o.x, LOGICAL_H - 110, 'Doomsday Ticket! +160 🎬', '#ffe17d');
            } else if (o.kind === 'coffee') {
              addFloat(o.x, LOGICAL_H - 110, 'Chai Boost! +12%', '#80ed99');
            } else {
              addFloat(o.x, LOGICAL_H - 110, `+${85 * mult}`, '#e2fadb');
            }
            audioRef.current?.collect();
            spawnParticles(o.x, LOGICAL_H - 76, isFinale ? '#ffd166' : o.kind === 'maggi' ? '#ff9f1c' : '#4cd9a9', 9, isFinale ? 'heart' : 'spark');
          }
          continue;
        }
        if (o.y > LOGICAL_H + 35) s.catObjs.splice(i, 1);
      }

      s.progress = Math.min(100, (s.catMeter / s.catGoal) * 100);
      if (s.catMeter >= s.catGoal) {
        triggerChapterClear();
        return;
      }

      // Draw backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      if (isFinale) {
        bg.addColorStop(0, '#1e112e');
        bg.addColorStop(1, '#3b1c32');
      } else {
        bg.addColorStop(0, '#0f2027');
        bg.addColorStop(1, '#1d323b');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      if (isFinale) {
        // Warm sunset bokeh orbs
        for (let i = 0; i < 12; i++) {
          const bx = (i * 83 + Math.sin(s.time * 0.4 + i) * 20) % LOGICAL_W;
          const by = 110 + ((i * 57) % 210);
          const br = 22 + (i % 3) * 14;
          const bo = ctx.createRadialGradient(bx, by, 2, bx, by, br);
          bo.addColorStop(0, i % 2 === 0 ? 'rgba(255,190,120,0.14)' : 'rgba(255,120,180,0.12)');
          bo.addColorStop(1, 'rgba(255,180,120,0)');
          ctx.fillStyle = bo;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        // Rotating Ferris wheel silhouette in background
        ctx.save();
        ctx.translate(640, 260);
        ctx.strokeStyle = 'rgba(255,215,150,0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 92, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-45, 130); ctx.lineTo(0, 0); ctx.lineTo(45, 130);
        ctx.stroke();
        for (let i = 0; i < 10; i++) {
          const a = s.time * 0.25 + (i * Math.PI * 2) / 10;
          const gx = Math.cos(a) * 92;
          const gy = Math.sin(a) * 92;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(gx, gy); ctx.stroke();
          ctx.fillStyle = 'rgba(255,230,140,0.8)';
          ctx.beginPath(); ctx.arc(gx, gy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // Swaying Samvitya fairy lights
        ctx.strokeStyle = 'rgba(255,215,140,0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 40);
        ctx.quadraticCurveTo(LOGICAL_W / 2, 110 + Math.sin(s.time * 1.4) * 6, LOGICAL_W, 42);
        ctx.stroke();
        for (let i = 0; i <= 12; i++) {
          const u = i / 12;
          const lx = u * LOGICAL_W;
          const ly = (1 - u) ** 2 * 40 + 2 * (1 - u) * u * (110 + Math.sin(s.time * 1.4) * 6) + u ** 2 * 42;
          const gl = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
          gl.addColorStop(0, 'rgba(255,230,130,0.95)');
          gl.addColorStop(1, 'rgba(255,190,80,0)');
          ctx.fillStyle = gl;
          ctx.beginPath();
          ctx.arc(lx, ly, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Subtle code grid
        ctx.strokeStyle = 'rgba(76, 217, 169, 0.08)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < LOGICAL_W; gx += 40) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, LOGICAL_H); ctx.stroke();
        }
        for (let gy = 0; gy < LOGICAL_H; gy += 40) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(LOGICAL_W, gy); ctx.stroke();
        }
        // Night window with stars & crescent moon
        ctx.fillStyle = '#0a1224';
        ctx.beginPath();
        ctx.roundRect(42, 46, 175, 110, 10);
        ctx.fill();
        ctx.strokeStyle = '#2c5364';
        ctx.lineWidth = 3;
        ctx.stroke();
        for (let i = 0; i < 14; i++) {
          const a = 0.35 + 0.6 * (Math.sin(s.time * 2 + i) * 0.5 + 0.5);
          ctx.fillStyle = `rgba(255,245,205,${a})`;
          ctx.fillRect(54 + ((i * 37) % 150), 58 + ((i * 23) % 82), 2, 2);
        }
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath(); ctx.arc(178, 76, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0a1224';
        ctx.beginPath(); ctx.arc(185, 72, 13, 0, Math.PI * 2); ctx.fill();

        // Digital 02:00 AM glowing wall clock
        ctx.fillStyle = '#111a26';
        ctx.beginPath();
        ctx.roundRect(310, 32, 180, 54, 12);
        ctx.fill();
        ctx.strokeStyle = '#ff9f1c';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffcf70';
        ctx.font = 'bold 24px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('02:00 AM', 400, 62);
        ctx.fillStyle = 'rgba(255,215,150,0.8)';
        ctx.font = 'bold 10px ui-sans-serif, system-ui';
        ctx.fillText('INDORE · MAGGI TIME', 400, 77);

        // Warm late-night hackathon table with steaming Maggi bowl
        ctx.fillStyle = '#2b2029';
        ctx.fillRect(0, 342, LOGICAL_W, 118);
        const deskGlow = ctx.createRadialGradient(400, 360, 20, 400, 360, 280);
        deskGlow.addColorStop(0, 'rgba(255,180,90,0.22)');
        deskGlow.addColorStop(1, 'rgba(255,180,90,0)');
        ctx.fillStyle = deskGlow;
        ctx.fillRect(0, 240, LOGICAL_W, 220);

        // Back desk steaming Maggi bowls
        [150, 650].forEach((bx, idx) => {
          ctx.fillStyle = '#e63946';
          ctx.beginPath(); ctx.roundRect(bx - 22, 328, 44, 22, 9); ctx.fill();
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(bx - 18, 326, 36, 6);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 2;
          for (let st = -1; st <= 1; st++) {
            const off = Math.sin(s.time * 2.5 + st + idx) * 4;
            ctx.beginPath();
            ctx.moveTo(bx + st * 9, 322);
            ctx.quadraticCurveTo(bx + st * 9 + off, 308, bx + st * 9 - off * 0.5, 294);
            ctx.stroke();
          }
        });
      }

      // Falling objects
      for (const o of s.catObjs) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);
        if (o.kind === 'code') {
          ctx.fillStyle = '#4cd9a9';
          ctx.beginPath();
          ctx.roundRect(-16, -13, 32, 26, 7);
          ctx.fill();
          ctx.fillStyle = '#0d261e';
          ctx.font = 'bold 13px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(o.label, 0, 5);
        } else {
          ctx.font = '26px serif';
          ctx.textAlign = 'center';
          ctx.fillText(o.label, 0, 9);
        }
        ctx.restore();
      }

      // Player team catching together
      drawAvatar(s.catX - 18, LOGICAL_H - 68, isFinale ? '#22222e' : '#3b5998', '#1d1624', 'Yajat');
      drawAvatar(s.catX + 18, LOGICAL_H - 68, isFinale ? '#22222e' : '#f06292', '#3a222a', 'Nush');

      // Timer & boost pill
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(LOGICAL_W - 122, 12, 108, 28, 14);
      ctx.fill();
      ctx.fillStyle = s.catTimeLeft < 10 ? '#ff7096' : '#ffe69a';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`⏰ ${Math.max(0, Math.ceil(s.catTimeLeft))}s`, LOGICAL_W - 68, 30);

      ctx.fillStyle = '#e8e8f8';
      ctx.font = 'bold 13px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(
        isFinale
          ? 'Catch lanterns 🏮, hibiscus 🌺 (2×) & Doomsday tickets 🎬'
          : 'Catch code { }, 2 AM Maggi 🍜 (heal + ×2) & cheese 🧀 · Dodge 🐛 & 💤',
        LOGICAL_W / 2,
        438
      );
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const s = simRef.current;
      s.time += dt;

      if (s.hitstop > 0) {
        s.hitstop -= dt;
      } else {
        ctx.save();
        if (s.shake > 0.2) {
          ctx.translate((Math.random() - 0.5) * s.shake * 1.4, (Math.random() - 0.5) * s.shake * 1.4);
          s.shake *= Math.pow(0.015, dt);
        }

        if (s.phase === 'title') {
          drawTitleBackdrop(s.time);
        } else if (s.phase === 'playing') {
          if (s.chapterIdx === 0) updateAndDrawLibrary(dt);
          else if (s.chapterIdx === 1) updateAndDrawEscape(dt);
          else if (s.chapterIdx === 2) updateAndDrawKiss(dt);
          else if (s.chapterIdx === 3) updateAndDrawCatcher(dt, false);
          else updateAndDrawCatcher(dt, true);
        } else {
          drawTitleBackdrop(s.time);
        }

        // Particles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.life += dt;
          if (p.life >= p.maxLife) { s.particles.splice(i, 1); continue; }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          const alpha = 1 - p.life / p.maxLife;
          if (p.shape === 'heart') drawHeart(p.x, p.y, p.size, p.color, alpha);
          else {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }

        // Floating texts
        for (let i = s.floats.length - 1; i >= 0; i--) {
          const f = s.floats[i];
          f.life += dt;
          if (f.life >= f.maxLife) { s.floats.splice(i, 1); continue; }
          f.y += f.vy * dt;
          ctx.globalAlpha = Math.max(0, 1 - f.life / f.maxLife);
          ctx.font = 'bold 14px ui-sans-serif, system-ui';
          ctx.textAlign = 'center';
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
          ctx.globalAlpha = 1;
        }

        if (s.flash > 0.01) {
          ctx.fillStyle = s.flashColor;
          ctx.globalAlpha = s.flash;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          ctx.globalAlpha = 1;
          s.flash *= Math.pow(0.02, dt);
        }

        ctx.restore();
      }

      if (s.phase === 'playing') syncHud(false);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [addFloat, spawnParticles, syncHud, takeDamage, triggerChapterClear]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  const cycleOutfit = () => {
    const order: OutfitSet[] = ['auto', 'samvitya', 'traditional', 'squid'];
    const next = order[(order.indexOf(outfit) + 1) % order.length];
    setOutfit(next);
    simRef.current.outfit = next;
    audioRef.current?.noteTick();
  };

  const chapter = CHAPTERS[chapterIdx];
  const grade = score >= 1900 ? 'S+' : score >= 1450 ? 'S' : score >= 1000 ? 'A' : 'B';

  return (
    <div className="rounded-3xl border border-white/15 bg-[#171024]/95 shadow-2xl overflow-hidden text-white">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-white/[0.03]">
        <div className="flex items-center gap-3">
          <span className="text-xl">{phase === 'playing' ? chapter.emoji : '✨'}</span>
          <div>
            <h3 className="font-bold text-sm sm:text-base leading-tight">
              Stolen Minutes <span className="text-[#ff85a2] font-normal">· Our 2026</span>
            </h3>
            <p className="text-[11px] font-mono text-white/60">
              {phase === 'playing' ? `Chapter ${chapter.num}/5 · ${chapter.title} (${chapter.date})` : `Best: ${save.bestScore} · Stickers: ${save.stickers.length}/5`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          {phase === 'playing' && (
            <>
              <span className="px-2.5 py-1 rounded-full bg-white/10">
                {'❤️'.repeat(Math.max(0, hearts))}{'🤍'.repeat(Math.max(0, 3 - hearts))}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-[#ffe17d]">
                {score} pts
              </span>
              {combo > 1 && (
                <span className="px-2.5 py-1 rounded-full bg-[#ff7096]/25 text-[#ff9bb5] font-bold">
                  ×{combo}
                </span>
              )}
            </>
          )}
          <button
            onClick={cycleOutfit}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-[0.97] transition-[transform,background-color] duration-150"
            title="Switch matching outfit set"
          >
            {OUTFIT_LABELS[outfit]}
          </button>
          <button
            onClick={toggleMute}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-[0.97] transition-[transform,background-color] duration-150"
            title="Toggle sound"
          >
            {muted ? '🔇' : '🔊'}
          </button>
          {phase !== 'title' && (
            <button
              onClick={() => {
                simRef.current.phase = 'title';
                setPhase('title');
              }}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-[0.97] transition-[transform,background-color] duration-150"
            >
              Menu
            </button>
          )}
        </div>
      </div>

      {/* Chapter Progress Bar */}
      {phase === 'playing' && (
        <div className="h-1.5 w-full bg-white/10">
          <div
            className="h-full transition-[width] duration-150"
            style={{ width: `${progress}%`, backgroundColor: chapter.accent }}
          />
        </div>
      )}

      {/* Canvas Stage */}
      <div className="relative w-full aspect-[800/460] bg-[#140d1e] select-none touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={() => {
            if (phase === 'playing') {
              if (chapterIdx === 0) simRef.current.holdAction = true;
              else if (chapterIdx === 2) triggerPrimaryAction();
            }
          }}
          onPointerUp={() => {
            if (chapterIdx === 0) simRef.current.holdAction = false;
          }}
          onPointerLeave={() => {
            if (chapterIdx === 0) simRef.current.holdAction = false;
          }}
          className="w-full h-full block"
        />

        <AnimatePresence>
          {phase === 'title' && (
            <motion.div
              key="title"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#170f26]/70 via-[#170f26]/55 to-[#170f26]/85"
            >
              <span className="text-[11px] font-mono tracking-widest uppercase text-[#ff9bb5] mb-2">
                5 Playable Chapters · Our Real Story
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
                Stolen Minutes
              </h2>
              <p className="text-xs sm:text-sm text-white/75 max-w-md mb-5">
                Relive Central Library staring dates, the 8 PM guard escape to GB-2, August 22 past AB-2, our Indore hackathon win, and Samvitya fairy lights.
              </p>

              <button
                onClick={() => startGame(0, false)}
                className="px-7 py-3 rounded-2xl bg-gradient-to-r from-[#ff5c8a] to-[#c77dff] text-white font-bold text-sm shadow-lg hover:brightness-110 active:scale-[0.97] transition-[transform,filter] duration-150 mb-5"
              >
                ▶ Play Full 2026 Story
              </button>

              {/* Quick chapter jump chips */}
              <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                {CHAPTERS.map((ch, idx) => {
                  const unlocked = save.stickers.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      onClick={() => startGame(idx, true)}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium active:scale-[0.97] transition-[transform,background-color] duration-150 flex items-center gap-1.5"
                    >
                      <span>{ch.emoji}</span>
                      <span>{ch.num}. {ch.title}</span>
                      {unlocked && <span className="text-[#ffe17d]">★</span>}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {phase === 'chapter_clear' && (
            <motion.div
              key="clear"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#140d1e]/85 backdrop-blur-sm"
            >
              <div className="text-4xl mb-2">{chapter.emoji}</div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#ffe17d] mb-1">
                Sticker Unlocked: {chapter.sticker}
              </p>
              <h3 className="text-2xl font-bold mb-1">
                {chapter.title} Cleared!
              </h3>
              <p className="text-sm text-white/75 mb-4">{chapter.stickerDesc}</p>
              <p className="text-xs italic text-[#ffb3c6] mb-5 max-w-sm">{lastQuote}</p>
              <button
                onClick={nextChapter}
                className="px-6 py-2.5 rounded-2xl bg-white text-[#1b1228] font-bold text-sm hover:bg-white/90 active:scale-[0.97] transition-[transform,background-color] duration-150"
              >
                {singleChapterMode || chapterIdx >= CHAPTERS.length - 1 ? 'See 2026 Postcard →' : `Next: ${CHAPTERS[chapterIdx + 1].title} →`}
              </button>
            </motion.div>
          )}

          {phase === 'gameover' && (
            <motion.div
              key="over"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#140d1e]/85 backdrop-blur-sm"
            >
              <div className="text-4xl mb-2">🥺</div>
              <h3 className="text-2xl font-bold mb-1">Caught!</h3>
              <p className="text-sm text-white/75 mb-4">
                Fine: 100 forehead kisses before trying again.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => startGame(chapterIdx, singleChapterMode)}
                  className="px-5 py-2.5 rounded-2xl bg-[#ff5c8a] text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150"
                >
                  Retry Chapter
                </button>
                <button
                  onClick={() => startGame(0, false)}
                  className="px-5 py-2.5 rounded-2xl bg-white/10 text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150"
                >
                  Restart Story
                </button>
              </div>
            </motion.div>
          )}

          {phase === 'victory' && (
            <motion.div
              key="victory"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#170f24]/92 backdrop-blur-sm"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-[#ffe17d] mb-1">
                2026 Keepsake Postcard
              </span>
              <h3 className="text-3xl font-extrabold mb-1">
                Grade {grade} · {score} pts
              </h3>
              <p className="text-xs text-white/70 mb-4">
                Best Combo ×{bestCombo} · Stickers {save.stickers.length}/5
              </p>
              <div className="flex flex-wrap justify-center gap-2 mb-5 max-w-md">
                {CHAPTERS.map((ch) => (
                  <span
                    key={ch.id}
                    className={`px-3 py-1 rounded-full text-xs border ${
                      save.stickers.includes(ch.id)
                        ? 'bg-[#ffe17d]/15 border-[#ffe17d]/45 text-[#ffe9a8]'
                        : 'bg-white/5 border-white/10 text-white/40'
                    }`}
                  >
                    {ch.emoji} {ch.sticker}
                  </span>
                ))}
              </div>
              <p className="text-xs italic text-[#ffb3c6] mb-5 max-w-sm">
                “From a guitar song and fake dating to Indore trophies, fairy lights, and Avengers: Doomsday — still picking you every single day.”
              </p>
              <button
                onClick={() => startGame(0, false)}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#ff5c8a] to-[#c77dff] text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150"
              >
                Play Again ↻
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Touch & Quick Action Controls */}
      {phase === 'playing' && (
        <div className="px-4 py-3 border-t border-white/10 bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
          {chapterIdx === 0 && (
            <div className="flex items-center gap-3 w-full justify-center">
              <button
                onPointerDown={() => { simRef.current.holdAction = true; }}
                onPointerUp={() => { simRef.current.holdAction = false; }}
                onPointerLeave={() => { simRef.current.holdAction = false; }}
                className="px-5 py-2.5 rounded-2xl bg-[#f5b041] text-[#1a1222] font-bold text-xs active:scale-[0.97] transition-transform duration-150"
              >
                👀 Hold to Stare
              </button>
              <button
                onClick={triggerPrimaryAction}
                className="px-5 py-2.5 rounded-2xl bg-[#ff7096] text-white font-bold text-xs active:scale-[0.97] transition-transform duration-150"
              >
                💌 Pass Sticky Note (E)
              </button>
            </div>
          )}

          {chapterIdx === 1 && (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { label: '←', x: -1, y: 0 },
                  { label: '↑', x: 0, y: -1 },
                  { label: '↓', x: 0, y: 1 },
                  { label: '→', x: 1, y: 0 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    onPointerDown={() => {
                      simRef.current.touchDirX = btn.x;
                      simRef.current.touchDirY = btn.y;
                    }}
                    onPointerUp={() => {
                      simRef.current.touchDirX = 0;
                      simRef.current.touchDirY = 0;
                    }}
                    onPointerLeave={() => {
                      simRef.current.touchDirX = 0;
                      simRef.current.touchDirY = 0;
                    }}
                    className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-sm active:scale-[0.95] transition-transform duration-100"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <button
                onClick={triggerPrimaryAction}
                className="px-5 py-2.5 rounded-2xl bg-[#ff7096] text-white font-bold text-xs active:scale-[0.97] transition-transform duration-150"
              >
                ⚡ Dash (Space)
              </button>
            </div>
          )}

          {chapterIdx === 2 && (
            <div className="flex items-center justify-center w-full">
              <button
                onClick={triggerPrimaryAction}
                className="px-7 py-2.5 rounded-2xl bg-gradient-to-r from-[#ff7096] to-[#e082ff] text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150"
              >
                💋 Tap on the Ring ({kissCount}/5)
              </button>
            </div>
          )}

          {(chapterIdx === 3 || chapterIdx === 4) && (
            <div className="flex items-center justify-center gap-4 w-full">
              <button
                onPointerDown={() => { simRef.current.touchDirX = -1; }}
                onPointerUp={() => { simRef.current.touchDirX = 0; }}
                onPointerLeave={() => { simRef.current.touchDirX = 0; }}
                className="px-8 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 font-bold text-sm active:scale-[0.96] transition-transform duration-100"
              >
                ← Move Left
              </button>
              <button
                onPointerDown={() => { simRef.current.touchDirX = 1; }}
                onPointerUp={() => { simRef.current.touchDirX = 0; }}
                onPointerLeave={() => { simRef.current.touchDirX = 0; }}
                className="px-8 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 font-bold text-sm active:scale-[0.96] transition-transform duration-100"
              >
                Move Right →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
