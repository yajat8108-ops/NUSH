'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useUniverseStore } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';

const LoveMaze3D = dynamic(() => import('./LoveMaze3D'), { ssr: false });

const ROAST_LINES = [
  'Bro thought this was the shortcut 😭',
  'You really thought I was hiding here? 😂',
  'Wrong way! AB-1 guards are chasing you 💀',
  'Almost there... classic wrong turn! 😭',
  'Even the library CCTV saw that detour 👀',
  '2 AM Maggi is getting cold, hurry up! 🍜',
];

const LEVEL_NAMES = [
  'Central Library Hedges',
  'Open Audi Courtyard',
  'Nighttime AB-1 → GB-2',
  'Infinite Campus Labyrinth',
];

interface GeneratedMaze {
  grid: number[][];
  goal: { r: number; c: number };
  stars: { r: number; c: number; collected: boolean }[];
  roasts: Record<string, string>;
  key: string;
}

function getLevelSize(level: number): number {
  if (level <= 1) return 9;
  if (level === 2) return 11;
  if (level === 3) return 13;
  return 15;
}

function getLevelStarCount(level: number): number {
  if (level <= 1) return 4;
  if (level === 2) return 6;
  if (level === 3) return 8;
  return 10;
}

// Guaranteed-solvable odd-sized procedural maze (recursive backtracker + extra loops)
function generateMaze(level: number, seed: number): GeneratedMaze {
  const size = getLevelSize(level);
  const grid: number[][] = Array.from({ length: size }, () => Array(size).fill(1));

  // Simple seeded PRNG for consistent client hydration per seed
  let s = (level * 7919 + seed * 104729 + 13) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Carve passages using recursive backtracker starting at (0, 0)
  const stack: [number, number][] = [[0, 0]];
  grid[0][0] = 0;
  const dirs = [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ];

  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const neighbors: [number, number, number, number][] = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === 1) {
        neighbors.push([nr, nc, r + dr / 2, c + dc / 2]);
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const [nr, nc, mr, mc] = neighbors[Math.floor(rand() * neighbors.length)];
      grid[mr][mc] = 0;
      grid[nr][nc] = 0;
      stack.push([nr, nc]);
    }
  }

  const goal = { r: size - 1, c: size - 1 };
  grid[goal.r][goal.c] = 0;

  // Open a few extra walls so mazes have fun alternate routes & loops
  const extraBreaks = Math.max(2, Math.floor(size * 0.55));
  for (let i = 0; i < extraBreaks; i++) {
    const r = 1 + Math.floor(rand() * (size - 2));
    const c = 1 + Math.floor(rand() * (size - 2));
    if (grid[r][c] === 1) {
      const openV = grid[r - 1][c] === 0 && grid[r + 1][c] === 0;
      const openH = grid[r][c - 1] === 0 && grid[r][c + 1] === 0;
      if (openV || openH) grid[r][c] = 0;
    }
  }

  // Collect open cells & true dead ends (excluding start & goal)
  const openCells: { r: number; c: number }[] = [];
  const deadEnds: { r: number; c: number }[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== 0) continue;
      if ((r === 0 && c === 0) || (r === goal.r && c === goal.c)) continue;
      openCells.push({ r, c });
      let adj = 0;
      if (r > 0 && grid[r - 1][c] === 0) adj++;
      if (r < size - 1 && grid[r + 1][c] === 0) adj++;
      if (c > 0 && grid[r][c - 1] === 0) adj++;
      if (c < size - 1 && grid[r][c + 1] === 0) adj++;
      if (adj === 1) deadEnds.push({ r, c });
    }
  }

  // Shuffle helper
  const shuffle = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  shuffle(deadEnds);
  const roasts: Record<string, string> = {};
  const roastCount = Math.min(deadEnds.length, 3 + level);
  for (let i = 0; i < roastCount; i++) {
    const d = deadEnds[i];
    roasts[`${d.r},${d.c}`] = ROAST_LINES[Math.floor(rand() * ROAST_LINES.length)];
  }

  shuffle(openCells);
  const starCount = Math.min(openCells.length, getLevelStarCount(level));
  const stars = openCells.slice(0, starCount).map((p) => ({ r: p.r, c: p.c, collected: false }));

  return { grid, goal, stars, roasts, key: `L${level}-S${seed}` };
}

const BEST_LEVEL_KEY = 'nush_love_maze_best_level_v1';

export default function LoveMazeGame() {
  const { setLoveMazeCompleted } = useUniverseStore();
  const [level, setLevel] = useState(1);
  const [seed, setSeed] = useState(1);
  const [bestLevel, setBestLevel] = useState(1);
  const [maze, setMaze] = useState<GeneratedMaze>(() => generateMaze(1, 1));
  const [playerPos, setPlayerPos] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [gameWon, setGameWon] = useState(false);
  const [roastMessage, setRoastMessage] = useState<string | null>(null);
  const [topView, setTopView] = useState(false);
  const [collectibles, setCollectibles] = useState<{ r: number; c: number; collected: boolean }[]>(() => maze.stars);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_LEVEL_KEY) || '1');
      if (saved > 1) setBestLevel(saved);
    } catch {
      // ignore
    }
    // Randomize on first client mount so every visit feels fresh
    const initialSeed = Math.floor(Math.random() * 90000) + 1;
    const m = generateMaze(1, initialSeed);
    setSeed(initialSeed);
    setMaze(m);
    setCollectibles(m.stars);
  }, []);

  const loadMaze = useCallback((nextLevel: number, nextSeed: number) => {
    const m = generateMaze(nextLevel, nextSeed);
    setLevel(nextLevel);
    setSeed(nextSeed);
    setMaze(m);
    setCollectibles(m.stars);
    setPlayerPos({ r: 0, c: 0 });
    setMoves(0);
    setStartTime(null);
    setElapsedTime(0);
    setGameWon(false);
    setRoastMessage(null);
  }, []);

  const roastKeys = Object.keys(maze.roasts);
  const collectedCount = collectibles.filter((c) => c.collected).length;
  const levelName = LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)];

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

      if (nextR < 0 || nextR >= maze.grid.length || nextC < 0 || nextC >= maze.grid[0].length) {
        return;
      }
      if (maze.grid[nextR][nextC] === 1) {
        SoundEngine.error();
        return;
      }

      SoundEngine.pop();
      setPlayerPos({ r: nextR, c: nextC });
      setMoves((m) => m + 1);

      setCollectibles((prev) =>
        prev.map((item) => {
          if (!item.collected && item.r === nextR && item.c === nextC) {
            SoundEngine.chime();
            return { ...item, collected: true };
          }
          return item;
        })
      );

      const key = `${nextR},${nextC}`;
      if (maze.roasts[key]) {
        setRoastMessage(maze.roasts[key]);
        setTimeout(() => setRoastMessage(null), 2400);
      }

      if (nextR === maze.goal.r && nextC === maze.goal.c) {
        setGameWon(true);
        setLoveMazeCompleted();
        const nextBest = Math.max(bestLevel, level + 1);
        setBestLevel(nextBest);
        try {
          localStorage.setItem(BEST_LEVEL_KEY, String(nextBest));
        } catch {
          // ignore
        }
        SoundEngine.confettiPop();
        confetti({
          particleCount: 100,
          spread: 100,
          origin: { x: 0.5, y: 0.5 },
          colors: ['#FF5C8E', '#FFDD8C', '#B9AEF5'],
        });
      }
    },
    [playerPos, gameWon, startTime, maze, bestLevel, level, setLoveMazeCompleted]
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

  const shuffleMaze = () => {
    SoundEngine.click();
    loadMaze(level, seed + Math.floor(Math.random() * 900) + 1);
  };

  const nextLevel = () => {
    SoundEngine.confettiPop();
    loadMaze(level + 1, Math.floor(Math.random() * 90000) + 1);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-gradient-to-b from-[#1c182b] to-[#120f1a] rounded-3xl border border-[var(--pink)]/30 p-5 shadow-2xl text-white font-nunito select-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 mb-4">
        <div>
          <h3 className="font-bold text-lg text-[var(--butter)] font-mono flex items-center gap-2">
            <span>🧭</span> LOVE MAZE 3D · LV.{level}
          </h3>
          <p className="text-xs text-[var(--pink)]">
            {levelName} ({maze.grid.length}×{maze.grid.length}) · Best Lv.{bestLevel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          <button
            onClick={shuffleMaze}
            className="bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-full border border-white/15 transition-colors"
            title="Generate a brand new random maze"
          >
            🔀 New
          </button>
          <button
            onClick={() => { SoundEngine.click(); setTopView((v) => !v); }}
            className="bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-full border border-white/15 transition-colors"
          >
            {topView ? '🎥 Follow' : '🗺️ Top'}
          </button>
          <span className="bg-white/10 px-2.5 py-1 rounded-full">⭐ {collectedCount}/{collectibles.length}</span>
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
          grid={maze.grid}
          mazeKey={maze.key}
          playerPos={playerPos}
          goalPos={maze.goal}
          won={gameWon}
          topView={topView}
          roastKeys={roastKeys}
          collectibles={collectibles}
        />

        <span
          className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono px-2.5 py-0.5 rounded-full pointer-events-none whitespace-nowrap"
          style={{ backgroundColor: 'rgba(12,8,22,0.7)', color: 'rgba(255,255,255,0.9)' }}
        >
          WASD / Arrows or D-pad · Every level generates a fresh maze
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
                🎉 LEVEL {level} CLEARED!
              </h4>
              <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.88)' }}>
                {moves} moves · {elapsedTime}s · ⭐ {collectedCount}/{collectibles.length} stars
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={nextLevel}
                  className="px-5 py-2 rounded-full font-bold text-xs shadow hover:scale-105 transition-transform"
                  style={{ background: 'linear-gradient(90deg, #ff5c8a, #b56cff)', color: '#ffffff' }}
                >
                  Next Level ({getLevelSize(level + 1)}×{getLevelSize(level + 1)}) →
                </button>
                <button
                  onClick={shuffleMaze}
                  className="px-4 py-2 rounded-full font-bold text-xs border border-white/25 bg-white/10 hover:bg-white/20"
                  style={{ color: '#ffffff' }}
                >
                  Replay 🔄
                </button>
              </div>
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
