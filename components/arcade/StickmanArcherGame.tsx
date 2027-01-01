'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Snowflake,
  Zap,
  Pause,
  Play,
  RotateCcw,
  Anchor,
  Fan,
  Shield,
  Skull,
  Home,
  Maximize2,
  Minimize2,
  Users,
  User,
  Wifi,
  Volume2,
  VolumeX,
  Wind,
  Trophy,
  Music,
  Orbit,
  Crosshair,
  GitFork,
  Award,
  Target,
} from 'lucide-react';
import { ArcherAudio } from '@/lib/archerAudio';
import { ArcherNetSession, type DuelPacket, type NetRole, type NetStatus } from '@/features/stickman/network';
import { buildCoopWave, nearestCoopTargetX } from '@/features/stickman/coop';
import { createRig, stepRig, impulseRig } from '@/features/stickman/physics';
import { getBossMeta, getEnemyHpBase, getEnemyColors } from '@/features/stickman/enemies';
import { drawBullseyeTarget, drawPlayerBuffAuras, drawEmoteBubbles } from '@/features/stickman/render';
import type {
  Platform,
  StuckArrow,
  RagdollPart,
  RagdollRig,
  Enemy,
  Pickup,
  Arrow,
  HomingOrb,
  Particle,
  FloatingText,
  ChainBolt,
  HookTether,
  Shockwave,
} from '@/features/stickman/types';
import {
  ACHIEVEMENTS,
  ARROW_TRAILS,
  ActiveSpellId,
  BOW_SKINS,
  BossArchetype,
  CONFIG,
  COSMETICS,
  COSMETIC_PACKS,
  CosmeticSlot,
  DEFAULT_SAVE,
  EnemyKind,
  PickupKind,
  SPELL_UPGRADE_META,
  SaveData,
  ScreenState,
  SpellId,
  UpgradeId,
  WAVE_MODIFIERS,
  WaveModifier,
  computeStats,
  getCosmetic,
  getPackIndividualCost,
  getSpellEffectiveStats,
  getSpellUpgradeCost,
  getUpgradeCost,
  loadSave,
  persistSave,
} from '@/lib/archerConfig';

export default function StickmanArcherGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [save, setSave] = useState<SaveData>(DEFAULT_SAVE);
  const [screen, setScreen] = useState<ScreenState>('home');
  const [gameMode, setGameMode] = useState<'ai' | 'pvp'>('ai');
  const [roomCode, setRoomCode] = useState('NUSH');
  const [netStatus, setNetStatus] = useState<NetStatus>('idle');
  const [netDetail, setNetDetail] = useState('');
  const [netRole, setNetRole] = useState<NetRole>('host');
  const netRef = useRef<ArcherNetSession | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastDeathSummary, setLastDeathSummary] = useState<{
    wave: number;
    kills: number;
    reason: string;
    isPvp?: boolean;
    won?: boolean;
    shots?: number;
    hits?: number;
    headshots?: number;
    deflects?: number;
    bestCombo?: number;
    damageDealt?: number;
  } | null>(null);
  const [selectedStartSpell, setSelectedStartSpell] = useState<SpellId>('ember');
  const [equalStats, setEqualStats] = useState(false);
  const equalStatsRef = useRef(false);
  equalStatsRef.current = equalStats;
  const [pvpStyle, setPvpStyle] = useState<'duel' | 'coop'>('duel');
  const pvpStyleRef = useRef<'duel' | 'coop'>('duel');
  pvpStyleRef.current = pvpStyle;
  const [upgradeTab, setUpgradeTab] = useState<'core' | 'mastery' | 'style' | 'trophies'>('core');
  const [styleSlot, setStyleSlot] = useState<'packs' | CosmeticSlot | 'trail' | 'bow'>('packs');
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [rematchReady, setRematchReady] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);
  const [pvpScore, setPvpScore] = useState({ me: 0, peer: 0 });
  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      ArcherAudio.muted = next;
      if (!next) ArcherAudio.click();
      return next;
    });
  }, []);
  const toggleMusic = useCallback(() => {
    const next = ArcherAudio.toggleMusic();
    setMusicOn(next);
  }, []);

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    try {
      const el = containerRef.current;
      if (el && el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen().catch(() => {});
      }
    } catch {}
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) exitFullscreen();
    else enterFullscreen();
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => (prev ? false : prev));
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const [hud, setHud] = useState({
    hp: CONFIG.playerBaseHp,
    maxHp: CONFIG.playerBaseHp,
    stamina: CONFIG.playerBaseStamina,
    maxStamina: CONFIG.playerBaseStamina,
    armor: CONFIG.playerBaseArmor,
    wave: 1,
    coins: DEFAULT_SAVE.coins,
    kills: 0,
    enemiesLeft: 0,
    activeSpell: 'none' as SpellId,
    cdEmber: 0,
    cdFrost: 0,
    cdStorm: 0,
    cdChainsaw: 0,
    cdHook: 0,
    cdVortex: 0,
    cdRail: 0,
    cdCluster: 0,
    cdDash: 0,
    cdRapid: 0,
    rapidActive: 0,
    shieldReady: false,
    berserkTimer: 0,
    tripleTimer: 0,
    bossHp: 0,
    bossMaxHp: 0,
    bossName: '',
    waveBanner: '',
    waveModifier: 'none' as WaveModifier,
    isPractice: false,
    wind: 0,
    combo: 0,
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

  const getStats = (s: SaveData) => computeStats(s, simRef.current.isPvp && equalStatsRef.current);

  const simRef = useRef({
    screen: 'home' as ScreenState,
    wave: 1,
    kills: 0,
    enemyId: 1,
    pickupId: 1,

    // Player physics state
    playerX: CONFIG.playerX,
    playerY: CONFIG.playerPlatY,
    playerVx: 0,
    playerVy: 0,
    playerFalling: false,
    playerFallRot: 0,
    playerGrounded: true,
    playerHp: CONFIG.playerBaseHp,
    playerMaxHp: CONFIG.playerBaseHp,
    playerStamina: CONFIG.playerBaseStamina,
    playerMaxStamina: CONFIG.playerBaseStamina,
    playerAngle: -0.38,
    playerHitFlash: 0,
    playerBurnTicks: 0,
    playerBurnTimer: 0,
    playerSlowTimer: 0,
    playerStunTimer: 0,
    playerRig: createRig(),
    playerStuck: [] as StuckArrow[],

    // World entities
    platforms: [] as Platform[],
    enemies: [] as Enemy[],
    enemyQueue: [] as Enemy[],
    pickups: [] as Pickup[],
    arrows: [] as Arrow[],
    orbs: [] as HomingOrb[],
    ragdolls: [] as RagdollPart[],
    particles: [] as Particle[],
    texts: [] as FloatingText[],
    bolts: [] as ChainBolt[],
    tethers: [] as HookTether[],
    waves: [] as Shockwave[],

    // Wave pacing (no mid-wave menu popup!)
    waveClearTimer: 0,
    waveBannerText: '',
    waveBannerTimer: 0,
    pickupTimer: 2.2,
    waveAppleCount: 0,
    waveMaggiCount: 0,
    waveBombCount: 0,

    // Wind & Combo mechanics
    wind: 0,
    windTarget: 0,
    windTimer: 7.5,
    combo: 0,
    comboTimer: 0,
    hitstop: 0,

    // Spells & cooldowns
    activeSpell: 'none' as SpellId,
    cdEmber: 0,
    cdFrost: 0,
    cdStorm: 0,
    cdChainsaw: 0,
    cdHook: 0,
    cdVortex: 0,
    cdRail: 0,
    cdCluster: 0,
    cdDash: 0,
    dashTimer: 0,
    dashDir: 1,
    lastTapKey: '' as '' | 'left' | 'right',
    lastTapTime: 0,
    lastCanvasTapTime: 0,
    cdRapid: 0,
    rapidTimer: 0,
    rapidFireTick: 0,

    // Buffs, modes, modifiers & run stats
    playerShield: false,
    berserkTimer: 0,
    tripleTimer: 0,
    isPractice: false,
    waveModifier: 'none' as WaveModifier,
    runShots: 0,
    runHits: 0,
    runHeadshots: 0,
    runDeflects: 0,
    runBestCombo: 0,
    runDamage: 0,
    emotes: [] as { who: 'player' | 'remote'; text: string; life: number; maxLife: number }[],

    // Input & camera
    isPvp: false,
    isCoop: false,
    netRole: 'host' as NetRole,
    netSyncTimer: 0,
    remotePlayer: {
      hasState: false,
      x: 955,
      y: CONFIG.playerPlatY,
      targetX: 955,
      targetY: CONFIG.playerPlatY,
      vx: 0,
      angle: Math.PI - 0.38,
      targetAngle: Math.PI - 0.38,
      hp: CONFIG.playerBaseHp,
      maxHp: CONFIG.playerBaseHp,
      stamina: CONFIG.playerBaseStamina,
      maxStamina: CONFIG.playerBaseStamina,
      armorLv: 0,
      walkPhase: 0,
      hitFlash: 0,
      dragging: false,
      pullRatio: 0,
      targetPullRatio: 0,
      activeSpell: 'none' as SpellId,
      burning: false,
      slowed: false,
      rig: createRig(),
      stuckArrows: [] as StuckArrow[],
    },
    moveLeft: false,
    moveRight: false,
    walkPhase: 0,
    dragging: false,
    dragStart: { x: 0, y: 0 },
    dragVec: { dx: -105, dy: 52 },
    targetAngle: -0.38,
    camX: 0,
    camTargetX: 0,
    shake: 0,
    slowMoTimer: 0,
    hudTimer: 0,
    time: 0,
  });

  const spawnPickupInternal = useCallback((forcedKind?: PickupKind) => {
    const sim = simRef.current;
    // Ensure apple & maggi each appear at least 2–3 times per wave, plus bombs in between
    let kind: PickupKind = forcedKind || 'apple';
    if (!forcedKind) {
      if (sim.waveAppleCount < 2) kind = 'apple';
      else if (sim.waveMaggiCount < 2) kind = 'maggi';
      else if (sim.waveBombCount < 1) kind = 'bomb';
      else {
        const r = Math.random();
        if (sim.waveModifier === 'bombrain' && r < 0.48) kind = 'bomb';
        else if (r < 0.28) kind = 'apple';
        else if (r < 0.56) kind = 'maggi';
        else if (r < 0.72) kind = 'bomb';
        else if (r < 0.82) kind = 'shield';
        else if (r < 0.91) kind = 'berserk';
        else kind = 'triple';
      }
    }

    if (kind === 'apple') sim.waveAppleCount += 1;
    else if (kind === 'maggi') sim.waveMaggiCount += 1;
    else sim.waveBombCount += 1;

    // Spawn inside frame (rises up gently, hovers 3–4 seconds, then floats back up & out!)
    // In 2P Online, only Host spawns and broadcasts so both screens stay in sync.
    if (sim.isPvp && sim.netRole !== 'host') return;
    const x = 340 + Math.random() * 520;
    const targetY = kind === 'bomb' ? 245 + Math.random() * 145 : 145 + Math.random() * 140;
    const holdDuration = 3.2 + Math.random() * 0.9; // 3.2s – 4.1s on screen
    const vx = (Math.random() - 0.5) * 18;
    const id = sim.pickupId++;

    sim.pickups.push({
      id,
      kind,
      x,
      y: CONFIG.worldH + 45,
      baseY: targetY,
      vx,
      phase: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 0.75 + holdDuration + 0.9,
      holdDuration,
    });
    if (sim.isPvp && sim.netRole === 'host') {
      netRef.current?.send({ type: 'pickup', id, kind, x, targetY, vx, holdDuration });
    }
  }, []);

  const buildWave = useCallback((w: number) => {
    const sim = simRef.current;
    sim.wave = w;
    sim.arrows = [];
    sim.orbs = [];
    sim.enemies = [];
    sim.enemyQueue = [];
    sim.pickups = [];
    sim.waveAppleCount = 0;
    sim.waveMaggiCount = 0;
    sim.waveBombCount = 0;
    sim.pickupTimer = 1.8;

    // Keep player tower platform sturdy and centered at CONFIG.playerX
    sim.platforms = [
      {
        x: CONFIG.playerX - CONFIG.playerPlatW / 2,
        y: CONFIG.playerPlatY,
        w: CONFIG.playerPlatW,
        isPlayerTower: true,
      },
    ];

    const isBoss = w % 5 === 0;
    const modList: WaveModifier[] = ['bigheads', 'lowgrav', 'stormwind', 'bombrain'];
    sim.waveModifier = !isBoss && w >= 3 && w % 3 === 0 ? modList[(Math.floor(w / 3) - 1) % modList.length] : 'none';
    if (isBoss) {
      const px = 815;
      const py = 405;
      const pw = 210;
      const bossId = sim.enemyId++;
      const bossCycle: BossArchetype[] = ['warlord', 'wizard', 'pyro'];
      const bossType = bossCycle[(Math.floor(w / 5) - 1) % bossCycle.length];
      const bossName =
        bossType === 'wizard' ? 'STORM WIZARD' : bossType === 'pyro' ? 'PYRO KING' : 'IRON WARLORD';
      const bossHat =
        bossType === 'wizard' ? '#38BDF8' : bossType === 'pyro' ? '#FB923C' : '#D6B98C';
      const bossCape =
        bossType === 'wizard' ? '#1E3A8A' : bossType === 'pyro' ? '#9A3412' : '#991B1B';
      sim.platforms.push({
        x: px - pw / 2,
        y: py,
        w: pw,
        ownerId: bossId,
        baseX: px - pw / 2,
        baseY: py,
        moveAmp: bossType === 'wizard' ? 28 : 14,
        moveSpeed: bossType === 'wizard' ? 1.1 : 0.7,
        movePhase: 0,
      });
      const bossHp = 240 + w * 48;
      const bossArmor = bossType === 'warlord' ? 120 + w * 22 : 80 + w * 16;
      sim.enemies.push({
        id: bossId,
        kind: 'boss',
        bossType,
        bossName,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        baseY: py,
        platX: px - pw / 2,
        platW: pw,
        falling: false,
        fallRot: 0,
        hp: bossHp,
        maxHp: bossHp,
        armorHp: bossArmor,
        maxArmorHp: bossArmor,
        atkCooldown: 2.3,
        atkInterval: Math.max(1.4, 2.75 - w * 0.04),
        patternFlip: 0,
        drawAngle: Math.PI - 0.35,
        burnTicks: 0,
        burnTimer: 0,
        slowTimer: 0,
        hitFlash: 0,
        bobPhase: 0,
        hatColor: bossHat,
        capeColor: bossCape,
        stuckArrows: [],
        teleportTimer: bossType === 'wizard' ? 4.8 : 0,
      });

      // Spawn a floating winged apple + bomb on boss wave right away
      spawnPickupInternal('apple');
      spawnPickupInternal('bomb');

      if (w >= 5) {
        const bx = 590;
        const by = 195;
        sim.enemyQueue.push({
          id: sim.enemyId++,
          kind: 'bat',
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          baseY: by,
          platX: 0,
          platW: 0,
          falling: false,
          fallRot: 0,
          hp: 48 + w * 8,
          maxHp: 48 + w * 8,
          atkCooldown: 2.6,
          atkInterval: 3.1,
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
    } else {
      // Staggered wave queue: waves 1–2 spawn strictly ONE BY ONE!
      const count = Math.min(5, 2 + Math.floor(w / 2));
      const slots = [
        { x: 640, y: 430 },
        { x: 785, y: 315 },
        { x: 925, y: 425 },
        { x: 685, y: 225 },
        { x: 865, y: 220 },
      ];

      for (let i = 0; i < count; i++) {
        const slot = slots[i % slots.length];
        const jitterX = (Math.random() - 0.5) * 44;
        const jitterY = (Math.random() - 0.5) * 28;
        const ex = slot.x + jitterX;
        const ey = Math.max(185, Math.min(475, slot.y + jitterY));

        let kind: EnemyKind = 'archer';
        const r = Math.random();
        if (w >= 4 && r > 0.87) kind = 'sniper';
        else if (w >= 3 && r > 0.77) kind = 'bomber';
        else if (w >= 4 && r > 0.68 && i > 0) kind = 'healer';
        else if (w >= 2 && r > 0.56) kind = 'bat';
        else if (w >= 2 && r > 0.36) kind = 'shield';
        else if (w >= 3 && r > 0.2 && i === count - 1) kind = 'mage';

        const pw = kind === 'shield' ? 114 : 102;
        const platX = ex - pw / 2;

        // Easier early-wave HP scaling
        const hpBase =
          kind === 'shield'
            ? 84
            : kind === 'mage'
              ? 64
              : kind === 'healer'
                ? 58
                : kind === 'bomber'
                  ? 62
                  : kind === 'sniper'
                    ? 54
                    : kind === 'bat'
                      ? 44
                      : 58;
        const hp = Math.round(hpBase + (w - 1) * 14);
        const maxShieldHp = kind === 'shield' ? Math.round(65 + w * 16) : 0;
        const maxArmorHp =
          kind === 'shield' ? Math.round(28 + w * 10) : w >= 2 && kind !== 'bat' ? Math.round(20 + (w - 1) * 10) : 0;

        const enemy: Enemy = {
          id: sim.enemyId++,
          kind,
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          baseY: ey,
          platX,
          platW: pw,
          falling: false,
          fallRot: 0,
          hp,
          maxHp: hp,
          armorHp: maxArmorHp,
          maxArmorHp,
          shieldHp: maxShieldHp,
          maxShieldHp,
          atkCooldown: 2.4 + Math.random() * 1.1,
          atkInterval: Math.max(1.85, 3.85 - (w - 1) * 0.22),
          patternFlip: 0,
          drawAngle: Math.PI - 0.35,
          burnTicks: 0,
          burnTimer: 0,
          slowTimer: 0,
          hitFlash: 0,
          bobPhase: Math.random() * Math.PI * 2,
          hatColor:
            kind === 'mage'
              ? '#38BDF8'
              : kind === 'shield'
                ? '#94A3B8'
                : kind === 'sniper'
                  ? '#F43F5E'
                  : kind === 'bomber'
                    ? '#FB923C'
                    : kind === 'healer'
                      ? '#34D399'
                      : '#E11D48',
          capeColor:
            kind === 'mage'
              ? '#1E3A8A'
              : kind === 'shield'
                ? '#475569'
                : kind === 'sniper'
                  ? '#881337'
                  : kind === 'bomber'
                    ? '#9A3412'
                    : kind === 'healer'
                      ? '#065F46'
                      : '#881337',
          stuckArrows: [],
          laserTimer: 0,
          healTimer: kind === 'healer' ? 3.5 : 0,
        };

        // First enemy enters immediately; remaining wait in queue!
        if (i === 0) {
          if (enemy.kind !== 'bat') {
            sim.platforms.push({
              x: enemy.platX,
              y: enemy.y,
              w: enemy.platW,
              ownerId: enemy.id,
              baseX: enemy.platX,
              baseY: enemy.y,
              moveAmp: w >= 3 ? 16 : 0,
              moveSpeed: 0.9 + Math.random() * 0.6,
              movePhase: Math.random() * Math.PI * 2,
            });
          }
          sim.enemies.push(enemy);
        } else {
          sim.enemyQueue.push(enemy);
        }
      }

      // Immediately guarantee an apple & bomb appear early so the wave feels alive
      spawnPickupInternal('apple');
      setTimeout(() => {
        if (simRef.current.screen === 'playing' && simRef.current.wave === w) {
          spawnPickupInternal('bomb');
        }
      }, 2800);
    }

    const modLabel = sim.waveModifier !== 'none' ? ` · ${WAVE_MODIFIERS[sim.waveModifier].label}` : '';
    const bossTitle = isBoss ? sim.enemies[0]?.bossName || 'BOSS' : '';
    sim.waveBannerText = isBoss ? `WAVE ${w} · ${bossTitle}!` : `WAVE ${w}${modLabel}`;
    sim.waveBannerTimer = 2.4;
  }, [spawnPickupInternal]);

  const unlockAchievement = useCallback(
    (id: string) => {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (!def || saveRef.current.achievements.includes(id)) return;
      ArcherAudio.achievement();
      updateSave((s) =>
        s.achievements.includes(id)
          ? s
          : {
              ...s,
              coins: s.coins + def.reward,
              achievements: [...s.achievements, id],
            }
      );
      simRef.current.texts.push({
        x: CONFIG.worldW * 0.5,
        y: 120,
        text: `${def.emoji} ${def.title} (+${def.reward})`,
        color: '#FDE047',
        life: 2.2,
        maxLife: 2.2,
        big: true,
      });
    },
    [updateSave]
  );

  const advanceChallenge = useCallback(
    (id: string, amt = 1) => {
      updateSave((s) => {
        let bonus = 0;
        const next = s.challenges.map((c) => {
          if (c.id !== id || c.claimed) return c;
          const p = Math.min(c.target, c.progress + amt);
          if (p >= c.target) {
            bonus += c.reward;
            ArcherAudio.achievement();
            return { ...c, progress: p, claimed: true };
          }
          return { ...c, progress: p };
        });
        if (bonus > 0) {
          simRef.current.texts.push({
            x: CONFIG.worldW * 0.5,
            y: 155,
            text: `CHALLENGE DONE! +${bonus}g`,
            color: '#34D399',
            life: 2.0,
            maxLife: 2.0,
            big: true,
          });
        }
        return { ...s, coins: s.coins + bonus, challenges: next };
      });
    },
    [updateSave]
  );

  const triggerDash = useCallback((dir: number) => {
    const sim = simRef.current;
    if (sim.screen !== 'playing' || sim.playerFalling || sim.cdDash > 0 || sim.playerStunTimer > 0) return;
    sim.dashDir = dir >= 0 ? 1 : -1;
    sim.dashTimer = CONFIG.dashDuration;
    sim.cdDash = CONFIG.dashCooldown;
    sim.playerVx = sim.dashDir * CONFIG.dashSpeed;
    ArcherAudio.dash();
    for (let i = 0; i < 8; i++) {
      sim.particles.push({
        x: sim.playerX,
        y: sim.playerY - 10 - Math.random() * 44,
        vx: -sim.dashDir * (60 + Math.random() * 110),
        vy: (Math.random() - 0.5) * 60,
        color: '#E0F2FE',
        life: 0.25 + Math.random() * 0.15,
        maxLife: 0.4,
        size: 3 + Math.random() * 2.5,
      });
    }
  }, []);

  const sendPvpEmote = useCallback((emoji: string) => {
    const sim = simRef.current;
    sim.emotes.push({ who: 'player', text: emoji, life: 2.1, maxLife: 2.1 });
    if (sim.isPvp) {
      netRef.current?.send({ type: 'emote', emoji });
    }
    ArcherAudio.click();
    setShowEmotes(false);
  }, []);

  const startPracticeMode = useCallback(() => {
    ArcherAudio.jump();
    const st = getStats(saveRef.current);
    const sim = simRef.current;
    sim.isPvp = false;
    sim.isCoop = false;
    sim.isPractice = true;
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.waveModifier = 'none';
    sim.playerX = CONFIG.playerX;
    sim.playerY = CONFIG.playerPlatY;
    sim.playerVx = 0;
    sim.playerVy = 0;
    sim.playerFalling = false;
    sim.playerFallRot = 0;
    sim.playerGrounded = true;
    sim.playerHp = st.maxHp;
    sim.playerMaxHp = st.maxHp;
    sim.playerStamina = st.maxStamina;
    sim.playerMaxStamina = st.maxStamina;
    sim.playerStuck = [];
    sim.arrows = [];
    sim.orbs = [];
    sim.pickups = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.tethers = [];
    sim.waves = [];
    sim.enemyQueue = [];
    sim.enemies = [];
    sim.platforms = [
      { x: CONFIG.playerX - CONFIG.playerPlatW / 2, y: CONFIG.playerPlatY, w: CONFIG.playerPlatW, isPlayerTower: true },
    ];
    // Spawn 3 moving bullseye targets
    const spots = [
      { x: 640, y: 310 },
      { x: 800, y: 210 },
      { x: 920, y: 400 },
    ];
    spots.forEach((pt, idx) => {
      sim.enemies.push({
        id: sim.enemyId++,
        kind: 'target',
        x: pt.x,
        y: pt.y,
        vx: 0,
        vy: 0,
        baseY: pt.y,
        platX: pt.x - 28,
        platW: 56,
        falling: false,
        fallRot: 0,
        hp: 40,
        maxHp: 40,
        atkCooldown: 99,
        atkInterval: 99,
        patternFlip: 0,
        drawAngle: Math.PI,
        burnTicks: 0,
        burnTimer: 0,
        slowTimer: 0,
        hitFlash: 0,
        bobPhase: idx * 2.1,
        hatColor: '#EF4444',
        capeColor: '#FFF1F2',
        stuckArrows: [],
      });
    });
    sim.activeSpell = selectedStartSpell;
    sim.cdEmber = 0; sim.cdFrost = 0; sim.cdStorm = 0; sim.cdChainsaw = 0; sim.cdHook = 0;
    sim.cdVortex = 0; sim.cdRail = 0; sim.cdCluster = 0; sim.cdDash = 0; sim.cdRapid = 0;
    sim.playerShield = false; sim.berserkTimer = 0; sim.tripleTimer = 0;
    sim.runShots = 0; sim.runHits = 0; sim.runHeadshots = 0; sim.runDeflects = 0; sim.runBestCombo = 0; sim.runDamage = 0;
    sim.waveBannerText = 'PRACTICE RANGE · HIT TARGETS!';
    sim.waveBannerTimer = 2.2;
    setLastDeathSummary(null);
    setScreen('playing');
    enterFullscreen();
  }, [selectedStartSpell, enterFullscreen]);

  const startNewGame = useCallback(() => {
    ArcherAudio.jump();
    const st = getStats(saveRef.current);
    const sim = simRef.current;
    sim.isPvp = false;
    sim.isCoop = false;
    sim.isPractice = false;
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.playerX = CONFIG.playerX;
    sim.playerY = CONFIG.playerPlatY;
    sim.playerVx = 0;
    sim.playerVy = 0;
    sim.playerFalling = false;
    sim.playerFallRot = 0;
    sim.playerGrounded = true;
    sim.playerHp = st.maxHp;
    sim.playerMaxHp = st.maxHp;
    sim.playerStamina = st.maxStamina;
    sim.playerMaxStamina = st.maxStamina;
    sim.playerStuck = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.tethers = [];
    sim.waves = [];
    sim.waveClearTimer = 0;
    sim.activeSpell = selectedStartSpell;
    sim.cdEmber = 0;
    sim.cdFrost = 0;
    sim.cdStorm = 0;
    sim.cdChainsaw = 0;
    sim.cdHook = 0;
    sim.cdVortex = 0;
    sim.cdRail = 0;
    sim.cdCluster = 0;
    sim.cdDash = 0;
    sim.dashTimer = 0;
    sim.playerShield = false;
    sim.berserkTimer = 0;
    sim.tripleTimer = 0;
    sim.runShots = 0;
    sim.runHits = 0;
    sim.runHeadshots = 0;
    sim.runDeflects = 0;
    sim.runBestCombo = 0;
    sim.runDamage = 0;
    sim.emotes = [];
    sim.cdRapid = 0;
    sim.rapidTimer = 0;
    sim.camX = 0;
    sim.camTargetX = 0;
    sim.wind = 0;
    sim.windTarget = 0;
    sim.windTimer = 8;
    sim.combo = 0;
    sim.comboTimer = 0;
    sim.hitstop = 0;
    setLastDeathSummary(null);
    setRematchReady(false);
    buildWave(1);
    setScreen('playing');
    enterFullscreen();
  }, [buildWave, selectedStartSpell, enterFullscreen]);

  const launchPvpMatch = useCallback((role: NetRole, forceCoop?: boolean) => {
    ArcherAudio.upgrade();
    const roomMode = netRef.current?.roomMode;
    const isCoop = typeof forceCoop === 'boolean'
      ? forceCoop
      : roomMode === 'coop' || roomMode === 'duel'
        ? roomMode === 'coop'
        : pvpStyleRef.current === 'coop';
    setPvpStyle(isCoop ? 'coop' : 'duel');
    const st = getStats(saveRef.current);
    const sim = simRef.current;
    sim.isPvp = true;
    sim.isCoop = isCoop;
    sim.netRole = role;
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.arrows = [];
    sim.orbs = [];
    sim.enemies = [];
    sim.enemyQueue = [];
    sim.pickups = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.tethers = [];
    sim.waves = [];
    sim.playerStuck = [];
    sim.playerBurnTicks = 0;
    sim.playerBurnTimer = 0;
    sim.playerSlowTimer = 0;
    sim.playerStunTimer = 0;
    sim.playerRig = createRig();
    sim.playerFalling = false;
    sim.playerFallRot = 0;
    sim.playerGrounded = true;
    sim.playerVx = 0;
    sim.playerVy = 0;
    sim.playerHp = st.maxHp;
    sim.playerMaxHp = st.maxHp;
    sim.playerStamina = st.maxStamina;
    sim.playerMaxStamina = st.maxStamina;
    const mySpawnX = isCoop
      ? role === 'host'
        ? CONFIG.worldW / 2 - 42
        : CONFIG.worldW / 2 + 42
      : CONFIG.playerX;
    const peerSpawnX = isCoop
      ? role === 'host'
        ? CONFIG.worldW / 2 + 42
        : CONFIG.worldW / 2 - 42
      : CONFIG.worldW - CONFIG.playerX;
    sim.playerX = mySpawnX;
    sim.playerY = CONFIG.playerPlatY;
    sim.targetAngle = isCoop && role === 'host' ? Math.PI + 0.35 : -0.38;
    sim.playerAngle = sim.targetAngle;
    sim.remotePlayer = {
      hasState: false,
      x: peerSpawnX,
      y: CONFIG.playerPlatY,
      targetX: peerSpawnX,
      targetY: CONFIG.playerPlatY,
      vx: 0,
      angle: isCoop && role === 'guest' ? Math.PI + 0.35 : -0.38,
      targetAngle: isCoop && role === 'guest' ? Math.PI + 0.35 : -0.38,
      hp: CONFIG.playerBaseHp,
      maxHp: CONFIG.playerBaseHp,
      stamina: CONFIG.playerBaseStamina,
      maxStamina: CONFIG.playerBaseStamina,
      armorLv: 0,
      walkPhase: 0,
      hitFlash: 0,
      dragging: false,
      pullRatio: 0,
      targetPullRatio: 0,
      activeSpell: 'none' as SpellId,
      burning: false,
      slowed: false,
      rig: createRig(),
      stuckArrows: [],
    };
    // Immediately push OUR real upgraded stats (in our local left-side frame — peer mirrors on receive!)
    netRef.current?.sendImmediateState({
      type: 'state',
      x: sim.playerX,
      y: sim.playerY,
      vx: 0,
      angle: sim.playerAngle,
      hp: sim.playerHp,
      maxHp: sim.playerMaxHp,
      stamina: sim.playerStamina,
      maxStamina: sim.playerMaxStamina,
      armorLv: saveRef.current.levels.armor,
      walkPhase: 0,
      dragging: false,
      pullRatio: 0,
      side: isCoop ? 'coop' : 'left',
    });
    sim.platforms = isCoop
      ? [{ x: CONFIG.worldW / 2 - 125, y: CONFIG.playerPlatY, w: 250, isPlayerTower: true }]
      : [
          { x: CONFIG.playerX - CONFIG.playerPlatW / 2, y: CONFIG.playerPlatY, w: CONFIG.playerPlatW, isPlayerTower: true },
          { x: CONFIG.worldW - CONFIG.playerX - CONFIG.playerPlatW / 2, y: CONFIG.playerPlatY, w: CONFIG.playerPlatW, isPlayerTower: true },
        ];
    sim.waveBannerText = isCoop
      ? 'CO-OP CENTER · DEFEND BOTH SIDES!'
      : role === 'host'
        ? 'ONLINE DUEL · YAJAT vs NUSH'
        : 'ONLINE DUEL · NUSH vs YAJAT';
    sim.waveBannerTimer = 2.6;
    if (isCoop && role === 'host') {
      // Host builds opening pincer wave and broadcasts ONE atomic coopSync snapshot!
      sim.waveClearTimer = 0;
      const waveEnemies = buildCoopWave(1, CONFIG.worldW, CONFIG.playerPlatY, () => sim.enemyId++);
      for (const sn of waveEnemies) {
        sim.platforms.push({ x: sn.platX, y: sn.y, w: sn.platW, ownerId: sn.id });
        sim.enemies.push({
          id: sn.id, kind: sn.kind, x: sn.x, y: sn.y, vx: 0, vy: 0, baseY: sn.y,
          platX: sn.platX, platW: sn.platW, falling: false, fallRot: 0,
          hp: sn.hp, maxHp: sn.maxHp, shieldHp: sn.shieldHp,
          atkCooldown: 2.0 + Math.random() * 0.8, atkInterval: sn.atkInterval,
          patternFlip: 0, drawAngle: sn.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
          burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: Math.random() * 6,
          hatColor: sn.hatColor, capeColor: sn.capeColor, stuckArrows: [],
        });
      }
      netRef.current?.send({ type: 'coopSync', wave: 1, enemies: waveEnemies });
    } else if (isCoop && role === 'guest') {
      // Request an atomic snapshot in case the host sent Wave 1 before we finished mounting
      netRef.current?.send({ type: 'coopReady' });
    }
    setLastDeathSummary(null);
    setScreen('playing');
    enterFullscreen();
  }, [enterFullscreen]);

  const startOnlineDuel = useCallback((role: NetRole) => {
    setNetRole(role);
    netRef.current?.close();
    const session = new ArcherNetSession(
      (status, detail) => {
        setNetStatus(status);
        setNetDetail(detail || '');
        if (status === 'connected') {
          launchPvpMatch(role);
        }
      },
      (pkt: DuelPacket) => {
        const sim = simRef.current;
        if (pkt.type === 'state') {
          // In Co-op both players stand together on the center tower — NEVER mirror!
          const shouldMirror = !sim.isCoop && pkt.side !== 'coop' && (pkt.side === 'left' || pkt.x < CONFIG.worldW / 2);
          const nextX = shouldMirror ? CONFIG.worldW - pkt.x : pkt.x;
          const nextY = pkt.y;
          const nextAngle = shouldMirror ? Math.PI - pkt.angle : pkt.angle;
          const wasFirst = !sim.remotePlayer.hasState;
          sim.remotePlayer.hasState = true;
          sim.remotePlayer.targetX = nextX;
          sim.remotePlayer.targetY = nextY;
          sim.remotePlayer.targetAngle = nextAngle;
          sim.remotePlayer.targetPullRatio = pkt.pullRatio;
          if (wasFirst || Math.hypot(nextX - sim.remotePlayer.x, nextY - sim.remotePlayer.y) > 260) {
            // Snap on initial sync or big respawn/teleport
            sim.remotePlayer.x = nextX;
            sim.remotePlayer.y = nextY;
            sim.remotePlayer.angle = nextAngle;
            sim.remotePlayer.pullRatio = pkt.pullRatio;
          }
          sim.remotePlayer.vx = shouldMirror ? -pkt.vx : pkt.vx;
          sim.remotePlayer.hp = pkt.hp;
          sim.remotePlayer.maxHp = Math.max(1, pkt.maxHp);
          sim.remotePlayer.stamina = pkt.stamina;
          sim.remotePlayer.maxStamina = Math.max(1, pkt.maxStamina || CONFIG.playerBaseStamina);
          sim.remotePlayer.armorLv = pkt.armorLv;
          sim.remotePlayer.walkPhase = pkt.walkPhase;
          sim.remotePlayer.dragging = pkt.dragging;
          sim.remotePlayer.activeSpell = (pkt.activeSpell || 'none') as SpellId;
          sim.remotePlayer.burning = Boolean(pkt.burning);
          sim.remotePlayer.slowed = Boolean(pkt.slowed);
        } else if (pkt.type === 'fire') {
          const isCoopShot = sim.isCoop || pkt.side === 'coop';
          const shouldMirror = !isCoopShot && (pkt.side === 'left' || pkt.x < CONFIG.worldW / 2);
          sim.arrows.push({
            x: shouldMirror ? CONFIG.worldW - pkt.x : pkt.x,
            y: pkt.y,
            vx: shouldMirror ? -pkt.vx : pkt.vx,
            vy: pkt.vy,
            owner: isCoopShot ? 'player' : 'enemy',
            spell: (pkt.spell || 'none') as SpellId,
            dmg: pkt.dmg,
            life: 0,
            trail: [],
          });
        } else if (pkt.type === 'hit') {
          if (sim.isCoop) return; // no friendly fire in Co-op Center Defense!
          // Authoritative PvP hit received on defender — mirror knockback & apply armor reduction!
          const stNow = getStats(saveRef.current);
          const reduced = Math.max(4, Math.round(pkt.dmg - stNow.armor * 0.75));
          sim.playerHp = Math.max(0, sim.playerHp - reduced);
          sim.playerHitFlash = 0.22;
          sim.shake = pkt.isHead ? CONFIG.headshotShake : 7;
          // Mirror: opponent shoots right (+1) which hits us going left (-1); hook pulls us right (+1) toward them!
          const kbDir = pkt.spell === 'hook' ? 1 : -pkt.knockDir;
          if (pkt.spell !== 'hook') {
            sim.playerVx += kbDir * pkt.knockForce * CONFIG.playerKnockbackScale;
          }
          impulseRig(sim.playerRig, pkt.isHead ? 'head' : (pkt.oy ?? -40) > -22 ? 'legs' : 'body', kbDir, pkt.isHead ? 1.3 : 1);

          // Apply full elemental/mechanical PvP status effects on defender!
          if (pkt.spell === 'ember') {
            sim.playerBurnTicks = CONFIG.spells.ember.burnTicks;
            sim.playerBurnTimer = CONFIG.spells.ember.burnInterval;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'IGNITED! 🔥', color: '#F97316', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'frost') {
            sim.playerSlowTimer = CONFIG.spells.frost.slowSec;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'FROZEN! ❄️', color: '#38BDF8', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'storm') {
            sim.playerStunTimer = 0.6;
            sim.dragging = false; // cancel active draw on shock!
            sim.bolts.push({ x1: sim.playerX - 22, y1: sim.playerY - 68, x2: sim.playerX + 22, y2: sim.playerY - 18, life: 0.3 });
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'SHOCKED! ⚡', color: '#FACC15', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'chainsaw') {
            sim.playerBurnTicks = Math.max(sim.playerBurnTicks, 5);
            sim.playerBurnTimer = 0.5;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'SHRED! 🪚', color: '#F43F5E', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'hook') {
            // Balanced PvP Hook: firm pull toward attacker without guaranteed instant ring-out!
            sim.playerVx = Math.max(sim.playerVx, 275);
            if (!sim.playerFalling) {
              sim.playerVy = -110;
              sim.playerGrounded = false;
            }
            sim.tethers.push({ from: 'remote', targetKind: 'player', life: 0.36, maxLife: 0.36 });
            sim.waves.push({ x: sim.playerX, y: sim.playerY - 40, r: 10, maxR: 58, color: '#38BDF8', life: 0.32 });
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'HOOKED! 🪝', color: '#7DD3FC', life: 0, maxLife: 1.0 });
          }
          const spellCol =
            pkt.spell && pkt.spell !== 'none' && pkt.spell in CONFIG.spells
              ? CONFIG.spells[pkt.spell as Exclude<SpellId, 'none'>].color
              : '#E11D48';
          sim.playerStuck.push({
            ox: -(pkt.ox ?? 0),
            oy: pkt.oy ?? -40,
            angle: Math.PI - (pkt.angle ?? 0),
            color: spellCol,
          });
          if (sim.playerStuck.length > 6) sim.playerStuck.shift();
          sim.texts.push({
            x: sim.playerX,
            y: sim.playerY - 88,
            text: pkt.isHead ? `HEADSHOT -${reduced}` : `-${reduced}`,
            color: pkt.isHead ? '#FACC15' : '#F87171',
            life: 0,
            maxLife: 1.0,
            big: pkt.isHead,
          });
          // Send updated real HP immediately back to attacker (with full visual flags)!
          netRef.current?.sendImmediateState({
            type: 'state',
            x: sim.playerX,
            y: sim.playerY,
            vx: sim.playerVx,
            angle: sim.playerAngle,
            hp: sim.playerHp,
            maxHp: sim.playerMaxHp,
            stamina: sim.playerStamina,
            maxStamina: sim.playerMaxStamina,
            armorLv: equalStatsRef.current ? 0 : saveRef.current.levels.armor,
            walkPhase: sim.walkPhase,
            dragging: sim.dragging,
            pullRatio: sim.dragging ? Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx) : 0,
            activeSpell: sim.activeSpell,
            burning: sim.playerBurnTicks > 0,
            slowed: sim.playerSlowTimer > 0,
            side: sim.isCoop ? 'coop' : 'left',
          });
          if (sim.playerHp <= 0) {
            const winner: NetRole = role === 'host' ? 'guest' : 'host';
            netRef.current?.send({ type: 'ko', winner, reason: 'Opponent defeated you!' });
            ArcherAudio.defeat();
            updateSave((prev) => ({ ...prev, pvpLosses: (prev.pvpLosses || 0) + 1 }));
            setLastDeathSummary({ wave: 1, kills: 0, reason: 'DEFEAT · Knocked out in duel!', isPvp: true, won: false });
            setRematchReady(true);
            sim.isPvp = false;
    sim.isCoop = false;
            sim.screen = 'home';
            setScreen('home');
          }
        } else if (pkt.type === 'pickup' && role === 'guest') {
          // Only mirror pickups in 1v1 Duel; in Co-op both players share center world coords!
          const mirrorP = !sim.isCoop;
          sim.pickups.push({
            id: pkt.id,
            kind: pkt.kind,
            x: mirrorP ? CONFIG.worldW - pkt.x : pkt.x,
            y: CONFIG.worldH + 45,
            baseY: pkt.targetY,
            vx: mirrorP ? -pkt.vx : pkt.vx,
            phase: 0,
            life: 0,
            maxLife: 0.75 + pkt.holdDuration + 0.9,
            holdDuration: pkt.holdDuration,
          });
        } else if (pkt.type === 'emote') {
          sim.emotes.push({ who: 'remote', text: pkt.emoji, life: 2.1, maxLife: 2.1 });
        } else if (pkt.type === 'ko') {
          const iWon = pkt.winner === role;
          if (iWon) {
            ArcherAudio.victory();
            updateSave((prev) => ({ ...prev, pvpWins: (prev.pvpWins || 0) + 1, coins: prev.coins + 60 }));
            setPvpScore((s) => ({ ...s, me: s.me + 1 }));
            unlockAchievement('pvp_win');
          } else {
            ArcherAudio.defeat();
            updateSave((prev) => ({ ...prev, pvpLosses: (prev.pvpLosses || 0) + 1 }));
            setPvpScore((s) => ({ ...s, peer: s.peer + 1 }));
          }
          setLastDeathSummary({
            wave: 1,
            kills: iWon ? 1 : 0,
            reason: iWon ? 'VICTORY! You won the duel! (+60🪙)' : pkt.reason,
            isPvp: true,
            won: iWon,
          });
          setRematchReady(true);
          sim.isPvp = false;
    sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
        } else if (pkt.type === 'coopSync' && role === 'guest') {
          sim.isCoop = true;
          sim.wave = pkt.wave;
          setPvpStyle('coop');
          sim.platforms = [{ x: CONFIG.worldW / 2 - 125, y: CONFIG.playerPlatY, w: 250, isPlayerTower: true }];
          sim.enemies = pkt.enemies.map((sn) => {
            sim.platforms.push({ x: sn.platX, y: sn.y, w: sn.platW, ownerId: sn.id });
            return {
              id: sn.id, kind: sn.kind, x: sn.x, y: sn.y, vx: 0, vy: 0, baseY: sn.y,
              platX: sn.platX, platW: sn.platW, falling: false, fallRot: 0,
              hp: sn.hp, maxHp: sn.maxHp, shieldHp: sn.shieldHp,
              atkCooldown: 2.0 + Math.random() * 0.6, atkInterval: sn.atkInterval,
              patternFlip: 0, drawAngle: sn.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
              burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: Math.random() * 6,
              hatColor: sn.hatColor, capeColor: sn.capeColor, stuckArrows: [],
            };
          });
          sim.waveBannerText = `CO-OP WAVE ${pkt.wave}!`;
          sim.waveBannerTimer = 2.0;
        } else if (pkt.type === 'coopSpawn' && role === 'guest') {
          if (!sim.enemies.some((en) => en.id === pkt.id)) {
            sim.isCoop = true;
            sim.wave = pkt.wave;
            sim.platforms.push({ x: pkt.platX, y: pkt.y, w: pkt.platW, ownerId: pkt.id });
            sim.enemies.push({
              id: pkt.id, kind: pkt.kind, x: pkt.x, y: pkt.y, vx: 0, vy: 0, baseY: pkt.y,
              platX: pkt.platX, platW: pkt.platW, falling: false, fallRot: 0,
              hp: pkt.hp, maxHp: pkt.maxHp,
              shieldHp: pkt.kind === 'shield' ? 40 + pkt.wave * 10 : undefined,
              atkCooldown: 2.0, atkInterval: pkt.atkInterval,
              patternFlip: 0, drawAngle: pkt.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
              burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: 0,
              hatColor: pkt.hatColor, capeColor: pkt.capeColor, stuckArrows: [],
            });
          }
        } else if (pkt.type === 'coopDmg') {
          const target = sim.enemies.find((en) => en.id === pkt.enemyId);
          if (target) {
            target.hp = typeof pkt.hp === 'number' ? Math.max(0, Math.min(target.hp, pkt.hp)) : Math.max(0, target.hp - pkt.dmg);
            if (typeof pkt.shieldHp === 'number') target.shieldHp = Math.max(0, pkt.shieldHp);
            target.hitFlash = 0.16;
          }
        } else if (pkt.type === 'coopReady' && role === 'host') {
          if (sim.isCoop && sim.enemies.length > 0) {
            const snapshot = sim.enemies
              .filter((e): e is Enemy & { kind: Exclude<Enemy['kind'], 'target'> } => e.kind !== 'target')
              .map((e) => ({
                id: e.id,
                kind: e.kind,
                x: e.x,
                y: e.y,
                platX: e.platX,
                platW: e.platW,
                hp: e.hp,
                maxHp: e.maxHp,
                shieldHp: e.shieldHp,
                atkInterval: e.atkInterval,
                hatColor: e.hatColor,
                capeColor: e.capeColor,
              }));
            netRef.current?.send({ type: 'coopSync', wave: sim.wave, enemies: snapshot });
          }
        } else if (pkt.type === 'coopEnemyFire' && role === 'guest') {
          if (sim.isCoop) {
            if (pkt.isOrb) {
              sim.orbs.push({
                x: pkt.x,
                y: pkt.y,
                vx: pkt.vx,
                vy: pkt.vy,
                dmg: pkt.dmg,
                life: 0,
                color: pkt.color || '#38BDF8',
              });
            } else {
              sim.arrows.push({
                x: pkt.x,
                y: pkt.y,
                vx: pkt.vx,
                vy: pkt.vy,
                owner: 'enemy',
                spell: (pkt.spell as ActiveSpellId) || 'none',
                dmg: pkt.dmg,
                life: 0,
                trail: [],
                isBombArrow: pkt.isBombArrow,
              });
            }
          }
        } else if (pkt.type === 'coopKill') {
          const target = sim.enemies.find((en) => en.id === pkt.enemyId);
          if (target && target.hp > 0) {
            target.hp = 0;
            sim.kills += 1;
            const dir = target.x < CONFIG.worldW / 2 ? -1 : 1;
            sim.ragdolls.push(
              { x: target.x, y: target.y - 56, vx: dir * (70 + Math.random() * 80), vy: -195, angle: 0, va: 7 * dir, len: 10, color: target.hatColor, isHead: true },
              { x: target.x, y: target.y - 36, vx: dir * (45 + Math.random() * 70), vy: -145, angle: 0.2, va: -6, len: 24, color: '#0b080d' },
              { x: target.x - 6, y: target.y - 14, vx: -45 + Math.random() * 90, vy: -95, angle: -0.4, va: 8, len: 22, color: '#0b080d' },
              { x: target.x + 6, y: target.y - 14, vx: 50 + Math.random() * 80, vy: -110, angle: 0.5, va: -9, len: 22, color: '#0b080d' }
            );
            for (let pi = 0; pi < 14; pi++) {
              const pa = Math.random() * Math.PI * 2;
              const psp = 60 + Math.random() * 170;
              sim.particles.push({
                x: target.x,
                y: target.y - 36,
                vx: Math.cos(pa) * psp,
                vy: Math.sin(pa) * psp - 45,
                color: target.hatColor,
                life: 0.4 + Math.random() * 0.35,
                maxLife: 0.75,
                size: 2.5 + Math.random() * 3.2,
                gravityScale: 0.9,
              });
            }
            const shareReward = CONFIG.coinKillBase + sim.wave * CONFIG.coinKillPerWave;
            sim.texts.push({ x: target.x, y: target.y - 98, text: `+${shareReward}🪙`, color: '#FACC15', life: 0, maxLife: 1.0, big: false });
            updateSave((prev) => ({
              ...prev,
              coins: prev.coins + shareReward,
              bestWave: Math.max(prev.bestWave, sim.wave),
              bestKills: Math.max(prev.bestKills, sim.kills),
            }));
            ArcherAudio.upgrade();
          }
        } else if (pkt.type === 'coopOver') {
          ArcherAudio.defeat();
          setLastDeathSummary({
            wave: pkt.wave,
            kills: pkt.kills,
            reason: pkt.reason,
            isPvp: true,
            won: false,
          });
          setRematchReady(true);
          sim.isPvp = false;
          sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
        } else if (pkt.type === 'rematch') {
          if (typeof pkt.equalStats === 'boolean') setEqualStats(pkt.equalStats);
          if (typeof pkt.coop === 'boolean') setPvpStyle(pkt.coop ? 'coop' : 'duel');
          setRematchReady(false);
          launchPvpMatch(role, pkt.coop);
        }
      }
    );
    netRef.current = session;
    setRematchReady(false);
    if (role === 'host') session.host(roomCode, pvpStyleRef.current);
    else session.join(roomCode, pvpStyleRef.current);
  }, [roomCode, launchPvpMatch, updateSave]);

  const requestRematch = useCallback(() => {
    const sim = simRef.current;
    if (netRef.current && netStatus === 'connected') {
      ArcherAudio.click();
      setRematchReady(false);
      netRef.current.send({ type: 'rematch', equalStats: equalStatsRef.current, coop: pvpStyleRef.current === 'coop' });
      launchPvpMatch(netRole, pvpStyleRef.current === 'coop');
    } else if (lastDeathSummary?.isPvp) {
      startOnlineDuel(netRole);
    } else {
      sim.screen = 'home';
    }
  }, [netStatus, netRole, launchPvpMatch, lastDeathSummary, startOnlineDuel]);

  useEffect(() => {
    const onUnload = () => netRef.current?.close();
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      netRef.current?.close();
    };
  }, []);

  const returnHome = useCallback(() => {
    const sim = simRef.current;
    if (sim.isPvp) {
      const winner: NetRole = sim.netRole === 'host' ? 'guest' : 'host';
      netRef.current?.send({ type: 'ko', winner, reason: 'Opponent left the match' });
      netRef.current?.close();
      sim.isPvp = false;
    sim.isCoop = false;
    }
    sim.screen = 'home';
    setScreen('home');
  }, []);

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

  const jumpPlayer = useCallback(() => {
    const sim = simRef.current;
    if (sim.screen !== 'playing' || !sim.playerGrounded || sim.playerFalling) return;
    if (sim.playerStamina < CONFIG.playerJumpStaminaCost) {
      ArcherAudio.error();
      return;
    }
    sim.playerStamina -= CONFIG.playerJumpStaminaCost;
    sim.playerVy = CONFIG.playerJumpVy;
    sim.playerGrounded = false;
    // Slight nudge back toward center of tower when jumping for recovery
    sim.playerVx += (CONFIG.playerX - sim.playerX) * 1.1;
    ArcherAudio.jump();
  }, []);

  const triggerArrowAbility = useCallback(() => {
    const sim = simRef.current;
    if (sim.screen !== 'playing') return;
    // Find newest in-flight player spell arrow whose mid-air ability hasn't fired yet
    const arrow = [...sim.arrows]
      .reverse()
      .find((a) => a.owner === 'player' && a.spell !== 'none' && !a.abilityUsed);
    if (!arrow) return;
    arrow.abilityUsed = true;
    const sp = arrow.spell;
    const burst = (x: number, y: number, color: string, count = 16) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          life: 0.32 + Math.random() * 0.18,
          maxLife: 0.5,
          size: 2.5 + Math.random() * 2.5,
        });
      }
    };

    if (sp === 'cluster' && !arrow.didSplit) {
      arrow.didSplit = true;
      ArcherAudio.bowRelease(0.8, 'cluster');
      burst(arrow.x, arrow.y, '#34D399', 16);
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 8, maxR: 54, color: '#34D399', life: 0.3 });
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'SPLIT! ↗↘', color: '#34D399', life: 0, maxLife: 1.0, big: true });
      const spd = Math.hypot(arrow.vx, arrow.vy) * 1.05;
      const ang = Math.atan2(arrow.vy, arrow.vx);
      [-0.2, 0.2].forEach((off) => {
        sim.arrows.push({
          x: arrow.x,
          y: arrow.y,
          vx: Math.cos(ang + off) * spd,
          vy: Math.sin(ang + off) * spd,
          owner: 'player',
          spell: 'none',
          dmg: arrow.dmg * 0.9,
          life: arrow.life,
          trail: [],
          didSplit: true,
          abilityUsed: true,
        });
      });
    } else if (sp === 'vortex') {
      ArcherAudio.arrowHit(false, 'vortex');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 190, maxR: 12, color: '#818CF8', life: 0.45 });
      burst(arrow.x, arrow.y, '#818CF8', 22);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'VORTEX PULSE! 🌀', color: '#818CF8', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        const d = Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y);
        if (d <= 240) {
          const pull = e.x > arrow.x ? -1 : 1;
          e.vx += pull * 340;
          e.atkCooldown += 0.9;
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.5));
          e.hitFlash = 0.14;
        }
      });
    } else if (sp === 'rail') {
      ArcherAudio.bowRelease(1, 'rail');
      arrow.vx *= 1.35;
      arrow.vy *= 1.35;
      arrow.dmg *= 1.25;
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 10, maxR: 64, color: '#22D3EE', life: 0.3 });
      burst(arrow.x, arrow.y, '#22D3EE', 18);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'OVERCHARGE! ⚡', color: '#22D3EE', life: 0, maxLife: 1.0, big: true });
    } else if (sp === 'ember') {
      ArcherAudio.pickup('bomb');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 12, maxR: 135, color: '#F97316', life: 0.4 });
      burst(arrow.x, arrow.y, '#F97316', 24);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'AIRBURST! 🔥', color: '#F97316', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 145) {
          e.burnTicks = Math.max(e.burnTicks, 6);
          e.burnTimer = 0.5;
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.75));
          e.hitFlash = 0.16;
        }
      });
    } else if (sp === 'frost') {
      ArcherAudio.arrowHit(false, 'frost');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 12, maxR: 145, color: '#38BDF8', life: 0.42 });
      burst(arrow.x, arrow.y, '#38BDF8', 22);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'FROST NOVA! ❄️', color: '#38BDF8', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 155) {
          e.slowTimer = Math.max(e.slowTimer, 5.0);
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.45));
          e.hitFlash = 0.14;
        }
      });
    } else if (sp === 'storm') {
      ArcherAudio.arrowHit(false, 'storm');
      burst(arrow.x, arrow.y, '#FACC15', 18);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'THUNDER! ⚡', color: '#FACC15', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 220) {
          sim.bolts.push({ x1: arrow.x, y1: arrow.y, x2: e.x, y2: e.y - 42, life: 0.3, color: '#FACC15' });
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.65));
          e.hitFlash = 0.16;
        }
      });
    } else if (sp === 'chainsaw') {
      ArcherAudio.arrowHit(false, 'chainsaw');
      arrow.vx *= 1.25;
      burst(arrow.x, arrow.y, '#F43F5E', 20);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'REV SURGE! 🪚', color: '#F43F5E', life: 0, maxLife: 1.0, big: true });
    } else if (sp === 'hook') {
      ArcherAudio.arrowHit(false, 'hook');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 12, maxR: 130, color: '#A78BFA', life: 0.38 });
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'SNATCH! 🪝', color: '#A78BFA', life: 0, maxLife: 1.0, big: true });
      const target = sim.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 170);
      if (target) {
        target.vx = Math.min(target.vx, -420);
        target.vy = -120;
        sim.tethers.push({ from: 'player', targetKind: 'enemy', targetId: target.id, life: 0.55, maxLife: 0.55 });
      }
    }
  }, []);

  const triggerRapidFire = useCallback(() => {
    const sim = simRef.current;
    if (sim.screen !== 'playing' || sim.cdRapid > 0) return;
    ArcherAudio.upgrade();
    const st = getStats(saveRef.current);
    sim.rapidTimer = CONFIG.rapidFireDuration;
    sim.rapidFireTick = 0;
    sim.cdRapid = CONFIG.rapidFireCooldown * st.cdMult;
  }, []);

  const selectSpell = useCallback((spell: SpellId) => {
    const sim = simRef.current;
    if (sim.screen !== 'playing') {
      setSelectedStartSpell(spell);
      ArcherAudio.click();
      return;
    }
    if (spell === 'ember' && sim.cdEmber > 0) { ArcherAudio.error(); return; }
    if (spell === 'frost' && sim.cdFrost > 0) { ArcherAudio.error(); return; }
    if (spell === 'storm' && sim.cdStorm > 0) { ArcherAudio.error(); return; }
    if (spell === 'chainsaw' && sim.cdChainsaw > 0) { ArcherAudio.error(); return; }
    if (spell === 'hook' && sim.cdHook > 0) { ArcherAudio.error(); return; }
    if (spell === 'vortex' && sim.cdVortex > 0) { ArcherAudio.error(); return; }
    if (spell === 'rail' && sim.cdRail > 0) { ArcherAudio.error(); return; }
    if (spell === 'cluster' && sim.cdCluster > 0) { ArcherAudio.error(); return; }
    ArcherAudio.click();
    sim.activeSpell = sim.activeSpell === spell ? 'none' : spell;
  }, []);

  const buyUpgrade = (id: UpgradeId) => {
    const prev = saveRef.current;
    const u = CONFIG.upgrades.find((item) => item.id === id)!;
    const lvl = prev.levels[id] || 0;
    if (lvl >= u.maxLvl) {
      ArcherAudio.error();
      return;
    }
    const cost = getUpgradeCost(id, lvl);
    if (prev.coins < cost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((cur) => {
      const curLvl = cur.levels[id] || 0;
      const curCost = getUpgradeCost(id, curLvl);
      if (curLvl >= u.maxLvl || cur.coins < curCost) return cur;
      return {
        ...cur,
        coins: cur.coins - curCost,
        levels: { ...cur.levels, [id]: curLvl + 1 },
      };
    });
  };

  const buyOrEquipCosmetic = (slot: CosmeticSlot, id: string) => {
    const item = getCosmetic(slot, id);
    const cur = saveRef.current;
    const owned = cur.ownedCosmetics?.includes(id) || item.cost === 0;
    if (owned) {
      ArcherAudio.click();
      updateSave((s) => ({
        ...s,
        equipped: { ...s.equipped, [slot]: id },
      }));
      return;
    }
    if (cur.coins < item.cost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((s) => {
      if (s.ownedCosmetics?.includes(id) || s.coins < item.cost) return s;
      return {
        ...s,
        coins: s.coins - item.cost,
        ownedCosmetics: [...(s.ownedCosmetics || []), id],
        equipped: { ...s.equipped, [slot]: id },
      };
    });
  };

  const buyOrEquipPack = (packId: string) => {
    const pack = COSMETIC_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    const cur = saveRef.current;
    const itemIds = Object.values(pack.items);
    const allOwned = itemIds.every((id) => cur.ownedCosmetics?.includes(id));
    if (allOwned) {
      ArcherAudio.click();
      updateSave((s) => ({
        ...s,
        equipped: { ...s.equipped, ...pack.items },
      }));
      return;
    }
    if (cur.coins < pack.packCost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((s) => {
      const ownedNow = itemIds.every((id) => s.ownedCosmetics?.includes(id));
      if (ownedNow || s.coins < pack.packCost) return s;
      return {
        ...s,
        coins: s.coins - pack.packCost,
        ownedCosmetics: Array.from(new Set([...(s.ownedCosmetics || []), ...itemIds])),
        equipped: { ...s.equipped, ...pack.items },
      };
    });
  };

  const getSpellLvl = (sp: ActiveSpellId): number =>
    simRef.current.isPvp && equalStatsRef.current ? 0 : (saveRef.current.spellLevels?.[sp] || 0);

  const buySpellUpgrade = (spell: ActiveSpellId) => {
    const prev = saveRef.current;
    const meta = SPELL_UPGRADE_META[spell];
    const lvl = prev.spellLevels?.[spell] || 0;
    if (lvl >= meta.maxLvl) {
      ArcherAudio.error();
      return;
    }
    const cost = getSpellUpgradeCost(spell, lvl);
    if (prev.coins < cost) {
      ArcherAudio.error();
      return;
    }
    ArcherAudio.upgrade();
    updateSave((cur) => {
      const curLvl = cur.spellLevels?.[spell] || 0;
      const curCost = getSpellUpgradeCost(spell, curLvl);
      if (curLvl >= meta.maxLvl || cur.coins < curCost) return cur;
      return {
        ...cur,
        coins: cur.coins - curCost,
        spellLevels: { ...cur.spellLevels, [spell]: curLvl + 1 },
      };
    });
  };

  // Keyboard shortcuts (including smooth A/D & ArrowLeft/ArrowRight walking + Space/W jump!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') {
        e.preventDefault();
        if (!e.repeat) {
          const now = performance.now();
          if (simRef.current.lastTapKey === 'left' && now - simRef.current.lastTapTime < 260) {
            triggerDash(-1);
          }
          simRef.current.lastTapKey = 'left';
          simRef.current.lastTapTime = now;
        }
        simRef.current.moveLeft = true;
      } else if (k === 'd' || k === 'arrowright') {
        e.preventDefault();
        if (!e.repeat) {
          const now = performance.now();
          if (simRef.current.lastTapKey === 'right' && now - simRef.current.lastTapTime < 260) {
            triggerDash(1);
          }
          simRef.current.lastTapKey = 'right';
          simRef.current.lastTapTime = now;
        }
        simRef.current.moveRight = true;
      } else if (k === 'shift') {
        e.preventDefault();
        triggerDash(simRef.current.moveLeft ? -1 : simRef.current.moveRight ? 1 : -1);
      } else if (k === 'w' || k === 'arrowup' || k === ' ') {
        e.preventDefault();
        jumpPlayer();
      } else if (k === 'b') triggerRapidFire();
      else if (k === 's') {
        e.preventDefault();
        triggerArrowAbility();
      }
      else if (k === '1') selectSpell('ember');
      else if (k === '2') selectSpell('frost');
      else if (k === '3') selectSpell('storm');
      else if (k === '4') selectSpell('chainsaw');
      else if (k === '5') selectSpell('hook');
      else if (k === '6') selectSpell('vortex');
      else if (k === '7') selectSpell('rail');
      else if (k === '8') selectSpell('cluster');
      else if (k === 'f') toggleFullscreen();
      else if (k === 'p' || k === 'escape') togglePause();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft') simRef.current.moveLeft = false;
      else if (k === 'd' || k === 'arrowright') simRef.current.moveRight = false;
    };
    const onBlur = () => {
      simRef.current.moveLeft = false;
      simRef.current.moveRight = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [triggerRapidFire, triggerArrowAbility, triggerDash, jumpPlayer, selectSpell, togglePause, toggleFullscreen]);

  // ── Main 60 FPS Delta-Time Simulation & Render Loop ──────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Pre-render static sky, aurora, moon, clouds, mountains, mist & vignette ONCE onto offscreen canvases
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = CONFIG.worldW;
    bgCanvas.height = CONFIG.worldH;
    const bctx = bgCanvas.getContext('2d');
    if (bctx) {
      const sky = bctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
      sky.addColorStop(0, '#0B0816');
      sky.addColorStop(0.32, '#1D142C');
      sky.addColorStop(0.62, '#4A253B');
      sky.addColorStop(0.86, '#8E4952');
      sky.addColorStop(1, '#C47B63');
      bctx.fillStyle = sky;
      bctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

      bctx.save();
      bctx.globalCompositeOperation = 'screen';
      const aur1 = bctx.createRadialGradient(340, 145, 20, 340, 155, 290);
      aur1.addColorStop(0, 'rgba(199,125,145,0.22)');
      aur1.addColorStop(0.55, 'rgba(124,58,237,0.10)');
      aur1.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = aur1;
      bctx.fillRect(0, 0, CONFIG.worldW, 390);
      const aur2 = bctx.createRadialGradient(780, 175, 20, 780, 175, 270);
      aur2.addColorStop(0, 'rgba(214,185,140,0.18)');
      aur2.addColorStop(0.6, 'rgba(56,189,248,0.08)');
      aur2.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = aur2;
      bctx.fillRect(0, 0, CONFIG.worldW, 390);
      bctx.restore();

      const moonHalo = bctx.createRadialGradient(845, 118, 20, 845, 118, 170);
      moonHalo.addColorStop(0, 'rgba(255,244,218,0.44)');
      moonHalo.addColorStop(0.35, 'rgba(214,185,140,0.18)');
      moonHalo.addColorStop(1, 'rgba(214,185,140,0)');
      bctx.fillStyle = moonHalo;
      bctx.beginPath();
      bctx.arc(845, 118, 170, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#FFF3D6';
      bctx.beginPath();
      bctx.arc(845, 118, 34, 0, Math.PI * 2);
      bctx.fill();

      // Far parallax mountain ridge + warm moonlit rim
      bctx.fillStyle = '#25172B';
      bctx.beginPath();
      bctx.moveTo(0, CONFIG.worldH);
      for (let x = 0; x <= CONFIG.worldW; x += 120) {
        bctx.lineTo(x, 285 + Math.sin(x * 0.0075) * 58);
      }
      bctx.lineTo(CONFIG.worldW, CONFIG.worldH);
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = 'rgba(255,243,214,0.14)';
      bctx.lineWidth = 2;
      bctx.beginPath();
      for (let x = 0; x <= CONFIG.worldW; x += 120) {
        const my = 285 + Math.sin(x * 0.0075) * 58;
        if (x === 0) bctx.moveTo(x, my);
        else bctx.lineTo(x, my);
      }
      bctx.stroke();

      const valleyMist = bctx.createLinearGradient(0, 290, 0, 440);
      valleyMist.addColorStop(0, 'rgba(56,189,248,0)');
      valleyMist.addColorStop(0.5, 'rgba(214,185,140,0.09)');
      valleyMist.addColorStop(1, 'rgba(56,189,248,0)');
      bctx.fillStyle = valleyMist;
      bctx.fillRect(0, 290, CONFIG.worldW, 150);

      // Mid mountain ridge + cyan moonlit rim
      bctx.fillStyle = '#19101E';
      bctx.beginPath();
      bctx.moveTo(0, CONFIG.worldH);
      for (let x = 0; x <= CONFIG.worldW; x += 95) {
        bctx.lineTo(x, 392 + Math.cos(x * 0.011) * 48);
      }
      bctx.lineTo(CONFIG.worldW, CONFIG.worldH);
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = 'rgba(125,211,252,0.14)';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      for (let x = 0; x <= CONFIG.worldW; x += 95) {
        const my = 392 + Math.cos(x * 0.011) * 48;
        if (x === 0) bctx.moveTo(x, my);
        else bctx.lineTo(x, my);
      }
      bctx.stroke();
    }

    const vigCanvas = document.createElement('canvas');
    vigCanvas.width = CONFIG.worldW;
    vigCanvas.height = CONFIG.worldH;
    const vctx = vigCanvas.getContext('2d');
    if (vctx) {
      const vig = vctx.createRadialGradient(
        CONFIG.worldW / 2,
        CONFIG.worldH / 2,
        CONFIG.worldW * 0.34,
        CONFIG.worldW / 2,
        CONFIG.worldH / 2,
        CONFIG.worldW * 0.68
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(8,5,14,0.44)');
      vctx.fillStyle = vig;
      vctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);
    }

    // Precomputed static star coordinates (zero Math.sin hashing per frame!)
    const stars = Array.from({ length: 68 }, (_, i) => {
      const hx = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const hy = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      return {
        x: (hx - Math.floor(hx)) * CONFIG.worldW,
        y: (hy - Math.floor(hy)) * 270,
        r: i % 7 === 0 ? 2.1 : i % 3 === 0 ? 1.4 : 1.0,
        speed: 0.9 + (i % 5) * 0.25,
        phase: i * 1.9,
      };
    });

    let rafId = 0;
    let last = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count = 12, speed = 190, gravScale = 1) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * speed;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 45,
          color,
          life: 0.4 + Math.random() * 0.4,
          maxLife: 0.8,
          size: 2.4 + Math.random() * 3.5,
          gravityScale: gravScale,
        });
      }
    };

    const spawnText = (x: number, y: number, text: string, color: string, big = false) => {
      simRef.current.texts.push({ x, y, text, color, life: 0, maxLife: big ? 1.35 : 1.0, big });
    };

    const spawnRagdoll = (e: Enemy) => {
      const sim = simRef.current;
      const dir = e.vx >= 0 ? 1 : -1;
      sim.ragdolls.push(
        { x: e.x, y: e.y - 56, vx: dir * (70 + Math.random() * 90), vy: -195, angle: 0, va: 7 * dir, len: 10, color: e.hatColor, isHead: true },
        { x: e.x, y: e.y - 36, vx: dir * (50 + Math.random() * 75), vy: -145, angle: 0.2, va: -6, len: 24, color: '#0b080d' },
        { x: e.x - 6, y: e.y - 14, vx: -45 + Math.random() * 95, vy: -95, angle: -0.4, va: 8, len: 22, color: '#0b080d' },
        { x: e.x + 6, y: e.y - 14, vx: 55 + Math.random() * 85, vy: -110, angle: 0.5, va: -9, len: 22, color: '#0b080d' }
      );
    };

    const killEnemy = (e: Enemy, wasHeadshot: boolean, wasFallKo = false) => {
      if (e.hp <= 0 && !wasFallKo) {
        // already counted
      }
      e.hp = 0;
      const sim = simRef.current;
      ArcherAudio.upgrade();
      spawnRagdoll(e);
      sim.kills += 1;
      const st = getStats(saveRef.current);
      const comboBonus = Math.min(0.6, sim.combo * 0.08);
      const baseReward =
        CONFIG.coinKillBase +
        sim.wave * CONFIG.coinKillPerWave +
        (wasHeadshot ? CONFIG.coinHeadshotBonus : 0) +
        (wasFallKo ? CONFIG.coinFallKoBonus : 0) +
        (e.kind === 'boss' ? CONFIG.coinBossBonus : 0);
      const modMult = WAVE_MODIFIERS[sim.waveModifier].coinMult;
      const reward = Math.round(baseReward * st.bountyMult * (1 + comboBonus) * modMult);
      unlockAchievement('first_blood');
      advanceChallenge('kills_8', 1);
      if (e.kind === 'boss') {
        unlockAchievement('boss_1');
        updateSave((prev) => ({ ...prev, totalBosses: (prev.totalBosses || 0) + 1 }));
      }

      if (wasFallKo) {
        spawnText(e.x, Math.min(CONFIG.worldH - 40, e.y - 30), `RING OUT! +${reward}🪙`, '#FACC15', true);
      } else {
        spawnText(e.x, e.y - 98, `+${reward}🪙`, '#FACC15');
      }

      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        bestWave: Math.max(prev.bestWave, sim.wave),
        bestKills: Math.max(prev.bestKills, sim.kills),
      }));
    };

    const triggerDeath = (reason: string) => {
      const sim = simRef.current;
      ArcherAudio.error();
      if (sim.isPvp) {
        if (sim.isCoop) {
          // If partner is still alive, revive on the center tower instead of ending the run
          if (sim.remotePlayer.hasState && sim.remotePlayer.hp > 0) {
            sim.playerHp = Math.max(1, Math.round(sim.playerMaxHp * 0.4));
            sim.playerStamina = sim.playerMaxStamina;
            sim.playerX = CONFIG.worldW / 2 + (sim.netRole === 'host' ? -28 : 28);
            sim.playerY = CONFIG.playerPlatY;
            sim.playerVx = 0;
            sim.playerVy = 0;
            sim.playerFalling = false;
            sim.playerBurnTicks = 0;
            sim.playerSlowTimer = 0;
            sim.waveBannerText = 'REVIVED BY PARTNER! (40% HP)';
            sim.waveBannerTimer = 2.0;
            spawnText(sim.playerX, sim.playerY - 98, 'REVIVED! +40% HP', '#4ADE80', true);
            ArcherAudio.upgrade();
            return;
          }
          const msg = `Co-op ended on Wave ${sim.wave} (${sim.kills} kills) — ${reason}`;
          netRef.current?.send({ type: 'coopOver', wave: sim.wave, kills: sim.kills, reason: msg });
          setLastDeathSummary({
            wave: sim.wave,
            kills: sim.kills,
            reason: msg,
            isPvp: true,
            won: false,
          });
          setRematchReady(true);
          sim.isPvp = false;
          sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
          return;
        }
        const winner: NetRole = sim.netRole === 'host' ? 'guest' : 'host';
        netRef.current?.send({ type: 'ko', winner, reason: 'Opponent knocked you out!' });
        setLastDeathSummary({
          wave: 1,
          kills: 0,
          reason: `DEFEAT · ${reason}`,
        });
        sim.isPvp = false;
    sim.isCoop = false;
        sim.screen = 'home';
        setScreen('home');
        return;
      }
      setLastDeathSummary({
        wave: sim.wave,
        kills: sim.kills,
        reason,
        shots: sim.runShots,
        hits: sim.runHits,
        headshots: sim.runHeadshots,
        deflects: sim.runDeflects,
        bestCombo: sim.runBestCombo,
        damageDealt: sim.runDamage,
      });
      updateSave((prev) => ({
        ...prev,
        bestWave: Math.max(prev.bestWave, sim.wave),
        bestKills: Math.max(prev.bestKills, sim.kills),
        bestCombo: Math.max(prev.bestCombo || 0, sim.runBestCombo),
      }));
      sim.screen = 'home';
      setScreen('home');
    };

    const firePlayerArrow = (angle: number, power: number, spellOverride?: SpellId, freeStamina = false) => {
      const sim = simRef.current;
      const st = getStats(saveRef.current);
      if (!freeStamina) {
        if (sim.playerStamina < CONFIG.playerShotStaminaCost * 0.5) {
          spawnText(sim.playerX, sim.playerY - 96, 'LOW STAMINA!', '#60A5FA');
          ArcherAudio.error();
          return;
        }
        sim.playerStamina = Math.max(0, sim.playerStamina - CONFIG.playerShotStaminaCost * (0.65 + power * 0.35));
      }

      // Fatigue scaling when stamina is below 40%
      const stamRatio = sim.playerStamina / Math.max(1, sim.playerMaxStamina);
      const fatigueT = Math.max(0, Math.min(1, stamRatio / 0.4));
      const speedFatigue = 0.48 + 0.52 * fatigueT;
      const dmgFatigue = 0.45 + 0.55 * fatigueT;
      const sp = spellOverride ?? sim.activeSpell;
      const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * st.speedMult * speedFatigue;

      let dmg = st.dmg * dmgFatigue * (sim.berserkTimer > 0 ? 2 : 1);
      if (sp === 'ember') { dmg *= CONFIG.spells.ember.dmgMult; sim.cdEmber = CONFIG.spells.ember.cooldown * st.cdMult; }
      else if (sp === 'frost') { dmg *= CONFIG.spells.frost.dmgMult; sim.cdFrost = CONFIG.spells.frost.cooldown * st.cdMult; }
      else if (sp === 'storm') { dmg *= CONFIG.spells.storm.dmgMult; sim.cdStorm = CONFIG.spells.storm.cooldown * st.cdMult; }
      else if (sp === 'chainsaw') { dmg *= CONFIG.spells.chainsaw.dmgMult; sim.cdChainsaw = CONFIG.spells.chainsaw.cooldown * st.cdMult; }
      else if (sp === 'hook') { dmg *= CONFIG.spells.hook.dmgMult; sim.cdHook = CONFIG.spells.hook.cooldown * st.cdMult; }
      else if (sp === 'vortex') { dmg *= CONFIG.spells.vortex.dmgMult; sim.cdVortex = CONFIG.spells.vortex.cooldown * st.cdMult; }
      else if (sp === 'rail') { dmg *= CONFIG.spells.rail.dmgMult; sim.cdRail = CONFIG.spells.rail.cooldown * st.cdMult; }
      else if (sp === 'cluster') { dmg *= CONFIG.spells.cluster.dmgMult; sim.cdCluster = CONFIG.spells.cluster.cooldown * st.cdMult; }

      if (spellOverride === undefined && sp !== 'none') {
        sim.activeSpell = 'none';
      }

      // Slight bow recoil slide on player
      if (!sim.playerFalling && sim.playerGrounded) {
        sim.playerVx -= Math.cos(angle) * (28 + power * 26);
      }

      sim.runShots += 1;
      const railMult = sp === 'rail' ? 1.55 : 1;
      const shotCount = sim.tripleTimer > 0 && sp !== 'rail' ? 3 : 1;
      const spreadAngles = shotCount === 3 ? [-0.09, 0, 0.09] : [0];
      ArcherAudio.bowRelease(power, sp);
      for (const off of spreadAngles) {
        const a = angle + off;
        sim.arrows.push({
          x: sim.playerX,
          y: sim.playerY - 46,
          vx: Math.cos(a) * speed * railMult,
          vy: Math.sin(a) * speed * railMult,
          owner: 'player',
          spell: sp,
          dmg: shotCount === 3 ? dmg * 0.78 : dmg,
          life: 0,
          trail: [],
        });
      }
    };

    const damageEnemy = (
      e: Enemy,
      rawDmg: number,
      isHead: boolean,
      spell: SpellId,
      ox: number,
      oy: number,
      angle: number,
      arrowVx = 500
    ) => {
      if (e.hp <= 0) return;
      const sim = simRef.current;
      const rawD = Math.max(1, Math.round(rawDmg));
      let d = rawD;
      // Armor absorbs damage first (unless headshot bypasses slightly!)
      if (!isHead && (e.armorHp ?? 0) > 0) {
        const armorPool = e.armorHp ?? 0;
        const absorbed = Math.min(armorPool, Math.round(rawD * 0.85));
        e.armorHp = Math.max(0, armorPool - absorbed);
        d = Math.max(0, rawD - absorbed);
        spawnBurst(e.x, e.y - 42, '#FACC15', 8);
        if (e.armorHp === 0) {
          spawnText(e.x, e.y - 114, 'ARMOR BROKEN! 🛡️', '#FACC15', true);
          spawnBurst(e.x, e.y - 42, '#D6B98C', 18);
        } else if (d === 0) {
          spawnText(e.x, e.y - 76, `🛡 -${absorbed}`, '#FDE68A');
        }
      }
      e.hp = Math.max(0, e.hp - d);
      if (sim.isCoop && d > 0) {
        netRef.current?.send({ type: 'coopDmg', enemyId: e.id, dmg: d, hp: e.hp, shieldHp: e.shieldHp });
        if (e.hp <= 0) netRef.current?.send({ type: 'coopKill', enemyId: e.id });
      }
      sim.runHits += 1;
      sim.runDamage += d;
      if (isHead) {
        sim.runHeadshots += 1;
        advanceChallenge('hs_3', 1);
        updateSave((prev) => ({ ...prev, totalHeadshots: (prev.totalHeadshots || 0) + 1 }));
        if ((saveRef.current.totalHeadshots || 0) + 1 >= 10) unlockAchievement('headshot_10');
      }
      e.hitFlash = 0.16;
      e.stuckArrows.push({
        ox: Math.max(-14, Math.min(14, ox)),
        oy: Math.max(-68, Math.min(-6, oy)),
        angle,
        color: spell === 'none' ? '#D6B98C' : CONFIG.spells[spell].color,
      });
      if (e.stuckArrows.length > 7) e.stuckArrows.shift();

      // Knockback sliding impulse! (Smaller on bosses, boosted by Knockback + Spell upgrades)
      const stNow = getStats(saveRef.current);
      const spEff = spell === 'none' ? null : getSpellEffectiveStats(spell, getSpellLvl(spell));
      const kbBase =
        spell === 'none' ? (isHead ? 260 : 175) : spell === 'hook' ? spEff!.pullVx : spEff!.knockback;
      const dir = spell === 'hook' ? 1 : arrowVx >= 0 ? 1 : -1;
      const bossFactor = e.kind === 'boss' ? 0.35 : 1;
      e.vx += dir * kbBase * CONFIG.enemyKnockbackScale * bossFactor * stNow.knockMult;

      // Combo streak tracking
      sim.combo += 1;
      sim.comboTimer = 5.5;
      if (sim.combo > sim.runBestCombo) sim.runBestCombo = sim.combo;
      if (sim.combo >= 5) unlockAchievement('combo_5');
      if (sim.combo === 2) spawnText(e.x, e.y - 122, 'DOUBLE!', '#34D399', false);
      else if (sim.combo === 3) spawnText(e.x, e.y - 122, 'TRIPLE! 3×', '#34D399', true);
      else if (sim.combo === 4) spawnText(e.x, e.y - 122, 'SPREE! 4×', '#FACC15', true);
      else if (sim.combo >= 5) spawnText(e.x, e.y - 126, `UNSTOPPABLE! ${sim.combo}×`, '#FB7185', true);

      // Spring-ragdoll impulse on enemy hit!
      if (!e.rig) e.rig = createRig();
      impulseRig(e.rig, isHead ? 'head' : oy > -22 ? 'legs' : 'body', dir, isHead ? 1.35 : 1);

      sim.shake = isHead ? CONFIG.headshotShake : CONFIG.bodyShake;
      if (isHead) {
        sim.slowMoTimer = CONFIG.headshotSlowMoSec;
        sim.hitstop = 0.042;
        spawnText(e.x, e.y - 88, `HEADSHOT -${d}`, '#FACC15', true);
        spawnBurst(e.x, e.y - 60, '#FACC15', 18);
      } else {
        spawnText(e.x, e.y - 76, `-${d}`, '#FCA5A5');
        spawnBurst(e.x, e.y - 38, spell === 'none' ? '#D6B98C' : CONFIG.spells[spell].color, 11);
      }

      if (spell === 'ember') {
        const eff = getSpellEffectiveStats('ember', getSpellLvl('ember'));
        e.burnTicks = eff.burnTicks;
        e.burnTimer = CONFIG.spells.ember.burnInterval;
        spawnBurst(e.x, e.y - 42, '#F97316', 18, 160, -0.35);
        spawnText(e.x, e.y - 104, 'IGNITED! 🔥', '#F97316');
      } else if (spell === 'frost') {
        const eff = getSpellEffectiveStats('frost', getSpellLvl('frost'));
        e.slowTimer = eff.slowSec;
      } else if (spell === 'storm') {
        const eff = getSpellEffectiveStats('storm', getSpellLvl('storm'));
        sim.enemies.forEach((other) => {
          if (other.id === e.id || other.hp <= 0) return;
          if (Math.hypot(other.x - e.x, other.y - e.y) <= eff.chainRange) {
            const chainDmg = Math.round(d * eff.chainMult);
            other.hp = Math.max(0, other.hp - chainDmg);
            other.hitFlash = 0.16;
            other.vx += (other.x >= e.x ? 1 : -1) * 180;
            sim.bolts.push({ x1: e.x, y1: e.y - 40, x2: other.x, y2: other.y - 40, life: 0.28 });
            spawnText(other.x, other.y - 76, `⚡ -${chainDmg}`, '#FACC15');
            if (other.hp <= 0) killEnemy(other, false);
          }
        });
      } else if (spell === 'hook') {
        const eff = getSpellEffectiveStats('hook', getSpellLvl('hook'));
        // Massive grapple yank + upward pop + long stagger so enemies fly right off their ledge!
        e.atkCooldown += 1.8;
        if (!e.falling && e.kind !== 'bat') {
          e.vx = Math.min(e.vx, e.kind === 'boss' ? -240 : eff.pullVx);
          e.vy = -140;
          e.y -= 6;
        }
        spawnBurst(e.x, e.y - 40, '#38BDF8', 22, 220, 0.15);
        sim.waves.push({ x: e.x, y: e.y - 40, r: 10, maxR: 72, color: '#38BDF8', life: 0.36 });
        spawnText(e.x, e.y - 98, 'YANKED! 🪝', '#7DD3FC', true);
        // Latch the exact same chain tether from our bow to the enemy and actively reel them in!
        sim.tethers.push({ from: 'player', targetKind: 'enemy', targetId: e.id, life: 0.65, maxLife: 0.65 });
      } else if (spell === 'chainsaw') {
        const eff = getSpellEffectiveStats('chainsaw', getSpellLvl('chainsaw'));
        e.burnTicks = Math.max(e.burnTicks, eff.bleedTicks);
        e.burnTimer = 0.5;
        spawnBurst(e.x, e.y - 40, '#F43F5E', 20);
        spawnText(e.x, e.y - 96, 'SHRED! 🪚', '#F43F5E');
      } else if (spell === 'vortex') {
        const eff = getSpellEffectiveStats('vortex', getSpellLvl('vortex'));
        sim.waves.push({ x: e.x, y: e.y - 40, r: eff.pullRadius, maxR: 12, color: '#818CF8', life: 0.45 });
        spawnBurst(e.x, e.y - 40, '#818CF8', 22, 190, 0);
        spawnText(e.x, e.y - 98, 'VORTEX! 🌀', '#818CF8', true);
        sim.enemies.forEach((other) => {
          if (other.id === e.id || other.hp <= 0) return;
          const dist = Math.hypot(other.x - e.x, other.y - e.y);
          if (dist <= eff.pullRadius && dist > 10) {
            const pull = other.x > e.x ? -1 : 1;
            other.vx += pull * 300;
            other.atkCooldown += 0.8;
          }
        });
      } else if (spell === 'rail') {
        spawnBurst(e.x, e.y - 42, '#22D3EE', 22, 260, 0);
        spawnText(e.x, e.y - 98, 'PIERCE! ⚡', '#22D3EE', true);
      }

      if (e.hp <= 0) {
        killEnemy(e, isHead);
      } else {
        ArcherAudio.jump();
      }
    };

    const damagePlayer = (rawDmg: number, knockDir: number, knockForce = 210) => {
      const sim = simRef.current;
      if (sim.isPractice) return;
      if (sim.dashTimer > 0) {
        spawnText(sim.playerX, sim.playerY - 92, 'DODGE!', '#E0F2FE');
        return;
      }
      if (sim.playerShield && rawDmg > 0) {
        sim.playerShield = false;
        ArcherAudio.shieldBreak();
        spawnBurst(sim.playerX, sim.playerY - 40, '#38BDF8', 22);
        sim.waves.push({ x: sim.playerX, y: sim.playerY - 40, r: 12, maxR: 72, color: '#38BDF8', life: 0.35 });
        spawnText(sim.playerX, sim.playerY - 96, 'SHIELD BLOCKED!', '#38BDF8', true);
        return;
      }
      const st = getStats(saveRef.current);
      const reduced = Math.max(4, Math.round(rawDmg - st.armor * 0.75));
      sim.playerHp = Math.max(0, sim.playerHp - reduced);
      sim.playerHitFlash = 0.22;
      sim.playerVx += knockDir * knockForce * CONFIG.playerKnockbackScale * st.recoilMult;
      sim.shake = 7;
      if (rawDmg > 0) sim.combo = 0;
      spawnText(sim.playerX, sim.playerY - 86, `-${reduced}`, '#F87171');
      if (sim.playerHp <= 0) {
        triggerDeath('Defeated in battle');
      }
    };

    const explodeBomb = (bx: number, by: number) => {
      const sim = simRef.current;
      sim.shake = 16;
      sim.slowMoTimer = 0.14;
      sim.waves.push({ x: bx, y: by, r: 16, maxR: CONFIG.bombRadius, color: '#FB923C', life: 0.45 });
      spawnBurst(bx, by, '#F97316', 28, 320, 0.35);
      spawnBurst(bx, by, '#FACC15', 16, 260, -0.2);
      spawnText(bx, by - 26, 'BOOM! 💥', '#FACC15', true);
      ArcherAudio.upgrade();

      // Damage & blast enemies away (often off platforms!)
      for (const e of sim.enemies) {
        if (e.hp <= 0) continue;
        const dist = Math.hypot(e.x - bx, (e.y - 36) - by);
        if (dist <= CONFIG.bombRadius) {
          const ratio = 1 - dist / CONFIG.bombRadius;
          const dmg = Math.round(CONFIG.bombDamage * (0.45 + ratio * 0.75));
          const pushDir = e.x >= bx ? 1 : -1;
          e.vx += pushDir * CONFIG.bombKnockback * (0.65 + ratio * 0.6);
          e.burnTicks = Math.max(e.burnTicks, 6);
          e.burnTimer = 0.55;
          damageEnemy(e, dmg, false, 'none', 0, -30, 0, pushDir * 300);
        }
      }

      // Check player blast radius too!
      const pDist = Math.hypot(sim.playerX - bx, (sim.playerY - 36) - by);
      if (pDist <= CONFIG.bombRadius * 0.9) {
        const pushDir = sim.playerX >= bx ? 1 : -1;
        damagePlayer(32, pushDir, 280);
      }
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const rawDt = Math.min((now - last) / 1000, 0.033);
      last = now;

      const sim = simRef.current;
      if (sim.hitstop > 0) {
        sim.hitstop = Math.max(0, sim.hitstop - rawDt);
      }
      const dt =
        sim.hitstop > 0
          ? rawDt * 0.08
          : sim.slowMoTimer > 0
          ? rawDt * CONFIG.headshotSlowScale
          : rawDt;
      if (sim.slowMoTimer > 0) sim.slowMoTimer = Math.max(0, sim.slowMoTimer - rawDt);
      sim.time += dt;

      if (sim.screen === 'playing') {
        const st = getStats(saveRef.current);

        // Cooldowns & stamina regeneration
        sim.cdEmber = Math.max(0, sim.cdEmber - dt);
        sim.cdFrost = Math.max(0, sim.cdFrost - dt);
        sim.cdStorm = Math.max(0, sim.cdStorm - dt);
        sim.cdChainsaw = Math.max(0, sim.cdChainsaw - dt);
        sim.cdHook = Math.max(0, sim.cdHook - dt);
        sim.cdVortex = Math.max(0, sim.cdVortex - dt);
        sim.cdRail = Math.max(0, sim.cdRail - dt);
        sim.cdCluster = Math.max(0, sim.cdCluster - dt);
        sim.cdDash = Math.max(0, sim.cdDash - dt);
        sim.dashTimer = Math.max(0, sim.dashTimer - dt);
        sim.berserkTimer = Math.max(0, sim.berserkTimer - dt);
        sim.tripleTimer = Math.max(0, sim.tripleTimer - dt);
        sim.cdRapid = Math.max(0, sim.cdRapid - dt);
        if (sim.emotes.length > 0) {
          for (let i = sim.emotes.length - 1; i >= 0; i--) {
            sim.emotes[i].life -= rawDt;
            if (sim.emotes[i].life <= 0) sim.emotes.splice(i, 1);
          }
        }
        sim.playerHitFlash = Math.max(0, sim.playerHitFlash - dt);
        // Stamina: drains continuously while holding/drawing the bow; regenerates slowly ONLY when resting!
        if (sim.dragging && !sim.playerFalling) {
          const pullRatio = Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx);
          const drain = CONFIG.playerHoldDrainBase + CONFIG.playerHoldDrainPull * pullRatio;
          sim.playerStamina = Math.max(0, sim.playerStamina - drain * dt);
        } else {
          sim.playerStamina = Math.min(sim.playerMaxStamina, sim.playerStamina + st.staminaRegen * dt);
        }

        if (sim.waveBannerTimer > 0) sim.waveBannerTimer = Math.max(0, sim.waveBannerTimer - rawDt);

        // Step local & remote spring-ragdoll rigs + player status effects
        stepRig(sim.playerRig, dt, sim.playerVx, sim.playerGrounded);
        if (sim.isPvp) stepRig(sim.remotePlayer.rig, dt, sim.remotePlayer.vx, true);
        if (sim.playerSlowTimer > 0) sim.playerSlowTimer = Math.max(0, sim.playerSlowTimer - dt);
        if (sim.playerStunTimer > 0) sim.playerStunTimer = Math.max(0, sim.playerStunTimer - dt);
        if (sim.playerBurnTicks > 0) {
          if (Math.random() < 0.55) {
            sim.particles.push({
              x: sim.playerX + (Math.random() - 0.5) * 20,
              y: sim.playerY - 18 - Math.random() * 44,
              vx: (Math.random() - 0.5) * 28,
              vy: -65 - Math.random() * 55,
              color: Math.random() > 0.35 ? '#F97316' : '#FACC15',
              life: 0.35 + Math.random() * 0.2,
              maxLife: 0.55,
              size: 3 + Math.random() * 3.2,
              gravityScale: -0.45,
            });
          }
          sim.playerBurnTimer -= dt;
          if (sim.playerBurnTimer <= 0) {
            sim.playerBurnTicks -= 1;
            sim.playerBurnTimer = CONFIG.spells.ember.burnInterval;
            damagePlayer(CONFIG.spells.ember.burnDmg, 0, 0);
          }
        }

        // Smooth bow angle interpolation
        sim.playerAngle += (sim.targetAngle - sim.playerAngle) * (1 - Math.exp(-22 * rawDt));

        // Player always stands on the LEFT tower (both 1P AI & 2P Online!)
        const pPlat = sim.platforms[0];
        if (!sim.playerFalling) {
          const moveInput = (sim.moveRight ? 1 : 0) - (sim.moveLeft ? 1 : 0);
          const walkSpeed = 240;
          if (moveInput !== 0) {
            const accel = sim.playerGrounded ? 1350 : 720;
            sim.playerVx += moveInput * accel * dt;
            // Clamp voluntary walk velocity while allowing stronger knockback impulses
            if (Math.abs(sim.playerVx) > walkSpeed && Math.sign(sim.playerVx) === moveInput) {
              sim.playerVx += (moveInput * walkSpeed - sim.playerVx) * (1 - Math.exp(-8 * dt));
            }
            sim.walkPhase += dt * 13;
          } else {
            sim.walkPhase *= Math.pow(0.05, dt);
          }

          sim.playerX += sim.playerVx * dt;
          if (sim.playerGrounded) {
            if (moveInput === 0) {
              const damping = 1 - Math.exp(-9.5 * dt);
              sim.playerVx *= 1 - damping;
              if (Math.abs(sim.playerVx) < 3) sim.playerVx = 0;
            }
            // Soft ledge safety when casually walking near the edge (still knocked off by big hits!)
            if (pPlat && moveInput !== 0 && Math.abs(sim.playerVx) <= walkSpeed + 25) {
              sim.playerX = Math.max(pPlat.x + 12, Math.min(pPlat.x + pPlat.w - 12, sim.playerX));
            }
            // Small dust puff when sliding hard
            if (Math.abs(sim.playerVx) > 135 && Math.random() < 0.42) {
              sim.particles.push({
                x: sim.playerX,
                y: sim.playerY,
                vx: -sim.playerVx * 0.2,
                vy: -25 - Math.random() * 25,
                color: '#D6B98C',
                life: 0.28,
                maxLife: 0.28,
                size: 3,
                gravityScale: 0.1,
              });
            }
          }
          // Vertical jump physics
          if (!sim.playerGrounded) {
            sim.playerVy += CONFIG.gravity * dt;
            sim.playerY += sim.playerVy * dt;
            if (
              pPlat &&
              sim.playerVy >= 0 &&
              sim.playerY >= pPlat.y &&
              sim.playerY <= pPlat.y + 26 &&
              sim.playerX >= pPlat.x - 10 &&
              sim.playerX <= pPlat.x + pPlat.w + 10
            ) {
              sim.playerY = pPlat.y;
              sim.playerVy = 0;
              sim.playerGrounded = true;
            }
          }
          // Check tower edge fall-off!
          if (pPlat && (sim.playerX < pPlat.x - 14 || sim.playerX > pPlat.x + pPlat.w + 14) && sim.playerY >= pPlat.y - 4) {
            sim.playerFalling = true;
            sim.playerVy = Math.max(sim.playerVy, 40);
            spawnText(sim.playerX, sim.playerY - 72, 'SLIPPED! 😱', '#F87171', true);
          }
        } else {
          sim.playerVy += CONFIG.gravity * dt;
          sim.playerX += sim.playerVx * dt;
          sim.playerY += sim.playerVy * dt;
          sim.playerFallRot += (sim.playerVx >= 0 ? 1 : -1) * 5.2 * dt;
          if (sim.playerY > CONFIG.worldH + 75) {
            triggerDeath('Knocked off your tower!');
          }
        }

        // Rapid-fire ability
        if (sim.rapidTimer > 0) {
          sim.rapidTimer = Math.max(0, sim.rapidTimer - dt);
          sim.rapidFireTick -= dt;
          if (sim.rapidFireTick <= 0) {
            sim.rapidFireTick = CONFIG.rapidFireInterval;
            const spread = (Math.random() - 0.5) * 0.08;
            const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
            const power = Math.max(0.58, len / CONFIG.maxPullPx);
            firePlayerArrow(sim.playerAngle + spread, power, 'none', true);
          }
        }

        // Periodic floating pickups (Apple, Maggi, Bomb) — guaranteed 2–3×+ per wave!
        if (sim.waveClearTimer <= 0) {
          sim.pickupTimer -= dt;
          if (sim.pickupTimer <= 0 && sim.pickups.length < 4) {
            spawnPickupInternal();
            sim.pickupTimer = CONFIG.pickupMinInterval + Math.random() * (CONFIG.pickupMaxInterval - CONFIG.pickupMinInterval);
          }
        }

        // Update pickups: rise into frame → hover 3–4 sec → exit upward out of frame!
        for (let i = sim.pickups.length - 1; i >= 0; i--) {
          const pk = sim.pickups[i];
          pk.life += dt;
          pk.phase += dt * 3.4;
          const enterEnd = 0.75;
          const holdEnd = enterEnd + pk.holdDuration;
          pk.x += pk.vx * dt;

          if (pk.life < enterEnd) {
            const t = pk.life / enterEnd;
            const ease = 1 - Math.pow(1 - t, 3);
            pk.y = (CONFIG.worldH + 45) + (pk.baseY - (CONFIG.worldH + 45)) * ease;
          } else if (pk.life < holdEnd) {
            pk.y = pk.baseY + Math.sin(pk.phase) * 12;
          } else {
            const exitT = (pk.life - holdEnd) / 0.9;
            const easeIn = exitT * exitT;
            pk.y = pk.baseY - easeIn * (pk.baseY + 95);
          }

          if (pk.life >= pk.maxLife || pk.y < -80) {
            sim.pickups.splice(i, 1);
          }
        }

        // Smooth camera pan
        sim.camX += (sim.camTargetX - sim.camX) * Math.min(1, rawDt * 4.5);

        // Moving/bobbing enemy platforms (dynamic platforms!)
        for (const plat of sim.platforms) {
          if (plat.isPlayerTower || !plat.moveAmp || !plat.moveSpeed) continue;
          const prevY = plat.y;
          plat.y = (plat.baseY ?? plat.y) + Math.sin(sim.time * plat.moveSpeed + (plat.movePhase ?? 0)) * plat.moveAmp;
          const dy = plat.y - prevY;
          if (plat.ownerId) {
            const owner = sim.enemies.find((en) => en.id === plat.ownerId && !en.falling);
            if (owner) {
              owner.y += dy;
              owner.baseY = plat.y;
            }
          }
        }

        // Enemies update
        for (const e of sim.enemies) {
          if (e.hp <= 0) continue;
          e.hitFlash = Math.max(0, e.hitFlash - dt);
          e.slowTimer = Math.max(0, e.slowTimer - dt);
          if (!e.rig) e.rig = createRig();
          stepRig(e.rig, dt, e.vx, !e.falling && e.kind !== 'bat' && e.kind !== 'target');

          // Practice range bullseye targets bob smoothly and never attack
          if (e.kind === 'target') {
            e.bobPhase += dt * 1.9;
            e.y = Math.max(115, Math.min(CONFIG.worldH - 130, e.baseY + Math.sin(e.bobPhase) * 65));
            e.x += Math.cos(e.bobPhase * 0.7) * 28 * dt;
            continue;
          }

          // Healer ally restoration
          if (e.kind === 'healer' && !e.falling) {
            e.healTimer = (e.healTimer ?? 3.5) - dt;
            if (e.healTimer <= 0) {
              e.healTimer = 4.2;
              const wounded = sim.enemies.find((other) => other.id !== e.id && other.hp > 0 && other.hp < other.maxHp);
              if (wounded) {
                const heal = Math.round(14 + sim.wave * 2);
                wounded.hp = Math.min(wounded.maxHp, wounded.hp + heal);
                spawnBurst(wounded.x, wounded.y - 40, '#34D399', 10);
                spawnText(wounded.x, wounded.y - 78, `+${heal} HP`, '#34D399');
                sim.bolts.push({ x1: e.x, y1: e.y - 42, x2: wounded.x, y2: wounded.y - 42, life: 0.3, color: '#34D399' });
              }
            }
          }

          // Storm Wizard Boss teleport
          if (e.kind === 'boss' && e.bossType === 'wizard' && !e.falling) {
            e.teleportTimer = (e.teleportTimer ?? 5.0) - dt;
            if (e.teleportTimer <= 0) {
              e.teleportTimer = 4.8;
              const plat = sim.platforms.find((p) => p.ownerId === e.id);
              const newX = 620 + Math.random() * 320;
              const newY = 230 + Math.random() * 190;
              spawnBurst(e.x, e.y - 40, '#38BDF8', 18);
              e.x = newX;
              e.y = newY;
              e.baseY = newY;
              if (plat) {
                plat.x = newX - plat.w / 2;
                plat.baseX = plat.x;
                plat.y = newY;
                plat.baseY = newY;
                e.platX = plat.x;
              }
              spawnBurst(e.x, e.y - 40, '#A78BFA', 18);
              spawnText(e.x, e.y - 108, 'BLINK!', '#38BDF8', true);
            }
          }

          // Sniper laser telegraph
          if (e.kind === 'sniper' && !e.falling) {
            if (e.atkCooldown < 0.9 && e.atkCooldown > 0) {
              e.laserTimer = 0.25;
            } else {
              e.laserTimer = Math.max(0, (e.laserTimer ?? 0) - dt);
            }
          }

          // Falling off platform physics! (Also RING OUT if knocked past left/right screen bounds)
          if (e.falling) {
            e.vy += CONFIG.gravity * dt;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.fallRot += (e.vx >= 0 ? 1 : -1) * 5.6 * dt;
            if (e.y > CONFIG.worldH + 55 || e.x < -140 || e.x > CONFIG.worldW + 140) {
              killEnemy(e, false, true);
            }
            continue;
          }

          if (e.kind === 'bat') {
            e.bobPhase += dt * 3.1;
            e.y = Math.max(95, Math.min(CONFIG.worldH - 110, e.baseY + Math.sin(e.bobPhase) * 38 + Math.cos(e.bobPhase * 0.6) * 14));
            e.x += (Math.sin(e.bobPhase * 0.5) * 36 + e.vx) * dt;
            e.vx *= Math.pow(0.08, dt);
            // Prevent bats from ever getting knocked offscreen and soft-locking the wave!
            if (e.x < -80 || e.x > CONFIG.worldW + 80) {
              killEnemy(e, false, true);
              continue;
            }
            if (e.x < 310 && Math.abs(e.vx) < 80) e.x = 310;
            if (e.x > CONFIG.worldW - 55 && Math.abs(e.vx) < 80) e.x = CONFIG.worldW - 55;
          } else {
            // Horizontal knockback slide + friction
            e.x += e.vx * dt;
            if (Math.abs(e.vx) < 4) e.vx = 0;
            else {
              e.vx -= Math.sign(e.vx) * CONFIG.slideFriction * dt;
              if (Math.abs(e.vx) > 95 && Math.random() < 0.45) {
                sim.particles.push({
                  x: e.x,
                  y: e.y,
                  vx: -e.vx * 0.2,
                  vy: -20 - Math.random() * 22,
                  color: '#D6B98C',
                  life: 0.25,
                  maxLife: 0.25,
                  size: 2.8,
                  gravityScale: 0.1,
                });
              }
            }
            // Check platform edge fall-off!
            if (e.x < e.platX - 10 || e.x > e.platX + e.platW + 10) {
              e.falling = true;
              e.vy = -40;
              spawnText(e.x, e.y - 74, 'WHOA! 💫', '#FACC15');
            }
          }

          // Long-lasting Ember Burn DoT + active flames!
          if (e.burnTicks > 0) {
            if (Math.random() < 0.62) {
              sim.particles.push({
                x: e.x + (Math.random() - 0.5) * 20,
                y: e.y - 20 - Math.random() * 44,
                vx: (Math.random() - 0.5) * 30,
                vy: -70 - Math.random() * 60,
                color: Math.random() > 0.35 ? '#F97316' : '#FACC15',
                life: 0.36 + Math.random() * 0.2,
                maxLife: 0.56,
                size: 3 + Math.random() * 3.8,
                gravityScale: -0.45,
              });
            }
            e.burnTimer -= dt;
            if (e.burnTimer <= 0) {
              e.burnTicks -= 1;
              e.burnTimer = CONFIG.spells.ember.burnInterval;
              e.hp = Math.max(0, e.hp - CONFIG.spells.ember.burnDmg);
              e.hitFlash = 0.09;
              spawnText(e.x, e.y - 72, `-${CONFIG.spells.ember.burnDmg}🔥`, '#F97316');
              if (sim.isCoop && sim.netRole === 'host') {
                netRef.current?.send({
                  type: 'coopDmg',
                  enemyId: e.id,
                  dmg: CONFIG.spells.ember.burnDmg,
                  hp: e.hp,
                  shieldHp: e.shieldHp,
                });
              }
              if (e.hp <= 0) {
                killEnemy(e, false);
                if (sim.isCoop) netRef.current?.send({ type: 'coopKill', enemyId: e.id });
              }
            }
          }

          // Enemy attacks (intentionally imperfect AI accuracy so they miss too!)
          // In Co-op, ONLY the Host simulates enemy AI firing and broadcasts exact shots via coopEnemyFire.
          const speedScale = e.slowTimer > 0 ? CONFIG.spells.frost.slowFactor : 1;
          e.atkCooldown -= dt * speedScale;
          const canFireLocally = !sim.isCoop || sim.netRole === 'host';
          if (canFireLocally && e.atkCooldown <= 0 && e.hp > 0 && !sim.playerFalling) {
            e.atkCooldown = e.atkInterval + Math.random() * 0.9;
            const targetX = sim.isCoop
              ? nearestCoopTargetX(e.x, sim.playerX, sim.remotePlayer.x, sim.remotePlayer.hasState, sim.remotePlayer.hp)
              : sim.playerX;
            const dx = targetX - e.x;
            const dy = (sim.playerY - 42) - (e.y - 42);
            const flightT = Math.max(0.85, Math.min(1.6, Math.abs(dx) / 520));
            // Early waves have generous inaccuracy + occasional wild miss
            const baseInaccuracy = Math.max(58, 195 - (sim.wave - 1) * 18);
            const missChance = Math.max(0.14, 0.44 - (sim.wave - 1) * 0.04);
            const isWildMiss = Math.random() < missChance;
            const spreadMult = isWildMiss ? 1.85 : 1.0;
            const vx = dx / flightT + (Math.random() - 0.5) * baseInaccuracy * spreadMult;
            const vy = (dy - 0.5 * CONFIG.gravity * flightT * flightT) / flightT + (Math.random() - 0.5) * baseInaccuracy * spreadMult;
            e.drawAngle = Math.atan2(vy, vx);
            const sendCoopShot = (shot: { x: number; y: number; vx: number; vy: number; spell: string; dmg: number; isBombArrow?: boolean; isOrb?: boolean; color?: string }) => {
              if (sim.isCoop && sim.netRole === 'host') {
                netRef.current?.send({ type: 'coopEnemyFire', ...shot });
              }
            };

            if (e.kind === 'mage') {
              const orb = { x: e.x, y: e.y - 46, vx: e.x < CONFIG.worldW / 2 ? 155 : -155, vy: -30, dmg: 10 + sim.wave * 1.6, life: 0, color: '#38BDF8' };
              sim.orbs.push(orb);
              sendCoopShot({ x: orb.x, y: orb.y, vx: orb.vx, vy: orb.vy, spell: 'none', dmg: orb.dmg, isOrb: true, color: orb.color });
            } else if (e.kind === 'sniper') {
              const ang = Math.atan2(dy, dx);
              const spd = 820;
              const arr = { x: e.x, y: e.y - 46, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, owner: 'enemy' as const, spell: 'rail' as const, dmg: 14 + sim.wave * 2.0, life: 0, trail: [] };
              sim.arrows.push(arr);
              sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg });
              e.laserTimer = 0;
            } else if (e.kind === 'bomber') {
              const arr = { x: e.x, y: e.y - 46, vx: vx * 0.94, vy: vy - 110, owner: 'enemy' as const, spell: 'ember' as const, dmg: 10 + sim.wave * 1.5, life: 0, trail: [], isBombArrow: true };
              sim.arrows.push(arr);
              sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg, isBombArrow: true });
            } else if (e.kind === 'boss') {
              const enraged = e.hp < e.maxHp * 0.5;
              if (enraged) e.atkCooldown = Math.max(1.05, e.atkCooldown * 0.72);
              e.patternFlip = (e.patternFlip + 1) % 2;
              if (e.bossType === 'pyro' && e.patternFlip === 1) {
                const a1 = { x: e.x, y: e.y - 54, vx: vx * 0.95, vy: vy - 95, owner: 'enemy' as const, spell: 'ember' as const, dmg: 14 + sim.wave * 1.8, life: 0, trail: [], isBombArrow: true };
                const a2 = { x: e.x, y: e.y - 54, vx: vx * 1.06, vy: vy - 40, owner: 'enemy' as const, spell: 'ember' as const, dmg: 12 + sim.wave * 1.6, life: 0, trail: [] };
                sim.arrows.push(a1, a2);
                sendCoopShot({ x: a1.x, y: a1.y, vx: a1.vx, vy: a1.vy, spell: a1.spell, dmg: a1.dmg, isBombArrow: true });
                sendCoopShot({ x: a2.x, y: a2.y, vx: a2.vx, vy: a2.vy, spell: a2.spell, dmg: a2.dmg });
              } else if (e.bossType === 'wizard' && e.patternFlip === 1) {
                const dir = e.x < CONFIG.worldW / 2 ? 1 : -1;
                const o1 = { x: e.x, y: e.y - 72, vx: 155 * dir, vy: -90, dmg: 13 + sim.wave * 1.7, life: 0, color: '#38BDF8' };
                const o2 = { x: e.x, y: e.y - 30, vx: 155 * dir, vy: 55, dmg: 13 + sim.wave * 1.7, life: 0, color: '#A78BFA' };
                sim.orbs.push(o1, o2);
                sendCoopShot({ x: o1.x, y: o1.y, vx: o1.vx, vy: o1.vy, spell: 'none', dmg: o1.dmg, isOrb: true, color: o1.color });
                sendCoopShot({ x: o2.x, y: o2.y, vx: o2.vx, vy: o2.vy, spell: 'none', dmg: o2.dmg, isOrb: true, color: o2.color });
              } else if (e.patternFlip === 0) {
                const fan = enraged ? [-0.2, -0.1, 0, 0.1, 0.2] : [-0.12, 0, 0.12];
                fan.forEach((offset) => {
                  const ang = Math.atan2(vy, vx) + offset;
                  const spd = Math.hypot(vx, vy) * (enraged ? 1.08 : 1);
                  const arr = { x: e.x, y: e.y - 54, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, owner: 'enemy' as const, spell: (e.bossType === 'wizard' ? 'storm' : 'ember') as ActiveSpellId, dmg: 12 + sim.wave * 1.6, life: 0, trail: [] };
                  sim.arrows.push(arr);
                  sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg });
                });
                if (enraged) spawnText(e.x, e.y - 120, 'ENRAGED!', '#FB7185', true);
              } else {
                const dir = e.x < CONFIG.worldW / 2 ? 1 : -1;
                const o1 = { x: e.x, y: e.y - 68, vx: 145 * dir, vy: -85, dmg: 13 + sim.wave * 1.7, life: 0, color: '#F97316' };
                const o2 = { x: e.x, y: e.y - 26, vx: 145 * dir, vy: 50, dmg: 13 + sim.wave * 1.7, life: 0, color: '#E11D48' };
                sim.orbs.push(o1, o2);
                sendCoopShot({ x: o1.x, y: o1.y, vx: o1.vx, vy: o1.vy, spell: 'none', dmg: o1.dmg, isOrb: true, color: o1.color });
                sendCoopShot({ x: o2.x, y: o2.y, vx: o2.vx, vy: o2.vy, spell: 'none', dmg: o2.dmg, isOrb: true, color: o2.color });
              }
            } else {
              const arr = { x: e.x, y: e.y - 44, vx, vy, owner: 'enemy' as const, spell: 'none' as const, dmg: 6 + sim.wave * 1.6, life: 0, trail: [] };
              sim.arrows.push(arr);
              sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg });
            }
          }
        }

        // Homing orbs
        for (let i = sim.orbs.length - 1; i >= 0; i--) {
          const o = sim.orbs[i];
          o.life += dt;
          const dx = sim.playerX - o.x;
          const dy = (sim.playerY - 40) - o.y;
          const d = Math.hypot(dx, dy) || 1;
          o.vx += (dx / d) * 215 * dt;
          o.vy += (dy / d) * 215 * dt;
          const sp = Math.hypot(o.vx, o.vy);
          if (sp > 235) { o.vx = (o.vx / sp) * 235; o.vy = (o.vy / sp) * 235; }
          o.x += o.vx * dt;
          o.y += o.vy * dt;

          if (d < 25) {
            damagePlayer(o.dmg, Math.sign(o.vx) || -1, 220);
            spawnBurst(o.x, o.y, o.color, 14);
            sim.orbs.splice(i, 1);
          } else if (o.life > 8) {
            sim.orbs.splice(i, 1);
          }
        }

        // Shifting wind (starts gently from Wave 2+, stronger on stormwind modifier) & combo decay
        if (!sim.isPvp && (sim.wave >= 2 || sim.isPractice)) {
          sim.windTimer -= dt;
          if (sim.windTimer <= 0) {
            sim.windTimer = sim.waveModifier === 'stormwind' ? 3.5 : 6.5 + Math.random() * 4.5;
            const maxWind = sim.waveModifier === 'stormwind' ? 185 : Math.min(115, 28 + sim.wave * 9);
            sim.windTarget = (Math.random() * 2 - 1) * maxWind;
          }
          sim.wind += (sim.windTarget - sim.wind) * Math.min(1, dt * 1.4);
        } else {
          sim.wind += (0 - sim.wind) * Math.min(1, dt * 2);
        }
        if (sim.comboTimer > 0) {
          sim.comboTimer -= dt;
          if (sim.comboTimer <= 0) sim.combo = 0;
        }

        // Arrows
        const gravScale = sim.waveModifier === 'lowgrav' ? 0.58 : 1.0;
        for (let i = sim.arrows.length - 1; i >= 0; i--) {
          const a = sim.arrows[i];
          a.life += dt;
          const arrowWeight = a.spell === 'none' ? 1.0 : CONFIG.spells[a.spell].weight;
          if (a.spell !== 'rail') {
            a.vx += sim.wind * dt;
          }
          a.vy += CONFIG.gravity * gravScale * arrowWeight * dt;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.trail.push({ x: a.x, y: a.y });
          if (a.trail.length > 18) a.trail.shift();

          // Cluster arrow splits into 3 just past apex!
          if (a.spell === 'cluster' && !a.didSplit && a.life > 0.22 && a.vy > 10) {
            a.didSplit = true;
            ArcherAudio.bowRelease(0.6, 'cluster');
            spawnBurst(a.x, a.y, '#34D399', 12);
            const spd = Math.hypot(a.vx, a.vy);
            const ang = Math.atan2(a.vy, a.vx);
            [-0.18, 0.18].forEach((off) => {
              sim.arrows.push({
                x: a.x,
                y: a.y,
                vx: Math.cos(ang + off) * spd,
                vy: Math.sin(ang + off) * spd,
                owner: a.owner,
                spell: 'none',
                dmg: a.dmg * 0.85,
                life: a.life,
                trail: [],
                didSplit: true,
              });
            });
          }

          // Live mid-flight elemental particles per arrow type!
          if (a.spell === 'ember' && Math.random() < 0.7) {
            sim.particles.push({
              x: a.x + (Math.random() - 0.5) * 6,
              y: a.y + (Math.random() - 0.5) * 6,
              vx: -a.vx * 0.08 + (Math.random() - 0.5) * 35,
              vy: -35 - Math.random() * 45,
              color: Math.random() < 0.45 ? '#FEF08A' : Math.random() < 0.78 ? '#F97316' : '#64748B',
              life: 0.25 + Math.random() * 0.2,
              maxLife: 0.45,
              size: 2.2 + Math.random() * 3.0,
              gravityScale: -0.35,
            });
          } else if (a.spell === 'frost' && Math.random() < 0.55) {
            sim.particles.push({
              x: a.x + (Math.random() - 0.5) * 8,
              y: a.y + (Math.random() - 0.5) * 8,
              vx: (Math.random() - 0.5) * 28,
              vy: 15 + Math.random() * 28,
              color: Math.random() < 0.5 ? '#E0F2FE' : '#38BDF8',
              life: 0.28 + Math.random() * 0.18,
              maxLife: 0.46,
              size: 1.8 + Math.random() * 2.2,
              gravityScale: 0.1,
            });
          } else if (a.spell === 'storm' && Math.random() < 0.55) {
            sim.particles.push({
              x: a.x + (Math.random() - 0.5) * 10,
              y: a.y + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 90,
              vy: (Math.random() - 0.5) * 90,
              color: Math.random() < 0.5 ? '#FEF9C3' : '#FACC15',
              life: 0.14 + Math.random() * 0.1,
              maxLife: 0.24,
              size: 1.6 + Math.random() * 1.8,
              gravityScale: 0,
            });
          } else if (a.spell === 'chainsaw' && Math.random() < 0.65) {
            sim.particles.push({
              x: a.x,
              y: a.y,
              vx: -a.vx * 0.18 + (Math.random() - 0.5) * 70,
              vy: -20 + (Math.random() - 0.5) * 90,
              color: Math.random() < 0.5 ? '#FEF08A' : '#F43F5E',
              life: 0.2 + Math.random() * 0.15,
              maxLife: 0.35,
              size: 1.8 + Math.random() * 2.1,
              gravityScale: 0.6,
            });
          } else if (a.spell === 'hook' && Math.random() < 0.4) {
            sim.particles.push({
              x: a.x,
              y: a.y,
              vx: (Math.random() - 0.5) * 35,
              vy: (Math.random() - 0.5) * 35,
              color: '#C4B5FD',
              life: 0.2 + Math.random() * 0.12,
              maxLife: 0.32,
              size: 1.8 + Math.random() * 1.6,
              gravityScale: 0,
            });
          }

          let remove = false;

          // Apples & Maggi skewer onto the arrow and pass through; Bombs explode & stop the arrow!
          if (a.owner === 'player') {
            for (let k = sim.pickups.length - 1; k >= 0; k--) {
              const pk = sim.pickups[k];
              if (Math.hypot(a.x - pk.x, a.y - pk.y) < CONFIG.pickupBaseRadius + 10) {
                sim.pickups.splice(k, 1);
                if (pk.kind === 'apple') {
                  sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + CONFIG.appleHeal);
                  a.carriedPickup = 'apple';
                  spawnBurst(pk.x, pk.y, '#EF4444', 16);
                  spawnText(pk.x, pk.y - 20, `+${CONFIG.appleHeal} HP 🍎`, '#4ADE80', true);
                  ArcherAudio.deflect();
                } else if (pk.kind === 'maggi') {
                  sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + CONFIG.maggiHeal);
                  sim.playerStamina = sim.playerMaxStamina;
                  a.carriedPickup = 'maggi';
                  sim.cdEmber = 0; sim.cdFrost = 0; sim.cdStorm = 0; sim.cdChainsaw = 0; sim.cdHook = 0;
                  sim.cdVortex = 0; sim.cdRail = 0; sim.cdCluster = 0;
                  spawnBurst(pk.x, pk.y, '#FACC15', 20);
                  spawnText(pk.x, pk.y - 22, '2AM MAGGI! FULL STAMINA 🍜', '#FACC15', true);
                  ArcherAudio.upgrade();
                } else if (pk.kind === 'shield') {
                  sim.playerShield = true;
                  spawnBurst(pk.x, pk.y, '#38BDF8', 18);
                  spawnText(pk.x, pk.y - 22, 'SHIELD READY! 🛡️', '#38BDF8', true);
                  ArcherAudio.pickup('shield');
                } else if (pk.kind === 'berserk') {
                  sim.berserkTimer = CONFIG.berserkDuration;
                  spawnBurst(pk.x, pk.y, '#FACC15', 20);
                  spawnText(pk.x, pk.y - 22, '2× DAMAGE! ⚡', '#FACC15', true);
                  ArcherAudio.pickup('berserk');
                } else if (pk.kind === 'triple') {
                  sim.tripleTimer = CONFIG.tripleDuration;
                  spawnBurst(pk.x, pk.y, '#34D399', 20);
                  spawnText(pk.x, pk.y - 22, 'TRIPLE SHOT! 🏹', '#34D399', true);
                  ArcherAudio.pickup('triple');
                } else {
                  explodeBomb(pk.x, pk.y);
                  remove = true;
                  break;
                }
              }
            }

            // Deflect homing orbs
            if (!remove) {
              for (let j = sim.orbs.length - 1; j >= 0; j--) {
                const o = sim.orbs[j];
                if (Math.hypot(a.x - o.x, a.y - o.y) < 23) {
                  spawnBurst(o.x, o.y, o.color, 12);
                  spawnText(o.x, o.y - 16, 'DEFLECTED!', '#38BDF8');
                  ArcherAudio.deflect();
                  sim.runDeflects += 1;
                  sim.playerStamina = Math.min(sim.playerMaxStamina, sim.playerStamina + 16);
                  advanceChallenge('deflect_2', 1);
                  updateSave((prev) => ({ ...prev, totalDeflects: (prev.totalDeflects || 0) + 1 }));
                  if ((saveRef.current.totalDeflects || 0) + 1 >= 5) unlockAchievement('deflect_5');
                  sim.orbs.splice(j, 1);
                  remove = true;
                  break;
                }
              }
            }

            // Arrow-vs-arrow clashing / parry!
            if (!remove) {
              for (let j = sim.arrows.length - 1; j >= 0; j--) {
                if (j === i) continue;
                const ea = sim.arrows[j];
                if (ea.owner !== 'enemy') continue;
                if (Math.hypot(a.x - ea.x, a.y - ea.y) < 20) {
                  spawnBurst((a.x + ea.x) * 0.5, (a.y + ea.y) * 0.5, '#FEF08A', 16);
                  spawnText((a.x + ea.x) * 0.5, (a.y + ea.y) * 0.5 - 16, 'PARRY! +15', '#FEF08A', true);
                  ArcherAudio.deflect();
                  sim.runDeflects += 1;
                  sim.playerStamina = Math.min(sim.playerMaxStamina, sim.playerStamina + 18);
                  advanceChallenge('deflect_2', 1);
                  updateSave((prev) => ({ ...prev, totalDeflects: (prev.totalDeflects || 0) + 1, coins: prev.coins + 15 }));
                  if ((saveRef.current.totalDeflects || 0) + 1 >= 5) unlockAchievement('deflect_5');
                  sim.arrows.splice(j, 1);
                  if (j < i) i -= 1;
                  remove = true;
                  break;
                }
              }
            }

            // Online 2P PvP: player arrow colliding with remote opponent (disabled in Co-op!)
            if (!remove && sim.isPvp && !sim.isCoop) {
              const rp = sim.remotePlayer;
              const headDist = Math.hypot(a.x - rp.x, a.y - (rp.y - 60));
              const inBody = Math.abs(a.x - rp.x) < 18 && a.y >= rp.y - 52 && a.y <= rp.y - 22;
              const inLegs = Math.abs(a.x - rp.x) < 19 && a.y > rp.y - 22 && a.y <= rp.y + 4;
              if (headDist < 16 || inBody || inLegs) {
                const isHead = headDist < 16;
                const stHit = getStats(saveRef.current);
                const mult = isHead ? stHit.headMult : inBody ? CONFIG.bodyMult : CONFIG.limbMult;
                const d = Math.max(1, Math.round(a.dmg * mult));
                rp.hitFlash = 0.2;
                // Spring-ragdoll impulse on remote opponent hit!
      impulseRig(rp.rig, isHead ? 'head' : inLegs ? 'legs' : 'body', Math.sign(a.vx) || 1, isHead ? 1.35 : 1);

      sim.shake = isHead ? CONFIG.headshotShake : CONFIG.bodyShake;
                if (isHead) {
                  sim.slowMoTimer = CONFIG.headshotSlowMoSec * 0.7;
                  spawnText(rp.x, rp.y - 88, `HEADSHOT -${d}`, '#FACC15', true);
                  spawnBurst(a.x, a.y, '#FACC15', 18);
                } else {
                  spawnText(rp.x, rp.y - 76, `-${d}`, '#FCA5A5');
                }
                // Distinct on-body impact effect matching the arrow type!
                if (a.spell === 'ember') {
                  spawnBurst(a.x, a.y, '#F97316', 20, 175, -0.4);
                  spawnBurst(a.x, a.y, '#FACC15', 12, 130, -0.5);
                  spawnText(rp.x, rp.y - 102, 'IGNITED! 🔥', '#F97316');
                } else if (a.spell === 'frost') {
                  spawnBurst(a.x, a.y, '#38BDF8', 20, 160, 0.2);
                  spawnBurst(a.x, a.y, '#E0F2FE', 10, 110, -0.1);
                  spawnText(rp.x, rp.y - 102, 'FROZEN! ❄️', '#38BDF8');
                } else if (a.spell === 'storm') {
                  spawnBurst(a.x, a.y, '#FACC15', 18, 220, 0);
                  sim.bolts.push({ x1: rp.x - 22, y1: rp.y - 68, x2: rp.x + 22, y2: rp.y - 18, life: 0.28 });
                  spawnText(rp.x, rp.y - 102, 'SHOCKED! ⚡', '#FACC15');
                } else if (a.spell === 'chainsaw') {
                  spawnBurst(a.x, a.y, '#F43F5E', 22, 210, 0.5);
                  spawnBurst(a.x, a.y, '#FEF08A', 10, 240, 0.3);
                  spawnText(rp.x, rp.y - 102, 'SHRED! 🪚', '#F43F5E');
                } else if (a.spell === 'hook') {
                  sim.tethers.push({ from: 'player', targetKind: 'remote', life: 0.36, maxLife: 0.36 });
                  sim.waves.push({ x: rp.x, y: rp.y - 40, r: 10, maxR: 58, color: '#38BDF8', life: 0.32 });
                  spawnBurst(a.x, a.y, '#38BDF8', 16, 175, 0.1);
                  spawnText(rp.x, rp.y - 102, 'HOOKED! 🪝', '#7DD3FC');
                } else {
                  spawnBurst(a.x, a.y, '#D6B98C', 11);
                }
                const hitOx = Math.max(-14, Math.min(14, a.x - rp.x));
                const hitOy = Math.max(-68, Math.min(-6, a.y - rp.y));
                const hitAng = Math.atan2(a.vy, a.vx);
                rp.stuckArrows.push({
                  ox: hitOx,
                  oy: hitOy,
                  angle: hitAng,
                  color: a.spell === 'none' ? '#D6B98C' : CONFIG.spells[a.spell].color,
                });
                if (rp.stuckArrows.length > 6) rp.stuckArrows.shift();
                ArcherAudio.jump();
                netRef.current?.send({
                  type: 'hit',
                  dmg: d,
                  knockDir: Math.sign(a.vx) || 1,
                  knockForce: a.spell === 'hook' ? 115 : isHead ? 245 : 180,
                  isHead,
                  spell: a.spell,
                  ox: hitOx,
                  oy: hitOy,
                  angle: hitAng,
                });
                remove = true;
              }
            }

            // Enemy hitboxes
            if (!remove && (!sim.isPvp || sim.isCoop)) {
              for (const e of sim.enemies) {
                if (e.hp <= 0 || e.falling) continue;
                // Practice bullseye target!
                if (e.kind === 'target') {
                  const td = Math.hypot(a.x - e.x, a.y - e.y);
                  if (td < 28) {
                    const bull = td < 10;
                    spawnBurst(e.x, e.y, bull ? '#FACC15' : '#EF4444', bull ? 18 : 10);
                    spawnText(e.x, e.y - 34, bull ? 'BULLSEYE! +12g' : 'HIT! +5g', bull ? '#FACC15' : '#FFF1F2', bull);
                    ArcherAudio.arrowHit(bull, a.spell);
                    updateSave((prev) => ({ ...prev, coins: prev.coins + (bull ? 12 : 5) }));
                    sim.runHits += 1;
                    if (bull) sim.runHeadshots += 1;
                    e.x = 590 + Math.random() * 380;
                    e.baseY = 160 + Math.random() * 280;
                    e.y = e.baseY;
                    remove = true;
                    break;
                  }
                  continue;
                }
                const scale = e.kind === 'boss' ? 1.45 : 1;
                const headBonus = sim.waveModifier === 'bigheads' ? 1.6 : 1;
                const headDist = Math.hypot(a.x - e.x, a.y - (e.y - 60 * scale));
                const inBody = Math.abs(a.x - e.x) < 18 * scale && a.y >= e.y - 50 * scale && a.y <= e.y - 22 * scale;
                const inLegs = Math.abs(a.x - e.x) < 19 * scale && a.y > e.y - 22 * scale && a.y <= e.y + 4;

                const shieldBlocks = e.x < CONFIG.worldW / 2 ? a.vx < 0 : a.vx > 0;
                if (e.kind === 'shield' && (e.shieldHp ?? 0) > 0 && inBody && shieldBlocks && a.spell !== 'rail') {
                  const shieldDmg = Math.round(a.dmg * (a.spell === 'chainsaw' ? 2.0 : 1.0));
                  e.shieldHp = Math.max(0, (e.shieldHp ?? 0) - shieldDmg);
                  e.vx += e.x < CONFIG.worldW / 2 ? -145 : 145; // Blocked arrows slide the shield bearer away from center!
                  if (sim.isCoop) {
                    netRef.current?.send({
                      type: 'coopDmg',
                      enemyId: e.id,
                      dmg: 0,
                      hp: e.hp,
                      shieldHp: e.shieldHp,
                    });
                  }
                  if (e.shieldHp === 0) {
                    spawnText(e.x, e.y - 108, 'SHIELD BROKEN! 💥', '#38BDF8', true);
                    spawnBurst(e.x - 14, e.y - 40, '#94A3B8', 22, 230, 0.45);
                    // Broken shield tumbles off and falls straight into the void!
                    sim.ragdolls.push({
                      x: e.x - 18,
                      y: e.y - 38,
                      vx: -115 + Math.random() * 40,
                      vy: -220,
                      angle: 0,
                      va: -6.8,
                      len: 32,
                      color: '#475569',
                      isShield: true,
                    });
                    ArcherAudio.upgrade();
                  } else {
                    spawnText(e.x - 16, e.y - 44, `BLOCK -${shieldDmg}`, '#93C5FD');
                    spawnBurst(a.x, a.y, '#CBD5E1', 9);
                    ArcherAudio.click();
                  }
                  remove = true;
                  break;
                }

                const ang = Math.atan2(a.vy, a.vx);
                const stHit = getStats(saveRef.current);
                if (headDist < 15.5 * scale * headBonus) {
                  damageEnemy(e, a.dmg * stHit.headMult, true, a.spell, a.x - e.x, a.y - e.y, ang, a.vx);
                  remove = a.spell !== 'rail';
                  if (remove) break;
                } else if (inBody) {
                  damageEnemy(e, a.dmg * CONFIG.bodyMult, false, a.spell, a.x - e.x, a.y - e.y, ang, a.vx);
                  remove = a.spell !== 'rail';
                  if (remove) break;
                } else if (inLegs) {
                  damageEnemy(e, a.dmg * CONFIG.limbMult, false, a.spell, a.x - e.x, a.y - e.y, ang, a.vx);
                  remove = a.spell !== 'rail';
                  if (remove) break;
                }
              }
            }
          } else if (!sim.isPvp || sim.isCoop) {
            // In 1P vs AI: enemy arrow hits player locally. (In 2P Online, attacker's `hit` packet is authoritative!)
            const headDist = Math.hypot(a.x - sim.playerX, a.y - (sim.playerY - 60));
            const bodyHit = Math.abs(a.x - sim.playerX) < 17 && a.y >= sim.playerY - 52 && a.y <= sim.playerY;
            if (headDist < 15 || bodyHit) {
              if (a.isBombArrow) {
                explodeBomb(a.x, a.y);
              } else {
                const dmg = a.dmg * (headDist < 15 ? 1.4 : 1);
                damagePlayer(dmg, Math.sign(a.vx) || -1, headDist < 15 ? 245 : 185);
                sim.playerStuck.push({ ox: a.x - sim.playerX, oy: a.y - sim.playerY, angle: Math.atan2(a.vy, a.vx), color: '#E11D48' });
                if (sim.playerStuck.length > 5) sim.playerStuck.shift();
              }
              remove = true;
            }
          }

          if (remove || a.x < -90 || a.x > CONFIG.worldW + 90 || a.y > CONFIG.worldH + 90 || a.life > 5.5) {
            sim.arrows.splice(i, 1);
          }
        }

        // In 2P Online PvP mode: smooth remote interpolation + steady 15Hz sync
        if (sim.isPvp) {
          const rp = sim.remotePlayer;
          if (rp.hasState) {
            const kPos = 1 - Math.exp(-16 * rawDt);
            const kAng = 1 - Math.exp(-18 * rawDt);
            rp.x += (rp.targetX - rp.x) * kPos;
            rp.y += (rp.targetY - rp.y) * kPos;
            rp.angle += (rp.targetAngle - rp.angle) * kAng;
            rp.pullRatio += (rp.targetPullRatio - rp.pullRatio) * kAng;
          }
          sim.netSyncTimer += rawDt;
          if (sim.netSyncTimer >= 0.065) {
            sim.netSyncTimer = 0;
            netRef.current?.send({
              type: 'state',
              x: sim.playerX,
              y: sim.playerY,
              vx: sim.playerVx,
              angle: sim.playerAngle,
              hp: sim.playerHp,
              maxHp: sim.playerMaxHp,
              stamina: sim.playerStamina,
              maxStamina: sim.playerMaxStamina,
              armorLv: saveRef.current.levels.armor,
              walkPhase: sim.walkPhase,
              dragging: sim.dragging,
              pullRatio: sim.dragging ? Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx) : 0,
              activeSpell: sim.activeSpell,
              burning: sim.playerBurnTicks > 0,
              slowed: sim.playerSlowTimer > 0,
              side: sim.isCoop ? 'coop' : 'left',
            });
          }
          sim.remotePlayer.hitFlash = Math.max(0, sim.remotePlayer.hitFlash - rawDt);
        }

        // Remove dead enemies AND their platforms immediately!
        sim.enemies = sim.enemies.filter((e) => e.hp > 0);
        if (!sim.isPvp || sim.isCoop) {
          const aliveEnemyIds = new Set(sim.enemies.map((e) => e.id));
          sim.platforms = sim.platforms.filter((p) => p.isPlayerTower || (p.ownerId !== undefined && aliveEnemyIds.has(p.ownerId)));
        }
        // In Co-op Center Defense, Host spawns the next varied pincer wave when all enemies fall
        if (sim.isCoop && sim.netRole === 'host' && sim.enemies.length === 0 && !sim.playerFalling) {
          sim.wave += 1;
          const w = sim.wave;
          const countPerSide = Math.min(2, 1 + Math.floor(w / 3));
          sim.waveBannerText = `CO-OP WAVE ${w}! +40🪙`;
          sim.waveBannerTimer = 2.2;
          sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + 30);
          sim.playerStamina = sim.playerMaxStamina;
          updateSave((prev) => ({ ...prev, coins: prev.coins + 40 }));
          ArcherAudio.victory();
          // Spawn a helpful bonus pickup every wave right above the center tower
          const coopKinds: ('apple' | 'maggi' | 'shield' | 'berserk' | 'triple')[] = ['apple', 'maggi', 'shield', 'berserk', 'triple'];
          spawnPickupInternal(coopKinds[w % coopKinds.length]);

          const waveEnemies = buildCoopWave(w, CONFIG.worldW, CONFIG.playerPlatY, () => sim.enemyId++);
          for (const sn of waveEnemies) {
            sim.platforms.push({ x: sn.platX, y: sn.y, w: sn.platW, ownerId: sn.id });
            sim.enemies.push({
              id: sn.id, kind: sn.kind, x: sn.x, y: sn.y, vx: 0, vy: 0, baseY: sn.y,
              platX: sn.platX, platW: sn.platW, falling: false, fallRot: 0,
              hp: sn.hp, maxHp: sn.maxHp, shieldHp: sn.shieldHp,
              atkCooldown: 1.7 + Math.random() * 0.8, atkInterval: sn.atkInterval,
              patternFlip: 0, drawAngle: sn.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
              burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: Math.random() * 6,
              hatColor: sn.hatColor, capeColor: sn.capeColor, stuckArrows: [],
            });
          }
          netRef.current?.send({ type: 'coopSync', wave: w, enemies: waveEnemies });
          // Prune old RTDB /events entries so Firebase doesn't grow unbounded between waves
          netRef.current?.clearEvents();
        }
        if (!sim.isPvp && sim.enemyQueue.length > 0 && !sim.playerFalling) {
          // Waves 1–2: strictly one-by-one. Wave 3+: next spawns when an enemy dies OR drops below HP threshold.
          const maxActive = sim.wave <= 2 ? 1 : sim.wave <= 4 ? 2 : 3;
          const hpTriggerRatio = sim.wave <= 2 ? 0 : Math.min(0.6, 0.3 + (sim.wave - 3) * 0.12);
          const anyLowHp =
            hpTriggerRatio > 0 &&
            sim.enemies.some((e) => e.hp / Math.max(1, e.maxHp) <= hpTriggerRatio);

          if (sim.enemies.length === 0 || (sim.enemies.length < maxActive && anyLowHp)) {
            const nextEnemy = sim.enemyQueue.shift()!;
            if (nextEnemy.kind !== 'bat') {
              sim.platforms.push({ x: nextEnemy.platX, y: nextEnemy.y, w: nextEnemy.platW, ownerId: nextEnemy.id });
            }
            nextEnemy.atkCooldown = 2.0 + Math.random() * 0.8; // fair grace period on spawn
            sim.enemies.push(nextEnemy);
            spawnBurst(nextEnemy.x, nextEnemy.y - 40, nextEnemy.hatColor, 14, 150, 0.2);
            spawnText(nextEnemy.x, nextEnemy.y - 88, 'NEW CHALLENGER!', nextEnemy.hatColor);
          }
        }

        // Seamless wave transition once BOTH active & queued enemies are cleared
        if (!sim.isPvp && !sim.isPractice && sim.enemies.length === 0 && sim.enemyQueue.length === 0 && !sim.playerFalling) {
          if (sim.waveClearTimer <= 0) {
            sim.waveClearTimer = 1.65;
            sim.waveBannerText = `WAVE ${sim.wave} CLEARED!`;
            sim.waveBannerTimer = 1.6;
            if (sim.wave + 1 >= 5) unlockAchievement('wave_5');
            if (sim.wave + 1 >= 10) unlockAchievement('wave_10');
            // Gently heal + refill stamina + re-center player on tower
            sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + 35);
            sim.playerStamina = sim.playerMaxStamina;
            sim.playerX = CONFIG.playerX;
            sim.playerVx = 0;
            spawnText(sim.playerX, sim.playerY - 102, '+35 HP · FULL STAMINA', '#4ADE80', true);
          } else {
            sim.waveClearTimer -= rawDt;
            if (sim.waveClearTimer <= 0) {
              sim.camX = 160;
              sim.camTargetX = 0;
              buildWave(sim.wave + 1);
            }
          }
        }

        // Throttled HUD snapshot
        sim.hudTimer += rawDt;
        if (sim.hudTimer >= 0.1) {
          sim.hudTimer = 0;
          const boss = sim.enemies.find((e) => e.kind === 'boss');
          setHud({
            hp: Math.round(sim.playerHp),
            maxHp: sim.playerMaxHp,
            stamina: Math.round(sim.playerStamina),
            maxStamina: sim.playerMaxStamina,
            armor: st.armor,
            wave: sim.wave,
            coins: saveRef.current.coins,
            kills: sim.kills,
            enemiesLeft: sim.enemies.length + sim.enemyQueue.length,
            activeSpell: sim.activeSpell,
            cdEmber: sim.cdEmber,
            cdFrost: sim.cdFrost,
            cdStorm: sim.cdStorm,
            cdChainsaw: sim.cdChainsaw,
            cdHook: sim.cdHook,
            cdVortex: sim.cdVortex,
            cdRail: sim.cdRail,
            cdCluster: sim.cdCluster,
            cdDash: sim.cdDash,
            cdRapid: sim.cdRapid,
            rapidActive: sim.rapidTimer,
            shieldReady: sim.playerShield,
            berserkTimer: sim.berserkTimer,
            tripleTimer: sim.tripleTimer,
            bossHp: boss ? Math.round(boss.hp) : 0,
            bossMaxHp: boss ? boss.maxHp : 0,
            bossName: boss?.bossName || '',
            waveBanner: sim.waveBannerTimer > 0 ? sim.waveBannerText : '',
            waveModifier: sim.waveModifier,
            isPractice: sim.isPractice,
            wind: Math.round(sim.wind),
            combo: sim.combo,
          });
        }
      }

      // Cap particles so heavy elemental fights stay locked at 60+ fps
      if (sim.particles.length > 140) {
        sim.particles.splice(0, sim.particles.length - 140);
      }

      // Ragdolls, particles, bolts, shockwaves, text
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
        pt.vy += 300 * (pt.gravityScale ?? 1) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }
      for (let i = sim.waves.length - 1; i >= 0; i--) {
        const w = sim.waves[i];
        w.life -= rawDt;
        w.r += (w.maxR - w.r) * Math.min(1, rawDt * 12);
        if (w.life <= 0) sim.waves.splice(i, 1);
      }
      for (let i = sim.texts.length - 1; i >= 0; i--) {
        const tx = sim.texts[i];
        tx.life += rawDt;
        tx.y -= 32 * rawDt;
        if (tx.life >= tx.maxLife) sim.texts.splice(i, 1);
      }
      for (let i = sim.bolts.length - 1; i >= 0; i--) {
        sim.bolts[i].life -= rawDt;
        if (sim.bolts[i].life <= 0) sim.bolts.splice(i, 1);
      }
      // Update active latched hook tethers & physically reel enemies/player along the chain!
      for (let i = sim.tethers.length - 1; i >= 0; i--) {
        const th = sim.tethers[i];
        th.life -= rawDt;
        if (th.targetKind === 'enemy' && th.targetId !== undefined) {
          const e = sim.enemies.find((en) => en.id === th.targetId);
          if (!e || e.hp <= 0) { sim.tethers.splice(i, 1); continue; }
          const pullAccel = e.kind === 'boss' ? 420 : 980;
          e.vx -= pullAccel * dt;
        } else if (th.targetKind === 'player' && !sim.playerFalling) {
          sim.playerVx += 340 * dt;
        }
        if (th.life <= 0) sim.tethers.splice(i, 1);
      }

      // ── Render Scene ──────────────────────────────────────────────────────
      ctx.save();
      if (sim.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
        sim.shake *= 0.85;
      }

      // Blit pre-rendered static sky/aurora/moon/mountains backdrop in a single GPU call!
      ctx.drawImage(bgCanvas, 0, 0);

      // Active Background Theme driven by equipped Background cosmetic (works independently of tower!)
      const eqTower = saveRef.current.equipped?.tower || 'stone';
      const eqBg = saveRef.current.equipped?.background || 'twilight';
      const romanticTheme = eqBg;

      const drawHeart = (hx: number, hy: number, sz: number, color: string, alpha = 1) => {
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(sz, sz);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 0.35);
        ctx.bezierCurveTo(-0.55, -0.1, -1.0, -0.75, -0.48, -1.0);
        ctx.bezierCurveTo(-0.18, -1.14, 0, -0.82, 0, -0.62);
        ctx.bezierCurveTo(0, -0.82, 0.18, -1.14, 0.48, -1.0);
        ctx.bezierCurveTo(1.0, -0.75, 0.55, -0.1, 0, 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      if (romanticTheme === 'sakura_sunset') {
        // Warm Sakura Sunset gradient wash
        const sg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        sg.addColorStop(0, 'rgba(76, 29, 77, 0.58)');
        sg.addColorStop(0.45, 'rgba(219, 39, 119, 0.32)');
        sg.addColorStop(0.78, 'rgba(251, 146, 60, 0.30)');
        sg.addColorStop(1, 'rgba(253, 186, 116, 0.38)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Glowing blush full moon
        const mg = ctx.createRadialGradient(845, 118, 12, 845, 118, 150);
        mg.addColorStop(0, 'rgba(255, 241, 242, 0.85)');
        mg.addColorStop(0.35, 'rgba(251, 113, 133, 0.35)');
        mg.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(845, 118, 150, 0, Math.PI * 2); ctx.fill();

        // Falling cherry-blossom petals
        for (let p = 0; p < 24; p++) {
          const px = (((p * 83 + sim.time * (22 + (p % 4) * 7 + sim.wind * 0.45)) % CONFIG.worldW) + CONFIG.worldW) % CONFIG.worldW;
          const py = ((p * 49 + sim.time * (28 + (p % 3) * 10)) % CONFIG.worldH);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(sim.time * 1.6 + p);
          ctx.fillStyle = p % 2 === 0 ? '#FBCFE8' : '#FDA4AF';
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      } else if (romanticTheme === 'rose_candle') {
        // Deep velvet burgundy + golden candlelight horizon
        const rg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        rg.addColorStop(0, 'rgba(42, 6, 19, 0.55)');
        rg.addColorStop(0.55, 'rgba(136, 19, 55, 0.35)');
        rg.addColorStop(0.85, 'rgba(225, 29, 72, 0.25)');
        rg.addColorStop(1, 'rgba(251, 191, 36, 0.28)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Warm bokeh fairy-light orbs
        for (let b = 0; b < 14; b++) {
          const bx = ((b * 97 + Math.sin(sim.time * 0.4 + b) * 26) % CONFIG.worldW);
          const by = 320 + ((b * 43) % 230) + Math.cos(sim.time * 0.7 + b) * 12;
          const br = 12 + (b % 3) * 9;
          const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
          bg.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
          bg.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        }

        // Gently rising glowing hearts
        for (let h = 0; h < 12; h++) {
          const hx = ((h * 113 + Math.sin(sim.time * 0.9 + h * 1.4) * 22) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((sim.time * (18 + (h % 4) * 5) + h * 65) % (CONFIG.worldH + 40));
          drawHeart(hx, hy, 7 + (h % 3) * 3, h % 2 === 0 ? '#FB7185' : '#FDE047', 0.45 + 0.2 * Math.sin(sim.time * 2 + h));
        }
      } else if (romanticTheme === 'starlight_love') {
        // Dreamy indigo-rose aurora wash
        const lg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        lg.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
        lg.addColorStop(0.5, 'rgba(88, 28, 135, 0.30)');
        lg.addColorStop(1, 'rgba(219, 39, 119, 0.24)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Giant glowing crescent moon
        ctx.save();
        const cmx = 845;
        const cmy = 118;
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath(); ctx.arc(cmx, cmy, 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1E1535';
        ctx.beginPath(); ctx.arc(cmx + 18, cmy - 10, 42, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Floating golden sky lanterns rising gently
        for (let l = 0; l < 10; l++) {
          const lx = ((l * 124 + Math.sin(sim.time * 0.6 + l) * 18) % CONFIG.worldW);
          const ly = CONFIG.worldH - ((sim.time * (14 + (l % 3) * 4) + l * 78) % (CONFIG.worldH + 60));
          const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 22);
          glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
          glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.30)');
          glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(lx, ly, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FDE68A';
          ctx.beginPath(); ctx.roundRect(lx - 5, ly - 7, 10, 13, 2); ctx.fill();
        }
        // Subtle floating pastel hearts
        for (let h = 0; h < 7; h++) {
          const hx = ((h * 168 + 60 + Math.sin(sim.time * 0.8 + h) * 20) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((sim.time * 16 + h * 95) % (CONFIG.worldH + 40));
          drawHeart(hx, hy, 7, '#F472B6', 0.42);
        }
      } else if (romanticTheme === 'paris_night') {
        // Luxury Parisian Night: deep indigo to warm champagne-gold horizon
        const pg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        pg.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
        pg.addColorStop(0.55, 'rgba(76, 29, 77, 0.45)');
        pg.addColorStop(0.86, 'rgba(217, 119, 6, 0.36)');
        pg.addColorStop(1, 'rgba(253, 224, 71, 0.42)');
        ctx.fillStyle = pg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Soft glowing Eiffel Tower silhouette centered in the distance
        const ex = CONFIG.worldW * 0.5;
        const ey = CONFIG.worldH - 20;
        ctx.save();
        ctx.fillStyle = 'rgba(20, 12, 26, 0.78)';
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ex - 72, ey);
        ctx.quadraticCurveTo(ex - 26, ey - 160, ex - 6, ey - 335);
        ctx.lineTo(ex + 6, ey - 335);
        ctx.quadraticCurveTo(ex + 26, ey - 160, ex + 72, ey);
        ctx.lineTo(ex + 32, ey);
        ctx.quadraticCurveTo(ex, ey - 72, ex - 32, ey);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Viewing deck beams
        ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.fillRect(ex - 38, ey - 110, 76, 5);
        ctx.fillRect(ex - 22, ey - 205, 44, 4);
        // Shimmering spire beacon
        const beacon = ctx.createRadialGradient(ex, ey - 340, 2, ex, ey - 340, 56);
        beacon.addColorStop(0, 'rgba(254, 249, 195, 0.9)');
        beacon.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = beacon;
        ctx.beginPath(); ctx.arc(ex, ey - 340, 56, 0, Math.PI * 2); ctx.fill();
        // Twinkling Eiffel fairy sparkles
        for (let sp = 0; sp < 14; sp++) {
          const sx = ex + Math.sin(sp * 4.1) * (12 + (sp % 4) * 10);
          const sy = ey - 45 - sp * 19;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(sim.time * 4.5 + sp * 1.9));
          ctx.fillStyle = `rgba(254, 240, 138, ${tw})`;
          ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Warm drifting rose-gold hearts
        for (let h = 0; h < 10; h++) {
          const hx = ((h * 118 + Math.sin(sim.time * 0.7 + h) * 18) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((sim.time * (14 + (h % 3) * 5) + h * 72) % (CONFIG.worldH + 40));
          drawHeart(hx, hy, 6.5 + (h % 2) * 2.5, h % 2 === 0 ? '#FDA4AF' : '#FEF08A', 0.5);
        }
      } else if (romanticTheme === 'aurora_eternity') {
        // Luxury Aurora Eternity: deep emerald, rose-magenta & champagne sky
        const ag = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        ag.addColorStop(0, 'rgba(6, 78, 59, 0.55)');
        ag.addColorStop(0.45, 'rgba(131, 24, 67, 0.42)');
        ag.addColorStop(0.82, 'rgba(15, 23, 42, 0.55)');
        ag.addColorStop(1, 'rgba(236, 72, 153, 0.25)');
        ctx.fillStyle = ag;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Sweeping emerald + pink + gold aurora curtains
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          const by = 88 + c * 52;
          ctx.moveTo(0, by);
          for (let x = 0; x <= CONFIG.worldW; x += 64) {
            ctx.lineTo(x, by + Math.sin(x * 0.0055 + sim.time * (0.45 + c * 0.12) + c * 2) * 34);
          }
          ctx.strokeStyle =
            c === 0
              ? 'rgba(52, 211, 153, 0.22)'
              : c === 1
              ? 'rgba(244, 114, 182, 0.22)'
              : 'rgba(253, 224, 71, 0.16)';
          ctx.lineWidth = 42;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();

        // Twin glowing eternal stars
        [
          { x: 760, y: 112, c: '#FDE68A' },
          { x: 805, y: 142, c: '#FBCFE8' },
        ].forEach((st, idx) => {
          const r = 34 + Math.sin(sim.time * 2.5 + idx) * 6;
          const sg = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r);
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.3, st.c);
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(st.x, st.y, r, 0, Math.PI * 2); ctx.fill();
        });

        // Rising golden stardust & pink hearts
        for (let h = 0; h < 12; h++) {
          const hx = ((h * 96 + Math.sin(sim.time * 0.9 + h) * 20) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((sim.time * (18 + (h % 4) * 5) + h * 60) % (CONFIG.worldH + 40));
          if (h % 2 === 0) drawHeart(hx, hy, 7.5, '#F472B6', 0.55);
          else {
            ctx.fillStyle = '#6EE7B7';
            ctx.globalAlpha = 0.65;
            ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }

      // Animated sweeping aurora ribbons across the upper sky
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const aurShift = sim.time * 0.28;
      for (let r = 0; r < 2; r++) {
        ctx.beginPath();
        const baseY = r === 0 ? 118 : 162;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= CONFIG.worldW; x += 80) {
          const y = baseY + Math.sin(x * 0.0052 + aurShift + r * 2.1) * 26 + Math.cos(x * 0.009 - aurShift * 0.7) * 12;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r === 0 ? 'rgba(125,211,252,0.09)' : 'rgba(244,114,182,0.075)';
        ctx.lineWidth = r === 0 ? 44 : 36;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();

      // Subtle drifting parallax cloud bands
      ctx.fillStyle = 'rgba(255,244,230,0.045)';
      for (let c = 0; c < 4; c++) {
        const cw = 210 + (c % 2) * 85;
        const speed = 6 + c * 2.5 + sim.wind * 0.14;
        const cx = (((c * 310 + sim.time * speed) % (CONFIG.worldW + cw * 2)) + (CONFIG.worldW + cw * 2)) % (CONFIG.worldW + cw * 2) - cw;
        const cy = 96 + (c % 3) * 58;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw * 0.5, 18 + (c % 2) * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional shooting star streaking smoothly across the night sky
      const shootCycle = sim.time % 9.5;
      if (shootCycle < 0.75) {
        const p = shootCycle / 0.75;
        const sx = 240 + p * 680;
        const sy = 42 + p * 128;
        const grad = ctx.createLinearGradient(sx, sy, sx - 90, sy - 18);
        grad.addColorStop(0, `rgba(255,248,220,${(1 - p) * 0.85})`);
        grad.addColorStop(1, 'rgba(255,248,220,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 90, sy - 18);
        ctx.stroke();
      }

      // Twinkling stars (using precomputed coordinates, fillRect is faster than arc)
      ctx.fillStyle = '#FFF7E8';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        ctx.globalAlpha = 0.22 + 0.62 * Math.abs(Math.sin(sim.time * s.speed + s.phase));
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
      ctx.globalAlpha = 1;

      // Drifting cyan & warm gold atmospheric dust motes (lightweight rects)
      for (let d = 0; d < 24; d++) {
        const dx = (((d * 97 + sim.time * (12 + (d % 4) * 4 + sim.wind * 0.35)) % CONFIG.worldW) + CONFIG.worldW) % CONFIG.worldW;
        const dy = ((d * 61 - sim.time * (8 + (d % 3) * 3)) % CONFIG.worldH + CONFIG.worldH) % CONFIG.worldH;
        ctx.fillStyle = d % 2 === 0 ? '#7DD3FC' : '#FDE68A';
        ctx.globalAlpha = 0.18 + 0.2 * Math.sin(sim.time * 2 + d);
        const sz = d % 3 === 0 ? 3 : 2;
        ctx.fillRect(dx, dy, sz, sz);
      }
      ctx.globalAlpha = 1;

      // Subtle wind streaks reflecting live wind force!
      if (Math.abs(sim.wind) > 8) {
        ctx.strokeStyle = 'rgba(224,242,254,0.16)';
        ctx.lineWidth = 1.4;
        const wDir = Math.sign(sim.wind);
        const streakLen = 18 + Math.min(44, Math.abs(sim.wind) * 0.4);
        ctx.beginPath();
        for (let ws = 0; ws < 8; ws++) {
          const wx = (((ws * 173 + sim.time * sim.wind * 2.4) % CONFIG.worldW) + CONFIG.worldW) % CONFIG.worldW;
          const wy = 90 + ws * 58;
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + wDir * streakLen, wy);
        }
        ctx.stroke();
      }

      // Soft warm/purple bottom abyss glow so towers pop with depth
      const abyssGlow = ctx.createLinearGradient(0, CONFIG.worldH - 110, 0, CONFIG.worldH);
      abyssGlow.addColorStop(0, 'rgba(139,92,246,0)');
      abyssGlow.addColorStop(1, 'rgba(15,10,28,0.52)');
      ctx.fillStyle = abyssGlow;
      ctx.fillRect(0, CONFIG.worldH - 110, CONFIG.worldW, 110);

      ctx.save();
      ctx.translate(-sim.camX, 0);

      // Platforms — Detailed stone castle towers (torches, banners, arched windows) + 3-block enemy ledges!
      sim.platforms.forEach((p) => {
        if (p.isPlayerTower) {
          const isRemoteTower = sim.isPvp && !sim.isCoop && p.x > CONFIG.worldW / 2;
          const towerCos = isRemoteTower ? null : getCosmetic('tower', saveRef.current.equipped?.tower);
          const bannerColor = isRemoteTower ? '#9F1239' : towerCos?.secondary || '#3730A3';
          const bannerTrim = isRemoteTower ? '#FDA4AF' : towerCos?.trim || '#D6B98C';
          const stoneBase = isRemoteTower ? '#52525B' : towerCos?.color || '#52525B';

          // Tower body with directional bevel gradient themed by equipped Tower cosmetic
          const towerGrad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
          towerGrad.addColorStop(0, '#27272A');
          towerGrad.addColorStop(0.22, stoneBase);
          towerGrad.addColorStop(0.84, stoneBase);
          towerGrad.addColorStop(1, '#18181B');
          ctx.fillStyle = towerGrad;
          ctx.fillRect(p.x, p.y, p.w, CONFIG.worldH - p.y + 40);

          // Top ledge slab + highlight edge
          ctx.fillStyle = '#71717A';
          ctx.fillRect(p.x - 4, p.y, p.w + 8, 9);
          ctx.fillStyle = '#A1A1AA';
          ctx.fillRect(p.x - 4, p.y, p.w + 8, 2.5);
          // Battlement crenellations
          ctx.fillStyle = '#52525B';
          ctx.fillRect(p.x - 2, p.y - 13, 24, 13);
          ctx.fillRect(p.x + p.w - 22, p.y - 13, 24, 13);
          ctx.fillStyle = '#A1A1AA';
          ctx.fillRect(p.x - 2, p.y - 13, 24, 2.5);
          ctx.fillRect(p.x + p.w - 22, p.y - 13, 24, 2.5);

          // Brick masonry seams
          ctx.strokeStyle = 'rgba(0,0,0,0.24)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let row = 0; row < 4; row++) {
            const ry = p.y + 42 + row * 38;
            ctx.moveTo(p.x, ry);
            ctx.lineTo(p.x + p.w, ry);
            const offset = row % 2 === 0 ? 36 : 68;
            ctx.moveTo(p.x + offset, ry - 38);
            ctx.lineTo(p.x + offset, ry);
            ctx.moveTo(p.x + p.w - offset, ry - 38);
            ctx.lineTo(p.x + p.w - offset, ry);
          }
          ctx.stroke();

          // Draped team banner flowing subtly on outer side of tower
          const bX = isRemoteTower ? p.x + p.w - 20 : p.x + 8;
          const bWave = Math.sin(sim.time * 3.4 + p.x) * 3;
          ctx.fillStyle = bannerColor;
          ctx.beginPath();
          ctx.moveTo(bX, p.y + 92);
          ctx.lineTo(bX + 14, p.y + 92);
          ctx.lineTo(bX + 14 + bWave, p.y + 150);
          ctx.lineTo(bX + 7 + bWave * 0.6, p.y + 140);
          ctx.lineTo(bX + bWave, p.y + 150);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = bannerTrim;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Warm arched glowing tower window near bottom (Heart stained-glass window on romantic towers!)
          const wx = p.x + p.w / 2;
          const wy = p.y + 116;
          const isRomanticTower =
            !isRemoteTower &&
            (eqTower === 'rose_palace' || eqTower === 'candle_villa' || eqTower === 'moon_chapel' || eqTower === 'sakura');

          if (isRomanticTower) {
            // Heart emblem stamped on the flowing team banner
            drawHeart(bX + 7 + bWave * 0.45, p.y + 118, 4.8, bannerTrim, 0.95);

            // Twinkling fairy-light garland across the top ledge
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(p.x + 6, p.y + 11);
            ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 21, p.x + p.w - 6, p.y + 11);
            ctx.stroke();
            for (let fl = 0; fl < 7; fl++) {
              const t = fl / 6;
              const fx = p.x + 10 + t * (p.w - 20);
              const fy = p.y + 11 + Math.sin(t * Math.PI) * 5.5;
              const twinkle = 0.6 + 0.4 * Math.sin(sim.time * 5 + fl * 1.3);
              ctx.fillStyle = fl % 2 === 0 ? `rgba(254,240,138,${twinkle})` : `rgba(251,113,133,${twinkle})`;
              ctx.beginPath(); ctx.arc(fx, fy, 2.7, 0, Math.PI * 2); ctx.fill();
            }

            // Climbing rose vine & rosebuds along the right edge
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.x + p.w - 10, p.y + 185);
            ctx.bezierCurveTo(p.x + p.w - 18, p.y + 150, p.x + p.w - 4, p.y + 110, p.x + p.w - 12, p.y + 72);
            ctx.stroke();
            [86, 118, 152].forEach((ry, ri) => {
              drawHeart(p.x + p.w - 10 + (ri % 2 === 0 ? -4 : 3), p.y + ry, 4.2, '#FB7185', 0.95);
            });

            // Glowing heart stained-glass window
            const winGlow = ctx.createRadialGradient(wx, wy + 8, 2, wx, wy + 8, 24);
            winGlow.addColorStop(0, 'rgba(251,113,133,0.75)');
            winGlow.addColorStop(1, 'rgba(244,63,94,0)');
            ctx.fillStyle = winGlow;
            ctx.beginPath(); ctx.arc(wx, wy + 8, 24, 0, Math.PI * 2); ctx.fill();
            drawHeart(wx, wy + 16, 13, '#FB7185', 0.95);
            drawHeart(wx, wy + 14.5, 8, '#FFF1F2', 0.85);
          } else {
            ctx.fillStyle = '#18181B';
            ctx.beginPath();
            ctx.arc(wx, wy, 10, Math.PI, 0);
            ctx.lineTo(wx + 10, wy + 22);
            ctx.lineTo(wx - 10, wy + 22);
            ctx.closePath();
            ctx.fill();
            const winGlow = ctx.createRadialGradient(wx, wy + 8, 2, wx, wy + 8, 18);
            winGlow.addColorStop(0, 'rgba(253,224,71,0.55)');
            winGlow.addColorStop(1, 'rgba(249,115,22,0)');
            ctx.fillStyle = winGlow;
            ctx.beginPath();
            ctx.arc(wx, wy + 8, 18, 0, Math.PI * 2);
            ctx.fill();
          }

          // Flickering battlement torch sconce
          const tx = isRemoteTower ? p.x + 12 : p.x + p.w - 12;
          const ty = p.y - 14;
          const tf = Math.sin(sim.time * 22 + p.x) * 2;
          const tg = ctx.createRadialGradient(tx, ty - 6, 2, tx, ty - 6, 36);
          tg.addColorStop(0, 'rgba(254,240,138,0.65)');
          tg.addColorStop(0.4, 'rgba(249,115,22,0.28)');
          tg.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.arc(tx, ty - 6, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#27272A';
          ctx.fillRect(tx - 2, ty - 2, 4, 10);
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.ellipse(tx, ty - 7, 4.5, 7 + tf * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.ellipse(tx, ty - 6, 2.2, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          // On-tower stacked glossy HP (red) & Stamina (blue) bars matching Ragdoll Archers!
          const towerHp = isRemoteTower ? sim.remotePlayer.hp : sim.playerHp;
          const towerMaxHp = isRemoteTower ? sim.remotePlayer.maxHp : sim.playerMaxHp;
          const towerStam = isRemoteTower ? sim.remotePlayer.stamina : sim.playerStamina;
          const towerMaxStam = isRemoteTower ? sim.remotePlayer.maxStamina : sim.playerMaxStamina;
          const towerArmor = isRemoteTower
            ? CONFIG.playerBaseArmor + sim.remotePlayer.armorLv * 4
            : getStats(saveRef.current).armor;

          const towerReady = !isRemoteTower || sim.remotePlayer.hasState;
          const barW = p.w - 40;
          const barX = p.x + 20;
          const hpPct = towerReady ? Math.max(0, Math.min(1, towerHp / Math.max(1, towerMaxHp))) : 1;
          const stPct = towerReady ? Math.max(0, Math.min(1, towerStam / Math.max(1, towerMaxStam))) : 1;

          // HP pill bar with gloss
          ctx.fillStyle = 'rgba(20,10,14,0.82)';
          ctx.beginPath();
          ctx.roundRect(barX, p.y + 22, barW, 16, 6);
          ctx.fill();
          ctx.fillStyle = towerReady ? '#EF4444' : '#71717A';
          ctx.beginPath();
          ctx.roundRect(barX + 1.5, p.y + 23.5, Math.max(0, (barW - 3) * hpPct), 13, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(barX + 4, p.y + 24.5, Math.max(0, (barW - 8) * hpPct), 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(towerReady ? `${Math.round(towerHp)}` : '...', barX + barW / 2, p.y + 33.5);

          // Stamina pill bar with gloss
          ctx.fillStyle = 'rgba(10,18,32,0.82)';
          ctx.beginPath();
          ctx.roundRect(barX, p.y + 43, barW, 16, 6);
          ctx.fill();
          ctx.fillStyle = towerReady ? '#3B82F6' : '#52525B';
          ctx.beginPath();
          ctx.roundRect(barX + 1.5, p.y + 44.5, Math.max(0, (barW - 3) * stPct), 13, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(barX + 4, p.y + 45.5, Math.max(0, (barW - 8) * stPct), 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(towerReady ? `${Math.round(towerStam)}` : '...', barX + barW / 2, p.y + 54.5);

          // Small armor shield badge below bars
          ctx.fillStyle = '#F4ECE4';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(towerReady ? `🛡 ${towerArmor}` : '🛡 ...', barX + barW / 2, p.y + 76);
        } else {
          // Segmented 3-block floating stone ledge (classic Ragdoll Archers style)
          const gap = 3;
          const blockW = (p.w - gap * 2) / 3;
          for (let b = 0; b < 3; b++) {
            const bx = p.x + b * (blockW + gap);
            ctx.fillStyle = '#52525B';
            ctx.beginPath();
            ctx.roundRect(bx, p.y, blockW, 24, 3);
            ctx.fill();
            ctx.fillStyle = '#71717A';
            ctx.fillRect(bx + 2, p.y + 1, blockW - 4, 5);
            ctx.strokeStyle = 'rgba(0,0,0,0.28)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(bx, p.y, blockW, 24);
          }
        }
      });

      // Draw Pickups (Winged Apple, 2 AM Cheese Maggi, Bomb)
      sim.pickups.forEach((pk) => {
        ctx.save();
        ctx.translate(pk.x, pk.y);
        const wing = Math.sin(sim.time * 12 + pk.phase) * 7;

        // Soft glowing aura halo behind every pickup so it pops clearly!
        const pkCol = pk.kind === 'apple' ? 'rgba(239,68,68,0.34)' : pk.kind === 'maggi' ? 'rgba(250,204,21,0.36)' : 'rgba(244,63,94,0.38)';
        const pkHalo = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
        pkHalo.addColorStop(0, pkCol);
        pkHalo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pkHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();

        if (pk.kind === 'apple' || pk.kind === 'maggi') {
          // Cute white wings
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.ellipse(-22, -4 + wing * 0.4, 12, 6, -0.35, 0, Math.PI * 2);
          ctx.ellipse(22, -4 + wing * 0.4, 12, 6, 0.35, 0, Math.PI * 2);
          ctx.fill();
          // Halo
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, -24, 11, 3.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (pk.kind === 'apple') {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.ellipse(4, -14, 6, 3, -0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (pk.kind === 'maggi') {
          // Animated curling steam wisps rising from bowl
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.6;
          for (let s = -1; s <= 1; s++) {
            const sx = s * 7;
            const sw = Math.sin(sim.time * 7 + s * 2) * 3;
            ctx.beginPath();
            ctx.moveTo(sx, -4);
            ctx.quadraticCurveTo(sx + sw, -12, sx - sw * 0.6, -20);
            ctx.stroke();
          }
          // Steaming golden bowl
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(0, 2, 15, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = '#EA580C';
          ctx.fillRect(-15, -2, 30, 5);
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFF';
          ctx.fillText('2AM', 0, -9);
        } else if (pk.kind === 'shield') {
          ctx.fillStyle = 'rgba(56,189,248,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🛡️', 0, 1);
        } else if (pk.kind === 'berserk') {
          ctx.fillStyle = 'rgba(250,204,21,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', 0, 1);
        } else if (pk.kind === 'triple') {
          ctx.fillStyle = 'rgba(52,211,153,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🏹', 0, 1);
        } else {
          // Pulsing warning ring around floating Bomb
          const pulseR = 20 + Math.sin(sim.time * 10) * 4;
          ctx.strokeStyle = 'rgba(244,63,94,0.45)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 2, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          // Floating dark bomb with sparking fuse!
          ctx.fillStyle = '#18181B';
          ctx.beginPath();
          ctx.arc(0, 2, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Sparking fuse
          ctx.strokeStyle = '#D6B98C';
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(8, -22);
          ctx.stroke();
          ctx.fillStyle = Math.sin(sim.time * 24) > 0 ? '#FACC15' : '#F97316';
          ctx.beginPath();
          ctx.arc(9, -23, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Draw Character Helper
      const drawMageFigure = (
        x: number,
        y: number,
        angle: number,
        hatColor: string,
        capeColor: string,
        hp: number,
        maxHp: number,
        scale: number,
        flash: boolean,
        isShield: boolean,
        isBat: boolean,
        burning: boolean,
        slowed: boolean,
        fallRot: number,
        stuck: StuckArrow[],
        isPlayer = false,
        vxTilt = 0,
        armorHp = 0,
        maxArmorHp = 0,
        shieldHp = 0,
        maxShieldHp = 0,
        rig?: RagdollRig,
        isDrawing = false,
        drawPullRatio = 0,
        nockedSpell: SpellId = 'none'
      ) => {
          // Spring-based ragdoll body whip recoil on hit!
          const hitRecoil = flash ? Math.sin(sim.time * 42) * 0.22 : 0;
          const torsoSpring = rig ? rig.torsoA : Math.max(-0.34, Math.min(0.34, vxTilt * 0.0012));
          const tiltAngle = fallRot !== 0 ? fallRot : torsoSpring + hitRecoil;

          ctx.save();
          ctx.translate(x, y);
          if (tiltAngle !== 0) ctx.rotate(tiltAngle);
          ctx.scale(scale, scale);

        if (isBat) {
          const wing = Math.sin(sim.time * 16) * 14;
          // Soft shadow aura
          ctx.fillStyle = slowed ? 'rgba(56,189,248,0.22)' : 'rgba(15,10,24,0.3)';
          ctx.beginPath();
          ctx.ellipse(0, -28, 22, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          // Articulated flapping wings
          ctx.fillStyle = slowed ? '#38BDF8' : '#181022';
          ctx.strokeStyle = slowed ? '#E0F2FE' : '#4C1D95';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-6, -28);
          ctx.quadraticCurveTo(-26, -48 + wing, -38, -20 + wing);
          ctx.quadraticCurveTo(-22, -22 + wing * 0.5, -8, -18);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(6, -28);
          ctx.quadraticCurveTo(26, -48 + wing, 38, -20 + wing);
          ctx.quadraticCurveTo(22, -22 + wing * 0.5, 8, -18);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Bat body + ears
          ctx.fillStyle = slowed ? '#0284C7' : '#09070B';
          ctx.beginPath();
          ctx.ellipse(0, -28, 12, 9.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-8, -35); ctx.lineTo(-4, -44); ctx.lineTo(-1, -35);
          ctx.moveTo(1, -35); ctx.lineTo(4, -44); ctx.lineTo(8, -35);
          ctx.fill();
          // Glowing eyes
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.arc(-4.5, -30, 2, 0, Math.PI * 2);
          ctx.arc(4.5, -30, 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ground contact shadow ellipse
          if (fallRot === 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.34)';
            ctx.beginPath();
            ctx.ellipse(0, 1, 18, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Flowing multi-point cape with wind wave
          const wave1 = Math.sin(sim.time * 5.2 + x * 0.02) * 4;
          const wave2 = Math.cos(sim.time * 4.4 + x * 0.03) * 5;
          const capeDir = isPlayer ? -1 : 1;
          ctx.fillStyle = capeColor;
          ctx.beginPath();
          ctx.moveTo(capeDir * 4, -50);
          ctx.quadraticCurveTo(capeDir * 24, -30 + wave1, capeDir * 28, -5 + wave2);
          ctx.lineTo(capeDir * 10, -10 + wave1 * 0.6);
          ctx.lineTo(capeDir * 3, -24);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Layered burning flame aura + dancing flame tongues
          if (burning) {
            const fg = ctx.createRadialGradient(0, -34, 4, 0, -34, 44);
            fg.addColorStop(0, 'rgba(254,240,138,0.68)');
            fg.addColorStop(0.45, 'rgba(249,115,22,0.42)');
            fg.addColorStop(1, 'transparent');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(0, -34, 44, 0, Math.PI * 2);
            ctx.fill();
            // Animated flickering flame tongues around body
            for (let f = 0; f < 4; f++) {
              const fx = -14 + f * 9.5 + Math.sin(sim.time * 18 + f * 2) * 3;
              const fh = 18 + Math.cos(sim.time * 22 + f * 1.7) * 7;
              ctx.fillStyle = f % 2 === 0 ? 'rgba(249,115,22,0.65)' : 'rgba(250,204,21,0.55)';
              ctx.beginPath();
              ctx.moveTo(fx - 5, -16);
              ctx.quadraticCurveTo(fx, -16 - fh, fx + 5, -16);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Orbiting frost crystalline shimmer aura when chilled
          if (slowed) {
            const cg = ctx.createRadialGradient(0, -34, 6, 0, -34, 38);
            cg.addColorStop(0, 'rgba(224,242,254,0.34)');
            cg.addColorStop(0.6, 'rgba(56,189,248,0.20)');
            cg.addColorStop(1, 'transparent');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, -34, 38, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#E0F2FE';
            for (let ic = 0; ic < 3; ic++) {
              const ia = sim.time * 2.4 + (ic * Math.PI * 2) / 3;
              const ix = Math.cos(ia) * 24;
              const iy = -34 + Math.sin(ia) * 14;
              ctx.save();
              ctx.translate(ix, iy);
              ctx.rotate(Math.PI / 4);
              ctx.fillRect(-3, -3, 6, 6);
              ctx.restore();
            }
          }

          // Articulated legs (thigh + knee + calf + boot stance with walk stride + ragdoll spring swing!)
          const stride = isPlayer ? Math.sin(sim.walkPhase) * Math.min(1, Math.abs(vxTilt) / 140) * 7 : 0;
          const fSwing = rig ? rig.frontLegA * 18 : 0;
          const bSwing = rig ? rig.backLegA * 18 : 0;
          const limbColor = flash ? '#FFFFFF' : slowed ? '#38BDF8' : isPlayer ? '#E4E4E7' : '#F4F4F5';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = limbColor;
          ctx.lineWidth = 6.2;
          // Back leg
          ctx.beginPath();
          ctx.moveTo(-2, -25);
          ctx.lineTo(-10 - stride * 0.5 + bSwing * 0.5, -13);
          ctx.lineTo(-13 - stride + bSwing, -2);
          ctx.stroke();
          // Front leg
          ctx.beginPath();
          ctx.moveTo(2, -25);
          ctx.lineTo(10 + stride * 0.5 + fSwing * 0.5, -12);
          ctx.lineTo(13 + stride + fSwing, -2);
          ctx.stroke();
          // Boots
          ctx.fillStyle = '#18181B';
          ctx.beginPath();
          ctx.roundRect(-17 - stride + bSwing, -4, 9, 5, 2);
          ctx.roundRect(9 + stride + fSwing, -4, 9, 5, 2);
          ctx.fill();

          // Tapered shaded torso with subtle belt
          const torsoGrad = ctx.createLinearGradient(-9, -50, 9, -24);
          if (flash) {
            torsoGrad.addColorStop(0, '#FFFFFF');
            torsoGrad.addColorStop(1, '#FFFFFF');
          } else if (isPlayer) {
            torsoGrad.addColorStop(0, '#D4D4D8');
            torsoGrad.addColorStop(1, '#71717A');
          } else {
            torsoGrad.addColorStop(0, '#FAFAFA');
            torsoGrad.addColorStop(1, '#CBD5E1');
          }
          ctx.fillStyle = torsoGrad;
          ctx.beginPath();
          ctx.moveTo(-9, -50);
          ctx.lineTo(9, -50);
          ctx.lineTo(6.5, -24);
          ctx.lineTo(-6.5, -24);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Leather belt & gold buckle
          ctx.fillStyle = '#27272A';
          ctx.fillRect(-7, -28, 14, 4);
          ctx.fillStyle = '#D6B98C';
          ctx.fillRect(-2.5, -28, 5, 4);

          // Shaded Head / Armored Knight Helmet
          const headGrad = ctx.createRadialGradient(-3, -65, 2, 0, -61, 12);
          if (flash) {
            headGrad.addColorStop(0, '#FFFFFF');
            headGrad.addColorStop(1, '#FFFFFF');
          } else if (isPlayer) {
            headGrad.addColorStop(0, '#A1A1AA');
            headGrad.addColorStop(1, '#3F3F46');
          } else {
            headGrad.addColorStop(0, '#FFFFFF');
            headGrad.addColorStop(1, '#CBD5E1');
          }
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(0, -61, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          if (isPlayer) {
            const isLocal = maxArmorHp !== -1;
            const outfitCos = isLocal ? getCosmetic('outfit', saveRef.current.equipped?.outfit) : null;
            const helmCos = isLocal ? getCosmetic('helmet', saveRef.current.equipped?.helmet) : null;
            const outfitPrimary = outfitCos?.color || '#52525B';
            const outfitSecondary = outfitCos?.secondary || '#71717A';
            const outfitTrim = outfitCos?.trim || '#D6B98C';
            const armorLv = Math.min(5, isLocal ? saveRef.current.levels.armor : armorHp);

            // Always show equipped decorative outfit/clothes tint on the torso!
            if (isLocal && outfitCos && outfitCos.id !== 'steel') {
              ctx.fillStyle = outfitPrimary;
              ctx.beginPath();
              ctx.roundRect(-8.5, -50, 17, 23, 3.5);
              ctx.fill();
              ctx.strokeStyle = outfitTrim;
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }

            // Always show equipped decorative helmet (Crown, Ronin Horns, Archmage Hat) or Classic Plume!
            if (isLocal && helmCos?.id === 'crown') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.moveTo(-9, -66);
              ctx.lineTo(-9, -76);
              ctx.lineTo(-4, -71);
              ctx.lineTo(0, -79);
              ctx.lineTo(4, -71);
              ctx.lineTo(9, -76);
              ctx.lineTo(9, -66);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(0, -70, 2, 0, Math.PI * 2);
              ctx.fill();
            } else if (isLocal && helmCos?.id === 'samurai') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.roundRect(-10, -71, 20, 9, 3);
              ctx.fill();
              ctx.strokeStyle = helmCos.secondary;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(0, -71); ctx.lineTo(-10, -83);
              ctx.moveTo(0, -71); ctx.lineTo(10, -83);
              ctx.stroke();
            } else if (isLocal && helmCos?.id === 'wizard') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.moveTo(-15, -66);
              ctx.lineTo(15, -66);
              ctx.lineTo(2, -91);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = helmCos.secondary;
              ctx.fillRect(-15, -68, 30, 3);
            } else if (isLocal && helmCos?.id === 'heart_crown') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.moveTo(-10, -66);
              ctx.lineTo(-9, -76);
              ctx.lineTo(-4, -71);
              ctx.lineTo(0, -79);
              ctx.lineTo(4, -71);
              ctx.lineTo(9, -76);
              ctx.lineTo(10, -66);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(-2.6, -71.5, 2.6, 0, Math.PI * 2);
              ctx.arc(2.6, -71.5, 2.6, 0, Math.PI * 2);
              ctx.moveTo(-5, -70.5);
              ctx.lineTo(0, -66);
              ctx.lineTo(5, -70.5);
              ctx.fill();
            } else if (isLocal && helmCos?.id === 'cupid_halo') {
              ctx.strokeStyle = helmCos.color;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(0, -82, 13, 4.2, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(0, -82, 2.6, 0, Math.PI * 2);
              ctx.fill();
            } else if (isLocal && helmCos?.id === 'rose_beret') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.ellipse(-1, -70, 12.5, 5.8, -0.15, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = helmCos.secondary;
              ctx.lineWidth = 1.6;
              ctx.stroke();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(8, -73, 3.6, 0, Math.PI * 2);
              ctx.fill();
            }

            // Ragdoll Archers progressive piece-by-piece armor (exact wiki order!)
            // Lv 0: Bare | Lv 1: Helmet | Lv 2: +Right Shoulder | Lv 3: +Left Shoulder | Lv 4: +Leggings | Lv 5: +Chestplate
            if (armorLv >= 1) {
              ctx.fillStyle = '#18181B';
              ctx.beginPath();
              ctx.roundRect(1, -64.5, 10, 5.5, 2);
              ctx.fill();
              ctx.fillStyle = helmCos?.secondary || '#EF4444';
              ctx.fillRect(4.5, -62.8, 3.2, 2.2);
              if (!isLocal || !helmCos || helmCos.id === 'plume') {
                // Helmet plume crest
                ctx.fillStyle = hatColor;
                ctx.beginPath();
                ctx.moveTo(-2, -72);
                ctx.quadraticCurveTo(-8, -80, -14, -74);
                ctx.quadraticCurveTo(-6, -72, 2, -72);
                ctx.fill();
              }
            }
            if (armorLv >= 2) {
              ctx.fillStyle = outfitSecondary;
              ctx.beginPath(); ctx.arc(8.5, -47, 5.8, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = outfitTrim; ctx.lineWidth = 1; ctx.stroke();
            }
            if (armorLv >= 3) {
              ctx.fillStyle = outfitSecondary;
              ctx.beginPath(); ctx.arc(-8.5, -47, 5.8, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = outfitTrim; ctx.lineWidth = 1; ctx.stroke();
            }
            if (armorLv >= 4) {
              ctx.strokeStyle = outfitSecondary;
              ctx.lineWidth = 8.2;
              ctx.beginPath();
              ctx.moveTo(-4, -14); ctx.lineTo(-12, -2);
              ctx.moveTo(4, -14); ctx.lineTo(12, -2);
              ctx.stroke();
            }
            if (armorLv >= 5) {
              ctx.fillStyle = outfitPrimary;
              ctx.beginPath(); ctx.roundRect(-9.5, -51, 19, 25, 4); ctx.fill();
              ctx.strokeStyle = outfitTrim;
              ctx.lineWidth = 1.6;
              ctx.strokeRect(-7, -48, 14, 19);
            }
          } else {
            // Enemy pointed hat + brim + glowing fierce eyes
            ctx.fillStyle = hatColor;
            ctx.beginPath();
            ctx.moveTo(-16, -66);
            ctx.lineTo(16, -66);
            ctx.lineTo(0, -90);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(-16, -67, 32, 3);
            ctx.fillStyle = scale > 1.2 ? '#FACC15' : '#FB7185';
            ctx.beginPath();
            ctx.arc(-5, -61, 2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Shield Bearer front tower shield (only visible while shieldHp > 0!)
          if (isShield && (maxShieldHp === 0 || shieldHp > 0)) {
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.roundRect(-22, -54, 10, 34, 3);
            ctx.fill();
            ctx.strokeStyle = shieldHp < maxShieldHp * 0.45 ? '#F87171' : '#E2E8F0';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(-18, -42, 3, 10);
          }

          // Articulated Bow + Draw Arms (live drawstring pullback!)
          ctx.save();
          ctx.translate(0, -46);
          ctx.rotate(angle);
          const pullBack = isDrawing ? Math.min(15, Math.max(0.15, drawPullRatio) * 15) : 2.5;

          // Front holding arm
          ctx.strokeStyle = limbColor;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(24, 0);
          ctx.stroke();

          // Drawstring pulling arm
          ctx.strokeStyle = limbColor;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(-2, 0);
          ctx.lineTo(12 - pullBack, 2);
          ctx.stroke();

          // Ornate curved golden recurve bow
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(14, 0, 18, -1.28, 1.28);
          ctx.stroke();
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(14, 0, 18, -1.15, 1.15);
          ctx.stroke();

          // Bowstring
          ctx.strokeStyle = '#F4ECE4';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(19, -17);
          ctx.lineTo(14 - pullBack, 0);
          ctx.lineTo(19, 17);
          ctx.stroke();

          // Nocked arrow preview while dragging (works for BOTH local player AND remote opponent!)
          if (isDrawing) {
            const arrowCol = nockedSpell === 'none' ? '#F4ECE4' : CONFIG.spells[nockedSpell].color;
            ctx.strokeStyle = arrowCol;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(14 - pullBack, 0);
            ctx.lineTo(35 - pullBack, 0);
            ctx.stroke();
            ctx.fillStyle = arrowCol;
            ctx.beginPath();
            ctx.moveTo(40 - pullBack, 0);
            ctx.lineTo(32 - pullBack, -4);
            ctx.lineTo(32 - pullBack, 4);
            ctx.closePath();
            ctx.fill();
          }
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

        // Overhead HP + Armor (gold) + Shield (cyan-blue) bars
        const barTop = isBat ? -56 : -104;
        const pct = Math.max(0, hp / Math.max(1, maxHp));
        ctx.fillStyle = 'rgba(0,0,0,0.62)';
        ctx.fillRect(-25, barTop, 50, 6);
        ctx.fillStyle = pct > 0.5 ? '#22C55E' : pct > 0.25 ? '#F59E0B' : '#EF4444';
        ctx.fillRect(-25, barTop, 50 * pct, 6);

        let extraY = barTop - 6;
        if (maxArmorHp > 0 && armorHp > 0) {
          const apct = Math.max(0, armorHp / maxArmorHp);
          ctx.fillStyle = 'rgba(0,0,0,0.62)';
          ctx.fillRect(-25, extraY, 50, 4.5);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(-25, extraY, 50 * apct, 4.5);
          extraY -= 6;
        }
        if (maxShieldHp > 0 && shieldHp > 0) {
          const spct = Math.max(0, shieldHp / maxShieldHp);
          ctx.fillStyle = 'rgba(0,0,0,0.62)';
          ctx.fillRect(-25, extraY, 50, 4.5);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(-25, extraY, 50 * spct, 4.5);
        }
        ctx.restore();
      };

      // Player (uses equipped decorative helmet & cape colors)
      const pHelmCos = getCosmetic('helmet', saveRef.current.equipped?.helmet);
      const pCapeCos = getCosmetic('cape', saveRef.current.equipped?.cape);
      drawMageFigure(
        sim.playerX,
        sim.playerY,
        sim.playerAngle,
        pHelmCos.color,
        pCapeCos.color,
        sim.playerHp,
        sim.playerMaxHp,
        1,
        sim.playerHitFlash > 0,
        false,
        false,
        sim.playerBurnTicks > 0,
        sim.playerSlowTimer > 0,
        sim.playerFallRot,
        sim.playerStuck,
        true,
        sim.playerVx,
        0,
        0,
        0,
        0,
        sim.playerRig,
        sim.dragging,
        sim.dragging ? Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx) : 0,
        sim.activeSpell
      );

      // Draw remote online opponent in 2P Online PvP mode!
      if (sim.isPvp) {
        const rp = sim.remotePlayer;
        drawMageFigure(
          rp.x,
          rp.y,
          rp.angle,
          '#C77D91',
          '#881337',
          rp.hp,
          rp.maxHp,
          1,
          rp.hitFlash > 0,
          false,
          false,
          rp.burning,
          rp.slowed,
          0,
          rp.stuckArrows,
          true,
          rp.vx,
          rp.armorLv,
          sim.isCoop ? (Math.cos(rp.angle) >= 0 ? 1 : -1) : -1,
          0,
          0,
          rp.rig,
          rp.dragging,
          rp.pullRatio,
          rp.activeSpell
        );
        // Clear floating partner label above teammate in Co-op Center Defense
        if (sim.isCoop && rp.hasState) {
          ctx.save();
          const partnerLabel = sim.netRole === 'host' ? 'NUSH' : 'YAJAT';
          ctx.font = 'bold 10px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(partnerLabel).width + 12;
          const bx = rp.x - tw / 2;
          const by = rp.y - 102;
          ctx.fillStyle = 'rgba(136, 19, 55, 0.85)';
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 15, 7.5);
          ctx.fill();
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.7)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#FFE4E6';
          ctx.fillText(partnerLabel, rp.x, by + 11);
          ctx.restore();
        }
      }

      // Player buff auras & floating PvP emotes (from features/stickman/render.ts)
      drawPlayerBuffAuras(ctx, sim.playerX, sim.playerY, sim.time, sim.playerShield, sim.berserkTimer > 0);
      drawEmoteBubbles(ctx, sim.emotes, sim.playerX, sim.playerY, sim.remotePlayer.x, sim.remotePlayer.y);

      // Enemies
      sim.enemies.forEach((e) => {
        if (e.kind === 'target') {
          drawBullseyeTarget(ctx, e.x, e.y);
          return;
        }
        // Sniper red laser sight telegraph
        if (e.kind === 'sniper' && (e.laserTimer ?? 0) > 0 && !e.falling) {
          ctx.save();
          ctx.strokeStyle = 'rgba(244,63,94,0.65)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y - 46);
          ctx.lineTo(sim.playerX, sim.playerY - 46);
          ctx.stroke();
          ctx.restore();
        }
        drawMageFigure(
          e.x,
          e.y,
          e.drawAngle,
          e.hatColor,
          e.capeColor,
          e.hp,
          e.maxHp,
          e.kind === 'boss' ? 1.45 : 1,
          e.hitFlash > 0,
          e.kind === 'shield',
          e.kind === 'bat',
          e.burnTicks > 0,
          e.slowTimer > 0,
          e.fallRot,
          e.stuckArrows,
          false,
          e.vx,
          e.armorHp ?? 0,
          e.maxArmorHp ?? 0,
          e.shieldHp ?? 0,
          e.maxShieldHp ?? 0,
          e.rig
        );
      });

      // Dotted slingshot preview
      if (sim.screen === 'playing' && sim.dragging) {
        const st = getStats(saveRef.current);
        const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
        const power = Math.max(0.22, len / CONFIG.maxPullPx);
        const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
        const stamRatio = sim.playerStamina / Math.max(1, sim.playerMaxStamina);
        const fatigueT = Math.max(0, Math.min(1, stamRatio / 0.4));
        const speedFatigue = 0.48 + 0.52 * fatigueT;
        const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * st.speedMult * speedFatigue;
        const pvx = Math.cos(ang) * speed;
        const pvy = Math.sin(ang) * speed;
        // Electric BLUE pull glow (replaces golden glow when drawing/pulling!)
        const col = sim.activeSpell === 'none' ? '#38BDF8' : CONFIG.spells[sim.activeSpell].color;

        // Glowing pull energy aura & charge ring around hero's bow hand
        ctx.save();
        const pullGlowR = 16 + power * 24;
        const pGlow = ctx.createRadialGradient(sim.playerX, sim.playerY - 46, 2, sim.playerX, sim.playerY - 46, pullGlowR);
        pGlow.addColorStop(0, col === '#38BDF8' ? 'rgba(125,211,252,0.52)' : 'rgba(255,255,255,0.28)');
        pGlow.addColorStop(0.55, col === '#38BDF8' ? 'rgba(56,189,248,0.22)' : 'rgba(56,189,248,0.12)');
        pGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(sim.playerX, sim.playerY - 46, pullGlowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.35 + power * 0.45;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sim.playerX, sim.playerY - 46, 12 + power * 12, ang - 0.7, ang + 0.7);
        ctx.stroke();
        ctx.restore();

        const spPreviewWeight = sim.activeSpell === 'none' ? 1.0 : CONFIG.spells[sim.activeSpell].weight;
        for (let i = 1; i <= CONFIG.previewDots; i++) {
          const t = i * CONFIG.previewStepSec;
          const px = sim.playerX + pvx * t + 0.5 * sim.wind * t * t;
          const py = sim.playerY - 46 + pvy * t + 0.5 * CONFIG.gravity * spPreviewWeight * t * t;
          const dotR = Math.max(2, 4.8 - i * 0.26);
          const alpha = Math.max(0.18, 0.94 - i * 0.08);
          // Zero-cost layered halo instead of expensive shadowBlur!
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * 0.28;
          ctx.beginPath();
          ctx.arc(px, py, dotR * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = i % 2 === 0 ? '#E0F2FE' : col;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Helper to render the electric blue chained tether line (slack in flight, taut while reeling!)
      const drawHookChain = (x1: number, y1: number, x2: number, y2: number, taut: boolean, alpha = 1) => {
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const links = Math.max(4, Math.min(24, Math.floor(dist / 22)));
        const ang = Math.atan2(y2 - y1, x2 - x1);
        ctx.save();
        ctx.globalAlpha = alpha;
        // Soft outer electric blue glow
        ctx.strokeStyle = 'rgba(56,189,248,0.32)';
        ctx.lineWidth = taut ? 8 : 6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        if (taut) {
          ctx.lineTo(x2, y2);
        } else {
          ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 22, x2, y2);
        }
        ctx.stroke();
        // Crisp inner cyan cable
        ctx.strokeStyle = taut ? '#7DD3FC' : 'rgba(125,211,252,0.85)';
        ctx.lineWidth = taut ? 2.8 : 2;
        ctx.stroke();
        // Metallic chain ring links along the tether
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.6;
        for (let l = 1; l < links; l++) {
          const t = l / links;
          const sag = taut ? 0 : Math.sin(t * Math.PI) * 12;
          const lx = x1 + (x2 - x1) * t;
          const ly = y1 + (y2 - y1) * t + sag;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 4.4, 2.5, ang, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };

      // Active latched hook tethers reeling targets in!
      sim.tethers.forEach((th) => {
        const x1 = th.from === 'player' ? sim.playerX : sim.remotePlayer.x;
        const y1 = (th.from === 'player' ? sim.playerY : sim.remotePlayer.y) - 46;
        let x2 = x1;
        let y2 = y1;
        if (th.targetKind === 'enemy' && th.targetId !== undefined) {
          const e = sim.enemies.find((en) => en.id === th.targetId);
          if (!e) return;
          x2 = e.x;
          y2 = e.y - 40;
        } else if (th.targetKind === 'remote') {
          x2 = sim.remotePlayer.x;
          y2 = sim.remotePlayer.y - 40;
        } else {
          x2 = sim.playerX;
          y2 = sim.playerY - 40;
        }
        drawHookChain(x1, y1, x2, y2, true, Math.min(1, (th.life / th.maxLife) * 2.2));
      });

      // Flying arrows & distinct per-arrow elemental/mechanical VFX
      sim.arrows.forEach((a) => {
        const col = a.spell === 'none' ? '#D6B98C' : CONFIG.spells[a.spell].color;
        if (a.spell === 'hook') {
          // Live chained tether stretching from shooter's bow to the flying harpoon!
          const anchorX = a.owner === 'player' ? sim.playerX : (sim.isPvp ? sim.remotePlayer.x : a.x + 120);
          const anchorY = a.owner === 'player' ? sim.playerY - 46 : (sim.isPvp ? sim.remotePlayer.y - 46 : a.y - 30);
          drawHookChain(anchorX, anchorY, a.x, a.y, false, 1);
        }
        if (a.trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.beginPath();
          a.trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          // Zero-cost soft outer glow stroke instead of shadowBlur
          if (a.spell !== 'none') {
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = a.spell === 'ember' ? 14 : 11;
            ctx.stroke();
          }
          ctx.strokeStyle = col;
          ctx.globalAlpha = a.spell === 'none' ? 0.45 : 0.78;
          ctx.lineWidth = a.spell === 'none' ? 2.4 : a.spell === 'ember' ? 7 : a.spell === 'storm' ? 5 : 4.6;
          ctx.stroke();
          // Crisp bright inner core trail for spell arrows
          if (a.spell !== 'none') {
            ctx.strokeStyle = a.spell === 'ember' ? '#FEF08A' : a.spell === 'frost' ? '#F0F9FF' : a.spell === 'storm' ? '#FFFFFF' : a.spell === 'chainsaw' ? '#FECDD3' : '#EDE9FE';
            ctx.globalAlpha = 0.8;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));

        // Feathered fletching
        ctx.fillStyle = a.owner === 'player' ? col : '#F43F5E';
        ctx.beginPath();
        ctx.moveTo(-16, 0); ctx.lineTo(-22, -4.5); ctx.lineTo(-13, -1); ctx.closePath();
        ctx.moveTo(-16, 0); ctx.lineTo(-22, 4.5); ctx.lineTo(-13, 1); ctx.closePath();
        ctx.fill();

        // Crisp wooden/steel shaft
        ctx.strokeStyle = a.spell === 'ember' ? '#FED7AA' : '#F4ECE4';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(14, 0); ctx.stroke();

        // Specialty Arrow Tips & Cinema-Grade Live Flight Effects (zero shadowBlur overhead!)
        if (a.spell !== 'none') {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.24;
          ctx.beginPath();
          ctx.arc(15, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (a.spell === 'ember') {
          // Volumetric layered flame plume (crimson outer -> orange mid -> white-hot core)
          const fl = 7 + Math.sin(sim.time * 52 + a.x) * 3.2;
          const fGrad = ctx.createRadialGradient(14, 0, 1, 8, 0, 22);
          fGrad.addColorStop(0, '#FFFFFF');
          fGrad.addColorStop(0.28, '#FEF08A');
          fGrad.addColorStop(0.62, '#F97316');
          fGrad.addColorStop(1, 'rgba(185,28,28,0)');
          ctx.fillStyle = fGrad;
          ctx.beginPath();
          ctx.moveTo(27, 0);
          ctx.quadraticCurveTo(10, -fl - 4, -14, 0);
          ctx.quadraticCurveTo(10, fl + 4, 27, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.moveTo(25, 0); ctx.lineTo(11, -fl * 0.7); ctx.lineTo(-2, 0); ctx.lineTo(11, fl * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FEF9C3';
          ctx.beginPath(); ctx.arc(15, 0, 4.2, 0, Math.PI * 2); ctx.fill();
        } else if (a.spell === 'frost') {
          // Multi-faceted translucent ice crystal spearhead + specular glint
          const cGrad = ctx.createLinearGradient(5, -8, 25, 8);
          cGrad.addColorStop(0, '#FFFFFF');
          cGrad.addColorStop(0.45, '#BAE6FD');
          cGrad.addColorStop(1, '#0284C7');
          ctx.fillStyle = cGrad;
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(27, 0); ctx.lineTo(14, -7.5); ctx.lineTo(4, -3); ctx.lineTo(7, 0); ctx.lineTo(4, 3); ctx.lineTo(14, 7.5);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Inner facet specular line
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(10, -3); ctx.stroke();
        } else if (a.spell === 'storm') {
          // Dual counter-phased high-voltage lightning arcs + plasma tip
          const j = Math.sin(sim.time * 65 + a.x) * 3;
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-14, -4 + j * 0.5); ctx.lineTo(-3, 6 - j); ctx.lineTo(8, -6 + j); ctx.lineTo(22, 2);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-12, 4 - j * 0.5); ctx.lineTo(0, -5 + j); ctx.lineTo(11, 5 - j); ctx.lineTo(24, 0);
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(11, -5.5); ctx.lineTo(14, 0); ctx.lineTo(11, 5.5); ctx.closePath(); ctx.fill();
        } else if (a.spell === 'chainsaw') {
          // 12-tooth metallic circular sawblade with heated crimson rim & hub bolt!
          ctx.save();
          ctx.translate(16, 0);
          ctx.rotate(sim.time * 38);
          const sGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 12);
          sGrad.addColorStop(0, '#F8FAFC');
          sGrad.addColorStop(0.55, '#94A3B8');
          sGrad.addColorStop(1, '#475569');
          ctx.fillStyle = sGrad;
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let t = 0; t < 12; t++) {
            const ang = (t * Math.PI) / 6;
            const rOuter = 12.5;
            const rInner = 7.8;
            if (t === 0) ctx.moveTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
            else ctx.lineTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
            ctx.lineTo(Math.cos(ang + 0.28) * rInner, Math.sin(ang + 0.28) * rInner);
          }
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Spinning center hub bolt
          ctx.fillStyle = '#F43F5E';
          ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (a.spell === 'hook') {
          // Detailed barbed grappling harpoon head + rune-pulsing collar + glint steel flukes!
          const pulse = 0.75 + Math.sin(sim.time * 14) * 0.25;
          ctx.strokeStyle = '#C4B5FD';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.ellipse(-18, 0, 4, 2.8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(124,58,237,${pulse})`;
          ctx.beginPath();
          ctx.roundRect(7, -4.8, 6.5, 9.6, 2);
          ctx.fill();
          const hGrad = ctx.createLinearGradient(8, -12, 27, 12);
          hGrad.addColorStop(0, '#FFFFFF');
          hGrad.addColorStop(0.5, '#EDE9FE');
          hGrad.addColorStop(1, '#7C3AED');
          ctx.fillStyle = hGrad;
          ctx.strokeStyle = '#A78BFA';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(27, 0);
          ctx.lineTo(13, -5);
          ctx.quadraticCurveTo(19, -13, 6, -12);
          ctx.lineTo(10, -8);
          ctx.lineTo(12, -2);
          ctx.lineTo(12, 2);
          ctx.lineTo(10, 8);
          ctx.lineTo(6, 12);
          ctx.quadraticCurveTo(19, 13, 13, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Sharp metallic steel broadhead
          ctx.fillStyle = '#F4ECE4';
          ctx.beginPath(); ctx.moveTo(23, 0); ctx.lineTo(10, -5.5); ctx.lineTo(13, 0); ctx.lineTo(10, 5.5); ctx.closePath(); ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Skewered Apple or 2 AM Maggi riding right on the arrow shaft!
        if (a.carriedPickup === 'apple') {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath(); ctx.arc(1, 0, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath(); ctx.ellipse(4, -9, 4.5, 2.2, -0.5, 0, Math.PI * 2); ctx.fill();
        } else if (a.carriedPickup === 'maggi') {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath(); ctx.arc(0, 1, 10, 0, Math.PI); ctx.fill();
          ctx.fillStyle = '#EA580C';
          ctx.fillRect(-10, -2, 20, 4);
        }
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

      // Shockwaves
      sim.waves.forEach((w) => {
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.life * 2.2);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Jagged glowing lightning bolts / electric blue Hook pull beams (zero shadowBlur!)
      sim.bolts.forEach((b) => {
        const boltCol = b.color || '#FACC15';
        const isBlue = boltCol === '#38BDF8';
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.min(1, b.life * 4.2);
        const mx = (b.x1 + b.x2) / 2;
        const my = (b.y1 + b.y2) / 2;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(mx - (isBlue ? 6 : 14), my - (isBlue ? 10 : 20));
        ctx.lineTo(mx + (isBlue ? 6 : 12), my + (isBlue ? 4 : 8));
        ctx.lineTo(b.x2, b.y2);
        // Outer translucent bloom pass
        ctx.strokeStyle = isBlue ? 'rgba(56,189,248,0.34)' : 'rgba(250,204,21,0.34)';
        ctx.lineWidth = isBlue ? 12 : 10;
        ctx.stroke();
        // Mid beam
        ctx.strokeStyle = isBlue ? '#38BDF8' : '#FEF08A';
        ctx.lineWidth = isBlue ? 4.5 : 3.5;
        ctx.stroke();
        if (isBlue) {
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Ragdolls
      sim.ragdolls.forEach((r) => {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);
        if (r.isHead) {
          ctx.fillStyle = r.color;
          ctx.beginPath(); ctx.arc(0, 0, r.len, 0, Math.PI * 2); ctx.fill();
        } else if (r.isShield) {
          // Tumbling broken steel tower shield falling into the void!
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.roundRect(-6, -r.len / 2, 12, r.len, 3);
          ctx.fill();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(-r.len / 2, 0); ctx.lineTo(r.len / 2, 0); ctx.stroke();
        }
        ctx.restore();
      });

      // Particles
      sim.particles.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Crisp outlined floating damage & event text
      sim.texts.forEach((tx) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - tx.life / tx.maxLife);
        ctx.font = tx.big ? '900 21px monospace' : 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
        ctx.restore();
      });

      ctx.restore();

      // Blit pre-rendered vignette in a single GPU call!
      ctx.drawImage(vigCanvas, 0, 0);

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [buildWave, spawnPickupInternal, updateSave]);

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
    // Double-tap on phone / touch triggers mid-air arrow ability!
    const now = performance.now();
    const hasActiveArrow = sim.arrows.some((a) => a.owner === 'player' && a.spell !== 'none' && !a.abilityUsed);
    if (hasActiveArrow && now - sim.lastCanvasTapTime < 340) {
      triggerArrowAbility();
      sim.lastCanvasTapTime = 0;
      return;
    }
    sim.lastCanvasTapTime = now;
    e.currentTarget.setPointerCapture(e.pointerId);
    sim.dragging = true;
    sim.dragStart = toWorldPoint(e);
    sim.dragVec = { dx: -95, dy: 48 };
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
    sim.targetAngle = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
  };

  const onPointerUp = () => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    sim.dragging = false;
    const st = getStats(saveRef.current);
    const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
    const power = Math.max(0.22, len / CONFIG.maxPullPx);
    const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
    if (sim.playerStamina < CONFIG.playerShotStaminaCost * 0.5) {
      ArcherAudio.error();
      return;
    }
    sim.playerStamina = Math.max(0, sim.playerStamina - CONFIG.playerShotStaminaCost * (0.65 + power * 0.35));

    // Smooth fatigue penalty on BOTH arrow speed & damage when stamina drops below 40%!
    const stamRatio = sim.playerStamina / Math.max(1, sim.playerMaxStamina);
    const fatigueT = Math.max(0, Math.min(1, stamRatio / 0.4));
    const speedFatigue = 0.48 + 0.52 * fatigueT;
    const dmgFatigue = 0.45 + 0.55 * fatigueT;

    const sp = sim.activeSpell;
    const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * st.speedMult * speedFatigue;

    let dmg = st.dmg * dmgFatigue * (sim.berserkTimer > 0 ? 2 : 1);
    if (sp !== 'none') {
      const spEff = getSpellEffectiveStats(sp, getSpellLvl(sp));
      dmg *= spEff.dmgMult * st.spellMult;
      const cd = spEff.cooldown * st.cdMult;
      if (sp === 'ember') sim.cdEmber = cd;
      else if (sp === 'frost') sim.cdFrost = cd;
      else if (sp === 'storm') sim.cdStorm = cd;
      else if (sp === 'chainsaw') sim.cdChainsaw = cd;
      else if (sp === 'hook') sim.cdHook = cd;
      else if (sp === 'vortex') sim.cdVortex = cd;
      else if (sp === 'rail') sim.cdRail = cd;
      else if (sp === 'cluster') sim.cdCluster = cd;
    }
    sim.activeSpell = 'none';
    sim.runShots += 1;

    if (!sim.playerFalling && sim.playerGrounded) {
      sim.playerVx -= Math.cos(ang) * (28 + power * 26) * st.recoilMult;
    }

    ArcherAudio.bowRelease(power, sp);
    const arrowPkt = {
      x: sim.playerX,
      y: sim.playerY - 46,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      spell: sp,
      dmg,
    };
    sim.arrows.push({
      ...arrowPkt,
      owner: 'player',
      life: 0,
      trail: [],
    });
    if (sim.isPvp) {
      netRef.current?.send({ type: 'fire', ...arrowPkt, side: sim.isCoop ? 'coop' : 'left' });
    }

    // Volley (Multi-Shot) perk: chance to loose a bonus twin arrow at a slight spread!
    if (st.volleyChance > 0 && Math.random() < st.volleyChance) {
      const spread = (Math.random() < 0.5 ? -1 : 1) * 0.045;
      const vAng = ang + spread;
      const volleyPkt = {
        x: sim.playerX,
        y: sim.playerY - 48,
        vx: Math.cos(vAng) * speed * 0.96,
        vy: Math.sin(vAng) * speed * 0.96,
        spell: 'none' as SpellId,
        dmg: dmg * 0.72,
      };
      sim.arrows.push({
        ...volleyPkt,
        owner: 'player',
        life: 0,
        trail: [],
      });
      if (sim.isPvp) {
        netRef.current?.send({ type: 'fire', ...volleyPkt, side: sim.isCoop ? 'coop' : 'left' });
      }
      sim.texts.push({ x: sim.playerX + 18, y: sim.playerY - 82, text: 'VOLLEY!', color: '#34D399', life: 0, maxLife: 0.75 });
    }
  };

  const stats = getStats(save);
  const spellStrip: { id: SpellId; label: string; color: string; icon: React.ReactNode; cd: number }[] = [
    { id: 'ember', label: 'FIRE', color: '#F97316', icon: <Flame className="w-3.5 h-3.5" />, cd: hud.cdEmber },
    { id: 'frost', label: 'FROST', color: '#38BDF8', icon: <Snowflake className="w-3.5 h-3.5" />, cd: hud.cdFrost },
    { id: 'storm', label: 'ELECTRO', color: '#FACC15', icon: <Zap className="w-3.5 h-3.5" />, cd: hud.cdStorm },
    { id: 'chainsaw', label: 'SAW', color: '#F43F5E', icon: <Fan className="w-3.5 h-3.5" />, cd: hud.cdChainsaw },
    { id: 'hook', label: 'HOOK', color: '#A78BFA', icon: <Anchor className="w-3.5 h-3.5" />, cd: hud.cdHook },
    { id: 'vortex', label: 'VORTEX', color: '#818CF8', icon: <Orbit className="w-3.5 h-3.5" />, cd: hud.cdVortex },
    { id: 'rail', label: 'RAIL', color: '#22D3EE', icon: <Crosshair className="w-3.5 h-3.5" />, cd: hud.cdRail },
    { id: 'cluster', label: 'SPLIT', color: '#34D399', icon: <GitFork className="w-3.5 h-3.5" />, cd: hud.cdCluster },
  ];

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[120] bg-[#0B0816] flex flex-col p-2 sm:p-4 gap-2 select-none overflow-hidden'
          : 'editorial-card rounded-3xl p-3 sm:p-4 space-y-3 select-none'
      }
      style={
        isFullscreen
          ? undefined
          : { background: 'var(--surface)', border: '1.5px solid var(--accent-strong)' }
      }
    >
      {/* Top Gameplay HUD (compact while playing) */}
      {screen !== 'home' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-rose-600/90 text-white">
              ❤️ {hud.hp}/{hud.maxHp}
            </span>
            <span className="px-3 py-1 rounded-full bg-sky-600/90 text-white">
              ⚡ {hud.stamina}/{hud.maxStamina}
            </span>
            <span className="px-2.5 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>
              {simRef.current.isPvp
                ? `⚔️ DUEL ${pvpScore.me}-${pvpScore.peer}`
                : hud.isPractice
                  ? '🎯 PRACTICE'
                  : `W${hud.wave} · ${hud.enemiesLeft} left`}
            </span>
            {hud.shieldReady && (
              <span className="px-2 py-1 rounded-full bg-sky-500/25 border border-sky-400/60 text-sky-200">🛡️</span>
            )}
            {hud.berserkTimer > 0 && (
              <span className="px-2 py-1 rounded-full bg-amber-500/25 border border-amber-400/60 text-amber-200">
                2× {hud.berserkTimer.toFixed(0)}s
              </span>
            )}
            {hud.tripleTimer > 0 && (
              <span className="px-2 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/60 text-emerald-200">
                3× {hud.tripleTimer.toFixed(0)}s
              </span>
            )}
            {hud.waveModifier !== 'none' && !hud.isPractice && !simRef.current.isPvp && (
              <span
                className="px-2 py-1 rounded-full border text-[10px]"
                style={{ borderColor: WAVE_MODIFIERS[hud.waveModifier].color, color: WAVE_MODIFIERS[hud.waveModifier].color, background: 'rgba(0,0,0,0.35)' }}
              >
                {WAVE_MODIFIERS[hud.waveModifier].label}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--accent-strong)' }}>
              🪙 {save.coins}
            </span>
            {Math.abs(hud.wind) > 6 && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-sky-400/60"
                style={{ background: '#0C4A6E', color: '#E0F2FE' }}
              >
                <Wind className="w-3 h-3" />
                {hud.wind > 0 ? `→ ${hud.wind}` : `← ${Math.abs(hud.wind)}`}
              </span>
            )}
            {hud.combo >= 2 && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-200">
                {hud.combo}x
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {spellStrip.map((sp) => (
              <button
                key={sp.id}
                onClick={() => selectSpell(sp.id)}
                className="px-2.5 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                style={{
                  background: hud.activeSpell === sp.id ? sp.color : 'var(--bg-main)',
                  color: hud.activeSpell === sp.id ? '#111' : sp.color,
                }}
              >
                {sp.icon}
                {sp.cd > 0 ? `${sp.cd.toFixed(0)}s` : sp.label}
              </button>
            ))}
            <button
              onClick={jumpPlayer}
              className="px-2.5 py-1.5 rounded-xl cursor-pointer bg-slate-700 text-white hover:bg-slate-600"
              title="Jump (Space)"
            >
              JUMP
            </button>
            <button
              onClick={() => triggerDash(simRef.current.moveLeft ? -1 : simRef.current.moveRight ? 1 : -1)}
              className="px-2.5 py-1.5 rounded-xl cursor-pointer bg-indigo-700 text-white hover:bg-indigo-600"
              title="Dash / Dodge (Shift or double-tap A/D)"
            >
              {hud.cdDash > 0 ? `${hud.cdDash.toFixed(0)}s` : 'DASH'}
            </button>
            <button
              onClick={triggerArrowAbility}
              className="px-2.5 py-1.5 rounded-xl cursor-pointer bg-cyan-600 text-white hover:bg-cyan-500"
              title="Activate in-flight arrow ability (S key or double-tap canvas)"
            >
              SKILL [S]
            </button>
            {simRef.current.isPvp && (
              <div className="relative">
                <button
                  onClick={() => setShowEmotes((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl cursor-pointer bg-rose-600/80 text-white hover:bg-rose-500"
                  title="Send emote"
                >
                  😊
                </button>
                {showEmotes && (
                  <div className="absolute right-0 top-9 z-40 flex items-center gap-1 p-1.5 rounded-xl bg-slate-900/95 border border-rose-400/50 shadow-xl">
                    {['😂', '🔥', '❤️', 'Nice!', 'Oops!'].map((em) => (
                      <button
                        key={em}
                        onClick={() => sendPvpEmote(em)}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-rose-500/40 text-white text-xs cursor-pointer whitespace-nowrap"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <button
              onClick={triggerRapidFire}
              className="px-2.5 py-1.5 rounded-xl cursor-pointer"
              style={{
                background: hud.rapidActive > 0 ? '#D6B98C' : 'var(--accent-strong)',
                color: 'var(--bg-main)',
              }}
            >
              {hud.cdRapid > 0 ? `B:${hud.cdRapid.toFixed(0)}s` : 'Rapid [B]'}
            </button>
            <button
              onClick={returnHome}
              className="p-2 rounded-xl cursor-pointer bg-white/10 text-white hover:bg-white/20"
              title="Upgrades & Menu"
              aria-label="Home Menu"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleMusic}
              className="p-2 rounded-xl cursor-pointer bg-white/10 text-white hover:bg-white/20"
              title={musicOn ? 'Stop Ambient Music' : 'Play Ambient Music'}
              aria-label="Toggle Music"
            >
              <Music className={`w-3.5 h-3.5 ${musicOn ? 'text-emerald-300' : 'text-white/55'}`} />
            </button>
            <button
              onClick={toggleMute}
              className="p-2 rounded-xl cursor-pointer bg-white/10 text-white hover:bg-white/20"
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
              aria-label="Toggle Mute"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl cursor-pointer bg-white/10 text-white hover:bg-white/20"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={togglePause}
              className="p-2 rounded-xl cursor-pointer"
              style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}
              aria-label="Pause"
            >
              {screen === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Boss Bar */}
      {hud.bossMaxHp > 0 && screen === 'playing' && (
        <div className="space-y-1">
          <div className="flex justify-between font-mono text-[10px] font-bold text-[#D6B98C]">
            <span>👑 WAVE {hud.wave} · {hud.bossName || 'BOSS'}</span>
            <span>{hud.bossHp} / {hud.bossMaxHp}</span>
          </div>
          <div className="h-2.5 rounded-full bg-black/40 overflow-hidden">
            <div className="h-full bg-rose-500 transition-[width] duration-100" style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Main Responsive Canvas */}
      <div
        className={`relative rounded-2xl overflow-hidden border ${
          isFullscreen ? 'flex-1 flex items-center justify-center bg-[#0B0816]' : ''
        }`}
        style={{ borderColor: 'var(--accent-strong)' }}
      >
        <canvas
          ref={canvasRef}
          width={CONFIG.worldW}
          height={CONFIG.worldH}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className={
            isFullscreen
              ? 'max-w-full max-h-full w-auto h-auto aspect-[1120/600] block cursor-crosshair touch-none'
              : 'w-full h-auto block cursor-crosshair touch-none'
          }
        />

        {/* On-canvas Touch / Mouse Walk & Jump Controls */}
        {screen === 'playing' && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 z-10">
            <button
              onPointerDown={(e) => { e.stopPropagation(); simRef.current.moveLeft = true; }}
              onPointerUp={(e) => { e.stopPropagation(); simRef.current.moveLeft = false; }}
              onPointerLeave={() => { simRef.current.moveLeft = false; }}
              className="w-10 h-10 rounded-xl bg-black/55 border border-white/25 text-white font-mono text-sm font-black active:scale-95 active:bg-white/25 cursor-pointer"
              aria-label="Walk Left"
            >
              ◀
            </button>
            <button
              onPointerDown={(e) => { e.stopPropagation(); simRef.current.moveRight = true; }}
              onPointerUp={(e) => { e.stopPropagation(); simRef.current.moveRight = false; }}
              onPointerLeave={() => { simRef.current.moveRight = false; }}
              className="w-10 h-10 rounded-xl bg-black/55 border border-white/25 text-white font-mono text-sm font-black active:scale-95 active:bg-white/25 cursor-pointer"
              aria-label="Walk Right"
            >
              ▶
            </button>
            <button
              onPointerDown={(e) => { e.stopPropagation(); jumpPlayer(); }}
              className="px-3 h-10 rounded-xl bg-sky-600/80 border border-sky-300/40 text-white font-mono text-[11px] font-black active:scale-95 cursor-pointer"
              aria-label="Jump"
            >
              JUMP
            </button>
          </div>
        )}

        {/* Floating Wave Banner (non-blocking, NO menu popup between waves!) */}
        <AnimatePresence>
          {screen === 'playing' && hud.waveBanner && (
            <motion.div
              key={hud.waveBanner}
              initial={{ opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full bg-black/65 border border-[#D6B98C]/60 font-mono text-sm sm:text-base font-black tracking-widest text-[#FACC15]"
            >
              {hud.waveBanner}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {/* ── Ragdoll-Archers-Style HOME & UPGRADE SCREEN (shown on Start & Death) ── */}
          {screen === 'home' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 p-3 sm:p-5 flex flex-col gap-3 overflow-y-auto"
              style={{ background: 'rgba(22, 16, 24, 0.96)', color: '#F4ECE4' }}
            >
              {/* Top Mode Switcher (1P AI vs 2P ONLINE) & Stats Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
                <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-black flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 border border-[#D6B98C]/40 text-[#FACC15]">
                    <Skull className="w-3.5 h-3.5" /> {save.coins}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 border border-white/15 text-[10px] text-white/80">
                    <Trophy className="w-3 h-3 text-[#FACC15]" /> W{save.bestWave} · {save.bestKills}K
                  </span>
                  {(save.pvpWins > 0 || save.pvpLosses > 0) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/35 text-[10px] text-rose-200">
                      2P {save.pvpWins}W–{save.pvpLosses}L
                    </span>
                  )}
                  <div className="inline-flex rounded-full bg-black/50 p-0.5 border border-white/15 text-[11px]">
                    <button
                      onClick={() => setGameMode('ai')}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full cursor-pointer transition ${
                        gameMode === 'ai' ? 'bg-[#D6B98C] text-[#211713]' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <User className="w-3 h-3" /> 1P AI
                    </button>
                    <button
                      onClick={() => setGameMode('pvp')}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full cursor-pointer transition ${
                        gameMode === 'pvp' ? 'bg-rose-400 text-[#211713]' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <Users className="w-3 h-3" /> 2P ONLINE
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {gameMode === 'ai' && (
                    <>
                      <button
                        onClick={startPracticeMode}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-black tracking-wider bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 active:scale-95 transition cursor-pointer"
                      >
                        <Target className="w-3.5 h-3.5" /> PRACTICE
                      </button>
                      <button
                        onClick={startNewGame}
                        className="inline-flex items-center gap-2 px-6 py-2 rounded-full font-mono text-xs sm:text-sm font-black tracking-wider bg-[#D6B98C] text-[#211713] shadow-lg hover:brightness-110 active:scale-95 transition cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {lastDeathSummary ? 'PLAY AGAIN' : '1 PLAYER · PLAY'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Online 2-Player Room Panel (explicit inline colors — crisp in both Light & Dark themes!) */}
              {gameMode === 'pvp' && (
                <div
                  className="rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs border"
                  style={{ background: '#1B141D', borderColor: '#D6B98C', color: '#F4ECE4' }}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <Wifi className={`w-4 h-4 ${netStatus === 'connected' ? 'text-emerald-400' : 'text-[#D6B98C]'}`} />
                    <span className="font-bold" style={{ color: '#F4ECE4' }}>ROOM:</span>
                    <input
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                      placeholder="NUSH"
                      className="w-24 px-2.5 py-1 rounded-lg font-black tracking-widest text-center outline-none border"
                      style={{ background: '#0B0810', borderColor: '#D6B98C', color: '#FACC15' }}
                    />
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-black border"
                      style={{ background: '#064E3B', color: '#6EE7B7', borderColor: '#10B981' }}
                    >
                      RTDB
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: '#FDE68A' }}>
                      {netDetail || 'Both play from the left side on your own screen!'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex rounded-full p-0.5 border" style={{ background: '#0B0810', borderColor: 'rgba(214,185,140,0.4)' }}>
                      <button
                        onClick={() => setPvpStyle('duel')}
                        className="px-2.5 py-1 rounded-full font-black text-[10px] cursor-pointer transition"
                        style={{
                          background: pvpStyle === 'duel' ? '#FB7185' : 'transparent',
                          color: pvpStyle === 'duel' ? '#211713' : '#E2E8F0',
                        }}
                      >
                        DUEL 1v1
                      </button>
                      <button
                        onClick={() => setPvpStyle('coop')}
                        className="px-2.5 py-1 rounded-full font-black text-[10px] cursor-pointer transition"
                        style={{
                          background: pvpStyle === 'coop' ? '#38BDF8' : 'transparent',
                          color: pvpStyle === 'coop' ? '#082F49' : '#E2E8F0',
                        }}
                      >
                        CO-OP CENTER
                      </button>
                    </div>
                    <button
                      onClick={() => setEqualStats((v) => !v)}
                      className="px-3 py-1.5 rounded-full font-black text-[10px] cursor-pointer border transition"
                      style={{
                        background: equalStats ? '#10B981' : '#0B0810',
                        borderColor: equalStats ? '#6EE7B7' : 'rgba(214,185,140,0.4)',
                        color: equalStats ? '#052E16' : '#E2E8F0',
                      }}
                      title="Ignore coin upgrades for a pure-skill duel"
                    >
                      {equalStats ? 'EQUAL STATS: ON' : 'EQUAL STATS: OFF'}
                    </button>
                    <button
                      onClick={() => startOnlineDuel('host')}
                      className="px-4 py-1.5 rounded-full font-black cursor-pointer hover:brightness-110 active:scale-95"
                      style={{ background: '#D6B98C', color: '#211713' }}
                    >
                      Host (Yajat)
                    </button>
                    <button
                      onClick={() => startOnlineDuel('guest')}
                      className="px-4 py-1.5 rounded-full font-black cursor-pointer hover:brightness-110 active:scale-95"
                      style={{ background: '#FB7185', color: '#211713' }}
                    >
                      Join (Nush)
                    </button>
                  </div>
                </div>
              )}

              {/* Death / Victory banner with instant REMATCH for 2P duels */}
              {lastDeathSummary && (
                <div
                  className={`px-3 py-2 rounded-xl border font-mono text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                    lastDeathSummary.won
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                      : 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                  }`}
                >
                  <span>
                    {lastDeathSummary.won ? '🏆' : '💀'} {lastDeathSummary.reason}
                    {!lastDeathSummary.isPvp && ` — Wave ${lastDeathSummary.wave}, ${lastDeathSummary.kills} Kills`}
                    {!lastDeathSummary.isPvp && (lastDeathSummary.shots ?? 0) > 0 && (
                      <span className="ml-2 text-white/75">
                        · {Math.round(((lastDeathSummary.hits ?? 0) / Math.max(1, lastDeathSummary.shots ?? 1)) * 100)}% ACC
                        · {lastDeathSummary.headshots ?? 0} HS
                        · {lastDeathSummary.deflects ?? 0} PARRY
                        · MAX {lastDeathSummary.bestCombo ?? 0}×
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    {(lastDeathSummary.isPvp || rematchReady) && (
                      <button
                        onClick={requestRematch}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full font-black text-[11px] cursor-pointer bg-[#FACC15] text-[#211713] hover:brightness-110 active:scale-95 transition"
                      >
                        <RotateCcw className="w-3 h-3" /> REMATCH
                      </button>
                    )}
                    {!lastDeathSummary.isPvp && (
                      <span className="text-[#FACC15]">Upgrade &amp; drop right back in!</span>
                    )}
                  </div>
                </div>
              )}

              {/* 3-Column Ragdoll-Archers Layout */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch min-h-0">
                {/* LEFT: Control Area */}
                <div
                  className="md:col-span-4 rounded-2xl border p-3 flex flex-col items-center justify-between text-center"
                  style={{ background: '#241B26', borderColor: 'rgba(214,185,140,0.35)', color: '#F4ECE4' }}
                >
                  <div className="space-y-0.5">
                    <p className="font-mono text-xs font-black tracking-[0.2em]" style={{ color: '#F4ECE4' }}>CONTROL AREA</p>
                    <p className="font-mono text-[10px] font-bold" style={{ color: '#60A5FA' }}>SHOOTING USES STAMINA</p>
                  </div>

                  {/* Stylized mini tower preview */}
                  <div className="my-2 flex flex-col items-center">
                    <div className="text-3xl leading-none mb-1">🧙‍♂️🏹</div>
                    <p className="font-mono text-[10px] text-[#D6B98C]">HOLD &amp; RELEASE TO AIM</p>
                    <p className="font-mono text-[9px] text-white/55">A/D walk · Shift dash · S / 2×tap arrow skill!</p>
                    <p className="font-mono text-[9px] text-white/55">Pickups: 🍎 🍜 💣 🛡️ ⚡ 🏹</p>
                  </div>

                  <div className="w-full max-w-[190px] space-y-1.5 font-mono text-[10px] font-bold">
                    <div className="w-full h-5 rounded bg-rose-600/85 flex items-center justify-center text-white">
                      HP {stats.maxHp}
                    </div>
                    <div className="w-full h-5 rounded bg-sky-600/85 flex items-center justify-center text-white">
                      STAMINA {stats.maxStamina}
                    </div>
                    <div className="flex items-center justify-center gap-2 text-white/80 pt-0.5">
                      <Shield className="w-3.5 h-3.5 text-[#D6B98C]" /> ARMOR {stats.armor} · DMG {stats.dmg}
                    </div>
                  </div>
                </div>

                {/* CENTER: Coin Upgrades Stack with Core / Mastery Tabs */}
                <div className="md:col-span-5 flex flex-col justify-center gap-1.5">
                  <div className="flex items-center gap-1 mb-0.5 font-mono text-[10px] font-black">
                    <button
                      onClick={() => setUpgradeTab('core')}
                      className={`flex-1 py-1 rounded-lg border cursor-pointer transition ${
                        upgradeTab === 'core'
                          ? 'bg-[#D6B98C] text-[#211713] border-[#D6B98C]'
                          : 'bg-black/35 text-white/70 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      CORE (7)
                    </button>
                    <button
                      onClick={() => setUpgradeTab('mastery')}
                      className={`flex-1 py-1 rounded-lg border cursor-pointer transition ${
                        upgradeTab === 'mastery'
                          ? 'bg-[#34D399] text-[#052E16] border-[#6EE7B7]'
                          : 'bg-black/35 text-white/70 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      MASTERY (5)
                    </button>
                    <button
                      onClick={() => setUpgradeTab('style')}
                      className={`flex-1 py-1 rounded-lg border cursor-pointer transition ${
                        upgradeTab === 'style'
                          ? 'bg-[#F472B6] text-[#2A0A1B] border-[#FBCFE8]'
                          : 'bg-black/35 text-white/70 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      STYLE
                    </button>
                    <button
                      onClick={() => setUpgradeTab('trophies')}
                      className={`flex-1 py-1 rounded-lg border cursor-pointer transition inline-flex items-center justify-center gap-1 ${
                        upgradeTab === 'trophies'
                          ? 'bg-[#FACC15] text-[#211713] border-[#FEF08A]'
                          : 'bg-black/35 text-white/70 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      <Award className="w-3 h-3" /> GOALS
                    </button>
                  </div>
                  {upgradeTab === 'trophies' ? (
                    <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5 font-mono text-[10px]">
                      <p className="text-[9px] font-black tracking-widest text-emerald-300 uppercase">Mini-Challenges</p>
                      <div className="space-y-1">
                        {save.challenges.map((ch) => (
                          <div
                            key={ch.id}
                            className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${
                              ch.claimed
                                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                                : 'bg-black/35 border-white/15 text-white/85'
                            }`}
                          >
                            <span>{ch.claimed ? '✅' : '🎯'} {ch.label}</span>
                            <span className="font-black text-[#FACC15]">
                              {ch.claimed ? 'DONE' : `${ch.progress}/${ch.target} · +${ch.reward}g`}
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[9px] font-black tracking-widest text-[#FACC15] uppercase pt-1">
                        Trophies ({save.achievements.length}/{ACHIEVEMENTS.length})
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {ACHIEVEMENTS.map((a) => {
                          const unlocked = save.achievements.includes(a.id);
                          return (
                            <div
                              key={a.id}
                              className={`p-2 rounded-lg border ${
                                unlocked
                                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                                  : 'bg-black/30 border-white/10 text-white/45'
                              }`}
                            >
                              <div className="font-black flex items-center gap-1">
                                <span>{unlocked ? a.emoji : '🔒'}</span>
                                <span className="truncate">{a.title}</span>
                              </div>
                              <div className="text-[8.5px] opacity-80 leading-tight mt-0.5">{a.desc}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : upgradeTab === 'style' ? (
                    <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 font-mono text-[8.5px] font-black sticky top-0 bg-[#1B141D]/95 pb-1 z-10">
                        {([
                          { id: 'packs', label: 'PACKS' },
                          { id: 'cape', label: 'CAPE' },
                          { id: 'helmet', label: 'HELM' },
                          { id: 'outfit', label: 'FIT' },
                          { id: 'tower', label: 'TOWER' },
                          { id: 'background', label: 'BG' },
                          { id: 'trail', label: 'TRAIL' },
                          { id: 'bow', label: 'BOW' },
                        ] as const).map((s) => (
                          <button
                            key={s.id}
                            onClick={() => setStyleSlot(s.id)}
                            className={`py-1 rounded border cursor-pointer transition ${
                              styleSlot === s.id
                                ? 'bg-[#F472B6] text-[#2A0A1B] border-[#FBCFE8]'
                                : 'bg-black/35 text-white/70 border-white/15 hover:bg-white/10'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                      {styleSlot === 'packs'
                        ? COSMETIC_PACKS.map((pack) => {
                            const itemIds = Object.values(pack.items);
                            const allOwned = itemIds.every((id) => save.ownedCosmetics?.includes(id));
                            const allEquipped = (Object.keys(pack.items) as CosmeticSlot[]).every(
                              (slot) => save.equipped?.[slot] === pack.items[slot]
                            );
                            const indivCost = getPackIndividualCost(pack);
                            const savePct = Math.round((1 - pack.packCost / indivCost) * 100);
                            const canBuy = !allOwned && save.coins >= pack.packCost;
                            const capeItem = getCosmetic('cape', pack.items.cape);
                            const helmItem = getCosmetic('helmet', pack.items.helmet);
                            const outfitItem = getCosmetic('outfit', pack.items.outfit);
                            const towerItem = getCosmetic('tower', pack.items.tower);
                            return (
                              <button
                                key={pack.id}
                                onClick={() => buyOrEquipPack(pack.id)}
                                className="w-full rounded-xl p-2 border-2 transition cursor-pointer active:scale-[0.99] text-left"
                                style={{
                                  background: pack.contrastBg,
                                  borderColor: allEquipped ? '#FFFFFF' : pack.accent,
                                  opacity: !allOwned && !canBuy ? 0.85 : 1,
                                }}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="font-mono text-[11px] font-black text-white">
                                    {pack.emoji} {pack.name}
                                  </span>
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black"
                                    style={{ background: pack.accent, color: '#111827' }}
                                  >
                                    SAVE {savePct}%
                                  </span>
                                </div>
                                <p className="font-mono text-[9px] text-pink-200/90 mb-1.5">
                                  ✨ Includes: {pack.sceneLabel}
                                </p>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1">
                                    {[capeItem, helmItem, outfitItem, towerItem].map((it) => (
                                      <span
                                        key={it.id}
                                        title={it.name}
                                        className="w-5 h-5 rounded-md border border-white/60"
                                        style={{
                                          background: `linear-gradient(135deg, ${it.color} 50%, ${it.secondary} 50%)`,
                                        }}
                                      />
                                    ))}
                                    <span className="font-mono text-[9px] text-white/75 ml-1">4 pcs</span>
                                  </div>
                                  <span
                                    className={`px-2 py-1 rounded font-mono text-[10px] font-black flex items-center gap-1 ${
                                      allEquipped
                                        ? 'bg-white text-[#111827]'
                                        : allOwned
                                        ? 'bg-emerald-400 text-[#052E16]'
                                        : 'bg-[#F4ECE4] text-[#111827]'
                                    }`}
                                  >
                                    {allEquipped ? (
                                      'EQUIPPED'
                                    ) : allOwned ? (
                                      'EQUIP PACK'
                                    ) : (
                                      <>
                                        <span className="line-through text-rose-700/80 text-[9px]">{indivCost}</span>
                                        <Skull className="w-3 h-3" />
                                        {pack.packCost}
                                      </>
                                    )}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        : styleSlot === 'trail'
                        ? ARROW_TRAILS.map((tr) => {
                            const owned = save.ownedExtras?.includes(tr.id) || tr.cost === 0;
                            const equipped = save.selectedTrail === tr.id;
                            const canBuy = !owned && save.coins >= tr.cost;
                            return (
                              <button
                                key={tr.id}
                                onClick={() => {
                                  if (owned) {
                                    ArcherAudio.click();
                                    updateSave((prev) => ({ ...prev, selectedTrail: tr.id }));
                                  } else if (canBuy) {
                                    ArcherAudio.upgrade();
                                    updateSave((prev) => ({
                                      ...prev,
                                      coins: prev.coins - tr.cost,
                                      ownedExtras: [...(prev.ownedExtras || []), tr.id],
                                      selectedTrail: tr.id,
                                    }));
                                  } else {
                                    ArcherAudio.error();
                                  }
                                }}
                                className={`w-full flex items-center justify-between gap-2 rounded-lg p-1.5 pr-3 border transition cursor-pointer ${
                                  equipped ? 'border-[#22D3EE] bg-cyan-500/20' : 'border-white/15 bg-black/35'
                                }`}
                              >
                                <span className="flex items-center gap-2 font-mono text-[10px] font-bold">
                                  <span className="w-4 h-4 rounded-full border border-white/40" style={{ background: tr.color }} />
                                  {tr.name}
                                </span>
                                <span className="font-mono text-[9px] font-black text-[#FACC15]">
                                  {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `🪙 ${tr.cost}`}
                                </span>
                              </button>
                            );
                          })
                        : styleSlot === 'bow'
                        ? BOW_SKINS.map((bw) => {
                            const owned = save.ownedExtras?.includes(bw.id) || bw.cost === 0;
                            const equipped = save.selectedBow === bw.id;
                            const canBuy = !owned && save.coins >= bw.cost;
                            return (
                              <button
                                key={bw.id}
                                onClick={() => {
                                  if (owned) {
                                    ArcherAudio.click();
                                    updateSave((prev) => ({ ...prev, selectedBow: bw.id }));
                                  } else if (canBuy) {
                                    ArcherAudio.upgrade();
                                    updateSave((prev) => ({
                                      ...prev,
                                      coins: prev.coins - bw.cost,
                                      ownedExtras: [...(prev.ownedExtras || []), bw.id],
                                      selectedBow: bw.id,
                                    }));
                                  } else {
                                    ArcherAudio.error();
                                  }
                                }}
                                className={`w-full flex items-center justify-between gap-2 rounded-lg p-1.5 pr-3 border transition cursor-pointer ${
                                  equipped ? 'border-[#FACC15] bg-amber-500/20' : 'border-white/15 bg-black/35'
                                }`}
                              >
                                <span className="flex items-center gap-2 font-mono text-[10px] font-bold">
                                  <span className="w-4 h-4 rounded-full border border-white/40" style={{ background: bw.color }} />
                                  {bw.name}
                                </span>
                                <span className="font-mono text-[9px] font-black text-[#FACC15]">
                                  {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `🪙 ${bw.cost}`}
                                </span>
                              </button>
                            );
                          })
                        : COSMETICS[styleSlot].map((item) => {
                            const owned = save.ownedCosmetics?.includes(item.id) || item.cost === 0;
                            const equipped = save.equipped?.[styleSlot] === item.id;
                            const canBuy = !owned && save.coins >= item.cost;
                            return (
                              <button
                                key={item.id}
                                onClick={() => buyOrEquipCosmetic(styleSlot, item.id)}
                                className={`w-full flex items-center gap-2 rounded-lg p-1.5 pr-3 border transition cursor-pointer active:scale-[0.99] ${
                                  equipped
                                    ? 'bg-[#F472B6]/25 border-[#FFFFFF]'
                                    : canBuy || owned
                                    ? 'bg-white/10 border-white/25 hover:bg-white/15'
                                    : 'bg-black/30 border-white/10 opacity-75'
                                }`}
                              >
                                <span
                                  className="w-6 h-6 rounded-md border border-white/50 shrink-0"
                                  style={{
                                    background: `linear-gradient(135deg, ${item.color} 50%, ${item.secondary} 50%)`,
                                  }}
                                />
                                <span className="font-mono text-[11px] font-black tracking-wide text-left flex-1 text-white">
                                  {item.name}
                                </span>
                                <span
                                  className={`min-w-[66px] px-2 py-1 rounded font-mono text-[10px] font-black flex items-center justify-center gap-1 ${
                                    equipped
                                      ? 'bg-white text-[#111827]'
                                      : owned
                                      ? 'bg-emerald-400 text-[#052E16]'
                                      : 'bg-[#F4ECE4] text-[#111827]'
                                  }`}
                                >
                                  {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : (<><Skull className="w-3 h-3" />{item.cost}</>)}
                                </span>
                              </button>
                            );
                          })}
                    </div>
                  ) : (
                    CONFIG.upgrades.filter((u) => u.group === upgradeTab).map((u) => {
                      const lvl = save.levels[u.id] || 0;
                      const maxed = lvl >= u.maxLvl;
                      const cost = getUpgradeCost(u.id, lvl);
                      const canBuy = !maxed && save.coins >= cost;
                      return (
                        <button
                          key={u.id}
                          onClick={() => buyUpgrade(u.id)}
                          className={`w-full flex items-center gap-2 rounded-lg p-1.5 pr-3 border transition cursor-pointer active:scale-[0.99] ${
                            canBuy
                              ? 'bg-white/10 border-white/20 hover:bg-white/15'
                              : 'bg-black/25 border-white/10 opacity-75'
                          }`}
                        >
                          <span className="min-w-[66px] px-2 py-1 rounded bg-[#F4ECE4] text-[#1B171D] font-mono text-[11px] font-black flex items-center justify-center gap-1">
                            <Skull className="w-3 h-3" />
                            {maxed ? 'MAX' : cost}
                          </span>
                          <span className="font-mono text-[11px] font-black tracking-wide text-left flex-1" style={{ color: u.color }}>
                            {u.label}
                          </span>
                          <span className="font-mono text-[10px] text-white/55">
                            Lv.{lvl}/{u.maxLvl}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* RIGHT: Vertical Arrow / Spell Strip + Inline Spell Upgrades */}
                <div className="md:col-span-3 flex flex-col justify-center gap-1.5">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-white/60 text-center">
                    SPELLS &amp; UPGRADES
                  </p>
                  {spellStrip.map((sp) => {
                    const spId = sp.id as ActiveSpellId;
                    const active = selectedStartSpell === sp.id;
                    const meta = SPELL_UPGRADE_META[spId];
                    const lvl = save.spellLevels?.[spId] || 0;
                    const maxed = lvl >= meta.maxLvl;
                    const cost = getSpellUpgradeCost(spId, lvl);
                    const canBuy = !maxed && save.coins >= cost;
                    return (
                      <div key={sp.id} className="flex items-stretch gap-1">
                        <button
                          onClick={() => selectSpell(sp.id)}
                          className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-black flex items-center justify-between border transition cursor-pointer ${
                            active
                              ? 'bg-[#F4ECE4] text-[#1B171D] border-[#D6B98C]'
                              : 'bg-black/35 text-white border-white/15 hover:bg-white/10'
                          }`}
                          title={`Select starting spell (${meta.perk})`}
                        >
                          <span className="flex items-center gap-1.5 truncate" style={{ color: active ? '#1B171D' : sp.color }}>
                            {sp.icon}
                            {sp.label}
                          </span>
                          <span className="text-[9px] opacity-75 shrink-0 ml-1">Lv.{lvl}</span>
                        </button>
                        <button
                          onClick={() => buySpellUpgrade(spId)}
                          disabled={maxed}
                          title={`Upgrade ${sp.label}: ${meta.perk}`}
                          className={`px-2 py-1 rounded-lg font-mono text-[10px] font-black border flex items-center gap-0.5 shrink-0 transition cursor-pointer active:scale-95 ${
                            maxed
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35 cursor-default'
                              : canBuy
                              ? 'bg-[#FACC15] text-[#211713] border-[#FDE047] hover:brightness-110'
                              : 'bg-black/35 text-white/45 border-white/10'
                          }`}
                        >
                          {maxed ? 'MAX' : `▲${cost}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {screen === 'paused' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 text-[#F4ECE4]"
            >
              <h3 className="font-caveat text-5xl font-bold">Paused</h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePause}
                  className="px-6 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer bg-[#D6B98C] text-[#211713]"
                >
                  Resume
                </button>
                <button
                  onClick={returnHome}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer bg-white/10 border border-white/20 text-white"
                >
                  <Home className="w-3.5 h-3.5" /> Home &amp; Upgrades
                </button>
                <button
                  onClick={startNewGame}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer bg-rose-600/80 text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restart
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
