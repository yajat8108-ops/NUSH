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
import { drawPickups, drawHookChain } from '@/features/stickman/renderWorld';
import { drawMageFigure } from '@/features/stickman/renderFigure';
import { drawBackdrop } from '@/features/stickman/renderBackdrop';
import { drawPlatforms } from '@/features/stickman/renderPlatforms';
import { renderGameFrame } from '@/features/stickman/renderFrame';
import { buildWaveForSim } from '@/features/stickman/waveBuilder';
import { handleDuelPacket } from '@/features/stickman/onlineHandler';
import { createSimCombatHelpers } from '@/features/stickman/simCombat';
import { stepSimulationFrame } from '@/features/stickman/simStep';
import { createInitialSimState } from '@/features/stickman/simState';
import { createMatchInitializers } from '@/features/stickman/matchInit';
import { triggerArrowAbilityForSim } from '@/features/stickman/arrowAbility';
import { createShopHelpers } from '@/features/stickman/shopHelpers';
import { createCanvasBackdropCache } from '@/features/stickman/canvasBackdropCache';
import { StickmanPausedOverlay } from '@/components/arcade/stickman/StickmanPausedOverlay';
import { StickmanTopHud } from '@/components/arcade/stickman/StickmanTopHud';
import { StickmanHomeScreen } from '@/components/arcade/stickman/StickmanHomeScreen';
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
  const firePlayerArrowRef = useRef<((angle: number, power: number, spellOverride?: SpellId, freeStamina?: boolean) => void) | null>(null);
  const damageEnemyRef = useRef<((e: Enemy, rawDmg: number, isHead: boolean, spell: SpellId, ox: number, oy: number, angle: number, arrowVx?: number) => void) | null>(null);
  const dragMetaRef = useRef({ moved: false, startAt: 0 });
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

  const simRef = useRef(createInitialSimState());

  const spawnPickupInternal = useCallback((forcedKind?: PickupKind) => {
    const sim = simRef.current;
    // Ensure apple & maggi each appear at least 2Ãƒ¢ââ€š¬ââ‚¬Å“3 times per wave, plus bombs in between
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

    // Spawn inside frame (rises up gently, hovers 3Ãƒ¢ââ€š¬ââ‚¬Å“4 seconds, then floats back up & out!)
    // In 2P Online, only Host spawns and broadcasts so both screens stay in sync.
    if (sim.isPvp && sim.netRole !== 'host') return;
    const x = 340 + Math.random() * 520;
    const targetY = kind === 'bomb' ? 245 + Math.random() * 145 : 145 + Math.random() * 140;
    const holdDuration = 3.2 + Math.random() * 0.9; // 3.2s Ãƒ¢ââ€š¬ââ‚¬Å“ 4.1s on screen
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
    buildWaveForSim(w, { simRef, spawnPickupInternal });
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
        life: 0,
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
            life: 0,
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
    if (sim.screen !== 'playing' || sim.playerFalling || sim.cdDash > 0 || sim.playerStunTimer > 0 || sim.coopDowned) return;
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

  const { startPracticeMode, startNewGame, launchPvpMatch } = createMatchInitializers({
    simRef,
    saveRef,
    netRef,
    pvpStyleRef,
    selectedStartSpell,
    getStats,
    buildWave,
    setLastDeathSummary,
    setRematchReady,
    setScreen,
    setGameMode,
    setPvpStyle,
    setEqualStats,
    equalStatsRef,
    enterFullscreen,
  });

  const startOnlineDuel = useCallback((role: NetRole) => {
    setNetRole(role);
    netRef.current?.close();
    const session = new ArcherNetSession(
      (status, detail) => {
        setNetStatus(status);
        setNetDetail(detail || '');
        if (status === 'connected') {
          launchPvpMatch(role);
        } else if (status === 'idle' && simRef.current.isPvp) {
          const sim = simRef.current;
          const wasCoop = sim.isCoop;
          setLastDeathSummary({
            wave: sim.wave,
            kills: sim.kills,
            reason: detail || 'Partner disconnected',
            isPvp: true,
            won: !wasCoop,
          });
          setRematchReady(false);
          sim.isPvp = false;
          sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
        }
      },
      (pkt: DuelPacket) => {
        handleDuelPacket({
          pkt,
          role,
          simRef,
          netRef,
          saveRef,
          equalStatsRef,
          updateSave,
          setPvpStyle,
          setEqualStats,
          setPvpScore,
          setLastDeathSummary,
          setRematchReady,
          setScreen,
          unlockAchievement,
          launchPvpMatch,
        });
      }
    );
    netRef.current = session;
    setRematchReady(false);
    if (role === 'host') session.host(roomCode, pvpStyleRef.current, equalStatsRef.current);
    else session.join(roomCode, pvpStyleRef.current, equalStatsRef.current);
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
      if (sim.isCoop) {
        const msg = `Co-op ended on Wave ${sim.wave} (${sim.kills} kills) — Partner left the match`;
        netRef.current?.send({ type: 'coopOver', wave: sim.wave, kills: sim.kills, reason: msg });
      } else {
        const winner: NetRole = sim.netRole === 'host' ? 'guest' : 'host';
        netRef.current?.send({ type: 'ko', winner, reason: 'Opponent left the match' });
      }
      netRef.current?.close();
      setNetStatus('idle');
      setNetDetail('');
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
    if (sim.screen !== 'playing' || !sim.playerGrounded || sim.playerFalling || sim.coopDowned || sim.playerStunTimer > 0) return;
    if (sim.playerStamina < CONFIG.playerJumpStaminaCost) {
      ArcherAudio.error();
      return;
    }
    sim.playerStamina -= CONFIG.playerJumpStaminaCost;
    sim.playerVy = CONFIG.playerJumpVy;
    sim.playerGrounded = false;
    // Slight nudge back toward center of tower when jumping for recovery
    sim.playerVx += ((sim.isCoop ? CONFIG.worldW / 2 : CONFIG.playerX) - sim.playerX) * 1.1;
    ArcherAudio.jump();
  }, []);

  const triggerArrowAbility = useCallback(() => {
    triggerArrowAbilityForSim({
      sim: simRef.current,
      save: saveRef.current,
      netRef,
      equalStats: equalStatsRef.current,
      damageEnemy: damageEnemyRef.current ?? undefined,
    });
  }, []);

  const triggerRapidFire = useCallback(() => {
    const sim = simRef.current;
    if (sim.screen !== 'playing' || sim.cdRapid > 0 || sim.coopDowned || sim.playerStunTimer > 0) return;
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

  const { buyUpgrade, buyOrEquipCosmetic, buyOrEquipPack, getSpellLvl, buySpellUpgrade } = createShopHelpers({ saveRef, simRef, equalStatsRef, updateSave });
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || simRef.current.screen === 'home') return;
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

  // Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬ Main 60 FPS Delta-Time Simulation & Render Loop Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Pre-render static sky, aurora, moon, clouds, mountains, mist & vignette ONCE onto offscreen canvases
    const { bgCanvas, vigCanvas, stars } = createCanvasBackdropCache();
    let rafId = 0;
    let last = performance.now();

    const {
      spawnBurst,
      spawnText,
      spawnRagdoll,
      killEnemy,
      triggerDeath,
      damageEnemy,
      damagePlayer,
      explodeBomb,
      firePlayerArrow,
    } = createSimCombatHelpers({
      simRef,
      saveRef,
      netRef,
      equalStatsRef,
      updateSave,
      unlockAchievement,
      advanceChallenge,
      setLastDeathSummary,
      setRematchReady,
      setPvpScore,
      setScreen,
      getStats,
      getSpellLvl,
    });
    firePlayerArrowRef.current = firePlayerArrow;
    damageEnemyRef.current = damageEnemy;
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

      if (sim.screen === 'playing' || (sim.isPvp && sim.screen === 'paused')) {
        stepSimulationFrame({
          sim,
          dt,
          rawDt,
          saveRef,
          netRef,
          updateSave,
          buildWave,
          spawnPickupInternal,
          getStats,
          spawnBurst,
          spawnText,
          killEnemy,
          triggerDeath,
          damageEnemy,
          damagePlayer,
          explodeBomb,
          advanceChallenge,
          unlockAchievement,
          setHud,
          firePlayerArrow,
        });
      }
      // Render scene
      ctx.save();
      if (sim.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
        sim.shake *= 0.85;
      }
      renderGameFrame({ ctx, bgCanvas, vigCanvas, stars, sim, save: saveRef.current, getStats });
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
    if (sim.screen !== 'playing' || sim.coopDowned || sim.playerStunTimer > 0) return;
    // Double-tap on phone / touch triggers mid-air arrow ability!
    const now = performance.now();
    const hasActiveArrow = sim.arrows.some((a) => a.owner === 'player' && a.spell !== 'none' && !a.abilityUsed);
    if (hasActiveArrow && now - sim.lastCanvasTapTime < 340) {
      triggerArrowAbility();
      sim.lastCanvasTapTime = 0;
      sim.dragging = false;
      return;
    }
    sim.lastCanvasTapTime = now;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragMetaRef.current = { moved: false, startAt: now };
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
    if (len < 12) return;
    dragMetaRef.current.moved = true;
    const cl = Math.min(len, CONFIG.maxPullPx);
    sim.dragVec = { dx: (dx / len) * cl, dy: (dy / len) * cl };
    sim.targetAngle = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
  };

  const onPointerUp = () => {
    const sim = simRef.current;
    if (!sim.dragging) return;
    sim.dragging = false;
    // Only suppress quick tap-shots when a mid-air spell arrow is active (for double-tap skill)
    const hasActiveArrow = sim.arrows.some((a) => a.owner === 'player' && a.spell !== 'none' && !a.abilityUsed);
    if (hasActiveArrow && !dragMetaRef.current.moved && performance.now() - dragMetaRef.current.startAt < 160) return;
    const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
    const power = Math.max(0.22, len / CONFIG.maxPullPx);
    const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
    firePlayerArrowRef.current?.(ang, power);
  };

  const onPointerCancel = () => {
    simRef.current.dragging = false;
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
      <StickmanTopHud
        hud={hud}
        save={save}
        screen={screen}
        pvpScore={pvpScore}
        muted={muted}
        musicOn={musicOn}
        isFullscreen={isFullscreen}
        showEmotes={showEmotes}
        setShowEmotes={setShowEmotes}
        selectSpell={selectSpell}
        triggerArrowAbility={triggerArrowAbility}
        toggleMute={toggleMute}
        toggleMusic={toggleMusic}
        toggleFullscreen={toggleFullscreen}
        togglePause={togglePause}
        returnHome={returnHome}
        sendPvpEmote={sendPvpEmote}
        spellStrip={spellStrip}
        simRef={simRef}
        jumpPlayer={jumpPlayer}
        triggerDash={triggerDash}
        triggerRapidFire={triggerRapidFire}
      />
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
          onPointerCancel={onPointerCancel}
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
              Ãƒ¢ââ‚¬â€ââ€š¬
            </button>
            <button
              onPointerDown={(e) => { e.stopPropagation(); simRef.current.moveRight = true; }}
              onPointerUp={(e) => { e.stopPropagation(); simRef.current.moveRight = false; }}
              onPointerLeave={() => { simRef.current.moveRight = false; }}
              className="w-10 h-10 rounded-xl bg-black/55 border border-white/25 text-white font-mono text-sm font-black active:scale-95 active:bg-white/25 cursor-pointer"
              aria-label="Walk Right"
            >
              Ãƒ¢ââ‚¬â€œÃ‚¶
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
          {/* Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬ Ragdoll-Archers-Style HOME & UPGRADE SCREEN (shown on Start & Death) Ãƒ¢ââ‚¬ââ€š¬Ãƒ¢ââ‚¬ââ€š¬ */}
          {screen === 'home' && (
            <StickmanHomeScreen
              save={save}
              gameMode={gameMode}
              setGameMode={setGameMode}
              roomCode={roomCode}
              setRoomCode={setRoomCode}
              netStatus={netStatus}
              netDetail={netDetail}
              pvpStyle={pvpStyle}
              setPvpStyle={setPvpStyle}
              equalStats={equalStats}
              setEqualStats={setEqualStats}
              lastDeathSummary={lastDeathSummary}
              rematchReady={rematchReady}
              requestRematch={requestRematch}
              selectedStartSpell={selectedStartSpell}
              setSelectedStartSpell={setSelectedStartSpell}
              upgradeTab={upgradeTab}
              setUpgradeTab={setUpgradeTab}
              styleSlot={styleSlot}
              setStyleSlot={setStyleSlot}
              startNewGame={startNewGame}
              startPracticeMode={startPracticeMode}
              startOnlineDuel={startOnlineDuel}
              updateSave={updateSave}
              buyUpgrade={buyUpgrade}
              buySpellUpgrade={buySpellUpgrade}
              buyOrEquipCosmetic={buyOrEquipCosmetic}
              buyOrEquipPack={buyOrEquipPack}
              stats={stats}
              spellStrip={spellStrip}
              selectSpell={selectSpell}
            />
          )}

          {screen === 'paused' && (
            <StickmanPausedOverlay
              onResume={togglePause}
              onHome={returnHome}
              onRestart={() => {
                const sim = simRef.current;
                if (sim.isPvp) {
                  if (sim.isCoop) {
                    netRef.current?.send({
                      type: 'coopOver',
                      wave: sim.wave,
                      kills: sim.kills,
                      reason: `Co-op ended on Wave ${sim.wave} (${sim.kills} kills) — Partner restarted`,
                    });
                  } else {
                    const winner: NetRole = sim.netRole === 'host' ? 'guest' : 'host';
                    netRef.current?.send({ type: 'ko', winner, reason: 'Opponent left the match' });
                  }
                  netRef.current?.close();
                  setNetStatus('idle');
                  setNetDetail('');
                }
                startNewGame();
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
