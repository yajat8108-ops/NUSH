'use client';

import React from 'react';
import {
  Anchor,
  Crosshair,
  Fan,
  Flame,
  GitFork,
  Home,
  Maximize2,
  Minimize2,
  Music,
  Orbit,
  Pause,
  Play,
  Shield,
  Skull,
  Snowflake,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { WAVE_MODIFIERS, type SaveData, type ScreenState, type SpellId, type WaveModifier } from '@/lib/archerConfig';

export interface StickmanTopHudProps {
  hud: any;
  save: SaveData;
  screen: ScreenState;
  pvpScore: { me: number; peer: number };
  muted: boolean;
  musicOn: boolean;
  isFullscreen: boolean;
  showEmotes: boolean;
  setShowEmotes: React.Dispatch<React.SetStateAction<boolean>>;
  selectSpell: (spell: SpellId) => void;
  triggerArrowAbility: () => void;
  toggleMute: () => void;
  toggleMusic: () => void;
  toggleFullscreen: () => void;
  togglePause: () => void;
  returnHome: () => void;
  sendPvpEmote: (emoji: string) => void;
  spellStrip: { id: SpellId; label: string; color: string; cost?: number; cd: number; icon: React.ReactNode }[];
  simRef: React.MutableRefObject<any>;
  jumpPlayer: () => void;
  triggerDash: (dir: number) => void;
  triggerRapidFire: () => void;
}

export function StickmanTopHud(props: StickmanTopHudProps) {
  const {
    hud,
    save,
    screen,
    pvpScore,
    muted,
    musicOn,
    isFullscreen,
    showEmotes,
    setShowEmotes,
    selectSpell,
    triggerArrowAbility,
    toggleMute,
    toggleMusic,
    toggleFullscreen,
    togglePause,
    returnHome,
    sendPvpEmote,
    spellStrip,
    simRef,
    jumpPlayer,
    triggerDash,
    triggerRapidFire,
  } = props;
  return (
    <>
      {/* Top Gameplay HUD (compact while playing) */}
      {screen !== 'home' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-rose-600/90 text-white">
              ÃƒÂ¢Ã‚ÂÃ‚Â¤ÃƒÂ¯Ã‚Â¸Ã‚Â {hud.hp}/{hud.maxHp}
            </span>
            <span className="px-3 py-1 rounded-full bg-sky-600/90 text-white">
              ÃƒÂ¢Ã…Â¡Ã‚Â¡ {hud.stamina}/{hud.maxStamina}
            </span>
            <span className="px-2.5 py-1 rounded-full" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>
              {simRef.current.isPvp
                ? `ÃƒÂ¢Ã…Â¡Ã¢â‚¬ÂÃƒÂ¯Ã‚Â¸Ã‚Â DUEL ${pvpScore.me}-${pvpScore.peer}`
                : hud.isPractice
                  ? 'ÃƒÂ°Ã…Â¸Ã…Â½Ã‚Â¯ PRACTICE'
                  : `W${hud.wave} Ãƒâ€šÃ‚Â· ${hud.enemiesLeft} left`}
            </span>
            {hud.shieldReady && (
              <span className="px-2 py-1 rounded-full bg-sky-500/25 border border-sky-400/60 text-sky-200">ÃƒÂ°Ã…Â¸Ã¢â‚¬ÂºÃ‚Â¡ÃƒÂ¯Ã‚Â¸Ã‚Â</span>
            )}
            {hud.berserkTimer > 0 && (
              <span className="px-2 py-1 rounded-full bg-amber-500/25 border border-amber-400/60 text-amber-200">
                2ÃƒÆ’Ã¢â‚¬â€ {hud.berserkTimer.toFixed(0)}s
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
                style={{ borderColor: WAVE_MODIFIERS[hud.waveModifier as WaveModifier].color, color: WAVE_MODIFIERS[hud.waveModifier as WaveModifier].color, background: 'rgba(0,0,0,0.35)' }}
              >
                {WAVE_MODIFIERS[hud.waveModifier as WaveModifier].label}
              </span>
            )}
            {hud.isCoop && (
              <span
                className="px-2.5 py-1 rounded-full border text-[10px] font-bold"
                style={{
                  borderColor: hud.coopDowned ? '#FB7185' : hud.coopRevives > 0 ? '#4ADE80' : '#F59E0B',
                  color: hud.coopDowned ? '#FFE4E6' : hud.coopRevives > 0 ? '#DCFCE7' : '#FEF3C7',
                  background: hud.coopDowned ? 'rgba(136,19,55,0.65)' : 'rgba(15,23,42,0.55)',
                }}
              >
                {hud.coopDowned
                  ? `DOWNED · Boss ${(hud.coopBosses ?? 0) % 2}/2`
                  : `Revives ${hud.coopRevives ?? 0} · Boss ${(hud.coopBosses ?? 0) % 2}/2`}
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
                  ÃƒÂ°Ã…Â¸Ã‹Å“Ã…Â 
                </button>
                {showEmotes && (
                  <div className="absolute right-0 top-9 z-40 flex items-center gap-1 p-1.5 rounded-xl bg-slate-900/95 border border-rose-400/50 shadow-xl">
                    {['ÃƒÂ°Ã…Â¸Ã‹Å“Ã¢â‚¬Å¡', 'ÃƒÂ°Ã…Â¸Ã¢â‚¬ÂÃ‚Â¥', 'ÃƒÂ¢Ã‚ÂÃ‚Â¤ÃƒÂ¯Ã‚Â¸Ã‚Â', 'Nice!', 'Oops!'].map((em) => (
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
            <span>ÃƒÂ°Ã…Â¸Ã¢â‚¬ËœÃ¢â‚¬Ëœ WAVE {hud.wave} Ãƒâ€šÃ‚Â· {hud.bossName || 'BOSS'}</span>
            <span>{hud.bossHp} / {hud.bossMaxHp}</span>
          </div>
          <div className="h-2.5 rounded-full bg-black/40 overflow-hidden">
            <div className="h-full bg-rose-500 transition-[width] duration-100" style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }} />
          </div>
        </div>
      )}

    </>
  );
}
