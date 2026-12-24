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
      {/* ── Screen 0: Almost-Blank Quiet Opening ── */}
      <section className="min-h-[calc(100svh-88px)] flex flex-col items-center justify-center px-6 text-center relative">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
          className="max-w-2xl space-y-6"
        >
          <p
            className="font-mono text-[11px] uppercase tracking-[0.28em]"
            style={{ color: 'var(--accent-strong)' }}
          >
            June 22 — December 25, 2026
          </p>

          <h1
            className="font-caveat text-6xl sm:text-7xl md:text-8xl font-bold leading-[0.95]"
            style={{ color: 'var(--text-main)' }}
          >
            Yajat &amp; Nush
          </h1>

          <p
            className="text-sm sm:text-base max-w-md mx-auto leading-relaxed"
            style={{ color: 'var(--text-muted)' }}
          >
            Six quiet, chaotic, unforgettable months — told one screen at a time.
          </p>

          <div className="pt-4">
            <button
              onClick={scrollToFirstChapter}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-mono text-xs font-bold transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer"
              style={{
                background: 'var(--surface)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span>Begin Our 2026 Story</span>
              <ArrowDown className="w-3.5 h-3.5" style={{ color: 'var(--accent-strong)' }} />
            </button>
          </div>
        </motion.div>
      </section>

      {/* ── Screens 1–7: One Full-Screen Chapter at a Time ── */}
      {CHAPTERS.map((chapter) => {
        const hasPhoto = Boolean(chapter.photo);
        return (
          <section
            key={chapter.num}
            id={`chapter-${chapter.num}`}
            className="min-h-[100svh] flex items-center justify-center px-6 py-20 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
              className={`max-w-5xl w-full grid gap-10 md:gap-14 items-center ${
                hasPhoto ? 'md:grid-cols-12' : 'text-center max-w-2xl'
              }`}
            >
              <div className={hasPhoto ? 'md:col-span-6 space-y-5' : 'space-y-5'}>
                <div
                  className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] ${
                    hasPhoto ? '' : 'justify-center'
                  }`}
                  style={{ color: 'var(--accent-strong)' }}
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

              {hasPhoto && (
                <div className="md:col-span-6 flex justify-center">
                  <div
                    className="w-full max-w-sm aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl group"
                    style={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <img
                      src={chapter.photo}
                      alt={chapter.photoAlt || chapter.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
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
        className="min-h-[100svh] flex flex-col items-center justify-center px-6 py-24 border-t text-center"
        style={{
          borderColor: 'var(--border-subtle)',
          background: 'var(--surface)',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
          className="max-w-2xl space-y-6"
        >
          <p
            className="font-mono text-[11px] uppercase tracking-[0.26em]"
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
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold transition-transform hover:scale-[1.02] active:scale-95"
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
              <Play className="w-4 h-4" />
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
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Compass className="w-4 h-4" />
              Open Full 2026 Recap
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
