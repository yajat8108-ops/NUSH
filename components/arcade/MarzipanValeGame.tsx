'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Maximize2, Minimize2, ExternalLink } from 'lucide-react';

export default function MarzipanValeGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        const el = containerRef.current;
        if (el?.requestFullscreen && !document.fullscreenElement) {
          el.requestFullscreen().catch(() => {});
        }
      } catch {}
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {}
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[160] bg-[#bfe0f2] flex flex-col'
          : 'rounded-3xl overflow-hidden border-2 border-[#e7cfa8] bg-[#fff6e6] shadow-2xl flex flex-col'
      }
    >
      <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#4a2c22] text-[#fff6e6] font-mono text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base">🏘️</span>
          <span className="font-bold truncate">Marzipan Vale</span>
          <span className="hidden sm:inline text-[10px] text-[#ffe2b4]/85">
            · 3D Cozy Village (Bakery · Hats · Tiles)
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href="/marzipan-vale/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold transition"
            title="Open in new tab"
          >
            <ExternalLink className="w-3 h-3" />
            <span className="hidden sm:inline">Full Tab</span>
          </a>
          <button
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#c4385a] hover:bg-[#d9486b] text-white text-[11px] font-bold transition cursor-pointer"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      <iframe
        src="/marzipan-vale/index.html"
        title="Marzipan Vale 3D Village Games"
        className={isFullscreen ? 'flex-1 w-full h-full border-0' : 'w-full h-[560px] sm:h-[620px] border-0'}
        allow="autoplay; fullscreen"
      />
    </div>
  );
}
