'use client';

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles } from 'lucide-react';

interface MarzipanValeSecretProps {
  onClose: () => void;
}

export default function MarzipanValeSecret({ onClose }: MarzipanValeSecretProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[200] flex flex-col bg-[#4a2c22]"
      role="dialog"
      aria-modal="true"
      aria-label="Purble Place — Marzipan Vale Secret"
    >
      <div className="flex items-center justify-between px-4 py-2 bg-[#4a2c22] border-b border-white/10 text-[#fff6e6]">
        <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-bold tracking-wide">
          <Sparkles className="w-4 h-4 text-[#f2b34c]" />
          <span>SECRET GAME · PURBLE PALACE (MARZIPAN VALE)</span>
          <span className="hidden sm:inline text-[11px] font-normal text-white/65 ml-2">
            Bakery · Hats · Tiles · Esc to close
          </span>
        </div>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#c4385a] border border-white/15 text-xs font-mono font-bold transition cursor-pointer"
          aria-label="Close Purble Palace"
        >
          <X className="w-3.5 h-3.5" /> Close
        </button>
      </div>

      <iframe
        src="/marzipan-vale/index.html"
        title="Purble Palace — Marzipan Vale 3D"
        className="flex-1 w-full h-full border-0"
        allow="autoplay; fullscreen"
      />
    </motion.div>
  );
}
