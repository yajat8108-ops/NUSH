'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUniverseStore } from '@/lib/universeStore';
import { YEAR_STATS } from '@/lib/anniversaryYearStore';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';

interface WrappedSlide {
  badge: string;
  headline: string;
  bigStat: string;
  statLabel: string;
  quote: string;
  bgGradient: string;
  icon: string;
  photo?: string;
}

const WRAPPED_SLIDES: WrappedSlide[] = [
  {
    badge: 'SLIDE 1 · 2026 WRAPPED',
    headline: 'Our 2026 Recap',
    bigStat: 'June – Dec 2026',
    statLabel: 'Six unforgettable months of Yajat & Nush — from a fake dating pact to our real forever',
    quote: 'Every single chapter of 2026 led me closer to you.',
    bgGradient: 'from-[#4a154b] to-[#120726]',
    icon: '👑',
    photo: '/photos/recap2026-edited/00-intro-2026.jpg',
  },
  {
    badge: 'SLIDE 2 · FIRST WIN',
    headline: 'Indore Hackathon Win',
    bigStat: 'Nov 2026 🏆',
    statLabel: 'Won our very first hackathon together at Acropolis Institute (IEEE CIS), Indore',
    quote: 'Trophy in hand, Squid Game cutout behind us, favorite teammate beside me.',
    bgGradient: 'from-[#7f1d1d] to-[#1a050a]',
    icon: '🏆',
    photo: '/photos/recap2026/hackathon-squidgame.jpg',
  },
  {
    badge: 'SLIDE 3 · THICK & THIN',
    headline: 'Nov 2–3 Detour & Diwali',
    bigStat: 'Always Us 🩹🪔',
    statLabel: 'From the scary accident on my way to pick you up, to missing each other from home on Diwali',
    quote: 'Even on the roughest roads, I would still drive straight to you.',
    bgGradient: 'from-[#78350f] to-[#1e1005]',
    icon: '🪔',
    photo: '/photos/recap2026/diwali-makeup.jpg',
  },
  {
    badge: 'SLIDE 4 · TRADITIONAL FITS',
    headline: 'Food Fest (Nov 26–27)',
    bigStat: '2 Magic Days',
    statLabel: 'Golden-hour looks, kurtas, a decorated camel selfie, and bonding that felt like home',
    quote: 'Golden hour hit different when you looked at me like that.',
    bgGradient: 'from-[#831843] to-[#1a0510]',
    icon: '✨',
    photo: '/photos/recap2026/foodfest-traditional-golden.jpg',
  },
  {
    badge: 'SLIDE 5 · FAIRY LIGHTS',
    headline: 'Samvitya Nights',
    bigStat: 'Core Memory',
    statLabel: 'Matching black jackets, goofy selfies, kneeling to kiss your hand, and dancing under yellow lights',
    quote: 'Save me the last dance under every string of fairy lights we ever see.',
    bgGradient: 'from-[#1e1b4b] to-[#09081c]',
    icon: '🎡',
    photo: '/photos/recap2026/samvitya-fairylights-2.jpg',
  },
  {
    badge: 'SLIDE 6 · LATE NIGHTS',
    headline: 'All-Night Calls & Open Audi',
    bigStat: `${YEAR_STATS.facetimeHours}+ Hours`,
    statLabel: `${YEAR_STATS.openAudiEvictions} Open Audi guard evictions · ${YEAR_STATS.maggiBowls} bowls of 2 AM cheese Maggi`,
    quote: 'Watching you sleep safely till 4:23 AM is still my favorite routine.',
    bgGradient: 'from-[#191970] to-[#0c0c1e]',
    icon: '📱',
    photo: '/photos/late-night-call.png',
  },
  {
    badge: 'SLIDE 7 · 2026 FINALE',
    headline: 'Avengers: Doomsday',
    bigStat: 'Dec 25, 2026 🎬',
    statLabel: 'Our very first solo outing — just the two of us stepping out together',
    quote: 'The whole multiverse on the big screen, and I was still only watching you.',
    bgGradient: 'from-[#be123c] to-[#20050c]',
    icon: '💖',
    photo: '/photos/recap2026/samvitya-embrace.jpg',
  },
];

export default function YearOneWrapped() {
  const { isYearWrappedOpen, setYearWrappedOpen, unlockAchievement } = useUniverseStore();
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (isYearWrappedOpen) {
      unlockAchievement('year_one_legend');
    }
  }, [isYearWrappedOpen, unlockAchievement]);

  const handleNext = () => {
    SoundEngine.pop();
    if (currentSlide < WRAPPED_SLIDES.length - 1) {
      setCurrentSlide((p) => p + 1);
    } else {
      SoundEngine.confettiPop();
      confetti({
        particleCount: 120,
        spread: 100,
        origin: { x: 0.5, y: 0.5 },
      });
      setYearWrappedOpen(false);
      setCurrentSlide(0);
    }
  };

  const handlePrev = () => {
    SoundEngine.click();
    if (currentSlide > 0) {
      setCurrentSlide((p) => p - 1);
    }
  };

  if (!isYearWrappedOpen) return null;

  const slide = WRAPPED_SLIDES[currentSlide];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[999999] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 sm:p-6 font-nunito select-none"
      >
        {/* Story Progress Bars */}
        <div className="w-full max-w-md flex items-center gap-1.5 mb-4 z-20">
          {WRAPPED_SLIDES.map((_, idx) => (
            <div
              key={idx}
              className="h-1 flex-1 rounded-full bg-white/20 overflow-hidden"
            >
              <div
                className={`h-full bg-white transition-all duration-300 ${
                  idx < currentSlide ? 'w-full' : idx === currentSlide ? 'w-full bg-pink-400' : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Story Card */}
        <motion.div
          key={currentSlide}
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className={`w-full max-w-md h-[560px] rounded-3xl p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-br ${slide.bgGradient} border-2 border-white/20 shadow-2xl relative overflow-hidden`}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between z-10">
            <span className="text-[10px] font-mono uppercase tracking-widest text-white/80 font-bold bg-white/10 px-3 py-1 rounded-full">
              {slide.badge}
            </span>
            <button
              onClick={() => setYearWrappedOpen(false)}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs text-white transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Center Stat & Photo Preview */}
          <div className="my-auto text-center z-10 space-y-2.5">
            {slide.photo ? (
              <div className="mx-auto w-36 h-44 rounded-2xl overflow-hidden border-2 border-white/30 shadow-2xl mb-1">
                <img
                  src={slide.photo}
                  alt={slide.headline}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="text-5xl">{slide.icon}</div>
            )}
            <h2 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-wide">
              {slide.headline}
            </h2>
            <div className="text-3xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-yellow-200 to-white font-mono drop-shadow-md">
              {slide.bigStat}
            </div>
            <p className="text-xs text-white/80 max-w-xs mx-auto leading-relaxed">
              {slide.statLabel}
            </p>
          </div>

          {/* Bottom Quote & Nav Buttons */}
          <div className="z-10 space-y-3">
            <div className="p-3 rounded-2xl bg-black/30 border border-white/10 text-center">
              <p className="font-caveat text-lg sm:text-xl text-yellow-200">
                &ldquo;{slide.quote}&rdquo;
              </p>
            </div>

            <a
              href="/videos/yajat-nush-2026-recap.mp4"
              download="Yajat-and-Nush-2026-Recap.mp4"
              className="block w-full py-2 rounded-xl bg-pink-500/30 hover:bg-pink-500/50 border border-pink-300/40 text-center text-white font-mono text-[11px] font-bold transition-all"
            >
              ⬇️ Download 2026 Recap Video (Instagram 9:16 MP4)
            </a>

            <div className="flex items-center gap-3">
              <button
                onClick={handlePrev}
                disabled={currentSlide === 0}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white font-mono text-xs font-bold transition-all cursor-pointer"
              >
                &larr; Back
              </button>
              <button
                onClick={handleNext}
                className="flex-1 py-2.5 rounded-xl bg-white text-zinc-950 hover:bg-pink-100 font-mono text-xs font-bold transition-all shadow-lg active:scale-98 cursor-pointer"
              >
                {currentSlide === WRAPPED_SLIDES.length - 1 ? 'Finish 2026 Recap 👑' : 'Next Milestone &rarr;'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
