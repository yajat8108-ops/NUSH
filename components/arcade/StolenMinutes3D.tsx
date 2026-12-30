'use client';

// React shell: HUD, menus and touch controls. All 3D lives in ./sm3d.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { Game, Hud } from './sm3d/engine';
import { CHAPTERS, loadSave, OUTFIT_LABELS, OutfitSet, persistSave, Phase, SaveData } from './sm3d/types';

const EMPTY: Hud = { score: 0, hearts: 3, progress: 0, combo: 0, time: 0, status: '', statusTone: 'good', gauge: null, gaugeLabel: '', cooldowns: {} };
const chip = 'rounded-full bg-black/55 border border-white/15 backdrop-blur-md';
const btn = `${chip} px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 active:scale-95 transition`;

function Action({ label, sub, cd = 0, color, onDown, onUp }: { label: string; sub: string; cd?: number; color: string; onDown: () => void; onUp?: () => void }) {
  return (
    <button
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); onDown(); }}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onContextMenu={(e) => e.preventDefault()}
      className="relative overflow-hidden rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3 text-left font-bold text-[#1a1222] shadow-lg active:scale-95 transition-transform touch-none"
      style={{ background: color }}
    >
      <span className="block text-xs sm:text-sm leading-tight">{label}</span>
      <span className="block text-[10px] font-mono opacity-60">{sub}</span>
      <span className="absolute inset-x-0 bottom-0 bg-black/45" style={{ height: `${Math.min(1, Math.max(0, cd)) * 100}%` }} />
    </button>
  );
}

function Stick({ game }: { game: React.MutableRefObject<Game | null> }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef(false);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active.current || !game.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2.4);
    let y = (e.clientY - r.top - r.height / 2) / (r.height / 2.4);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    game.current.stick = { x, y };
    setKnob({ x, y });
  };
  const end = () => { active.current = false; if (game.current) game.current.stick = { x: 0, y: 0 }; setKnob({ x: 0, y: 0 }); };
  return (
    <div
      onPointerDown={(e) => { active.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      className={`${chip} relative h-24 w-24 sm:h-28 sm:w-28 touch-none`}
      aria-label="Movement joystick"
    >
      <div className="absolute left-1/2 top-1/2 h-10 w-10 rounded-full bg-white/80 shadow-lg" style={{ transform: `translate(calc(-50% + ${knob.x * 32}px), calc(-50% + ${knob.y * 32}px))` }} />
    </div>
  );
}

export default function StolenMinutes3D({ onClose }: { onClose?: () => void } = {}) {
  const root = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const [phase, setPhase] = useState<Phase>('title');
  const [idx, setIdx] = useState(4);
  const [hud, setHud] = useState<Hud>(EMPTY);
  const [save, setSave] = useState<SaveData>({ bestScore: 0, stickers: [] });
  const [final, setFinal] = useState(0);
  const [muted, setMuted] = useState(false);
  const [outfit, setOutfit] = useState<OutfitSet>('auto');
  const [low, setLow] = useState(false);
  const [full, setFull] = useState(false);
  const [help, setHelp] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setSave(loadSave());
    if (!mount.current) return;
    try {
      game.current = new Game(mount.current, {
        hud: (h) => { setHud(h); setLow(game.current?.quality === 'low'); },
        phase: (p, c) => { setPhase(p); setIdx(c); },
        finished: (c, score, cleared) => {
          setFinal(score);
          setSave((prev) => {
            const id = CHAPTERS[c].id;
            const next = {
              bestScore: Math.max(prev.bestScore, score),
              stickers: cleared && !prev.stickers.includes(id) ? [...prev.stickers, id] : prev.stickers,
            };
            persistSave(next);
            return next;
          });
        },
      });
    } catch (e) {
      console.error(e);
      setError(true);
    }
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => { document.removeEventListener('fullscreenchange', onFs); game.current?.dispose(); game.current = null; };
  }, []);

  // show the how-to card at the start of each chapter
  useEffect(() => {
    if (phase !== 'playing') return;
    setHelp(true);
    const t = setTimeout(() => setHelp(false), 6500);
    return () => clearTimeout(t);
  }, [idx, phase === 'title']); // eslint-disable-line react-hooks/exhaustive-deps

  const start = useCallback((i: number, single: boolean) => { setHud(EMPTY); game.current?.start(i, single); }, []);
  const cycleOutfit = () => {
    const order: OutfitSet[] = ['auto', 'samvitya', 'traditional', 'squid'];
    const next = order[(order.indexOf(outfit) + 1) % order.length];
    setOutfit(next); game.current?.setOutfit(next); game.current?.audio.tick();
  };
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else root.current?.requestFullscreen?.().catch(() => {});
  };
  const act = (n: 'primary' | 'secondary' | 'distract') => () => game.current?.action(n);

  const ch = CHAPTERS[idx] ?? CHAPTERS[4];
  const live = phase === 'playing' || phase === 'paused';
  const tone = { good: '#b9f5c6', warn: '#ffe08a', bad: '#ff9aa8' }[hud.statusTone];
  const panel = 'absolute inset-0 flex flex-col items-center justify-center overflow-y-auto p-5 text-center';

  return (
    <MotionConfig reducedMotion="user">
    <div
      ref={root}
      data-preserve-dark="true"
      className={`relative w-full overflow-hidden select-none text-white ${full ? 'h-screen' : 'rounded-3xl border border-white/15 shadow-2xl aspect-[3/4] sm:aspect-video'}`}
      style={{ touchAction: 'none', backgroundColor: '#130d1e', color: '#ffffff' }}
    >
      <div ref={mount} className="absolute inset-0" />

      {error && <div className={`${panel} bg-[#130d1e]`}>This device could not start WebGL. Try a current Chrome, Edge or Safari with hardware acceleration on.</div>}

      {/* clean single-row top bar (sound, quality & fullscreen live inside Pause on gameplay) */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-2 sm:p-3 pointer-events-none z-20">
        {live ? (
          <div className={`${chip} !rounded-2xl px-3 py-1.5 min-w-0 flex-1 max-w-[210px] sm:max-w-xs`}>
            <p className="text-[11px] sm:text-xs font-bold truncate">{ch.emoji} {ch.num}/5 · {ch.title}</p>
            <p className="hidden sm:block text-[10px] text-white/60 truncate">{ch.objective}</p>
            <div className="mt-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full rounded-full transition-[width] duration-150" style={{ width: `${hud.progress}%`, background: ch.accent }} />
            </div>
          </div>
        ) : (
          onClose ? <button className={`${btn} pointer-events-auto shrink-0`} onClick={onClose} aria-label="Exit game">← Exit</button> : <span />
        )}
        <div className="flex items-center flex-nowrap shrink-0 gap-1.5 pointer-events-auto">
          {live && <motion.span key={`h${hud.hearts}`} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className={`${chip} px-2 py-1 text-[11px] whitespace-nowrap`}>{'❤️'.repeat(Math.max(0, hud.hearts))}{'🤍'.repeat(Math.max(0, 3 - hud.hearts))}</motion.span>}
          {live && <motion.span key={`c${hud.combo}`} initial={{ scale: hud.combo ? 1.25 : 1 }} animate={{ scale: 1 }} className={`${chip} px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#ffe17d] whitespace-nowrap`}>{hud.score}{hud.combo > 1 ? ` · ${hud.combo}🔥` : ''}</motion.span>}
          {!live && <button className={btn} onClick={cycleOutfit} title="Change outfit">{OUTFIT_LABELS[outfit]}</button>}
          {!live && <button className={btn} onClick={toggleFull} aria-label="Fullscreen">{full ? '🗗' : '⛶'}</button>}
          {phase === 'playing' && <button className={btn} onClick={() => game.current?.pause(true)} aria-label="Pause">⏸</button>}
        </div>
      </div>

      {live && (
        <>
          <div className="absolute left-1/2 top-[76px] sm:top-[84px] -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none w-[92%]">
            {hud.status && <div className={`${chip} px-4 py-1.5 text-xs font-bold text-center`} style={{ color: tone }}>{hud.status}</div>}
            {hud.gauge !== null && (idx === 2 || hud.gauge > 0.02) && (
              <div className="w-48">
                <p className="text-[10px] font-mono text-center text-white/70">{hud.gaugeLabel}</p>
                <div className="relative h-2.5 rounded-full bg-black/60 border border-white/20 overflow-hidden">
                  {idx === 2 && <span className="absolute inset-y-0 bg-emerald-400/45" style={{ left: '72%', width: '23%' }} />}
                  <span className="absolute inset-y-0 left-0" style={{ width: `${hud.gauge * 100}%`, background: idx === 1 ? '#ff4d6d' : '#ff85c0' }} />
                </div>
              </div>
            )}
          </div>

          {help && phase === 'playing' && (
            <button onClick={() => setHelp(false)} className={`${chip} !rounded-2xl absolute left-1/2 -translate-x-1/2 bottom-32 sm:bottom-24 w-[88%] max-w-md px-4 py-3 text-left z-10`}>
              <p className="text-xs font-extrabold mb-1" style={{ color: ch.accent }}>How to play · tap to close</p>
              {ch.how.map((h) => <p key={h} className="text-[11px] sm:text-xs text-white/85 leading-snug">• {h}</p>)}
            </button>
          )}

          <div className="absolute inset-x-0 bottom-0 p-2 sm:p-4 flex items-end justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto">
              {idx === 1 && <Stick game={game} />}
              {idx === 0 && <Action color="#f5b041" label="👀 Hold to stare" sub="Space" onDown={() => { if (game.current) game.current.holding = true; }} onUp={() => game.current?.release()} />}
            </div>
            <div className="flex gap-2 pointer-events-auto">
              {idx === 0 && <>
                <Action color="#ff8fab" label="💌 Note" sub="E" cd={hud.cooldowns.secondary} onDown={act('secondary')} />
                <Action color="#d9c4ff" label="📕 Drop book" sub="Q" cd={hud.cooldowns.distract} onDown={act('distract')} />
              </>}
              {idx === 1 && <>
                <Action color="#d9c4ff" label="🪨 Pebble" sub="Q / tap" cd={hud.cooldowns.distract} onDown={act('distract')} />
                <Action color="#ff8fab" label="⚡ Dash" sub="Space" cd={hud.cooldowns.primary} onDown={act('primary')} />
              </>}
              {idx === 2 && <Action color="#ff8fab" label="💋 Heartbeat" sub="Space / tap" onDown={() => game.current?.action('primary')} onUp={() => game.current?.release()} />}
              {idx >= 3 && <Action color="#8fe8d0" label="⚡ Dash" sub="Space" cd={hud.cooldowns.primary} onDown={act('primary')} />}
            </div>
          </div>
        </>
      )}

      <AnimatePresence>
        {phase === 'title' && !error && (
          <motion.div
            key="t"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 flex flex-col items-center justify-between px-4 pt-12 sm:pt-14 pb-3 sm:pb-4 text-center pointer-events-none"
            style={{ background: 'linear-gradient(180deg, rgba(19,9,32,0.48) 0%, rgba(19,9,32,0) 42%, rgba(13,7,24,0.72) 100%)' }}
          >
            <div className="mt-1 sm:mt-2">
              <h2 className="text-4xl sm:text-6xl font-black tracking-tight drop-shadow-[0_4px_22px_rgba(0,0,0,0.55)]" style={{ color: '#ffffff' }}>
                Stolen Minutes
              </h2>
              <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.34em] mt-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]" style={{ color: 'rgba(255,255,255,0.86)' }}>
                Our 2026 · five stolen moments
              </p>
            </div>

            <div className="pointer-events-auto flex flex-col items-center w-full">
              <button
                onClick={() => start(0, false)}
                className="px-9 sm:px-11 py-3 sm:py-3.5 rounded-full font-bold text-sm sm:text-[15px] shadow-[0_8px_28px_rgba(255,92,138,0.45)] hover:brightness-110 hover:scale-[1.03] active:scale-[0.97] transition-[transform,filter] duration-150"
                style={{ background: 'linear-gradient(90deg, #ff5c8a 0%, #e460cb 52%, #a96bff 100%)', color: '#ffffff' }}
              >
                ▶ Play our story
              </button>
              <div className="mt-3 flex flex-wrap sm:flex-nowrap justify-center gap-1.5 sm:gap-2 max-w-full">
                {CHAPTERS.map((c, i) => (
                  <button
                    key={c.id}
                    onClick={() => start(i, true)}
                    className="px-3 sm:px-3.5 py-1.5 rounded-full border border-white/15 text-[11px] font-semibold whitespace-nowrap backdrop-blur-sm hover:brightness-125 active:scale-[0.97] transition-[transform,filter] duration-150"
                    style={{ backgroundColor: 'rgba(18,11,31,0.78)', color: 'rgba(255,255,255,0.95)' }}
                  >
                    {c.emoji} {c.title}{save.stickers.includes(c.id) ? ' ★' : ''}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {phase === 'paused' && (
          <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`${panel} bg-[#10091d]/82 backdrop-blur-sm z-10`}>
            <h3 className="text-2xl font-bold mb-2">Paused</h3>
            <div className="max-w-xs space-y-1 mb-4">
              {ch.how.map((h) => <p key={h} className="text-xs text-white/75">{h}</p>)}
            </div>
            <div className="flex flex-wrap justify-center gap-2 mb-4">
              <button className={btn} onClick={cycleOutfit}>{OUTFIT_LABELS[outfit]}</button>
              <button className={btn} onClick={() => { const m = !muted; setMuted(m); game.current?.audio.setMuted(m); }}>{muted ? '🔇 Sound Off' : '🔊 Sound On'}</button>
              <button className={btn} onClick={() => { const q = low ? 'high' : 'low'; setLow(!low); game.current?.setQuality(q); }}>{low ? 'Quality: SD' : 'Quality: HD'}</button>
              <button className={btn} onClick={toggleFull}>{full ? '🗗 Exit Full' : '⛶ Fullscreen'}</button>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="px-5 py-2 rounded-full bg-white text-[#1b1228] font-bold text-xs active:scale-95 transition" onClick={() => game.current?.pause(false)}>▶ Resume</button>
              <button className={btn} onClick={() => game.current?.retry()}>↻ Restart</button>
              <button className={btn} onClick={() => game.current?.menu()}>Menu</button>
              {onClose && <button className={btn} onClick={onClose}>← Exit</button>}
            </div>
          </motion.div>
        )}

        {phase === 'chapter_clear' && (
          <motion.div key="c" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`${panel} !justify-center bg-[#10091d]/78 backdrop-blur-sm z-10`}>
            <motion.div initial={{ scale: 0.9, rotate: -4 }} animate={{ scale: 1, rotate: -1.5 }} transition={{ type: 'spring', bounce: 0.4 }} className="rounded-2xl bg-[#fff8ec] text-[#2a1830] p-3.5 sm:p-4 max-w-xs w-full shadow-2xl border border-[#e7cfa8] mb-4">
              {ch.photo ? (
                <img src={ch.photo} alt={ch.title} className="w-full h-36 object-cover rounded-xl mb-2.5" />
              ) : (
                <div className="w-full h-24 rounded-xl bg-gradient-to-br from-[#ffe5ec] to-[#fff1cf] flex items-center justify-center text-5xl mb-2.5">{ch.emoji}</div>
              )}
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#c0426a]">Sticker: {ch.sticker}</p>
              <h3 className="text-lg font-black leading-tight mt-0.5">{ch.title}</h3>
              <p className="text-xs text-[#593a48] mt-1.5 leading-relaxed italic">“{ch.storyBeat}”</p>
              <p className="text-[10px] font-mono text-[#8a6573] mt-2">{ch.date} · {final} pts</p>
            </motion.div>
            <div className="flex gap-2">
              <button className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#ff5c8a] to-[#b56cff] text-white font-bold text-sm active:scale-95 transition" onClick={() => { setHud(EMPTY); game.current?.next(); }}>
                {game.current?.single || idx >= 4 ? 'Open final letter 💌' : `Next: ${CHAPTERS[idx + 1].title} →`}
              </button>
              <button className={btn} onClick={() => game.current?.menu()}>Menu</button>
            </div>
          </motion.div>
        )}

        {phase === 'gameover' && (
          <motion.div key="g" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`${panel} bg-[#10091d]/80 backdrop-blur-sm z-10`}>
            <div className="text-4xl mb-2">🥺</div>
            <h3 className="text-2xl font-bold mb-1">Caught!</h3>
            <p className="text-sm text-white/75 mb-4">Fine: 100 forehead kisses before retrying.</p>
            <div className="flex gap-2">
              <button className="px-6 py-2.5 rounded-full bg-[#ff5c8a] font-bold text-sm active:scale-95 transition" onClick={() => game.current?.retry()}>Retry room</button>
              <button className={btn} onClick={() => game.current?.menu()}>Menu</button>
            </div>
          </motion.div>
        )}

        {phase === 'victory' && (
          <motion.div key="v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`${panel} bg-[#10091d]/76 backdrop-blur-sm z-10`}>
            <motion.div initial={{ rotate: -6, y: 40, opacity: 0 }} animate={{ rotate: -1, y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.35 }} className="relative rounded-2xl bg-[#fff8ec] text-[#2a1830] p-5 sm:p-6 max-w-sm w-full shadow-2xl border-2 border-[#e6cca2] text-left">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#c0426a]">Final Letter · 2026</p>
                <span className="text-lg">💌</span>
              </div>
              <p className="text-sm font-bold text-[#3b1d2e] mb-2">Dear Nush,</p>
              <p className="text-xs leading-relaxed text-[#4f3040] space-y-2">
                Thank you for turning ordinary campus nights into the best memories of my life — from 0% studying in Central Library and running from 8 PM guards, to our quiet moment past AB-2, 2:00 AM cheese Maggi in Indore, and dancing under the Samvitya fairy lights.
              </p>
              <p className="text-xs leading-relaxed text-[#4f3040] mt-2">
                Every little world and game I build is just another way of saying: I still pick you, every single day.
              </p>
              <p className="text-xs font-bold text-[#c0426a] mt-3">— Always yours, Yajat ❤️</p>
              <div className="mt-3 pt-2.5 border-t border-[#e7d3b4] flex items-center justify-between text-[11px] font-mono text-[#7c5868]">
                <span>{CHAPTERS.map((c) => (save.stickers.includes(c.id) ? c.emoji : '▫️')).join('')}</span>
                <span>{final} pts</span>
              </div>
            </motion.div>
            <div className="flex flex-wrap justify-center gap-2 mt-5">
              <button className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#ff5c8a] to-[#b56cff] font-bold text-sm active:scale-95 transition" onClick={() => start(0, false)}>Play again ↻</button>
              <button className={btn} onClick={() => game.current?.menu()}>Menu</button>
              {onClose && <button className={btn} onClick={onClose}>← Back</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {live && (
        <motion.div key={idx} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1.1, duration: 0.7 }} className="absolute inset-0 z-30 pointer-events-none flex flex-col items-center justify-center bg-[#10091d]/90">
          <motion.div initial={{ scale: 0.3, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.55 }} className="text-6xl">{ch.emoji}</motion.div>
          <motion.h3 initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="text-3xl sm:text-5xl font-black mt-3" style={{ color: ch.accent }}>{ch.title}</motion.h3>
          <p className="text-sm text-white/70 mt-1">{ch.date}</p>
        </motion.div>
      )}

      {phase === 'victory' && Array.from({ length: 36 }, (_, i) => (
        <motion.span key={i} aria-hidden className="absolute top-0 z-20 pointer-events-none" style={{ left: `${(i * 37) % 100}%` }}
          initial={{ y: -40, opacity: 1 }} animate={{ y: 900, rotate: i % 2 ? 360 : -360 }}
          transition={{ duration: 3 + (i % 5) * 0.5, delay: (i % 9) * 0.25, repeat: Infinity, ease: 'linear' }}>{['💗', '✨', '🌺', '🏮'][i % 4]}</motion.span>
      ))}
    </div>
    </MotionConfig>
  );
}
