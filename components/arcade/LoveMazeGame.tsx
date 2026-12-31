'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useUniverseStore } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';

const LoveMaze3D = dynamic(() => import('./LoveMaze3D'), { ssr: false });

// 9x9 Maze Layout (0 = path, 1 = wall, 2 = inside joke dead-end)
const MAZE_GRID = [
  [0, 0, 1, 0, 0, 0, 1, 2, 0],
  [1, 0, 1, 0, 1, 0, 1, 0, 1],
  [0, 0, 0, 0, 1, 0, 0, 0, 0],
  [0, 1, 1, 0, 1, 1, 1, 1, 0],
  [0, 2, 1, 0, 0, 0, 0, 1, 0],
  [1, 0, 1, 1, 1, 1, 0, 1, 0],
  [0, 0, 0, 2, 1, 0, 0, 0, 0],
  [0, 1, 1, 0, 1, 0, 1, 1, 0],
  [0, 0, 0, 0, 0, 0, 1, 2, 0], // Exit at (8, 8)
];

const DEAD_END_ROASTS: Record<string, string> = {
  '0,7': 'Bro thought this was the shortcut 😭',
  '4,1': 'You really thought I was hiding here? 😂',
  '6,3': 'Wrong way! AB-1 guards are chasing you 💀',
  '8,7': 'Almost there... but this is a wall! 😭',
};

const INITIAL_STARS = [
  { r: 2, c: 2, collected: false },
  { r: 0, c: 4, collected: false },
  { r: 4, c: 5, collected: false },
  { r: 6, c: 1, collected: false },
  { r: 8, c: 4, collected: false },
];

export default function LoveMazeGame() {
  const { setLoveMazeCompleted } = useUniverseStore();
  const [playerPos, setPlayerPos] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [gameWon, setGameWon] = useState(false);
  const [roastMessage, setRoastMessage] = useState<string | null>(null);
  const [topView, setTopView] = useState(false);
  const [collectibles, setCollectibles] = useState(INITIAL_STARS);

  const roastKeys = useMemo(() => Object.keys(DEAD_END_ROASTS), []);
  const collectedCount = collectibles.filter((c) => c.collected).length;

  // Timer
  useEffect(() => {
    if (!startTime || gameWon) return;
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime, gameWon]);

  const movePlayer = useCallback(
    (dr: number, dc: number) => {
      if (gameWon) return;
      if (!startTime) setStartTime(Date.now());

      const nextR = playerPos.r + dr;
      const nextC = playerPos.c + dc;

      if (nextR < 0 || nextR >= MAZE_GRID.length || nextC < 0 || nextC >= MAZE_GRID[0].length) {
        return;
      }
      if (MAZE_GRID[nextR][nextC] === 1) {
        SoundEngine.error();
        return;
      }

      SoundEngine.pop();
      setPlayerPos({ r: nextR, c: nextC });
      setMoves((m) => m + 1);

      // Collect golden star pickup
      setCollectibles((prev) =>
        prev.map((item) => {
          if (!item.collected && item.r === nextR && item.c === nextC) {
            SoundEngine.chime();
            return { ...item, collected: true };
          }
          return item;
        })
      );

      // Dead end roast toast
      const key = `${nextR},${nextC}`;
      if (DEAD_END_ROASTS[key]) {
        setRoastMessage(DEAD_END_ROASTS[key]);
        setTimeout(() => setRoastMessage(null), 2500);
      }

      // Goal check (8, 8)
      if (nextR === 8 && nextC === 8) {
        setGameWon(true);
        setLoveMazeCompleted();
        SoundEngine.confettiPop();
        confetti({
          particleCount: 100,
          spread: 100,
          origin: { x: 0.5, y: 0.5 },
          colors: ['#FF5C8E', '#FFDD8C', '#B9AEF5'],
        });
      }
    },
    [playerPos, gameWon, startTime, setLoveMazeCompleted]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        movePlayer(-1, 0);
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        movePlayer(1, 0);
      } else if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        e.preventDefault();
        movePlayer(0, -1);
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        movePlayer(0, 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movePlayer]);

  const restartGame = () => {
    setPlayerPos({ r: 0, c: 0 });
    setMoves(0);
    setStartTime(null);
    setElapsedTime(0);
    setGameWon(false);
    setRoastMessage(null);
    setCollectibles(INITIAL_STARS.map((s) => ({ ...s, collected: false })));
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-gradient-to-b from-[#1c182b] to-[#120f1a] rounded-3xl border border-[var(--pink)]/30 p-5 shadow-2xl text-white font-nunito select-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 mb-4">
        <div>
          <h3 className="font-bold text-lg text-[var(--butter)] font-mono flex items-center gap-2">
            <span>🧭</span> LOVE MAZE 3D
          </h3>
          <p className="text-xs text-[var(--pink)]">Guide Yajat through the 3D campus hedge maze to Nush</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <button
            onClick={() => { SoundEngine.click(); setTopView((v) => !v); }}
            className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full border border-white/15 transition-colors"
          >
            {topView ? '🎥 Follow Cam' : '🗺️ Top View'}
          </button>
          <span className="bg-white/10 px-2.5 py-1 rounded-full">⭐ {collectedCount}/{INITIAL_STARS.length}</span>
          <span className="bg-white/10 px-2.5 py-1 rounded-full">Moves: {moves}</span>
          <span className="bg-white/10 px-2.5 py-1 rounded-full">⏱️ {elapsedTime}s</span>
        </div>
      </div>

      {/* Interactive 3D Maze Viewport */}
      <div
        data-preserve-dark="true"
        className="relative w-full h-[320px] sm:h-[370px] mx-auto rounded-2xl border border-white/20 shadow-inner overflow-hidden"
        style={{ backgroundColor: '#130d1e' }}
      >
        <LoveMaze3D
          grid={MAZE_GRID}
          playerPos={playerPos}
          goalPos={{ r: 8, c: 8 }}
          won={gameWon}
          topView={topView}
          roastKeys={roastKeys}
          collectibles={collectibles}
        />

        <span
          className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono px-2.5 py-0.5 rounded-full pointer-events-none"
          style={{ backgroundColor: 'rgba(12,8,22,0.7)', color: 'rgba(255,255,255,0.9)' }}
        >
          WASD / Arrows or D-pad to walk · Find Nush under the glowing arch
        </span>

        {/* Floating Dead-End Toast */}
        <AnimatePresence>
          {roastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute inset-x-4 top-3 bg-red-950/90 border border-red-400/70 !text-white text-xs font-bold text-center py-2 px-3 rounded-xl shadow-xl z-20"
            >
              {roastMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Win Overlay */}
        <AnimatePresence>
          {gameWon && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-x-4 bottom-4 z-30 rounded-2xl p-4 text-center border border-white/20 backdrop-blur-md"
              style={{ backgroundColor: 'rgba(18,11,31,0.88)', color: '#ffffff' }}
            >
              <h4 className="text-lg font-bold font-mono mb-1" style={{ color: '#ffe17d' }}>
                🎉 YOU FOUND NUSH!
              </h4>
              <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.88)' }}>
                {moves} moves · {elapsedTime}s · ⭐ {collectedCount}/{INITIAL_STARS.length} stars collected
              </p>
              <button
                onClick={restartGame}
                className="px-5 py-2 rounded-full font-bold text-xs shadow hover:scale-105 transition-transform"
                style={{ background: 'linear-gradient(90deg, #ff5c8a, #b56cff)', color: '#ffffff' }}
              >
                Play Again 🔄
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls D-Pad */}
      <div className="mt-4 flex items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-1.5">
          <button
            onClick={() => movePlayer(-1, 0)}
            className="w-11 h-11 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl flex items-center justify-center active:scale-95 text-base"
            aria-label="Move Up"
          >
            ▲
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => movePlayer(0, -1)}
              className="w-11 h-11 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl flex items-center justify-center active:scale-95 text-base"
              aria-label="Move Left"
            >
              ◀
            </button>
            <button
              onClick={() => movePlayer(1, 0)}
              className="w-11 h-11 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl flex items-center justify-center active:scale-95 text-base"
              aria-label="Move Down"
            >
              ▼
            </button>
            <button
              onClick={() => movePlayer(0, 1)}
              className="w-11 h-11 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl flex items-center justify-center active:scale-95 text-base"
              aria-label="Move Right"
            >
              ▶
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
