'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Play, Sparkles, X, Heart, Film, Calendar } from 'lucide-react';
import { useUniverseStore } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';

type RecapFilter = 'all' | 'edited' | 'indore' | 'diwali' | 'foodfest' | 'samvitya' | 'doomsday';

interface RecapItem {
  id: string;
  src: string;
  title: string;
  date: string;
  caption: string;
  category: Exclude<RecapFilter, 'all'>;
  downloadName?: string;
}

const MILESTONES_2026 = [
  { date: 'June 22, 2026', title: 'The Beginning', desc: 'Fake-dating pact turned into real forever.' },
  { date: 'Aug 22, 2026', title: 'First Actual Kiss', desc: 'Past AB-2 & our all-night 4:23 AM call.' },
  { date: 'Nov 2–3, 2026', title: 'Through Thick & Thin', desc: 'The accident on my way to pick you up.' },
  { date: 'November 2026', title: 'Indore Hackathon Win', desc: 'Our first victory together at Acropolis IEEE CIS.' },
  { date: 'Nov 26–27, 2026', title: 'Food Fest in Traditional', desc: 'Kurtas, camel selfie & golden-hour magic.' },
  { date: 'December 2026', title: 'Samvitya Fairy Lights', desc: 'Matching black jackets, dancing & goofy laughs.' },
  { date: 'Dec 25, 2026', title: 'Avengers: Doomsday', desc: 'Our very first solo outing — just the two of us.' },
];

const RECAP_ITEMS: RecapItem[] = [
  // Edited 9:16 Instagram Story Cards
  {
    id: 'e-golden',
    src: '/photos/recap2026-edited/06-foodfest-golden.jpg',
    title: 'Golden Hour With You',
    date: 'Nov 26–27, 2026',
    caption: 'Romantic 9:16 edit · ready for Instagram Story',
    category: 'edited',
    downloadName: 'Yajat-Nush-FoodFest-Golden.jpg',
  },
  {
    id: 'e-indore',
    src: '/photos/recap2026-edited/04-indore-hackathon-win.jpg',
    title: 'Indore Hackathon Win',
    date: 'November 2026',
    caption: 'Our first hackathon victory together · 9:16 edit',
    category: 'edited',
    downloadName: 'Yajat-Nush-Indore-Win.jpg',
  },
  {
    id: 'e-fairylights',
    src: '/photos/recap2026-edited/09-samvitya-fairylights.jpg',
    title: 'Under The Lights',
    date: 'December 2026',
    caption: 'Samvitya fairy lights · 9:16 edit',
    category: 'edited',
    downloadName: 'Yajat-Nush-Samvitya-Lights.jpg',
  },
  {
    id: 'e-diwali',
    src: '/photos/recap2026-edited/05-diwali-winter-break.jpg',
    title: 'Diwali From Afar',
    date: 'November 2026',
    caption: 'Winter break glow · 9:16 edit',
    category: 'edited',
    downloadName: 'Yajat-Nush-Diwali.jpg',
  },
  {
    id: 'e-kneel',
    src: '/photos/recap2026-edited/12-samvitya-kneel.jpg',
    title: 'My Favorite Laugh',
    date: 'December 2026',
    caption: 'Down on one knee · 9:16 edit',
    category: 'edited',
    downloadName: 'Yajat-Nush-Kneel.jpg',
  },
  {
    id: 'e-embrace',
    src: '/photos/recap2026-edited/13-samvitya-embrace.jpg',
    title: 'Home In Your Arms',
    date: 'December 2026',
    caption: 'Samvitya night · 9:16 edit',
    category: 'edited',
    downloadName: 'Yajat-Nush-Embrace.jpg',
  },
  // Original photos by chapter
  {
    id: 'indore-1',
    src: '/photos/recap2026/hackathon-squidgame.jpg',
    title: 'Squid Game Cutout',
    date: 'Nov 2026 · Indore',
    caption: 'Acropolis Institute (IEEE CIS) — first hackathon win!',
    category: 'indore',
  },
  {
    id: 'diwali-1',
    src: '/photos/recap2026/diwali-makeup.jpg',
    title: 'Diwali Glow at Home',
    date: 'Nov 2026 · Winter Break',
    caption: 'Outshining every single diya across the screen.',
    category: 'diwali',
  },
  {
    id: 'ff-1',
    src: '/photos/recap2026/foodfest-traditional-golden.jpg',
    title: 'Golden Hour Glance',
    date: 'Nov 26–27, 2026',
    caption: 'Food Fest in traditional fits.',
    category: 'foodfest',
  },
  {
    id: 'ff-2',
    src: '/photos/recap2026/foodfest-traditional-1.jpg',
    title: 'Pure Comfort',
    date: 'Nov 26–27, 2026',
    caption: 'Two days that brought us closer than ever.',
    category: 'foodfest',
  },
  {
    id: 'ff-3',
    src: '/photos/recap2026/foodfest-traditional-camel.jpg',
    title: 'The Camel Selfie',
    date: 'Nov 26–27, 2026',
    caption: 'Making unforgettable memories everywhere we go.',
    category: 'foodfest',
  },
  {
    id: 'sv-1',
    src: '/photos/recap2026/samvitya-fairylights-2.jpg',
    title: 'Holding Hands',
    date: 'Dec 2026 · Samvitya',
    caption: 'Warm lights overhead, your hand in mine.',
    category: 'samvitya',
  },
  {
    id: 'sv-2',
    src: '/photos/recap2026/samvitya-dancing.jpg',
    title: 'Save Me Every Dance',
    date: 'Dec 2026 · Samvitya',
    caption: 'Spinning and laughing under the fairy lights.',
    category: 'samvitya',
  },
  {
    id: 'sv-3',
    src: '/photos/recap2026/samvitya-forehead.jpg',
    title: 'Quiet Little Forever',
    date: 'Dec 2026 · Samvitya',
    caption: 'Foreheads touching, hearts completely calm.',
    category: 'samvitya',
  },
  {
    id: 'sv-4',
    src: '/photos/recap2026/samvitya-kneel.jpg',
    title: 'Down On One Knee',
    date: 'Dec 2026 · Samvitya',
    caption: 'Just to see you laugh like that.',
    category: 'samvitya',
  },
  {
    id: 'sv-5',
    src: '/photos/recap2026/samvitya-embrace.jpg',
    title: 'Home In Your Arms',
    date: 'Dec 2026 · Samvitya',
    caption: 'The way you look at me changes everything.',
    category: 'samvitya',
  },
  {
    id: 'sv-6',
    src: '/photos/recap2026/samvitya-hibiscus.jpg',
    title: 'A Red Hibiscus',
    date: 'Dec 2026 · Samvitya',
    caption: 'Still not as pretty as that smile.',
    category: 'samvitya',
  },
  {
    id: 'sv-7',
    src: '/photos/recap2026/samvitya-goofy.jpg',
    title: 'My Goofy Best Friend',
    date: 'Dec 2026 · Samvitya',
    caption: 'Zero filter, 100% us.',
    category: 'samvitya',
  },
];

const VIDEO_MOMENTS = [
  {
    src: '/videos/recap2026/foodfest-clip-1.mp4',
    title: 'Food Fest · Moment I',
    date: 'Nov 26–27, 2026',
    caption: 'Traditional outfits & pure joy',
  },
  {
    src: '/videos/recap2026/foodfest-clip-2.mp4',
    title: 'Food Fest · Moment II',
    date: 'Nov 26–27, 2026',
    caption: 'Evening lights & endless laughter',
  },
  {
    src: '/videos/recap2026/samvitya-clip.mp4',
    title: 'Samvitya · Live Clip',
    date: 'December 2026',
    caption: 'Our favorite campus night',
  },
];

const FILTERS: { id: RecapFilter; label: string }[] = [
  { id: 'all', label: 'All Moments' },
  { id: 'edited', label: 'Edited 9:16' },
  { id: 'indore', label: 'Indore Win' },
  { id: 'diwali', label: 'Diwali' },
  { id: 'foodfest', label: 'Food Fest' },
  { id: 'samvitya', label: 'Samvitya' },
  { id: 'doomsday', label: 'Doomsday (Dec 25)' },
];

export default function Recap2026Section() {
  const { setYearWrappedOpen } = useUniverseStore();
  const [filter, setFilter] = useState<RecapFilter>('all');
  const [lightboxItem, setLightboxItem] = useState<RecapItem | null>(null);
  const [cloudDoomsdayItems, setCloudDoomsdayItems] = useState<RecapItem[]>([]);

  // Live pull any photos tagged "doomsday" from the online database (Cloudinary + sync/photos.json)
  useEffect(() => {
    let active = true;
    fetch('/api/sync?key=photos', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.data)) return;
        const matched: RecapItem[] = data.data
          .filter(
            (p: any) =>
              p?.url &&
              typeof p?.caption === 'string' &&
              /doomsday|avengers|outing/i.test(p.caption)
          )
          .map((p: any) => ({
            id: `cloud-${p.id}`,
            src: p.url,
            title: p.caption || 'Avengers: Doomsday',
            date: 'Dec 25, 2026 · Cloud Sync',
            caption: 'Synced live from our online photo database',
            category: 'doomsday' as const,
          }));
        setCloudDoomsdayItems(matched);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const allItems = [...cloudDoomsdayItems, ...RECAP_ITEMS];
  const visibleItems =
    filter === 'all' ? allItems : allItems.filter((i) => i.category === filter);

  return (
    <div
      id="recap-2026"
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-20 space-y-16 font-nunito"
    >
      {/* ── Editorial Hero Banner ── */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
        className="editorial-card rounded-3xl p-6 sm:p-10 md:p-12 overflow-hidden relative"
      >
        <div className="grid md:grid-cols-12 gap-8 md:gap-10 items-center">
          <div className="md:col-span-7 space-y-5">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-[0.16em]"
              style={{
                background: 'var(--surface)',
                color: 'var(--accent-strong)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              2026 Year in Review · June – Dec
            </div>

            <h1
              className="font-caveat text-5xl sm:text-6xl md:text-7xl leading-[0.98] font-bold"
              style={{ color: 'var(--text-main)' }}
            >
              Our 2026 Recap
            </h1>

            <p
              className="text-sm sm:text-base leading-relaxed max-w-xl"
              style={{ color: 'var(--text-muted)' }}
            >
              Six unforgettable months wrapped into one quiet keepsake — from our first
              hackathon win in Indore and traditional Food Fest evenings, through Samvitya
              fairy lights, to our very first solo outing watching{' '}
              <span className="font-semibold" style={{ color: 'var(--text-main)' }}>
                Avengers: Doomsday
              </span>{' '}
              on December 25.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/videos/yajat-nush-2026-recap.mp4"
                download="Yajat-and-Nush-2026-Recap.mp4"
                onClick={() => SoundEngine.pop()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold shadow-lg transition-transform hover:scale-[1.02]"
                style={{
                  background: 'var(--accent-strong)',
                  color: 'var(--bg-main)',
                }}
              >
                <Download className="w-4 h-4" />
                Download Insta Recap (9:16 MP4)
              </a>

              <button
                onClick={() => {
                  SoundEngine.chime();
                  setYearWrappedOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-mono text-xs font-bold transition-transform hover:scale-[1.02] cursor-pointer"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--text-main)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Play className="w-4 h-4" />
                Launch Wrapped Stories
              </button>
            </div>
          </div>

          {/* Live 9:16 Recap Video Preview */}
          <div className="md:col-span-5 flex justify-center">
            <div
              className="w-full max-w-[260px] aspect-[9/16] rounded-[28px] overflow-hidden shadow-2xl relative"
              style={{
                border: '2px solid var(--accent-soft)',
                background: '#160f0d',
              }}
            >
              <video
                src="/videos/yajat-nush-2026-recap.mp4"
                controls
                playsInline
                poster="/photos/recap2026-edited/00-intro-2026.jpg"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Chapter Milestones Strip ── */}
      <section className="space-y-5">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-4 h-4" style={{ color: 'var(--accent-strong)' }} />
          <h2
            className="text-xs font-mono font-bold uppercase tracking-[0.18em]"
            style={{ color: 'var(--text-muted)' }}
          >
            Key Chapters of 2026
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MILESTONES_2026.map((m, idx) => (
            <motion.div
              key={m.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: idx * 0.04, ease: [0.23, 1, 0.32, 1] }}
              className="editorial-card rounded-2xl p-5 flex flex-col justify-between gap-2"
            >
              <span
                className="text-[11px] font-mono font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent-strong)' }}
              >
                {m.date}
              </span>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-main)' }}>
                {m.title}
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {m.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Filterable 2026 Photo & Edited Cards Gallery ── */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Heart className="w-4 h-4" style={{ color: 'var(--accent-strong)' }} />
              <span
                className="text-xs font-mono font-bold uppercase tracking-[0.18em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Memories &amp; Romantic 9:16 Edits
              </span>
            </div>
            <h2
              className="font-caveat text-4xl sm:text-5xl font-bold"
              style={{ color: 'var(--text-main)' }}
            >
              Frames Worth Keeping
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    SoundEngine.click();
                    setFilter(f.id);
                  }}
                  className="relative px-3.5 py-1.5 rounded-full text-xs font-mono font-bold transition-colors cursor-pointer"
                  style={{
                    color: active ? 'var(--bg-main)' : 'var(--text-main)',
                    border: `1px solid ${active ? 'transparent' : 'var(--border-subtle)'}`,
                    background: active ? 'transparent' : 'var(--surface)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="recapActiveFilterPill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-full z-0"
                      style={{ background: 'var(--accent-strong)' }}
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {visibleItems.length === 0 && filter === 'doomsday' && (
          <div
            className="editorial-card rounded-3xl p-10 text-center space-y-2"
            style={{ color: 'var(--text-muted)' }}
          >
            <p className="font-caveat text-3xl font-bold" style={{ color: 'var(--text-main)' }}>
              December 25, 2026 · Avengers: Doomsday
            </p>
            <p className="text-sm max-w-md mx-auto">
              Upload any photo in the Gallery with &ldquo;Doomsday&rdquo; in the caption and it will
              sync here automatically from our online database.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          <AnimatePresence mode="popLayout">
            {visibleItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                className="editorial-card rounded-2xl overflow-hidden group cursor-pointer flex flex-col"
                onClick={() => {
                  SoundEngine.pop();
                  setLightboxItem(item);
                }}
              >
                <div className="aspect-[3/4] overflow-hidden relative bg-black/20">
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p
                      className="text-[10px] font-mono uppercase tracking-wider font-bold"
                      style={{ color: 'var(--accent-strong)' }}
                    >
                      {item.date}
                    </p>
                    <h3
                      className="text-sm font-bold leading-snug mt-0.5"
                      style={{ color: 'var(--text-main)' }}
                    >
                      {item.title}
                    </h3>
                  </div>

                  {item.downloadName && (
                    <a
                      href={item.src}
                      download={item.downloadName}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl font-mono text-[10px] font-bold transition-colors"
                      style={{
                        background: 'var(--surface)',
                        color: 'var(--accent-strong)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Download className="w-3 h-3" />
                      Save 9:16 Card
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </section>

      {/* ── Live Video Moments Strip ── */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4" style={{ color: 'var(--accent-strong)' }} />
          <h2
            className="text-xs font-mono font-bold uppercase tracking-[0.18em]"
            style={{ color: 'var(--text-muted)' }}
          >
            Original 2026 Video Clips
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {VIDEO_MOMENTS.map((vid) => (
            <div key={vid.src} className="editorial-card rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[9/16] max-h-[420px] w-full bg-black">
                <video
                  src={vid.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-1">
                <span
                  className="text-[10px] font-mono font-bold uppercase tracking-wider"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  {vid.date}
                </span>
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                  {vid.title}
                </h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {vid.caption}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Lightbox Modal ── */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxItem(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="editorial-card rounded-3xl overflow-hidden max-w-lg w-full max-h-[90vh] flex flex-col"
            >
              <div className="relative bg-black/40 flex items-center justify-center overflow-hidden max-h-[65vh]">
                <img
                  src={lightboxItem.src}
                  alt={lightboxItem.title}
                  className="max-h-[65vh] w-auto object-contain"
                />
                <button
                  onClick={() => setLightboxItem(null)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <span
                    className="text-[10px] font-mono font-bold uppercase tracking-wider"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    {lightboxItem.date}
                  </span>
                  <h3 className="text-lg font-bold" style={{ color: 'var(--text-main)' }}>
                    {lightboxItem.title}
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {lightboxItem.caption}
                  </p>
                </div>
                <a
                  href={lightboxItem.src}
                  download={lightboxItem.downloadName || `${lightboxItem.id}.jpg`}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-mono text-xs font-bold"
                  style={{
                    background: 'var(--accent-strong)',
                    color: 'var(--bg-main)',
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  Save
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
