'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Home, RotateCcw } from 'lucide-react';

interface StickmanPausedOverlayProps {
  onResume: () => void;
  onHome: () => void;
  onRestart: () => void;
}

export function StickmanPausedOverlay({ onResume, onHome, onRestart }: StickmanPausedOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 text-[#F4ECE4]"
    >
      <h3 className="font-caveat text-5xl font-bold">Paused</h3>
      <div className="flex items-center gap-3">
        <button
          onClick={onResume}
          className="px-6 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer bg-[#D6B98C] text-[#211713]"
        >
          Resume
        </button>
        <button
          onClick={onHome}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer bg-white/10 border border-white/20 text-white"
        >
          <Home className="w-3.5 h-3.5" /> Home &amp; Upgrades
        </button>
        <button
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-mono text-xs font-bold cursor-pointer bg-rose-600/80 text-white"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Restart
        </button>
      </div>
    </motion.div>
  );
}
