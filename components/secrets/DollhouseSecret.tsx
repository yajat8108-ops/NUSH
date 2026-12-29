'use client';

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Home } from 'lucide-react';

interface DollhouseSecretProps {
  onClose: () => void;
}

export default function DollhouseSecret({ onClose }: DollhouseSecretProps) {
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'dollhouse-close') {
        onClose();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[200] flex flex-col bg-[#14192b]"
      role="dialog"
      aria-modal="true"
      aria-label="Our Little Dollhouse Secret"
    >
      <div className="flex items-center justify-between px-4 py-2 bg-black/50 backdrop-blur-md border-b border-white/10 text-white">
        <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-bold tracking-wide">
          <Home className="w-4 h-4 text-rose-300" />
          <span>SECRET ROOM · OUR LITTLE DOLLHOUSE</span>
          <span className="hidden sm:inline text-[11px] font-normal text-white/60 ml-2">
            Typed &quot;dollhouse&quot; to unlock · Esc to close
          </span>
        </div>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-rose-500/40 border border-white/15 text-xs font-mono font-bold transition cursor-pointer"
          aria-label="Close Dollhouse"
        >
          <X className="w-3.5 h-3.5" /> Close
        </button>
      </div>

      <iframe
        src="/dollhouse/index.html"
        title="Our Little Dollhouse 3D"
        className="flex-1 w-full h-full border-0"
        allow="autoplay; fullscreen"
      />
    </motion.div>
  );
}
