'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, Play, Download, Compass } from 'lucide-react';
import { useUniverseStore } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';

interface Chapter {
  num: string;
  date: string;
  title: string;
  line: string;
  photo?: string;
  photoAlt?: string;
  elevated?: boolean;
}

const CHAPTERS: Chapter[] = [
  {
    num: '01',
    date: 'June 2026',
    title: 'One Guitar & A Pact',
    line: 'A summer hackathon, late-night confessions, and one line that changed everything: “In boys, I don’t trust anyone but me.”',
    photo: '/photos/photo-1.jpg',
    photoAlt: 'Early memory together',
  },
  {
    num: '02',
    date: 'July 23 · August 22, 2026',
    title: 'First Milestones',
    line: 'The first smooch on the 23rd, our first actual kiss just past AB-2, and staying on call till 4:23 AM watching you sleep safely.',
    photo: '/photos/late-night-call.png',
    photoAlt: 'All-night video call',
    elevated: true,
  },
  {
    num: '03',
    date: 'November 2–3, 2026',
    title: 'Through Thick & Thin',
    line: 'A scary accident on my way to pick you up — and the reminder that even on the roughest roads, I would still drive straight to you.',
  },
  {
    num: '04',
    date: 'November 2026',
    title: 'Indore Hackathon Win',
    line: 'From coding online in summer to winning our very first hackathon together at Acropolis Institute (IEEE CIS), Indore.',
    photo: '/photos/recap2026/hackathon-squidgame.jpg',
    photoAlt: 'Indore hackathon win Squid Game photo',
    elevated: true,
  },
  {
    num: '05',
    date: 'November 2026 · Winter Break',
    title: 'Diwali From Afar',
    line: 'Both of us home for the break, miles apart — yet your photo in festive red outshined every diya on my screen.',
    photo: '/photos/recap2026/diwali-makeup.jpg',
    photoAlt: 'Diwali festive glow photo',
  },
  {
    num: '06',
    date: 'November 26–27, 2026',
    title: 'Food Fest in Traditional',
    line: 'Kurtas, golden-hour glances, a decorated camel selfie, and two evenings that brought us closer than ever.',
    photo: '/photos/recap2026/foodfest-traditional-golden.jpg',
    photoAlt: 'Food Fest golden hour in traditional outfits',
    elevated: true,
  },
  {
    num: '07',
    date: 'December 2026',
    title: 'Samvitya Fairy Lights',
    line: 'Matching black jackets, goofy selfies, dancing under warm yellow lights, and kneeling just to hear you laugh.',
    photo: '/photos/recap2026/samvitya-fairylights-2.jpg',
    photoAlt: 'Samvitya under fairy lights',
  },
];

export default function FullScreenStory() {
  const { setActiveTab, setYearWrappedOpen } = useUniverseStore();

  const scrollToFirstChapter = () => {
    SoundEngine.click();
    const el = document.getElementById('chapter-01');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      className="w-full"
      style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}
    >
      {/* ── Screen 0: Rich Atmospheric Opening (60/30/10 Showcase) ── */}
      <section
        className="min-h-[calc(100svh-88px)] flex flex-col items-center justify-center px-6 py-16 text-center relative overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 75% 58% at 50% 42%, var(--surface) 0%, var(--bg-main) 78%)',
        }}
      >
        {/* Outer editorial hairline frame using 10% accent */}
        <div
          className="absolute inset-5 sm:inset-8 rounded-[32px] pointer-events-none"
          style={{ border: '1px solid var(--border-subtle)' }}
        />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
          className="relative z-10 max-w-2xl space-y-6"
        >
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] w-10" style={{ background: 'var(--accent-strong)' }} />
            <p
              className="font-mono text-[11px] uppercase tracking-[0.28em] font-bold"
              style={{ color: 'var(--accent-strong)' }}
            >
              June 22 — December 25, 2026
            </p>
            <span className="h-[1px] w-10" style={{ background: 'var(--accent-strong)' }} />
          </div>

          <h1
            className="font-caveat text-6xl sm:text-8xl md:text-[7rem] font-bold leading-[0.92]"
            style={{ color: 'var(--text-main)' }}
          >
            Yajat &amp; Nush
          </h1>

          <p
            className="text-sm sm:text-base max-w-md mx-auto leading-relaxed"
            style={{ color: 'var(--text-muted)' }}
          >
            Six quiet, chaotic, unforgettable months — told one full screen at a time.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={scrollToFirstChapter}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-mono text-xs font-bold shadow-lg transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
              style={{
                background: 'var(--accent-strong)',
                color: 'var(--bg-main)',
              }}
            >
              <span>Begin Our 2026 Story</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => {
                SoundEngine.chime();
                setActiveTab('recap');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full font-mono text-xs font-bold transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
              style={{
                background: 'var(--surface)',
                color: 'var(--text-main)',
                border: '1px solid var(--accent-strong)',
              }}
            >
              <span>2026 Recap &amp; Video</span>
            </button>
          </div>

          {/* Subtle chapter dots cue */}
          <div className="flex items-center justify-center gap-2 pt-8 opacity-75">
            {CHAPTERS.map((c) => (
              <span
                key={c.num}
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: 'var(--accent-strong)' }}
              />
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Screens 1–7: Alternating 60% / 30% Full-Screen Chapters with 10% Accent ── */}
      {CHAPTERS.map((chapter, idx) => {
        const hasPhoto = Boolean(chapter.photo);
        const reverse = idx % 2 === 1;
        return (
          <section
            key={chapter.num}
            id={`chapter-${chapter.num}`}
            className="min-h-[100svh] flex items-center justify-center px-6 py-20 border-t relative overflow-hidden"
            style={{
              background: chapter.elevated ? 'var(--surface)' : 'var(--bg-main)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* Oversized subtle chapter watermark in 10% accent */}
            <span
              aria-hidden="true"
              className="absolute -top-6 right-6 sm:right-12 font-caveat font-bold text-[8rem] sm:text-[13rem] leading-none pointer-events-none select-none opacity-[0.07]"
              style={{ color: 'var(--accent-strong)' }}
            >
              {chapter.num}
            </span>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
              className={`relative z-10 max-w-5xl w-full grid gap-10 md:gap-14 items-center ${
                hasPhoto ? 'md:grid-cols-12' : 'text-center max-w-2xl'
              }`}
            >
              {/* Text Column */}
              <div
                className={`${
                  hasPhoto
                    ? `md:col-span-6 space-y-5 ${reverse ? 'md:order-2' : 'md:order-1'}`
                    : 'p-10 sm:p-14 rounded-3xl space-y-5 shadow-xl'
                }`}
                style={
                  hasPhoto
                    ? undefined
                    : {
                        background: 'var(--surface)',
                        border: '1px solid var(--accent-strong)',
                      }
                }
              >
                <div
                  className={`inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.22em] font-bold ${
                    hasPhoto ? '' : 'mx-auto'
                  }`}
                  style={{
                    background: chapter.elevated ? 'var(--bg-main)' : 'var(--surface)',
                    color: 'var(--accent-strong)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span>Chapter {chapter.num}</span>
                  <span className="opacity-40">·</span>
                  <span>{chapter.date}</span>
                </div>

                <h2
                  className="font-caveat text-5xl sm:text-6xl font-bold leading-[1.02]"
                  style={{ color: 'var(--text-main)' }}
                >
                  {chapter.title}
                </h2>

                <div
                  className={`h-[2px] w-16 rounded-full ${hasPhoto ? '' : 'mx-auto'}`}
                  style={{ background: 'var(--accent-strong)' }}
                />

                <p
                  className="text-base sm:text-lg leading-relaxed max-w-lg"
                  style={{
                    color: 'var(--text-muted)',
                    marginInline: hasPhoto ? undefined : 'auto',
                  }}
                >
                  {chapter.line}
                </p>
              </div>

              {/* Framed Photo Column with 10% Accent Double Border */}
              {hasPhoto && (
                <div
                  className={`md:col-span-6 flex justify-center ${
                    reverse ? 'md:order-1' : 'md:order-2'
                  }`}
                >
                  <div
                    className="p-2.5 rounded-[30px] shadow-2xl w-full max-w-sm"
                    style={{
                      background: chapter.elevated ? 'var(--bg-main)' : 'var(--surface)',
                      border: '1.5px solid var(--accent-strong)',
                    }}
                  >
                    <div className="w-full aspect-[4/5] rounded-[22px] overflow-hidden group">
                      <img
                        src={chapter.photo}
                        alt={chapter.photoAlt || chapter.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </section>
        );
      })}

      {/* ── Screen 8: Dec 25 Finale — Avengers: Doomsday ── */}
      <section
        id="chapter-08"
        className="min-h-[100svh] flex flex-col items-center justify-center px-6 py-24 border-t text-center relative overflow-hidden"
        style={{
          borderColor: 'var(--accent-strong)',
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, var(--surface) 0%, var(--bg-main) 80%)',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
          className="relative z-10 max-w-2xl w-full p-8 sm:p-14 rounded-[36px] space-y-6 shadow-2xl"
          style={{
            background: 'var(--surface)',
            border: '1.5px solid var(--accent-strong)',
          }}
        >
          <p
            className="font-mono text-[11px] uppercase tracking-[0.26em] font-bold"
            style={{ color: 'var(--accent-strong)' }}
          >
            Chapter 08 · December 25, 2026
          </p>

          <h2
            className="font-caveat text-6xl sm:text-7xl font-bold leading-[0.98]"
            style={{ color: 'var(--text-main)' }}
          >
            Avengers: Doomsday
          </h2>

          <div
            className="h-[2px] w-20 mx-auto rounded-full"
            style={{ background: 'var(--accent-strong)' }}
          />

          <p
            className="text-base sm:text-lg leading-relaxed max-w-lg mx-auto"
            style={{ color: 'var(--text-muted)' }}
          >
            Our very first solo outing — just the two of us stepping out together to close 2026.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <a
              href="/videos/yajat-nush-2026-recap.mp4"
              download="Yajat-and-Nush-2026-Recap.mp4"
              onClick={() => SoundEngine.pop()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold shadow-lg transition-transform hover:scale-[1.02] active:scale-95"
              style={{
                background: 'var(--accent-strong)',
                color: 'var(--bg-main)',
              }}
            >
              <Download className="w-4 h-4" />
              Download 2026 Recap (9:16 MP4)
            </a>

            <button
              onClick={() => {
                SoundEngine.chime();
                setYearWrappedOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
              style={{
                background: 'var(--bg-main)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-subtle)',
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
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer"
              style={{
                background: 'transparent',
                color: 'var(--text-main)',
                border: '1px solid var(--accent-strong)',
              }}
            >
              <Compass className="w-4 h-4" style={{ color: 'var(--accent-strong)' }} />
              Open Full 2026 Recap
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
