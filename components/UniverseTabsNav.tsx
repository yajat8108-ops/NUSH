'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useUniverseStore, UniverseTab } from '@/lib/universeStore';
import { usePresenceStore } from '@/lib/presenceStore';
import { useStore } from '@/lib/store';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';

interface TabItem {
  id: UniverseTab;
  label: string;
  icon: string;
  badge?: string;
  description: string;
}

export const TABS: TabItem[] = [
  {
    id: 'story',
    label: 'Story',
    icon: '💖',
    badge: 'Our Love',
    description: 'Hero, Origin Story, The Kiss & Love Letter',
  },
  {
    id: 'recap',
    label: '2026 Recap',
    icon: '✨',
    badge: 'Wrapped',
    description: '2026 Highlights, Edited 9:16 Photos & Downloadable Insta Recap Video',
  },
  {
    id: 'timeline',
    label: 'Timeline',
    icon: '⏳',
    badge: 'Milestones',
    description: 'Campus Map, Stargazing, Constellations & Four Seasons',
  },
  {
    id: 'gallery',
    label: 'Gallery',
    icon: '📸',
    badge: '35mm & 3D',
    description: 'Filmstrip, Cloud Photos, Corkboard, Dorm Room & Mixtape',
  },
  {
    id: 'games',
    label: 'Arcade',
    icon: '🎮',
    badge: '14 Games',
    description: 'Love Arcade, Quiz, Trivia, Date Simulator & Ask Yajat',
  },
  {
    id: 'vault',
    label: 'Vault',
    icon: '💌',
    badge: '365 Notes',
    description: '60 Reasons, 365 Jar, Two-Way Vault, Open When & Sanctuary',
  },
  {
    id: 'sorry',
    label: 'Sorry 🥺',
    icon: '🧸',
    badge: 'Apology',
    description: "I'm Sorry: Apology Letter, Promises & Healing Sanctuary",
  },
];

export default function UniverseTabsNav() {
  const {
    activeTab,
    setActiveTab,
    streakCount,
    getExplorationPercent,
    soundtrackPlaying,
    toggleSoundtrack,
    isCamcorderOn,
    setCamcorderOn,
    checkAndUpdateStreak,
  } = useUniverseStore();

  const { theme, toggleTheme } = useStore();
  const { sendHeartbeatPing, myRole } = usePresenceStore();

  const navRef = useRef<HTMLElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [heartSending, setHeartSending] = useState(false);

  useEffect(() => {
    checkAndUpdateStreak();
  }, [checkAndUpdateStreak]);

  // Sync with URL query or hash on load & hashchange
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleHashOrQuery = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const queryTab = searchParams.get('tab') as UniverseTab | null;
      const hashTab = window.location.hash.replace('#', '') as UniverseTab | null;

      const validTabs: UniverseTab[] = ['story', 'recap', 'timeline', 'gallery', 'games', 'vault', 'sorry'];
      const target = (queryTab && validTabs.includes(queryTab)) ? queryTab :
                     (hashTab && validTabs.includes(hashTab)) ? hashTab : null;

      if (target && target !== activeTab) {
        setActiveTab(target);
      }
    };

    handleHashOrQuery();
    window.addEventListener('hashchange', handleHashOrQuery);
    return () => window.removeEventListener('hashchange', handleHashOrQuery);
  }, [activeTab, setActiveTab]);

  // Keep active tab in view horizontally on mobile
  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeTab]);

  const handleSelectTab = (tabId: UniverseTab) => {
    SoundEngine.click();
    setActiveTab(tabId);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${tabId}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Listen for user typing "sorry" anywhere on the keyboard to instantly open the sorry section
  useEffect(() => {
    let keyBuffer = '';
    const handleKeyDetection = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in form inputs, textareas, or contenteditables
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) {
        return;
      }

      if (e.key && e.key.length === 1) {
        keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-10);
        if (keyBuffer.endsWith('sorry')) {
          keyBuffer = '';
          handleSelectTab('sorry');
          SoundEngine.pop();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDetection);
    return () => window.removeEventListener('keydown', handleKeyDetection);
  }, []);

  const handleSendLoveCTA = async () => {
    SoundEngine.heartbeat();
    setHeartSending(true);
    sendHeartbeatPing();

    confetti({
      particleCount: 45,
      spread: 60,
      origin: { x: 0.85, y: 0.1 },
      colors: ['#FF5C8E', '#FFDD8C', '#B9AEF5', '#FF9EC9'],
    });

    // Also trigger Android local notification test if running inside WebView
    if (typeof window !== 'undefined' && (window as any).AndroidBridge?.testLocalNotification) {
      try {
        (window as any).AndroidBridge.testLocalNotification(
          'Calculator',
          '💓 Heartbeat sent to your partner!'
        );
      } catch (_) {}
    }

    setTimeout(() => setHeartSending(false), 2000);
  };

  const percent = getExplorationPercent();
  const [headerHeight, setHeaderHeight] = useState<number>(100);

  // Dynamically measure header height so the spacer is pixel-perfect on all screen sizes
  useEffect(() => {
    if (!navRef.current) return;
    const updateHeight = () => {
      if (navRef.current) {
        setHeaderHeight(navRef.current.offsetHeight);
      }
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(navRef.current);
    window.addEventListener('resize', updateHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  return (
    <>
      <header
        ref={navRef}
        aria-label="Universe Header & Navigation"
        className="fixed top-0 left-0 right-0 z-50 w-full select-none border-b print:hidden"
        style={{
          background: 'var(--bg-main)',
          borderColor: 'var(--border-subtle)',
          boxShadow: '0 8px 28px rgba(0,0,0,0.18)',
        }}
      >
      {/* TIER 1: TOP UTILITY STRIP */}
      <div
        className="w-full border-b text-[10px] sm:text-xs font-mono py-1.5 px-3 sm:px-6"
        style={{
          background: theme === 'dark' ? '#493027' : '#C77D91',
          borderColor: 'var(--border-subtle)',
          color: theme === 'dark' ? '#CBB39B' : '#FFF5F5',
        }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Romantic Greeting */}
          <div className="flex items-center gap-2 truncate">
            <span
              className="inline-block w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: theme === 'dark' ? '#D6B98C' : '#FFF5F5' }}
            />
            <span
              className="sm:hidden font-bold tracking-wide truncate"
              style={{ color: theme === 'dark' ? '#F4ECE4' : '#FFF5F5' }}
            >
              Nush &amp; Yajat
            </span>
            <span
              className="hidden sm:inline font-bold tracking-wide truncate"
              style={{ color: theme === 'dark' ? '#F4ECE4' : '#FFF5F5' }}
            >
              Welcome to Yajat &amp; Nush&apos;s Infinite Universe
            </span>
          </div>

          {/* Right: Quick Stats & Milestone */}
          <div className="flex items-center gap-3 sm:gap-5 flex-shrink-0">
            <div className="flex items-center gap-1">
              <span>📅</span>
              <span className="hidden sm:inline">Since:</span>
              <span className="font-bold" style={{ color: theme === 'dark' ? '#F4ECE4' : '#FFF5F5' }}>
                June 22<span className="hidden sm:inline">, 2026</span>
              </span>
            </div>

            <div className="flex items-center gap-1">
              <span>🔥</span>
              <span className="font-bold" style={{ color: theme === 'dark' ? '#F4ECE4' : '#FFF5F5' }}>{streakCount}d</span>
              <span className="hidden sm:inline">streak</span>
            </div>

            <div className="hidden md:flex items-center gap-1">
              <span>🌌</span>
              <span>Explored:</span>
              <span className="font-bold" style={{ color: theme === 'dark' ? '#D6B98C' : '#F4D5DC' }}>{percent}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* TIER 2: MAIN NAVIGATION BAR */}
      <div className="w-full" style={{ background: theme === 'dark' ? '#211713' : '#F4D5DC' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-5">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
            
            {/* 1. LEFT: Sleek Brand Logo */}
            <div
              onClick={() => handleSelectTab('story')}
              className="flex items-center gap-2 cursor-pointer group flex-shrink-0"
              title="Go to Our Story"
            >
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span className="text-sm sm:text-base">💖</span>
              </div>

              <div className="flex flex-col leading-none">
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-extrabold text-sm sm:text-lg tracking-wider font-sans"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    NUSH
                  </span>
                  <span
                    className="text-[9px] font-mono px-1.5 py-0.5 rounded uppercase tracking-wider font-bold"
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--text-main)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    &amp; Yajat
                  </span>
                </div>
                <span
                  className="hidden sm:block text-[9px] font-mono tracking-[0.2em] uppercase mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  2026 Universe
                </span>
              </div>
            </div>

            {/* 2. CENTER: Single-Line Tabs Navigation (Desktop) */}
            <nav className="hidden lg:flex items-center justify-center gap-0.5 flex-nowrap">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleSelectTab(tab.id)}
                    className="relative px-2.5 py-2 rounded-xl font-mono text-[11px] font-bold tracking-wide uppercase whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center gap-1.5"
                    style={{
                      color: isActive ? 'var(--bg-main)' : 'var(--text-muted)',
                    }}
                    title={tab.description}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeUniverseHeaderPill"
                        className="absolute inset-0 rounded-xl z-0"
                        style={{
                          background: 'var(--accent-strong)',
                          boxShadow: '0 4px 16px rgba(0,0,0,0.22)',
                        }}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}

                    <span className="relative z-10 text-xs leading-none">{tab.icon}</span>
                    <span className="relative z-10 leading-none">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* 3. RIGHT: Quick Control Icons + "Love" CTA */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              {/* Soundtrack Toggle */}
              <button
                onClick={() => {
                  SoundEngine.click();
                  toggleSoundtrack();
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-xs sm:text-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  background: soundtrackPlaying ? 'var(--accent-strong)' : 'var(--surface)',
                  color: soundtrackPlaying ? 'var(--bg-main)' : 'var(--text-main)',
                  border: '1px solid var(--border-subtle)',
                }}
                title={soundtrackPlaying ? 'Pause Soundtrack' : 'Play Soundtrack'}
                aria-label="Toggle Soundtrack"
              >
                {soundtrackPlaying ? '🔊' : '🔈'}
              </button>

              {/* Theme Toggle */}
              <button
                onClick={() => {
                  SoundEngine.pop();
                  toggleTheme();
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-xs sm:text-sm hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                style={{
                  background: 'var(--surface)',
                  color: 'var(--accent-strong)',
                  border: '1px solid var(--border-subtle)',
                }}
                title={theme === 'dark' ? 'Switch to Blush of Eternity (Light)' : 'Switch to Midnight Romance (Dark)'}
                aria-label="Toggle Theme"
              >
                {theme === 'dark' ? '✨' : '🌸'}
              </button>

              {/* Camcorder Toggle */}
              <button
                onClick={() => {
                  SoundEngine.click();
                  setCamcorderOn(!isCamcorderOn);
                }}
                className="hidden sm:flex w-9 h-9 rounded-xl items-center justify-center text-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  background: isCamcorderOn ? '#A65F73' : 'var(--surface)',
                  color: isCamcorderOn ? '#FFF5F5' : 'var(--text-main)',
                  border: '1px solid var(--border-subtle)',
                }}
                title={isCamcorderOn ? 'Exit Camcorder' : 'Vintage Camcorder Mode'}
                aria-label="Toggle Camcorder Mode"
              >
                🎥
              </button>

              {/* "Love" CTA Button */}
              <button
                onClick={handleSendLoveCTA}
                disabled={heartSending}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl font-mono font-bold text-xs tracking-wider uppercase active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
                style={{
                  background: 'var(--accent-strong)',
                  color: 'var(--bg-main)',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.22)',
                }}
                title="Send an instant heartbeat to partner!"
              >
                <span className={heartSending ? 'animate-ping' : ''}>💓</span>
                <span>{heartSending ? 'Sent!' : 'Love'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* MOBILE TAB STRIP (< lg) */}
        <div
          className="lg:hidden relative w-full border-t"
          style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-main)' }}
        >
          <div className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto no-scrollbar scroll-smooth">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={isActive ? activeBtnRef : null}
                  onClick={() => handleSelectTab(tab.id)}
                  className="relative flex items-center gap-1 px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer flex-shrink-0"
                  style={{
                    color: isActive ? 'var(--bg-main)' : 'var(--text-muted)',
                  }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeUniverseMobileTabPill"
                      className="absolute inset-0 rounded-lg z-0"
                      style={{ background: 'var(--accent-strong)' }}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 text-xs leading-none">{tab.icon}</span>
                  <span className="relative z-10 tracking-wide uppercase leading-none">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
    {/* Dynamic pixel-perfect spacer so the content starts right below the fixed header */}
    <div
      style={{ height: `${headerHeight}px` }}
      className="w-full pointer-events-none transition-all duration-150"
      aria-hidden="true"
    />
  </>
  );
}
