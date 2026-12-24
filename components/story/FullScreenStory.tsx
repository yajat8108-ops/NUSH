'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Download,
  Compass,
  RotateCcw,
  Music2,
} from 'lucide-react';
import { useUniverseStore } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';
import { CHAPTER_TRACKS, storySoundtrack } from '@/lib/storySoundtrack';

interface StorySlide {
  id: string;
  label: string;
  date: string;
  title: string;
  line: string;
  photo?: string;
  photoAlt?: string;
  isIntro?: boolean;
  isFinale?: boolean;
  durationMs: number;
}

const SLIDES: StorySlide[] = [
  {
    id: 'intro',
    label: 'Prologue',
    date: 'June 22 — December 25, 2026',
    title: 'Yajat & Nush',
    line: 'Six quiet, chaotic, unforgettable months — played one chapter and one melody at a time.',
    isIntro: true,
    durationMs: 6500,
  },
  {
    id: '01',
    label: 'Chapter 01',
    date: 'June 2026',
    title: 'One Guitar & A Pact',
    line: 'A summer hackathon, late-night confessions, and one line that changed everything: “In boys, I don’t trust anyone but me.”',
    photo: '/photos/photo-1.jpg',
    photoAlt: 'Early memory together',
    durationMs: 6500,
  },
  {
    id: '02',
    label: 'Chapter 02',
    date: 'July 23 · August 22, 2026',
    title: 'First Milestones',
    line: 'The first smooch on the 23rd, our first actual kiss just past AB-2, and staying on call till 4:23 AM watching you sleep safely.',
    photo: '/photos/late-night-call.png',
    photoAlt: 'All-night video call',
    durationMs: 6500,
  },
  {
    id: '03',
    label: 'Chapter 03',
    date: 'November 2–3, 2026',
    title: 'Through Thick & Thin',
    line: 'A scary accident on my way to pick you up — and the reminder that even on the roughest roads, I would still drive straight to you.',
    durationMs: 6000,
  },
  {
    id: '04',
    label: 'Chapter 04',
    date: 'November 2026',
    title: 'Indore Hackathon Win',
    line: 'From coding online in summer to winning our very first hackathon together at Acropolis Institute (IEEE CIS), Indore.',
    photo: '/photos/recap2026/hackathon-squidgame.jpg',
    photoAlt: 'Indore hackathon win Squid Game photo',
    durationMs: 6500,
  },
  {
    id: '05',
    label: 'Chapter 05',
    date: 'November 2026 · Winter Break',
    title: 'Diwali From Afar',
    line: 'Both of us home for the break, miles apart — yet your photo in festive red outshined every diya on my screen.',
    photo: '/photos/recap2026/diwali-makeup.jpg',
    photoAlt: 'Diwali festive glow photo',
    durationMs: 6500,
  },
  {
    id: '06',
    label: 'Chapter 06',
    date: 'November 26–27, 2026',
    title: 'Food Fest in Traditional',
    line: 'Kurtas, golden-hour glances, a decorated camel selfie, and two evenings that brought us closer than ever.',
    photo: '/photos/recap2026/foodfest-traditional-golden.jpg',
    photoAlt: 'Food Fest golden hour in traditional outfits',
    durationMs: 6500,
  },
  {
    id: '07',
    label: 'Chapter 07',
    date: 'December 2026',
    title: 'Samvitya Fairy Lights',
    line: 'Matching black jackets, goofy selfies, dancing under warm yellow lights, and kneeling just to hear you laugh.',
    photo: '/photos/recap2026/samvitya-fairylights-2.jpg',
    photoAlt: 'Samvitya under fairy lights',
    durationMs: 6500,
  },
  {
    id: '08',
    label: 'Chapter 08 · Finale',
    date: 'December 25, 2026',
    title: 'Avengers: Doomsday',
    line: 'Our very first solo outing — just the two of us stepping out together to close 2026.',
    isFinale: true,
    durationMs: 9000,
  },
];

export default function FullScreenStory() {
  const { setActiveTab, setYearWrappedOpen } = useUniverseStore();
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  const slide = SLIDES[index];
  const track = CHAPTER_TRACKS[slide.id] || CHAPTER_TRACKS.intro;
  const brandDocked = index > 0;

  const goNext = useCallback(() => {
    setProgress(0);
    setIndex((i) => (i < SLIDES.length - 1 ? i + 1 : i));
  }, []);

  const goPrev = useCallback(() => {
    setProgress(0);
    setIndex((i) => (i > 0 ? i - 1 : 0));
  }, []);

  const handleStart = () => {
    SoundEngine.click();
    setStarted(true);
    setIsPlaying(true);
    setMuted(false);
    storySoundtrack.setMuted(false);
    storySoundtrack.playTrack('01');
    setIndex(1);
    setProgress(0);
  };

  const handleReplay = () => {
    SoundEngine.click();
    setIndex(0);
    setProgress(0);
    setStarted(false);
    setIsPlaying(false);
    storySoundtrack.stop();
  };

  const handleTogglePlay = () => {
    SoundEngine.click();
    if (!started) {
      handleStart();
      return;
    }
    setIsPlaying((p) => {
      const next = !p;
      if (next) storySoundtrack.playTrack(slide.id);
      else storySoundtrack.stop();
      return next;
    });
  };

  const handleToggleMute = () => {
    setMuted((m) => {
      const next = !m;
      storySoundtrack.setMuted(next);
      if (!next && isPlaying) storySoundtrack.playTrack(slide.id);
      return next;
    });
  };

  useEffect(() => {
    if (started && isPlaying) {
      storySoundtrack.playTrack(slide.id);
    }
  }, [slide.id, started, isPlaying]);

  useEffect(() => {
    return () => {
      storySoundtrack.stop();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    if (index === SLIDES.length - 1 && progress >= 100) {
      setIsPlaying(false);
      return;
    }

    const stepMs = 50;
    const inc = (stepMs / slide.durationMs) * 100;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + inc >= 100) {
          if (index < SLIDES.length - 1) {
            setIndex((curr) => curr + 1);
            return 0;
          }
          setIsPlaying(false);
          return 100;
        }
        return prev + inc;
      });
    }, stepMs);

    return () => window.clearInterval(id);
  }, [isPlaying, index, slide.durationMs, progress]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <LayoutGroup>
      <section
        className="relative w-full min-h-[calc(100svh-88px)] flex flex-col justify-between overflow-hidden select-none"
        style={{
          background: 'transparent',
          color: 'var(--text-main)',
        }}
      >
        {/* Breathing warm ambient front-page glow halo (same glow on EVERY chapter!) */}
        <div aria-hidden="true" className="ambient-halo" />

        {/* Subtle outer hairline frame in 10% accent */}
        <div
          className="absolute inset-3 sm:inset-6 rounded-[30px] pointer-events-none"
          style={{
            border: '1.5px solid var(--accent-strong)',
            opacity: 0.45,
          }}
        />

        {/* ── Top Story Progress Bars + Morphing Header Bar ── */}
        <div className="relative z-20 max-w-5xl w-full mx-auto px-6 pt-6 sm:pt-8 space-y-3">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((s, i) => {
              const width = i < index ? '100%' : i === index ? `${progress}%` : '0%';
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    SoundEngine.click();
                    setIndex(i);
                    setProgress(0);
                    if (i > 0) {
                      setStarted(true);
                      setIsPlaying(true);
                      storySoundtrack.playTrack(s.id);
                    }
                  }}
                  aria-label={`Jump to ${s.label}`}
                  className="flex-1 h-1.5 rounded-full overflow-hidden cursor-pointer transition-transform hover:scale-y-150"
                  style={{ background: 'var(--border-subtle)' }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-75 linear"
                    style={{
                      width,
                      background: 'var(--accent-strong)',
                      boxShadow: i === index ? '0 0 10px var(--accent-strong)' : undefined,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 min-h-[42px]">
            {/* Left: Docked morphed "Yajat & Nush" header mark once playback starts */}
            <div className="flex items-center gap-3">
              {brandDocked && (
                <motion.button
                  layoutId="yajatNushBrandMorph"
                  layout="position"
                  onClick={handleReplay}
                  transition={{ type: 'spring', stiffness: 175, damping: 25, mass: 0.9 }}
                  className="font-caveat text-3xl sm:text-4xl font-bold leading-none cursor-pointer whitespace-nowrap"
                  style={{
                    color: 'var(--text-main)',
                    textShadow: '0 0 22px color-mix(in srgb, var(--accent-strong) 45%, transparent)',
                  }}
                  title="Return to opening"
                >
                  Yajat <span className="glow-letter">&amp;</span> Nush
                </motion.button>
              )}

              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] sm:text-xs font-mono"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-main)',
                }}
              >
                <Music2
                  className={`w-3.5 h-3.5 ${isPlaying && !muted ? 'animate-pulse' : ''}`}
                  style={{ color: 'var(--accent-strong)' }}
                />
                <span className="font-bold">{track.title}</span>
                <span className="hidden md:inline opacity-65">· {track.mood}</span>
              </div>
            </div>

            <span style={{ color: 'var(--accent-strong)' }} className="text-xs font-mono font-bold">
              {index + 1} / {SLIDES.length}
            </span>
          </div>
        </div>

        {/* ── Animated Center Stage (One Rich 30% Surface Card Over 60% Canvas) ── */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, y: 22, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 0.97 }}
              transition={{ duration: 0.48, ease: [0.23, 1, 0.32, 1] }}
              className={`relative max-w-5xl w-full rounded-[34px] p-7 sm:p-11 md:p-14 shadow-2xl overflow-hidden ${
                slide.photo
                  ? 'grid md:grid-cols-12 gap-8 md:gap-12 items-center'
                  : 'text-center max-w-3xl mx-auto'
              }`}
              style={{
                background: 'var(--surface)',
                border: '2px solid var(--accent-strong)',
                boxShadow:
                  '0 28px 70px -16px rgba(154, 66, 94, 0.28), 0 0 54px color-mix(in srgb, var(--accent-strong) 22%, transparent)',
              }}
            >
              {/* Crisp 10% Accent Top Ribbon Bar */}
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ background: 'var(--accent-strong)' }}
              />

              {/* Subtle Decorative Inner Border Frame */}
              <div
                aria-hidden="true"
                className="absolute inset-3 rounded-[26px] pointer-events-none"
                style={{ border: '1px solid var(--border-subtle)' }}
              />

              {/* Copy Side */}
              <div className={`relative z-10 ${slide.photo ? 'md:col-span-6 space-y-5' : 'space-y-5'}`}>
                <div
                  className={`glow-accent-pill inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.22em] font-bold ${
                    slide.photo ? '' : 'mx-auto'
                  }`}
                  style={{
                    background: 'var(--surface)',
                    color: 'var(--accent-strong)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span>{slide.label}</span>
                  <span className="opacity-40">·</span>
                  <span>{slide.date}</span>
                </div>

                {/* Morphing Hero Wordmark on Intro, Animated Title on Chapters */}
                {slide.isIntro ? (
                  <motion.h1
                    layoutId="yajatNushBrandMorph"
                    layout="position"
                    transition={{ type: 'spring', stiffness: 175, damping: 25, mass: 0.9 }}
                    className="font-caveat font-bold leading-[0.92] text-6xl sm:text-8xl md:text-[7.2rem]"
                    style={{
                      color: 'var(--text-main)',
                      textShadow: '0 0 42px color-mix(in srgb, var(--accent-strong) 38%, transparent)',
                    }}
                  >
                    Yajat <span className="glow-letter">&amp;</span> Nush
                  </motion.h1>
                ) : (
                  <h2
                    className="font-caveat font-bold leading-[0.98] text-5xl sm:text-6xl md:text-7xl"
                    style={{
                      color: 'var(--text-main)',
                      textShadow: '0 0 32px color-mix(in srgb, var(--accent-strong) 26%, transparent)',
                    }}
                  >
                    <span className="glow-letter">{slide.title.charAt(0)}</span>
                    {slide.title.slice(1)}
                  </h2>
                )}

                <div
                  className={`h-[2px] w-16 rounded-full ${slide.photo ? '' : 'mx-auto'}`}
                  style={{
                    background: 'var(--accent-strong)',
                    boxShadow: '0 0 14px var(--accent-strong)',
                  }}
                />

                <p
                  className="text-base sm:text-lg leading-relaxed max-w-lg"
                  style={{
                    color: 'var(--text-muted)',
                    marginInline: slide.photo ? undefined : 'auto',
                  }}
                >
                  {slide.line}
                </p>

                {/* Opening CTA */}
                {slide.isIntro && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                    <button
                      onClick={handleStart}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-mono text-xs font-bold shadow-lg cursor-pointer"
                      style={{
                        background: 'var(--accent-strong)',
                        color: 'var(--bg-main)',
                        boxShadow: '0 10px 30px color-mix(in srgb, var(--accent-strong) 35%, transparent)',
                      }}
                    >
                      <Play className="w-4 h-4" />
                      <span>Play Our 2026 Story</span>
                    </button>
                    <button
                      onClick={() => {
                        SoundEngine.click();
                        setActiveTab('recap');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-mono text-xs font-bold cursor-pointer"
                      style={{
                        background: 'var(--surface)',
                        color: 'var(--text-main)',
                        border: '1px solid var(--accent-strong)',
                      }}
                    >
                      <span>2026 Recap &amp; Video</span>
                    </button>
                  </div>
                )}

                {/* Finale Actions */}
                {slide.isFinale && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                    <a
                      href="/videos/yajat-nush-2026-recap.mp4"
                      download="Yajat-and-Nush-2026-Recap.mp4"
                      onClick={() => SoundEngine.pop()}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold shadow-lg"
                      style={{
                        background: 'var(--accent-strong)',
                        color: 'var(--bg-main)',
                        boxShadow: '0 10px 30px color-mix(in srgb, var(--accent-strong) 35%, transparent)',
                      }}
                    >
                      <Download className="w-4 h-4" />
                      Download 2026 Recap (9:16)
                    </a>
                    <button
                      onClick={() => {
                        SoundEngine.chime();
                        setYearWrappedOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold cursor-pointer"
                      style={{
                        background: 'var(--surface)',
                        color: 'var(--text-main)',
                        border: '1px solid var(--accent-strong)',
                      }}
                    >
                      <Play className="w-4 h-4" style={{ color: 'var(--accent-strong)' }} />
                      Wrapped Stories
                    </button>
                    <button
                      onClick={() => {
                        SoundEngine.click();
                        setActiveTab('recap');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold cursor-pointer"
                      style={{
                        background: 'transparent',
                        color: 'var(--text-main)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Compass className="w-4 h-4" style={{ color: 'var(--accent-strong)' }} />
                      Open Recap Tab
                    </button>
                  </div>
                )}
              </div>

              {/* Morphing Glowing Photo Frame */}
              {slide.photo && (
                <div className="relative z-10 md:col-span-6 flex justify-center">
                  <motion.div
                    layoutId="storyPhotoFrame"
                    transition={{ type: 'spring', stiffness: 190, damping: 26, mass: 0.85 }}
                    className="photo-glow-frame p-2.5 rounded-[30px] w-full max-w-[330px]"
                    style={{
                      background: 'var(--bg-main)',
                      border: '2px solid var(--accent-strong)',
                    }}
                  >
                    <div className="w-full aspect-[4/5] rounded-[22px] overflow-hidden">
                      <img
                        src={slide.photo}
                        alt={slide.photoAlt || slide.title}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-105"
                      />
                    </div>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Bottom Transport Controls ── */}
        <div className="relative z-20 max-w-4xl w-full mx-auto px-6 pb-8 flex items-center justify-between gap-3">
          <button
            onClick={goPrev}
            disabled={index === 0}
            aria-label="Previous chapter"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold disabled:opacity-35 cursor-pointer"
            style={{
              background: 'var(--surface)',
              color: 'var(--text-main)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause story' : 'Play story'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-mono text-xs font-bold shadow-md cursor-pointer"
              style={{
                background: 'var(--accent-strong)',
                color: 'var(--bg-main)',
                boxShadow: '0 6px 24px color-mix(in srgb, var(--accent-strong) 35%, transparent)',
              }}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause' : started ? 'Resume' : 'Play Story'}</span>
            </button>

            <button
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute music' : 'Mute music'}
              className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
              style={{
                background: 'var(--surface)',
                color: 'var(--accent-strong)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              onClick={handleReplay}
              aria-label="Replay story from start"
              className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
              style={{
                background: 'var(--surface)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={goNext}
            disabled={index === SLIDES.length - 1}
            aria-label="Next chapter"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono text-xs font-bold disabled:opacity-35 cursor-pointer"
            style={{
              background: 'var(--surface)',
              color: 'var(--text-main)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </LayoutGroup>
  );
}
