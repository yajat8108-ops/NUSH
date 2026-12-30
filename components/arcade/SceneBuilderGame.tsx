'use client';

import React, { useRef, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useUniverseStore, SavedScene } from '@/lib/universeStore';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';
import type { LocationId } from './SceneBuilder3D';
import type { Pose } from './sm3d/characters';
import type { ResolvedFit } from './sm3d/types';

const SceneBuilder3D = dynamic(() => import('./SceneBuilder3D'), { ssr: false });

const BACKGROUNDS: { id: LocationId; name: string }[] = [
  { id: 'audi', name: 'Open Audi 🥹' },
  { id: 'library', name: 'Central Library 📚' },
  { id: 'campus', name: '8 PM Campus Route 🌙' },
  { id: 'rooftop', name: 'Starlit Rooftop ✨' },
];

const OUTFITS: { id: string; fit: ResolvedFit; name: string }[] = [
  { id: 'samvitya', fit: 'samvitya', name: 'Samvitya Puffers 🧥' },
  { id: 'traditional', fit: 'traditional', name: 'Traditional Fits 🪔' },
  { id: 'squid', fit: 'squid', name: 'Squid Game Set 🟥' },
];

const POSES: { id: Pose; label: string }[] = [
  { id: 'idle', label: '😌 Chill' },
  { id: 'wave', label: '👋 Wave' },
  { id: 'cheer', label: '🎉 Cheer' },
  { id: 'lean', label: '💗 Lean' },
  { id: 'sit', label: '🪑 Sit' },
];

const ACCESSORIES = [
  { id: 'maggi', name: '2 AM Maggi 🍜', emoji: '🍜' },
  { id: 'teddy', name: 'Teddy Yajat 🧸', emoji: '🧸' },
  { id: 'books', name: 'Study Notes 📚', emoji: '📚' },
  { id: 'chai', name: 'Warm Chai ☕', emoji: '☕' },
  { id: 'airpods', name: 'AirPods 🎧', emoji: '🎧' },
  { id: 'rose', name: 'Red Rose 🌹', emoji: '🌹' },
  { id: 'letter', name: 'Folded Note 💌', emoji: '💌' },
];

export default function SceneBuilderGame() {
  const { savedScenes, saveScene } = useUniverseStore();
  const [selectedBg, setSelectedBg] = useState(BACKGROUNDS[0]);
  const [selectedOutfit, setSelectedOutfit] = useState(OUTFITS[0]);
  const [pose, setPose] = useState<Pose>('idle');
  const [activeItems, setActiveItems] = useState<string[]>(['teddy', 'maggi']);
  const [showGallery, setShowGallery] = useState(false);
  const [snapshots, setSnapshots] = useState<Record<string, string>>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleCanvasReady = useCallback((cv: HTMLCanvasElement) => {
    canvasRef.current = cv;
  }, []);

  const toggleItem = (itemId: string) => {
    SoundEngine.pop();
    setActiveItems((prev) =>
      prev.includes(itemId) ? prev.filter((i) => i !== itemId) : [...prev, itemId]
    );
  };

  const handleSaveScene = () => {
    SoundEngine.confettiPop();
    const id = Date.now().toString();
    let thumb = '';
    try {
      thumb = canvasRef.current?.toDataURL('image/jpeg', 0.72) || '';
    } catch {
      thumb = '';
    }
    if (thumb) setSnapshots((prev) => ({ ...prev, [id]: thumb }));
    const newScene: SavedScene = {
      id,
      name: `${selectedBg.name.replace(/[^\w\s]/g, '').trim()} · ${selectedOutfit.name.replace(/[^\w\s]/g, '').trim()}`,
      bg: selectedBg.name,
      outfit: selectedOutfit.name,
      items: activeItems,
      createdAt: new Date().toLocaleDateString(),
    };
    saveScene(newScene);
    confetti({ particleCount: 50, spread: 70, origin: { x: 0.5, y: 0.5 } });
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-gradient-to-b from-[#1c182b] to-[#120f18] rounded-3xl border border-[var(--pink)]/30 p-5 shadow-2xl text-white font-nunito select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
        <div>
          <h3 className="font-bold text-lg text-[var(--butter)] font-mono flex items-center gap-2">
            <span>👗✨</span> OUTFIT &amp; SCENE BUILDER 3D
          </h3>
          <p className="text-xs text-[var(--pink)]">VIT Bhopal 3D diorama · Yajat &amp; Nush rigs from Stolen Minutes 3D</p>
        </div>
        <button
          onClick={() => setShowGallery(!showGallery)}
          className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full font-mono transition-colors"
        >
          {showGallery ? 'Build ✕' : `Gallery (${savedScenes.length}) 🖼️`}
        </button>
      </div>

      {showGallery ? (
        <div className="max-h-[420px] overflow-y-auto space-y-3 pr-1">
          {savedScenes.length === 0 ? (
            <p className="text-center text-xs text-gray-400 py-10">No saved scenes yet. Create your first 3D date scene!</p>
          ) : (
            savedScenes.map((s) => (
              <div key={s.id} className="p-3 bg-white/5 border border-white/10 rounded-2xl text-xs space-y-2">
                {snapshots[s.id] && (
                  <img src={snapshots[s.id]} alt={s.name} className="w-full h-36 object-cover rounded-xl border border-white/10" />
                )}
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[var(--butter)]">{s.name}</span>
                  <span className="text-[10px] text-gray-400 font-mono">{s.createdAt}</span>
                </div>
                <p className="text-gray-300">📍 {s.bg} &middot; 👗 {s.outfit}</p>
                <div className="flex flex-wrap gap-1">
                  {s.items.map((it) => (
                    <span key={it} className="bg-white/10 px-2 py-0.5 rounded-md text-[10px]">
                      {ACCESSORIES.find((a) => a.id === it)?.name || it}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          {/* Live Interactive 3D VIT Bhopal Viewport */}
          <div data-preserve-dark="true" className="w-full h-[270px] sm:h-[310px] rounded-2xl relative overflow-hidden border border-white/20 mb-4 bg-[#0e1022] shadow-inner">
            <SceneBuilder3D
              location={selectedBg.id}
              outfit={selectedOutfit.fit}
              pose={pose}
              propsList={activeItems}
              onCanvasReady={handleCanvasReady}
            />
            <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-center pointer-events-none">
              <span className="text-[11px] font-mono bg-black/75 backdrop-blur-sm px-2.5 py-1 rounded-full !text-white border border-white/20 shadow">
                📍 {selectedBg.name}
              </span>
              <span className="text-[11px] font-mono bg-black/75 backdrop-blur-sm px-2.5 py-1 rounded-full !text-[#ffe17d] border border-white/20 shadow">
                {selectedOutfit.name}
              </span>
            </div>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono !text-white/90 bg-black/65 px-2.5 py-0.5 rounded-full pointer-events-none">
              Drag to orbit 3D scene · Scroll to zoom
            </span>
          </div>

          {/* Controls */}
          <div className="space-y-3 text-xs">
            {/* Locations */}
            <div>
              <span className="font-bold text-gray-300 block mb-1.5">1. VIT Bhopal Location 📍</span>
              <div className="grid grid-cols-2 gap-1.5">
                {BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { SoundEngine.click(); setSelectedBg(b); }}
                    className={`py-1.5 px-2.5 rounded-xl border text-left truncate transition-colors ${
                      selectedBg.id === b.id
                        ? 'border-[var(--butter)] bg-[var(--butter)]/20 text-[var(--butter)] font-bold'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Outfits */}
            <div>
              <span className="font-bold text-gray-300 block mb-1.5">2. Matching Outfit (Real Photo Sets) 👗</span>
              <div className="grid grid-cols-3 gap-1.5">
                {OUTFITS.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => { SoundEngine.click(); setSelectedOutfit(o); }}
                    className={`py-1.5 px-2 rounded-xl border text-center truncate transition-colors ${
                      selectedOutfit.id === o.id
                        ? 'border-[var(--pink)] bg-[var(--pink)]/20 text-[var(--pink)] font-bold'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {o.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Pose */}
            <div>
              <span className="font-bold text-gray-300 block mb-1.5">3. Couple Pose ✨</span>
              <div className="flex flex-wrap gap-1.5">
                {POSES.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { SoundEngine.pop(); setPose(p.id); }}
                    className={`px-3 py-1 rounded-full border text-xs transition-colors ${
                      pose === p.id
                        ? 'border-[#b56cff] bg-[#b56cff]/25 text-white font-bold'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Props Toggle */}
            <div>
              <span className="font-bold text-gray-300 block mb-1.5">4. Add 3D Props &amp; Memories 🎁</span>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORIES.map((a) => {
                  const active = activeItems.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      onClick={() => toggleItem(a.id)}
                      className={`px-2.5 py-1 rounded-full border text-xs transition-colors flex items-center gap-1 ${
                        active
                          ? 'border-green-400 bg-green-500/20 text-green-300 font-bold'
                          : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                      }`}
                    >
                      <span>{a.emoji}</span>
                      <span>{a.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-2">
              <button
                onClick={handleSaveScene}
                className="w-full py-2.5 bg-gradient-to-r from-[var(--pink-deep)] to-[var(--lav)] rounded-2xl font-bold text-xs shadow-lg hover:scale-[1.01] active:scale-[0.98] transition-transform"
              >
                📸 Save 3D Date to Gallery
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
