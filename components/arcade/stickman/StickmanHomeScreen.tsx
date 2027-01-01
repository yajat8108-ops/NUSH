'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Anchor,
  Award,
  Crosshair,
  Fan,
  Flame,
  GitFork,
  Orbit,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Snowflake,
  Target,
  Trophy,
  User,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { ArcherAudio } from '@/lib/archerAudio';
import type { NetRole, NetStatus } from '@/features/stickman/network';
import {
  ACHIEVEMENTS,
  ARROW_TRAILS,
  BOW_SKINS,
  CONFIG,
  COSMETICS,
  COSMETIC_PACKS,
  SPELL_UPGRADE_META,
  getCosmetic,
  getPackIndividualCost,
  getSpellUpgradeCost,
  getUpgradeCost,
  type ActiveSpellId,
  type CosmeticSlot,
  type SaveData,
  type SpellId,
  type UpgradeId,
} from '@/lib/archerConfig';

export interface StickmanHomeScreenProps {
  save: SaveData;
  gameMode: 'ai' | 'pvp';
  setGameMode: React.Dispatch<React.SetStateAction<'ai' | 'pvp'>>;
  roomCode: string;
  setRoomCode: React.Dispatch<React.SetStateAction<string>>;
  netStatus: NetStatus;
  netDetail: string;
  pvpStyle: 'duel' | 'coop';
  setPvpStyle: React.Dispatch<React.SetStateAction<'duel' | 'coop'>>;
  equalStats: boolean;
  setEqualStats: React.Dispatch<React.SetStateAction<boolean>>;
  lastDeathSummary: any;
  rematchReady: boolean;
  requestRematch: () => void;
  selectedStartSpell: SpellId;
  setSelectedStartSpell: React.Dispatch<React.SetStateAction<SpellId>>;
  upgradeTab: 'core' | 'mastery' | 'style' | 'trophies';
  setUpgradeTab: React.Dispatch<React.SetStateAction<'core' | 'mastery' | 'style' | 'trophies'>>;
  styleSlot: 'packs' | CosmeticSlot | 'trail' | 'bow';
  setStyleSlot: React.Dispatch<React.SetStateAction<'packs' | CosmeticSlot | 'trail' | 'bow'>>;
  startNewGame: () => void;
  startPracticeMode: () => void;
  startOnlineDuel: (role: NetRole) => void;
  updateSave: (updater: (prev: SaveData) => SaveData) => void;
  buyUpgrade: (id: UpgradeId) => void;
  buySpellUpgrade: (spell: ActiveSpellId) => void;
  buyOrEquipCosmetic: (slot: CosmeticSlot, id: string) => void;
  buyOrEquipPack: (packId: string) => void;
  stats: any;
  spellStrip: { id: SpellId; label: string; color: string; cost?: number; icon: React.ReactNode }[];
  selectSpell: (spell: SpellId) => void;
}

export function StickmanHomeScreen(props: StickmanHomeScreenProps) {
  const {
    save,
    gameMode,
    setGameMode,
    roomCode,
    setRoomCode,
    netStatus,
    netDetail,
    pvpStyle,
    setPvpStyle,
    equalStats,
    setEqualStats,
    lastDeathSummary,
    rematchReady,
    requestRematch,
    selectedStartSpell,
    setSelectedStartSpell,
    upgradeTab,
    setUpgradeTab,
    styleSlot,
    setStyleSlot,
    startNewGame,
    startPracticeMode,
    startOnlineDuel,
    updateSave,
    buyUpgrade,
    buySpellUpgrade,
    buyOrEquipCosmetic,
    buyOrEquipPack,
    stats,
    spellStrip,
    selectSpell,
  } = props;
  return (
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
                    <Trophy className="w-3 h-3 text-[#FACC15]" /> W{save.bestWave} Ãƒâ€šÃ‚Â· {save.bestKills}K
                  </span>
                  {(save.pvpWins > 0 || save.pvpLosses > 0) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/35 text-[10px] text-rose-200">
                      2P {save.pvpWins}WÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“{save.pvpLosses}L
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
                        {lastDeathSummary ? 'PLAY AGAIN' : '1 PLAYER Ãƒâ€šÃ‚Â· PLAY'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Online 2-Player Room Panel (explicit inline colors ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â crisp in both Light & Dark themes!) */}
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
                    {lastDeathSummary.won ? 'ÃƒÂ°Ã…Â¸Ã‚ÂÃ¢â‚¬Â ' : 'ÃƒÂ°Ã…Â¸Ã¢â‚¬â„¢Ã¢â€šÂ¬'} {lastDeathSummary.reason}
                    {!lastDeathSummary.isPvp && ` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Wave ${lastDeathSummary.wave}, ${lastDeathSummary.kills} Kills`}
                    {!lastDeathSummary.isPvp && (lastDeathSummary.shots ?? 0) > 0 && (
                      <span className="ml-2 text-white/75">
                        Ãƒâ€šÃ‚Â· {Math.round(((lastDeathSummary.hits ?? 0) / Math.max(1, lastDeathSummary.shots ?? 1)) * 100)}% ACC
                        Ãƒâ€šÃ‚Â· {lastDeathSummary.headshots ?? 0} HS
                        Ãƒâ€šÃ‚Â· {lastDeathSummary.deflects ?? 0} PARRY
                        Ãƒâ€šÃ‚Â· MAX {lastDeathSummary.bestCombo ?? 0}ÃƒÆ’Ã¢â‚¬â€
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
                    <div className="text-3xl leading-none mb-1">ÃƒÂ°Ã…Â¸Ã‚Â§Ã¢â€žÂ¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â€žÂ¢Ã¢â‚¬Å¡ÃƒÂ¯Ã‚Â¸Ã‚ÂÃƒÂ°Ã…Â¸Ã‚ÂÃ‚Â¹</div>
                    <p className="font-mono text-[10px] text-[#D6B98C]">HOLD &amp; RELEASE TO AIM</p>
                    <p className="font-mono text-[9px] text-white/55">A/D walk Ãƒâ€šÃ‚Â· Shift dash Ãƒâ€šÃ‚Â· S / 2ÃƒÆ’Ã¢â‚¬â€tap arrow skill!</p>
                    <p className="font-mono text-[9px] text-white/55">Pickups: ÃƒÂ°Ã…Â¸Ã‚ÂÃ…Â½ ÃƒÂ°Ã…Â¸Ã‚ÂÃ…â€œ ÃƒÂ°Ã…Â¸Ã¢â‚¬â„¢Ã‚Â£ ÃƒÂ°Ã…Â¸Ã¢â‚¬ÂºÃ‚Â¡ÃƒÂ¯Ã‚Â¸Ã‚Â ÃƒÂ¢Ã…Â¡Ã‚Â¡ ÃƒÂ°Ã…Â¸Ã‚ÂÃ‚Â¹</p>
                  </div>

                  <div className="w-full max-w-[190px] space-y-1.5 font-mono text-[10px] font-bold">
                    <div className="w-full h-5 rounded bg-rose-600/85 flex items-center justify-center text-white">
                      HP {stats.maxHp}
                    </div>
                    <div className="w-full h-5 rounded bg-sky-600/85 flex items-center justify-center text-white">
                      STAMINA {stats.maxStamina}
                    </div>
                    <div className="flex items-center justify-center gap-2 text-white/80 pt-0.5">
                      <Shield className="w-3.5 h-3.5 text-[#D6B98C]" /> ARMOR {stats.armor} Ãƒâ€šÃ‚Â· DMG {stats.dmg}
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
                            <span>{ch.claimed ? 'ÃƒÂ¢Ã…â€œÃ¢â‚¬Â¦' : 'ÃƒÂ°Ã…Â¸Ã…Â½Ã‚Â¯'} {ch.label}</span>
                            <span className="font-black text-[#FACC15]">
                              {ch.claimed ? 'DONE' : `${ch.progress}/${ch.target} Ãƒâ€šÃ‚Â· +${ch.reward}g`}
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
                                <span>{unlocked ? a.emoji : 'ÃƒÂ°Ã…Â¸Ã¢â‚¬ÂÃ¢â‚¬â„¢'}</span>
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
                                  ÃƒÂ¢Ã…â€œÃ‚Â¨ Includes: {pack.sceneLabel}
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
                                  {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `ÃƒÂ°Ã…Â¸Ã‚ÂªÃ¢â€žÂ¢ ${tr.cost}`}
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
                                  {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `ÃƒÂ°Ã…Â¸Ã‚ÂªÃ¢â€žÂ¢ ${bw.cost}`}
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
                          {maxed ? 'MAX' : `ÃƒÂ¢Ã¢â‚¬â€œÃ‚Â²${cost}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
  );
}