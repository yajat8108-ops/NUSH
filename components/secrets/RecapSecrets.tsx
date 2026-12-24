'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { SoundEngine } from '@/lib/audio';

interface SecretProps {
  onClose: () => void;
}

/* ──────────────────────────────────────────────────────────────────────────
   1. DOOMSDAY SECRET — Avengers: Doomsday (Dec 25, 2026 · First Solo Outing)
   GPU-composited multiverse portal rings + cinema ticket reveal
   ────────────────────────────────────────────────────────────────────────── */
export function DoomsdaySecret({ onClose }: SecretProps) {
  const sparks = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, i) => ({
        angle: (i / 18) * 360,
        dist: 135 + (i % 3) * 36,
        delay: i * 0.08,
        size: i % 2 === 0 ? 5 : 3,
      })),
    []
  );

  const handleCelebrate = (e: React.MouseEvent) => {
    e.stopPropagation();
    SoundEngine.confettiPop();
    confetti({
      particleCount: 110,
      spread: 110,
      origin: { x: 0.5, y: 0.55 },
      colors: ['#D6B98C', '#4ADE80', '#211713', '#F4D5DC', '#FFFFFF'],
    });
  };

  return (
    <motion.div
      key="doomsday-secret"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 overflow-hidden select-none cursor-pointer"
      style={{
        background:
          'radial-gradient(circle at center, rgba(16,44,32,0.96) 0%, rgba(33,23,19,0.98) 58%, rgba(12,8,7,0.99) 100%)',
      }}
    >
      <button
        onClick={onClose}
        className="absolute top-5 right-5 z-50 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border cursor-pointer"
        style={{
          background: 'rgba(33,23,19,0.85)',
          color: '#D6B98C',
          borderColor: 'rgba(214,185,140,0.4)',
        }}
      >
        Close ✕
      </button>

      {/* Multiverse Portal Rings (pure transform CSS animation) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full border-2 border-dashed animate-orbit-slow"
          style={{ borderColor: 'rgba(74,222,128,0.42)' }}
        />
        <div
          className="absolute w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] rounded-full border animate-orbit-reverse"
          style={{
            borderColor: 'rgba(214,185,140,0.55)',
            boxShadow: '0 0 60px rgba(74,222,128,0.22), inset 0 0 40px rgba(214,185,140,0.16)',
          }}
        />
        {sparks.map((s, idx) => (
          <motion.span
            key={idx}
            className="absolute rounded-full"
            style={{
              width: s.size,
              height: s.size,
              background: idx % 2 === 0 ? '#D6B98C' : '#4ADE80',
              transform: `rotate(${s.angle}deg) translateX(${s.dist}px)`,
            }}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1.4, 0.8] }}
            transition={{ repeat: Infinity, duration: 2.2, delay: s.delay }}
          />
        ))}
      </div>

      {/* Cinema Ticket Reveal Card */}
      <motion.div
        initial={{ scale: 0.84, y: 26, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-w-md w-full rounded-3xl overflow-hidden shadow-2xl"
        style={{
          background: 'linear-gradient(155deg, #211713 0%, #31211B 55%, #192B22 100%)',
          border: '2px solid rgba(214,185,140,0.65)',
          boxShadow: '0 30px 90px rgba(0,0,0,0.65)',
        }}
      >
        <div className="px-6 py-4 flex items-center justify-between border-b border-dashed border-[#D6B98C]/40">
          <span className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase text-[#4ADE80]">
            ● Admit Two · First Solo Outing
          </span>
          <span className="font-mono text-[10px] text-[#D6B98C]">DEC 25, 2026</span>
        </div>

        <div className="p-7 text-center space-y-4">
          <motion.div
            animate={{ rotate: [0, 8, -8, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
            className="text-6xl"
          >
            🎬
          </motion.div>
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#D6B98C]/80">
              Yajat &amp; Nush Present
            </p>
            <h2 className="font-caveat text-5xl sm:text-6xl font-bold text-[#F4ECE4] leading-none mt-1">
              Avengers: Doomsday
            </h2>
          </div>
          <p className="text-sm text-[#CBB39B] leading-relaxed">
            No crowd. No campus walls. Just the two of us stepping out together for the very
            first time — closing out 2026 with the whole multiverse on screen and your hand in mine.
          </p>

          <div className="pt-2">
            <button
              onClick={handleCelebrate}
              className="px-6 py-2.5 rounded-full font-mono text-xs font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              style={{ background: '#D6B98C', color: '#211713' }}
            >
              Pop Multiverse Confetti ✨
            </button>
          </div>
        </div>

        <div className="px-6 py-3 bg-black/30 flex items-center justify-between font-mono text-[10px] text-[#D6B98C]/80">
          <span>SEAT: RIGHT BESIDE YOU</span>
          <span>ROW: FOREVER</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   2. FOOD FEST SECRET — Nov 26–27, 2026 (Traditional Fits & Golden Hour)
   Warm fairy-light bokeh + drifting festive petals + polaroid card
   ────────────────────────────────────────────────────────────────────────── */
export function FoodFestSecret({ onClose }: SecretProps) {
  const lanterns = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        x: `${6 + i * 7}%`,
        delay: i * 0.14,
        emoji: i % 3 === 0 ? '🪔' : i % 3 === 1 ? '✨' : '🌼',
      })),
    []
  );

  return (
    <motion.div
      key="foodfest-secret"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 overflow-hidden select-none cursor-pointer"
      style={{
        background:
          'radial-gradient(circle at 50% 25%, rgba(120,62,28,0.92) 0%, rgba(56,30,22,0.97) 52%, rgba(28,17,13,0.99) 100%)',
      }}
    >
      <button
        onClick={onClose}
        className="absolute top-5 right-5 z-50 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border cursor-pointer"
        style={{
          background: 'rgba(33,23,19,0.85)',
          color: '#D6B98C',
          borderColor: 'rgba(214,185,140,0.4)',
        }}
      >
        Close ✕
      </button>

      {/* Top Fairy-Light Garland */}
      <div className="absolute top-0 left-0 right-0 flex justify-around pt-3 pointer-events-none">
        {lanterns.map((l, i) => (
          <motion.div
            key={i}
            className="flex flex-col items-center"
            animate={{ y: [0, 6, 0], opacity: [0.65, 1, 0.65] }}
            transition={{ repeat: Infinity, duration: 2.6 + (i % 3) * 0.4, delay: l.delay }}
          >
            <span className="w-[1px] h-6 bg-[#D6B98C]/40" />
            <span className="text-lg sm:text-xl">{l.emoji}</span>
          </motion.div>
        ))}
      </div>

      {/* Golden-Hour Polaroid Card */}
      <motion.div
        initial={{ scale: 0.88, rotate: -3, opacity: 0, y: 24 }}
        animate={{ scale: 1, rotate: -1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-w-sm w-full p-4 pb-6 rounded-3xl shadow-2xl"
        style={{
          background: '#FFF5F5',
          color: '#4A2631',
          border: '2px solid #F4D5DC',
          boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
        }}
      >
        <div className="rounded-2xl overflow-hidden aspect-[4/5] bg-[#211713] mb-4">
          <img
            src="/photos/recap2026/foodfest-traditional-golden.jpg"
            alt="Food Fest Golden Hour"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center space-y-1.5 px-2">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#A65F73]">
            November 26–27, 2026 · Traditional Fits
          </p>
          <h3 className="font-caveat text-4xl font-bold text-[#4A2631] leading-none">
            Food Fest &amp; Golden Hour
          </h3>
          <p className="text-xs text-[#7B4D5B] leading-relaxed">
            Two evenings in traditional outfits, a decorated camel selfie, nonstop laughter, and
            bonding that brought us closer than ever.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   3. ETERNITY WITH YOU SECRET — Signature Midnight Romance / Blush Infinity
   Animated SVG infinity ribbon + dual orbiting hearts + timeless vow
   ────────────────────────────────────────────────────────────────────────── */
export function EternitySecret({ onClose }: SecretProps) {
  const dust = useMemo(
    () =>
      Array.from({ length: 16 }).map((_, i) => ({
        left: `${6 + i * 5.8}%`,
        delay: i * 0.22,
        dur: 4.5 + (i % 4),
      })),
    []
  );

  return (
    <motion.div
      key="eternity-secret"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 overflow-hidden select-none cursor-pointer"
      style={{
        background:
          'radial-gradient(circle at center, #493027 0%, #211713 56%, #140D0B 100%)',
      }}
    >
      <button
        onClick={onClose}
        className="absolute top-5 right-5 z-50 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border cursor-pointer"
        style={{
          background: 'rgba(33,23,19,0.85)',
          color: '#D6B98C',
          borderColor: 'rgba(214,185,140,0.4)',
        }}
      >
        Close ✕
      </button>

      {/* Soft Rising Champagne Gold Dust */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {dust.map((d, i) => (
          <motion.span
            key={i}
            className="absolute bottom-0 w-1.5 h-1.5 rounded-full"
            style={{ left: d.left, background: i % 2 === 0 ? '#D6B98C' : '#F4D5DC' }}
            animate={{ y: ['0vh', '-105vh'], opacity: [0, 0.85, 0] }}
            transition={{ repeat: Infinity, duration: d.dur, delay: d.delay, ease: 'easeOut' }}
          />
        ))}
      </div>

      {/* Main Vow Showcase */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 18 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-w-lg w-full text-center p-8 sm:p-10 rounded-[32px]"
        style={{
          background: 'rgba(33, 23, 19, 0.72)',
          border: '1.5px solid rgba(214, 185, 140, 0.48)',
          boxShadow: '0 32px 100px rgba(0,0,0,0.55)',
        }}
      >
        {/* Animated SVG Infinity Ribbon */}
        <div className="mx-auto w-56 h-24 mb-3 flex items-center justify-center">
          <svg viewBox="0 0 240 100" className="w-full h-full overflow-visible">
            <path
              d="M60,50 C60,20 100,20 120,50 C140,80 180,80 180,50 C180,20 140,20 120,50 C100,80 60,80 60,50 Z"
              fill="none"
              stroke="rgba(214,185,140,0.28)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M60,50 C60,20 100,20 120,50 C140,80 180,80 180,50 C180,20 140,20 120,50 C100,80 60,80 60,50 Z"
              fill="none"
              stroke="#D6B98C"
              strokeWidth="4.5"
              strokeLinecap="round"
              className="animate-dash-flow"
            />
          </svg>
        </div>

        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.26em] text-[#D6B98C]">
          Midnight Romance · Blush of Eternity
        </p>

        <h2 className="font-caveat text-5xl sm:text-6xl font-bold text-[#F4ECE4] mt-2 leading-none">
          Eternity With You
        </h2>

        <p className="text-sm sm:text-base text-[#D4BFA6] leading-relaxed mt-4 max-w-md mx-auto">
          Out of every timeline, every city, every late night, and every quiet morning — I would
          choose you again and again, without a single second of hesitation.
        </p>

        <div className="mt-6 pt-5 border-t border-[#D6B98C]/25 flex items-center justify-center gap-3 text-xs font-mono text-[#F4D5DC]">
          <span>Yajat</span>
          <motion.span
            animate={{ scale: [1, 1.25, 1] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
            className="text-base"
          >
            ∞
          </motion.span>
          <span>Nush</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
