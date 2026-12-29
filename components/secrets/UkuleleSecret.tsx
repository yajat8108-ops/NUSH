'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SoundEngine } from '@/lib/audio';
import confetti from 'canvas-confetti';
import { useUniverseStore } from '@/lib/universeStore';
import Ukulele3D from './Ukulele3D';

interface UkuleleSecretProps {
  onClose: () => void;
}

type UkePreset = 'nylon' | 'koa' | 'lofi';
type UkeMode = 'chords' | 'tabs';
type UkeTuning = 'highG' | 'lowG';
type StrumStep = 'D' | 'U' | 'X' | '-';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FRET_COUNT = 12;
const FRET_MARKERS = new Set([3, 5, 7, 10, 12]);

function getUkeStrings(tuning: UkeTuning) {
  return [
    { name: 'G', midi: tuning === 'lowG' ? 55 : 67, gauge: tuning === 'lowG' ? 3.2 : 2.1 },
    { name: 'C', midi: 60, gauge: 2.8 },
    { name: 'E', midi: 64, gauge: 2.1 },
    { name: 'A', midi: 69, gauge: 1.6 },
  ] as const;
}

function noteToMidi(note: string): number {
  const map: Record<string, number> = {
    C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
    F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
  };
  const m = note.match(/^([A-G][#b]?)(\d)$/);
  if (!m) return 60;
  return (parseInt(m[2], 10) + 1) * 12 + (map[m[1]] ?? 0);
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function midiToName(midi: number): string {
  const n = NOTE_NAMES[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  return `${n}${oct}`;
}

function noteToUkePos(
  rawMidi: number,
  strings: ReturnType<typeof getUkeStrings>
): { stringIdx: number; fret: number; midi: number } {
  // Drop octaves if transposed past fret 12 so every note stays playable on the fretboard
  let midi = rawMidi;
  const maxPlayable = strings[3].midi + FRET_COUNT;
  const minPlayable = Math.min(...strings.map((s) => s.midi));
  while (midi > maxPlayable) midi -= 12;
  while (midi < minPlayable) midi += 12;

  const preferredOrder = [3, 2, 1, 0];
  let best = { stringIdx: 3, fret: Math.max(0, Math.min(FRET_COUNT, midi - strings[3].midi)), midi };
  let bestScore = Infinity;

  for (const sIdx of preferredOrder) {
    const fret = midi - strings[sIdx].midi;
    if (fret >= 0 && fret <= FRET_COUNT) {
      const score = fret * 1.15 + (sIdx === 0 ? 3.5 : sIdx === 1 ? 1.8 : sIdx === 2 ? 0.6 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = { stringIdx: sIdx, fret, midi };
      }
    }
  }
  return best;
}

interface ChordDef {
  name: string;
  frets: [number, number, number, number]; // G, C, E, A
  fingers: [number, number, number, number]; // 0 = open, 1-4 = finger
}

const CHORDS: Record<string, ChordDef> = {
  C: { name: 'C', frets: [0, 0, 0, 3], fingers: [0, 0, 0, 3] },
  Cm: { name: 'Cm', frets: [0, 3, 3, 3], fingers: [0, 1, 2, 3] },
  'C#': { name: 'C#', frets: [1, 1, 1, 4], fingers: [1, 1, 1, 4] },
  'C#m': { name: 'C#m', frets: [1, 4, 4, 4], fingers: [1, 2, 3, 4] },
  D: { name: 'D', frets: [2, 2, 2, 0], fingers: [1, 2, 3, 0] },
  Dm: { name: 'Dm', frets: [2, 2, 1, 0], fingers: [2, 3, 1, 0] },
  'D#': { name: 'D#', frets: [0, 3, 3, 1], fingers: [0, 2, 3, 1] },
  'D#m': { name: 'D#m', frets: [3, 3, 2, 1], fingers: [3, 4, 2, 1] },
  E: { name: 'E', frets: [4, 4, 4, 2], fingers: [2, 3, 4, 1] },
  Em: { name: 'Em', frets: [0, 4, 3, 2], fingers: [0, 3, 2, 1] },
  F: { name: 'F', frets: [2, 0, 1, 0], fingers: [2, 0, 1, 0] },
  Fm: { name: 'Fm', frets: [1, 0, 1, 3], fingers: [1, 0, 2, 4] },
  'F#': { name: 'F#', frets: [3, 1, 2, 1], fingers: [3, 1, 2, 1] },
  'F#m': { name: 'F#m', frets: [2, 1, 2, 0], fingers: [2, 1, 3, 0] },
  G: { name: 'G', frets: [0, 2, 3, 2], fingers: [0, 1, 3, 2] },
  Gm: { name: 'Gm', frets: [0, 2, 3, 1], fingers: [0, 2, 3, 1] },
  'G#': { name: 'G#', frets: [5, 3, 4, 3], fingers: [3, 1, 2, 1] },
  'G#m': { name: 'G#m', frets: [4, 3, 4, 2], fingers: [3, 2, 4, 1] },
  A: { name: 'A', frets: [2, 1, 0, 0], fingers: [2, 1, 0, 0] },
  Am: { name: 'Am', frets: [2, 0, 0, 0], fingers: [2, 0, 0, 0] },
  'A#': { name: 'A#', frets: [3, 2, 1, 1], fingers: [3, 2, 1, 1] },
  'A#m': { name: 'A#m', frets: [3, 1, 1, 1], fingers: [3, 1, 1, 1] },
  B: { name: 'B', frets: [4, 3, 2, 2], fingers: [3, 2, 1, 1] },
  Bm: { name: 'Bm', frets: [4, 2, 2, 2], fingers: [3, 1, 1, 1] },
};

function transposeChordName(chord: string, semitones: number): string {
  if (semitones === 0) return chord;
  const m = chord.match(/^([A-G]#?)(.*)$/);
  if (!m) return chord;
  const idx = NOTE_NAMES.indexOf(m[1] as (typeof NOTE_NAMES)[number]);
  if (idx < 0) return chord;
  const next = NOTE_NAMES[((idx + semitones) % 12 + 12) % 12];
  return `${next}${m[2]}`;
}

interface SongNote {
  note: string;
  duration: number;
  pauseAfter: number;
  lyric?: string;
}

interface ChordBar {
  chord: string;
  lyric: string;
  section?: string;
}

interface UkeSong {
  id: string;
  title: string;
  movie: string;
  emoji: string;
  lyricsQuote: string;
  keyLabel: string;
  bpm: number;
  timeSig: '4/4' | '6/8';
  strumPattern: StrumStep[];
  strumTip: string;
  chords: ChordBar[];
  notes: SongNote[];
}

const STRUM_PRESETS = [
  { id: 'song', label: 'Song Default', pattern: null, counts: null },
  { id: 'haareya_mute', label: 'Haareya Mute', pattern: ['D', '-', 'X', 'U', '-', 'U', 'X', 'U'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'island', label: 'Island', pattern: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'ballad', label: 'Ballad', pattern: ['D', '-', 'D', 'U', '-', 'U', 'D', '-'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'campfire', label: 'Campfire', pattern: ['D', '-', 'D', 'U', 'D', 'U', 'D', 'U'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'down', label: 'Down-Only', pattern: ['D', '-', 'D', '-', 'D', '-', 'D', '-'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'waltz', label: 'Waltz 6/8', pattern: ['D', '-', 'D', 'D', '-', 'U'] as StrumStep[], counts: ['1', '2', '3', '4', '5', '6'] },
] as const;

type StrumPresetId = (typeof STRUM_PRESETS)[number]['id'];

const UKE_SONGS: UkeSong[] = [
  {
    id: 'haareya',
    title: 'Haareya',
    movie: 'Meri Pyaari Bindu (Our Song)',
    emoji: '❤️🎶',
    lyricsQuote: 'Dekheya main chaand dekheya, par tere jaisa na koi dekheya... o haareya main dil haareya ❤️',
    keyLabel: 'G Major / Em',
    bpm: 123, // Verified original tempo: ~123-124 BPM, 4/4, Em
    timeSig: '4/4',
    strumPattern: ['D', '-', 'X', 'U', '-', 'U', 'X', 'U'],
    strumTip: 'Haareya Muted Island Strum (D - X U - U X U) at 123 BPM — soft palm mute on beats 2 & 4 (X)!',
    chords: [
      { section: 'Verse', chord: 'Em', lyric: 'Dekheya main chaand dekheya,' },
      { chord: 'C', lyric: 'Nooran waale sitaare dekheya' },
      { chord: 'G', lyric: 'Par tere jaisa na koi dekheya main...' },
      { chord: 'D', lyric: 'O haareya main dil haareya' },
      { section: 'Chorus', chord: 'Em', lyric: 'O haareya main dil haareya' },
      { chord: 'Am', lyric: 'Main haara tujhpe o...' },
      { chord: 'C', lyric: 'Main haara tujhpe...' },
      { chord: 'D', lyric: '...Nush, dil haareya ❤️' },
    ],
    // 123 BPM -> 1/8 note ≈ 244ms, 1/4 note ≈ 488ms. Rechecked against Arijit Singh's vocal phrasing.
    notes: [
      { note: 'E5', duration: 244, pauseAfter: 10, lyric: 'De-' },
      { note: 'E5', duration: 244, pauseAfter: 10, lyric: '-khe-ya' },
      { note: 'B4', duration: 300, pauseAfter: 188, lyric: 'main' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: 'chaand' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: 'de-' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: '-khe-' },
      { note: 'B4', duration: 340, pauseAfter: 148, lyric: '-ya' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: 'chaand' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: 'de-' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: '-khe-' },
      { note: 'G4', duration: 488, pauseAfter: 488, lyric: 'Dekheya main chaand dekheya 🌙' },

      { note: 'E5', duration: 244, pauseAfter: 10, lyric: 'Noo-' },
      { note: 'E5', duration: 244, pauseAfter: 10, lyric: '-ran' },
      { note: 'B4', duration: 300, pauseAfter: 188, lyric: 'waa-le' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: 'si-' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: '-taa-' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: '-re' },
      { note: 'B4', duration: 340, pauseAfter: 148, lyric: 'de-' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: '-khe-' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: '-ya' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: 'de-' },
      { note: 'G4', duration: 488, pauseAfter: 488, lyric: 'Nooran waale sitaare dekheya ✨' },

      { note: 'E5', duration: 244, pauseAfter: 10, lyric: 'Par' },
      { note: 'E5', duration: 244, pauseAfter: 10, lyric: 'te-re' },
      { note: 'B4', duration: 300, pauseAfter: 188, lyric: 'jai-sa' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: 'na' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: 'ko-' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: '-i' },
      { note: 'B4', duration: 340, pauseAfter: 148, lyric: 'de-' },
      { note: 'A4', duration: 244, pauseAfter: 10, lyric: '-khe-' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: '-ya' },
      { note: 'G4', duration: 488, pauseAfter: 488, lyric: 'Par tere jaisa na koi dekheya main ❤️' },

      // Chorus: "O haareya... (1-beat breath) main dil haareya"
      { note: 'F#4', duration: 244, pauseAfter: 14, lyric: 'O' },
      { note: 'F#4', duration: 244, pauseAfter: 10, lyric: 'haa-' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: '-re-' },
      { note: 'F#4', duration: 244, pauseAfter: 488, lyric: '-ya' },
      { note: 'D4', duration: 244, pauseAfter: 12, lyric: 'main' },
      { note: 'E4', duration: 320, pauseAfter: 168, lyric: 'dil' },
      { note: 'B4', duration: 244, pauseAfter: 12, lyric: 'haa-' },
      { note: 'A4', duration: 244, pauseAfter: 12, lyric: '-re-' },
      { note: 'A4', duration: 488, pauseAfter: 488, lyric: 'O haareya main dil haareya 🥹' },

      // Restored second "O haareya main dil haareya" line
      { note: 'F#4', duration: 244, pauseAfter: 14, lyric: 'O' },
      { note: 'F#4', duration: 244, pauseAfter: 10, lyric: 'haa-' },
      { note: 'G4', duration: 244, pauseAfter: 10, lyric: '-re-' },
      { note: 'F#4', duration: 244, pauseAfter: 488, lyric: '-ya' },
      { note: 'D4', duration: 244, pauseAfter: 12, lyric: 'main' },
      { note: 'E4', duration: 320, pauseAfter: 168, lyric: 'dil' },
      { note: 'F#4', duration: 244, pauseAfter: 12, lyric: 'haa-' },
      { note: 'G4', duration: 244, pauseAfter: 12, lyric: '-re-' },
      { note: 'F#4', duration: 244, pauseAfter: 12, lyric: '-ya' },
      { note: 'F#4', duration: 488, pauseAfter: 488, lyric: 'O haareya main dil haareya ❤️' },

      { note: 'B4', duration: 244, pauseAfter: 10, lyric: 'Main' },
      { note: 'D5', duration: 244, pauseAfter: 10, lyric: 'haa-' },
      { note: 'B4', duration: 244, pauseAfter: 10, lyric: '-ra' },
      { note: 'D5', duration: 244, pauseAfter: 12, lyric: 'tujh-' },
      { note: 'E5', duration: 244, pauseAfter: 12, lyric: '-pe' },
      { note: 'D5', duration: 244, pauseAfter: 10, lyric: 'o' },
      { note: 'E5', duration: 488, pauseAfter: 488, lyric: 'main haara' },
      { note: 'G5', duration: 340, pauseAfter: 16, lyric: 'tujh-' },
      { note: 'F#5', duration: 244, pauseAfter: 12, lyric: '-pe' },
      { note: 'E5', duration: 244, pauseAfter: 12, lyric: 'o' },
      { note: 'D5', duration: 976, pauseAfter: 488, lyric: 'Main haara tujhpe, Nush ❤️🎶' },
    ],
  },
  {
    id: 'tum-se-hi',
    title: 'Tum Se Hi',
    movie: 'Jab We Met',
    emoji: '🌸✨',
    lyricsQuote: 'Tum se hi din hota hai, surmaiye shaam aati hai... tumse hi 🌸✨',
    keyLabel: 'G Major (Original: F# / -1)',
    bpm: 68, // Half-time ballad feel (original ~130 BPM double-time, 4/4)
    timeSig: '4/4',
    strumPattern: ['D', '-', 'D', 'U', '-', 'U', 'D', '-'],
    strumTip: 'Gentle half-time ballad strum (68 BPM) — let beats 2 & 3 breathe softly.',
    chords: [
      { section: 'Chorus', chord: 'D', lyric: 'Tum se hi din hota hai,' },
      { chord: 'C', lyric: 'Surmaiye shaam aati hai' },
      { chord: 'D', lyric: 'Tumse hi... tumse hi...' },
      { chord: 'C', lyric: 'Har ghari saans aati hai' },
      { chord: 'G', lyric: 'Zindagi kehlati hai ✨' },
      { section: 'Repeat', chord: 'D', lyric: 'Tumse hi... tumse hi...' },
      { chord: 'C', lyric: 'Aankhon mein teri...' },
      { chord: 'G', lyric: '...tumse hi ✨' },
    ],
    // Raised +1 semitone from F# -> G Major; 130 BPM double-time (1/8 = 231ms, 1/4 = 462ms) matched to Mohit Chauhan's phrasing.
    notes: [
      { note: 'A4', duration: 231, pauseAfter: 10, lyric: 'Tum' },
      { note: 'A4', duration: 231, pauseAfter: 10, lyric: 'se' },
      { note: 'A4', duration: 231, pauseAfter: 231, lyric: 'hi' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: 'din' },
      { note: 'B4', duration: 231, pauseAfter: 12, lyric: 'ho-' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: '-ta' },
      { note: 'G4', duration: 462, pauseAfter: 14, lyric: 'hai' },
      { note: 'G4', duration: 462, pauseAfter: 231, lyric: 'Tum se hi din hota hai 🌸' },

      { note: 'A4', duration: 231, pauseAfter: 10, lyric: 'Sur-' },
      { note: 'A4', duration: 231, pauseAfter: 10, lyric: '-mai-' },
      { note: 'A4', duration: 231, pauseAfter: 231, lyric: '-ye' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: 'shaam' },
      { note: 'B4', duration: 231, pauseAfter: 12, lyric: 'aa-' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: '-ti' },
      { note: 'G4', duration: 462, pauseAfter: 14, lyric: 'hai' },
      { note: 'G4', duration: 462, pauseAfter: 231, lyric: 'Surmaiye shaam aati hai ✨' },

      { note: 'A4', duration: 231, pauseAfter: 12, lyric: 'Tum-' },
      { note: 'G4', duration: 231, pauseAfter: 12, lyric: '-se' },
      { note: 'F#4', duration: 231, pauseAfter: 12, lyric: 'hi' },
      { note: 'G4', duration: 462, pauseAfter: 462, lyric: 'tumse hi...' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: 'tum-' },
      { note: 'G4', duration: 231, pauseAfter: 12, lyric: '-se' },
      { note: 'F#4', duration: 231, pauseAfter: 12, lyric: 'hi' },
      { note: 'G4', duration: 693, pauseAfter: 462, lyric: 'hi 🌸' },

      { note: 'A4', duration: 231, pauseAfter: 10, lyric: 'Har' },
      { note: 'A4', duration: 231, pauseAfter: 10, lyric: 'gha-' },
      { note: 'A4', duration: 231, pauseAfter: 231, lyric: '-ri' },
      { note: 'C5', duration: 462, pauseAfter: 14, lyric: 'saans' },
      { note: 'B4', duration: 231, pauseAfter: 12, lyric: 'aa-' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: '-ti' },
      { note: 'G4', duration: 462, pauseAfter: 14, lyric: 'hai' },
      { note: 'G4', duration: 462, pauseAfter: 231, lyric: 'Har ghari saans aati hai 💫' },

      { note: 'A4', duration: 231, pauseAfter: 10, lyric: 'Zin-' },
      { note: 'A4', duration: 231, pauseAfter: 10, lyric: '-da-' },
      { note: 'A4', duration: 231, pauseAfter: 231, lyric: '-gi' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: 'keh-' },
      { note: 'B4', duration: 231, pauseAfter: 12, lyric: '-laa-' },
      { note: 'A4', duration: 231, pauseAfter: 12, lyric: '-ti' },
      { note: 'G4', duration: 462, pauseAfter: 14, lyric: 'hai' },
      { note: 'G4', duration: 462, pauseAfter: 231, lyric: 'Zindagi kehlati hai ✨' },

      { note: 'A4', duration: 231, pauseAfter: 12, lyric: 'Tum-' },
      { note: 'G4', duration: 231, pauseAfter: 12, lyric: '-se' },
      { note: 'F#4', duration: 231, pauseAfter: 12, lyric: 'hi' },
      { note: 'G4', duration: 462, pauseAfter: 462, lyric: 'tumse hi' },
      { note: 'G4', duration: 924, pauseAfter: 462, lyric: 'hi ✨❤️' },
    ],
  },
  {
    id: 'kesariya',
    title: 'Kesariya',
    movie: 'Brahmastra',
    emoji: '🌅🧡',
    lyricsQuote: 'Kesariya tera ishq hai piya, rang jaaun jo main haath lagaun 🧡',
    keyLabel: 'C Major',
    bpm: 94, // Verified original tempo: ~94 BPM, 4/4, C Major
    timeSig: '4/4',
    strumPattern: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'],
    strumTip: 'Bright campfire Island Strum at 94 BPM — accent beats 1 and 3 lightly.',
    chords: [
      { section: 'Chorus', chord: 'C', lyric: 'Kesariya tera ishq hai piya,' },
      { chord: 'Am', lyric: 'Rang jaaun jo main...' },
      { chord: 'F', lyric: '...haath lagaun' },
      { chord: 'G', lyric: 'Din beete saara...' },
      { section: 'Repeat', chord: 'C', lyric: '...teri fikr mein' },
      { chord: 'Am', lyric: 'Rain saari teri...' },
      { chord: 'F', lyric: '...khair manaau' },
      { chord: 'G', lyric: 'Kesariya tera ishq hai piya 🧡' },
    ],
    // 94 BPM -> 1/16 = 160ms, 1/8 = 319ms, 1/4 = 638ms. Tightened to Arijit's syncopated Keherwa groove.
    notes: [
      { note: 'C5', duration: 160, pauseAfter: 10, lyric: 'Ke-' },
      { note: 'E5', duration: 160, pauseAfter: 10, lyric: '-sa-' },
      { note: 'D5', duration: 160, pauseAfter: 10, lyric: '-ri-' },
      { note: 'E5', duration: 319, pauseAfter: 12, lyric: '-ya' },
      { note: 'C5', duration: 319, pauseAfter: 12, lyric: 'te-' },
      { note: 'B4', duration: 319, pauseAfter: 319, lyric: '-ra' },

      { note: 'G5', duration: 160, pauseAfter: 10, lyric: 'ishq' },
      { note: 'G5', duration: 160, pauseAfter: 10, lyric: 'ishq hai' },
      { note: 'G5', duration: 200, pauseAfter: 12, lyric: 'hai' },
      { note: 'A5', duration: 319, pauseAfter: 12, lyric: 'pi-' },
      { note: 'F5', duration: 160, pauseAfter: 10, lyric: '-ya' },
      { note: 'E5', duration: 160, pauseAfter: 10, lyric: 'pi-ya' },
      { note: 'D5', duration: 638, pauseAfter: 319, lyric: '-ya 🧡' },

      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'Rang' },
      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'jaa-' },
      { note: 'B4', duration: 200, pauseAfter: 10, lyric: '-un' },
      { note: 'B4', duration: 200, pauseAfter: 10, lyric: 'jo' },
      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'main' },
      { note: 'D5', duration: 319, pauseAfter: 319, lyric: 'rang jaaun jo main' },

      { note: 'B4', duration: 200, pauseAfter: 10, lyric: 'haath' },
      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'la-' },
      { note: 'E5', duration: 240, pauseAfter: 12, lyric: '-gaa-' },
      { note: 'F5', duration: 319, pauseAfter: 12, lyric: '-un' },
      { note: 'E5', duration: 200, pauseAfter: 10, lyric: 'haath lagaun' },
      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'haath lagaun' },
      { note: 'C5', duration: 638, pauseAfter: 638, lyric: 'Rang jaaun main haath lagaun 🧡' },

      { note: 'C5', duration: 160, pauseAfter: 10, lyric: 'Din' },
      { note: 'E5', duration: 160, pauseAfter: 10, lyric: '-bee-' },
      { note: 'D5', duration: 160, pauseAfter: 10, lyric: '-te' },
      { note: 'E5', duration: 319, pauseAfter: 12, lyric: 'saa-' },
      { note: 'C5', duration: 319, pauseAfter: 12, lyric: '-ra' },
      { note: 'B4', duration: 319, pauseAfter: 319, lyric: 'Din beete saara' },

      { note: 'B4', duration: 200, pauseAfter: 10, lyric: 'khair' },
      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'ma-' },
      { note: 'E5', duration: 240, pauseAfter: 12, lyric: '-naa-' },
      { note: 'F5', duration: 319, pauseAfter: 12, lyric: '-u' },
      { note: 'E5', duration: 200, pauseAfter: 10, lyric: 'khair manaau' },
      { note: 'D5', duration: 200, pauseAfter: 10, lyric: 'khair manaau' },
      { note: 'C5', duration: 957, pauseAfter: 638, lyric: 'Rain saari teri khair manaau ✨🧡' },
    ],
  },
  {
    id: 'perfect',
    title: 'Perfect',
    movie: 'Ed Sheeran',
    emoji: '💫💕',
    lyricsQuote: "Baby, I'm dancing in the dark, with you between my arms... darling, you look perfect tonight 💕",
    keyLabel: 'G Major (Original: Ab / +1)',
    bpm: 63, // Verified dotted-quarter pulse: ~63 BPM in 6/8 & 12/8
    timeSig: '6/8',
    strumPattern: ['D', '-', 'D', 'D', '-', 'U'],
    strumTip: 'Slow 6/8 sway at 63 BPM — count 1-2-3, 4-5-6 like a gentle slow dance.',
    chords: [
      { section: 'Verse', chord: 'G', lyric: 'I found a love for me...' },
      { chord: 'Em', lyric: 'Darling, just dive right in' },
      { chord: 'C', lyric: 'And follow my lead...' },
      { chord: 'D', lyric: 'Well, I found a girl, beautiful and sweet' },
      { section: 'Chorus', chord: 'Em', lyric: "Baby, I'm dancing in the dark" },
      { chord: 'C', lyric: 'With you between my arms' },
      { chord: 'G', lyric: 'Barefoot on the grass' },
      { chord: 'D', lyric: 'Listening to our favorite song 💕' },
      { section: 'Outro', chord: 'G', lyric: 'Darling, you look perfect tonight 💍' },
    ],
    // 12/8 & 6/8 at 63 BPM (dotted-quarter = 952ms, eighth-note = 317ms).
    // Rechecked syllable-by-syllable against Ed Sheeran's vocal delivery.
    notes: [
      // "I found a love... (317ms breath) for me... (952ms bar tail)"
      { note: 'D4', duration: 317, pauseAfter: 8, lyric: 'I' },
      { note: 'E4', duration: 317, pauseAfter: 8, lyric: 'found' },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'a' },
      { note: 'G4', duration: 635, pauseAfter: 317, lyric: 'love...' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: 'for' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'me-' },
      { note: 'G4', duration: 635, pauseAfter: 952, lyric: 'I found a love for me 💕' },

      // "Darling, just dive right in... (317ms breath)"
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'Dar-' },
      { note: 'B4', duration: 635, pauseAfter: 40, lyric: '-ling,' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: 'just' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: 'dive' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'right' },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'in' },
      { note: 'B4', duration: 635, pauseAfter: 317, lyric: 'Darling, just dive right in ✨' },

      // "And follow my lead... (952ms breath before chorus)"
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'And' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: 'fol-' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: '-low' },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'my' },
      { note: 'G4', duration: 952, pauseAfter: 952, lyric: 'And follow my lead 🥹' },

      // "Baby, I'm dancing in the dark... (317ms breath)"
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: 'Ba-' },
      { note: 'B4', duration: 635, pauseAfter: 40, lyric: '-by,' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: "I'm" },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'dan-' },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: '-cing' },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'in' },
      { note: 'F#4', duration: 317, pauseAfter: 8, lyric: 'the' },
      { note: 'E4', duration: 317, pauseAfter: 8, lyric: 'dark' },
      { note: 'F#4', duration: 317, pauseAfter: 8, lyric: '...' },
      { note: 'B4', duration: 635, pauseAfter: 317, lyric: "Baby, I'm dancing in the dark 💕" },

      // "With you between my arms... (317ms breath)"
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'With' },
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: 'you' },
      { note: 'C5', duration: 317, pauseAfter: 8, lyric: 'be-' },
      { note: 'B4', duration: 635, pauseAfter: 8, lyric: '-tween' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'my' },
      { note: 'G4', duration: 635, pauseAfter: 317, lyric: 'With you between my arms 🫂' },

      // "Barefoot on the grass... (317ms breath)"
      { note: 'G5', duration: 317, pauseAfter: 8, lyric: 'Bare-' },
      { note: 'F#5', duration: 317, pauseAfter: 8, lyric: '-foot' },
      { note: 'E5', duration: 317, pauseAfter: 8, lyric: 'on the' },
      { note: 'F#5', duration: 317, pauseAfter: 8, lyric: 'grass,' },
      { note: 'B4', duration: 635, pauseAfter: 317, lyric: 'Barefoot on the grass' },

      // "Listening to our favorite song... (635ms breath)"
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: 'Lis-' },
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: '-ten-' },
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: '-ing' },
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: 'to our' },
      { note: 'E5', duration: 635, pauseAfter: 8, lyric: 'fa-' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: '-vor-ite' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'song' },
      { note: 'G4', duration: 952, pauseAfter: 635, lyric: 'Listening to our favorite song 🎶' },

      // "When you said you looked a mess... (317ms breath)"
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: 'When you' },
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: 'said you' },
      { note: 'G5', duration: 635, pauseAfter: 8, lyric: 'looked' },
      { note: 'F#5', duration: 317, pauseAfter: 8, lyric: 'a' },
      { note: 'E5', duration: 317, pauseAfter: 8, lyric: 'mess,' },
      { note: 'F#5', duration: 317, pauseAfter: 8, lyric: '...' },
      { note: 'B4', duration: 635, pauseAfter: 317, lyric: 'When you said you looked a mess' },

      // "I whispered underneath my breath... (317ms breath)"
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'I' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'whis-' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: '-pered' },
      { note: 'D5', duration: 317, pauseAfter: 8, lyric: 'un-der-' },
      { note: 'C5', duration: 317, pauseAfter: 8, lyric: '-neath' },
      { note: 'B4', duration: 317, pauseAfter: 8, lyric: 'my' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'breath,' },
      { note: 'G4', duration: 635, pauseAfter: 317, lyric: 'I whispered underneath my breath' },

      // "Darling, you look perfect tonight"
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'Dar-' },
      { note: 'A4', duration: 635, pauseAfter: 40, lyric: '-ling,' },
      { note: 'B4', duration: 635, pauseAfter: 8, lyric: 'you look' },
      { note: 'A4', duration: 317, pauseAfter: 8, lyric: 'per-' },
      { note: 'A4', duration: 635, pauseAfter: 8, lyric: '-fect' },
      { note: 'G4', duration: 317, pauseAfter: 8, lyric: 'to-' },
      { note: 'F#4', duration: 635, pauseAfter: 8, lyric: '-ni-' },
      { note: 'G4', duration: 1270, pauseAfter: 952, lyric: '-ght 💍✨❤️' },
    ],
  },
];

const UKE_AUDIO_PRESETS: Record<UkePreset, { sustain: number; bright: number; loss: number }> = {
  nylon: { sustain: 1.0, bright: 0.62, loss: 0.2 },
  koa: { sustain: 1.25, bright: 0.48, loss: 0.28 },
  lofi: { sustain: 0.7, bright: 0.26, loss: 0.45 },
};

// Extended Karplus-Strong: finger-shaped excitation, pluck position, allpass fractional tuning,
// decay time set in seconds so high notes ring naturally, plus fingertip attack click.
function createPluckBuffer(
  ctx: AudioContext,
  freq: number,
  presetCfg: { sustain: number; bright: number; loss: number },
  muted = false
): AudioBuffer {
  const sr = ctx.sampleRate;
  const t60 = muted ? 0.09 : 2.4 * presetCfg.sustain * Math.pow(262 / Math.max(60, freq), 0.45);
  const len = Math.max(1, Math.floor(sr * Math.min(3.2, t60 + 0.15)));
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);

  const S = presetCfg.loss;
  const period = sr / Math.max(60, freq);
  let N = Math.floor(period - S);
  let frac = period - S - N;
  if (frac < 0.1) {
    N -= 1;
    frac += 1;
  }
  N = Math.max(2, N);
  const C = (1 - frac) / (1 + frac);
  const gain = Math.min(0.99995, Math.pow(10, -3 / (t60 * Math.max(60, freq))));

  const beta = 0.16 + Math.random() * 0.08;
  const raw = new Float32Array(N);
  let lp = 0;
  for (let i = 0; i < N; i++) {
    const x = i / N;
    const shape = x < beta ? x / beta : (1 - x) / (1 - beta);
    lp += presetCfg.bright * (Math.random() * 2 - 1 - lp);
    raw[i] = 0.55 * (shape - 0.5) + 0.6 * lp;
  }

  const ring = new Float32Array(N);
  const off = Math.max(1, Math.round(beta * N));
  let mean = 0;
  for (let i = 0; i < N; i++) {
    ring[i] = raw[i] - 0.7 * raw[(i - off + N) % N];
    mean += ring[i];
  }
  mean /= N;
  for (let i = 0; i < N; i++) ring[i] -= mean;

  let idx = 0;
  let prev = 0;
  let apX = 0;
  let apY = 0;
  let peak = 0;
  for (let i = 0; i < len; i++) {
    const out = ring[idx];
    d[i] = out;
    const abs = Math.abs(out);
    if (abs > peak) peak = abs;
    const low = gain * ((1 - S) * out + S * prev);
    prev = out;
    const ap = C * low + apX - C * apY;
    apX = low;
    apY = ap;
    ring[idx] = ap;
    idx = (idx + 1) % N;
  }

  const norm = 0.8 / (peak || 1);
  const noiseLen = Math.floor(sr * 0.006);
  const fadeLen = Math.floor(sr * 0.08);
  const attackLen = sr * 0.0015;
  let hp = 0;
  for (let i = 0; i < len; i++) {
    d[i] *= norm;
    if (i < noiseLen) {
      const w = Math.random() * 2 - 1;
      d[i] += (w - hp) * 0.05 * (1 - i / noiseLen);
      hp = w;
    }
    if (i < attackLen) d[i] *= i / attackLen;
    if (i > len - fadeLen) d[i] *= (len - i) / fadeLen;
  }
  return buf;
}

function ChordDiagram({
  chord,
  active,
  strings,
}: {
  chord: ChordDef;
  active: boolean;
  strings: ReturnType<typeof getUkeStrings>;
}) {
  const nonZero = chord.frets.filter((f) => f > 0);
  const maxFret = Math.max(3, ...chord.frets);
  const startFret = maxFret > 4 ? Math.min(...nonZero) : 1;
  const rows = 4;
  const colGap = 16;
  const rowGap = 14;
  const ox = 16;
  const oy = 18;
  const width = ox * 2 + colGap * 3;
  const height = oy + rowGap * rows + 14;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="mx-auto">
      <line
        x1={ox}
        y1={oy}
        x2={ox + colGap * 3}
        y2={oy}
        stroke={active ? '#fde68a' : '#d4a373'}
        strokeWidth={startFret === 1 ? 3.6 : 1.4}
        strokeLinecap="round"
      />
      {startFret > 1 && (
        <text x={3} y={oy + 11} fontSize="8" fill="#fde68a" fontFamily="monospace">
          {startFret}fr
        </text>
      )}
      {Array.from({ length: rows }).map((_, r) => (
        <line
          key={r}
          x1={ox}
          y1={oy + (r + 1) * rowGap}
          x2={ox + colGap * 3}
          y2={oy + (r + 1) * rowGap}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={1}
        />
      ))}
      {strings.map((st, s) => (
        <g key={st.name}>
          <line
            x1={ox + s * colGap}
            y1={oy}
            x2={ox + s * colGap}
            y2={oy + rows * rowGap}
            stroke="rgba(255,255,255,0.38)"
            strokeWidth={0.9 + s * 0.08}
          />
          <text
            x={ox + s * colGap}
            y={height - 2}
            textAnchor="middle"
            fontSize="7"
            fill="rgba(255,255,255,0.45)"
            fontFamily="monospace"
          >
            {st.name}
          </text>
        </g>
      ))}
      {chord.frets.map((fret, s) => {
        const x = ox + s * colGap;
        if (fret === 0) {
          return (
            <circle
              key={s}
              cx={x}
              cy={oy - 7}
              r={3.2}
              fill="none"
              stroke={active ? '#fde68a' : 'rgba(255,255,255,0.55)'}
              strokeWidth={1.2}
            />
          );
        }
        const rel = fret - startFret + 1;
        const y = oy + (rel - 0.5) * rowGap;
        return (
          <g key={s}>
            <circle cx={x} cy={y} r={5.5} fill={active ? '#f59e0b' : '#fb7185'} />
            {chord.fingers[s] > 0 && (
              <text
                x={x}
                y={y + 2.7}
                textAnchor="middle"
                fontSize="7"
                fontWeight="bold"
                fill="#111"
                fontFamily="monospace"
              >
                {chord.fingers[s]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function UkuleleSecret({ onClose }: UkuleleSecretProps) {
  const [mode, setMode] = useState<UkeMode>('chords');
  const [preset, setPreset] = useState<UkePreset>('nylon');
  const [tuning, setTuning] = useState<UkeTuning>('highG');
  const [capo, setCapo] = useState<number>(0); // Real capo: shifts pitch only, chord shapes stay fixed!
  const [tempoScale, setTempoScale] = useState<number>(1.0);
  const [metronomeOn, setMetronomeOn] = useState<boolean>(false);
  const [chuckOn, setChuckOn] = useState<boolean>(false);
  const [muteMode, setMuteMode] = useState<boolean>(false);
  const [strumPresetId, setStrumPresetId] = useState<StrumPresetId>('song');
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [show3D, setShow3D] = useState<boolean>(true);
  const [selectedSong, setSelectedSong] = useState<UkeSong>(UKE_SONGS[0]);
  const [activeChordIdx, setActiveChordIdx] = useState<number>(0);
  const [activeStrumBeat, setActiveStrumBeat] = useState<number>(-1);
  const [isAutoStrumming, setIsAutoStrumming] = useState<boolean>(false);
  const [isAutoTabs, setIsAutoTabs] = useState<boolean>(false);
  const [activeTabIdx, setActiveTabIdx] = useState<number>(-1);
  const [activePluck, setActivePluck] = useState<string | null>(null);
  const [practiceMode, setPracticeMode] = useState<boolean>(false);
  const [practiceIdx, setPracticeIdx] = useState<number>(0);
  const [practiceStreak, setPracticeStreak] = useState<number>(0);
  const [currentLyric, setCurrentLyric] = useState<string>('');
  const [vibratingStrings, setVibratingStrings] = useState<Record<number, number>>({});
  const [lastStrumDir, setLastStrumDir] = useState<'D' | 'U' | null>(null);
  const strumFlashRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const strumDragYRef = useRef<number | null>(null);
  const swipeGestureRef = useRef<{ lastY: number; lastDir: 'D' | 'U' | null; lastAt: number } | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<AudioNode | null>(null);
  const bodyFilterRef = useRef<BiquadFilterNode | null>(null);
  const ksCacheRef = useRef<Map<string, AudioBuffer[]>>(new Map());
  const voicesRef = useRef<Array<{ src: AudioBufferSourceNode; g: GainNode; t: number } | undefined>>([]);
  const activeNodesRef = useRef<Set<AudioScheduledSourceNode>>(new Set());
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const tabScrollRef = useRef<HTMLDivElement | null>(null);
  const { unlockAchievement } = useUniverseStore();

  const ukeStrings = useMemo(() => getUkeStrings(tuning), [tuning]);
  const activeStrumPreset = useMemo(
    () => STRUM_PRESETS.find((p) => p.id === strumPresetId) || STRUM_PRESETS[0],
    [strumPresetId]
  );
  const activeStrumPattern: readonly StrumStep[] =
    activeStrumPreset.pattern || selectedSong.strumPattern;
  const activeTimeSig: '4/4' | '6/8' =
    activeStrumPattern.length === 6 ? '6/8' : '4/4';
  const activeBeatCounts: readonly string[] =
    activeStrumPreset.counts ||
    (activeTimeSig === '6/8' ? ['1', '2', '3', '4', '5', '6'] : ['1', '&', '2', '&', '3', '&', '4', '&']);

  // Real capo keeps chord shapes/diagrams fixed and only raises the sounding pitch by +capo semitones.
  const songChords = useMemo(
    () =>
      selectedSong.chords.map((b) => ({
        ...b,
        shape: b.chord,
        sounding: transposeChordName(b.chord, capo),
        chord: b.chord,
      })),
    [selectedSong, capo]
  );

  const uniqueChordNames = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    songChords.forEach((c) => {
      if (!seen.has(c.chord)) {
        seen.add(c.chord);
        list.push(c.chord);
      }
    });
    return list;
  }, [songChords]);

  const tabPositions = useMemo(
    () =>
      selectedSong.notes.map((n) => {
        const midi = noteToMidi(n.note) + capo;
        const pos = noteToUkePos(midi, ukeStrings);
        return { ...n, pos, label: midiToName(pos.midi) };
      }),
    [selectedSong, capo, ukeStrings]
  );

  const stopAll = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    activeNodesRef.current.forEach((node) => {
      try { node.stop(); } catch {}
    });
    activeNodesRef.current.clear();
    voicesRef.current = [];
    setIsAutoStrumming(false);
    setIsAutoTabs(false);
    setActiveStrumBeat(-1);
    setActiveTabIdx(-1);
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  const getAudio = useCallback(() => {
    // Allow playback even when iPhone mute switch is on (iOS Safari 17+)
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {}
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC({ latencyHint: 'interactive' });

      // Signal path: strings -> ukulele body resonances -> (dry + small room) -> limiter
      const master = ctx.createDynamicsCompressor();
      master.threshold.value = -10;
      master.knee.value = 8;
      master.ratio.value = 6;
      master.attack.value = 0.003;
      master.release.value = 0.2;
      master.connect(ctx.destination);

      const filt = (type: BiquadFilterType, f: number, q: number, gain = 0) => {
        const n = ctx.createBiquadFilter();
        n.type = type;
        n.frequency.value = f;
        n.Q.value = q;
        n.gain.value = gain;
        return n;
      };
      // Small ukulele body: low cut, air resonance, top-plate modes, soft top end
      const chain = [
        filt('highpass', 180, 0.7),
        filt('peaking', 370, 2.6, 6),
        filt('peaking', 560, 3.5, 4),
        filt('peaking', 830, 4, -3),
        filt('peaking', 1150, 3, 3),
        filt('lowpass', 6500, 0.6),
      ];
      for (let i = 1; i < chain.length; i++) chain[i - 1].connect(chain[i]);
      const tail = chain[chain.length - 1];
      tail.connect(master);

      // Shorter, softer small-room reverb impulse (0.9s)
      try {
        const rate = ctx.sampleRate;
        const len = Math.floor(rate * 0.9);
        const imp = ctx.createBuffer(2, len, rate);
        for (let ch = 0; ch < 2; ch++) {
          const d = imp.getChannelData(ch);
          let lp = 0;
          for (let i = Math.floor(rate * 0.012); i < len; i++) {
            lp += 0.35 * (Math.random() * 2 - 1 - lp);
            d[i] = lp * Math.exp(-(i / rate) * 7);
          }
        }
        const conv = ctx.createConvolver();
        conv.buffer = imp;
        const send = ctx.createGain();
        send.gain.value = 0.16;
        tail.connect(send);
        send.connect(conv);
        conv.connect(master);
      } catch {}

      audioCtxRef.current = ctx;
      masterRef.current = master;
      bodyFilterRef.current = chain[0];
      voicesRef.current = [];
      ksCacheRef.current.clear();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return {
      ctx: audioCtxRef.current,
      body: bodyFilterRef.current!,
      master: masterRef.current!,
    };
  }, []);

  const playMetronomeClick = useCallback(
    (accent: boolean, atTime?: number) => {
      try {
        const { ctx, master } = getAudio();
        const t = atTime ?? ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(accent ? 1320 : 880, t);
        g.gain.setValueAtTime(accent ? 0.08 : 0.045, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
        osc.connect(g);
        g.connect(master);
        activeNodesRef.current.add(osc);
        osc.onended = () => activeNodesRef.current.delete(osc);
        osc.start(t);
        osc.stop(t + 0.04);
      } catch {}
    },
    [getAudio]
  );

  // Extended Karplus-Strong pluck with 4 takes per note, velocity tone filter, and 1-voice-per-string
  const pluckMidi = useCallback(
    (midi: number, stringIdx: number, delaySec = 0, gainScale = 1, atTime?: number, muted = false) => {
      try {
        const { ctx, body } = getAudio();
        const key = `${preset}-${midi}-${muted}`;
        let takes = ksCacheRef.current.get(key);
        if (!takes) {
          takes = [];
          ksCacheRef.current.set(key, takes);
        }
        let buf: AudioBuffer;
        if (takes.length < 4) {
          buf = createPluckBuffer(ctx, midiToFreq(midi), UKE_AUDIO_PRESETS[preset], muted);
          takes.push(buf);
        } else {
          buf = takes[Math.floor(Math.random() * takes.length)];
        }

        const t = Math.max(ctx.currentTime, (atTime ?? ctx.currentTime) + delaySec);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.detune.value = (Math.random() - 0.5) * 5;

        const soft = ctx.createBiquadFilter();
        soft.type = 'lowpass';
        soft.Q.value = 0.5;
        const vel = Math.min(1, gainScale);
        soft.frequency.value = 1800 + 6000 * vel * vel;

        const g = ctx.createGain();
        g.gain.value = 0.42 * gainScale;
        src.connect(soft);
        soft.connect(g);
        g.connect(body);

        // One string, one note: a new pluck fades out whatever that string was playing
        const old = voicesRef.current[stringIdx];
        if (old && old.t <= t) {
          old.g.gain.setTargetAtTime(0, Math.max(ctx.currentTime, t - 0.004), 0.006);
          try { old.src.stop(t + 0.05); } catch {}
        }
        voicesRef.current[stringIdx] = { src, g, t };

        src.start(t);
        activeNodesRef.current.add(src);
        src.onended = () => activeNodesRef.current.delete(src);

        const delayMs = Math.max(0, (t - ctx.currentTime) * 1000);
        if (delayMs <= 8) {
          setVibratingStrings((prev) => ({ ...prev, [stringIdx]: Date.now() }));
        } else {
          const vt = setTimeout(() => {
            setVibratingStrings((prev) => ({ ...prev, [stringIdx]: Date.now() }));
          }, delayMs);
          timersRef.current.push(vt);
        }
      } catch {}
    },
    [getAudio, preset]
  );

  // Percussive palm-mute "chuck" slap
  const playChuckSlap = useCallback(
    (atTime: number) => {
      try {
        const { ctx, body } = getAudio();
        const len = Math.floor(ctx.sampleRate * 0.05);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.009));
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1900;
        bp.Q.value = 0.8;
        const g = ctx.createGain();
        g.gain.value = 0.3;
        src.connect(bp);
        bp.connect(g);
        g.connect(body);
        src.start(atTime);
        activeNodesRef.current.add(src);
        src.onended = () => activeNodesRef.current.delete(src);
      } catch {}
    },
    [getAudio]
  );

  const strumChord = useCallback(
    (chordName: string, dir: 'D' | 'U' = 'D', strength = 1, atTime?: number, chuck = false) => {
      const def = CHORDS[chordName];
      if (!def) return;
      const { ctx } = getAudio();
      // Subtle human timing pocket (tighter on upbeat songs, slightly looser on slow ballads)
      const balladFeel = selectedSong.bpm < 80 ? 1.35 : 1.0;
      const t0 = (atTime ?? ctx.currentTime) + (Math.random() - 0.15) * 0.008 * balladFeel;
      const baseSpread = (dir === 'D' ? 0.017 : 0.0105) * balladFeel * (0.85 + Math.random() * 0.35);
      // Curved wrist-arc string crossing (accelerates gently through middle strings)
      const arcOffsets = dir === 'D' ? [0, 0.88, 1.84, 3.0] : [0, 0.82, 1.72, 2.75];
      // Up-strums naturally catch A-E-C and barely graze G; down-strums bloom across all 4 strings
      const order = dir === 'D' ? [0, 1, 2, 3] : [3, 2, 1, 0];
      const weight = dir === 'D' ? [0.98, 0.94, 0.92, 0.88] : [0.9, 0.78, 0.58, 0.28];

      // Occasional soft micro-accent variation so repeated bars never sound identical
      const barJitter = 0.92 + Math.random() * 0.16;
      order.forEach((sIdx, i) => {
        const midi = ukeStrings[sIdx].midi + def.frets[sIdx] + capo;
        const stringJitter = 0.93 + Math.random() * 0.14;
        const vel = weight[i] * strength * barJitter * stringJitter;
        const stagger = arcOffsets[i] * baseSpread;
        // On slow ballads add a tiny extra sustain on the bass/anchor string
        const isAnchor = (dir === 'D' && i === 0) || (dir === 'U' && i === 0);
        pluckMidi(midi, sIdx, stagger, isAnchor ? vel * 1.04 : vel, t0, chuck);
      });
      if (chuck) playChuckSlap(t0);
      if (atTime === undefined) {
        setLastStrumDir(dir);
        if (strumFlashRef.current) clearTimeout(strumFlashRef.current);
        strumFlashRef.current = setTimeout(() => setLastStrumDir(null), 170);
      }
    },
    [getAudio, pluckMidi, playChuckSlap, ukeStrings, capo, selectedSong.bpm]
  );

  const playFretNote = useCallback(
    (stringIdx: number, fret: number) => {
      const midi = ukeStrings[stringIdx].midi + fret;
      pluckMidi(midi, stringIdx, 0, 1.05);
      setActivePluck(`${stringIdx}-${fret}`);
      setTimeout(() => setActivePluck(null), 190);

      if (practiceMode) {
        const target = tabPositions[practiceIdx];
        if (target && target.pos.midi === midi) {
          setPracticeStreak((s) => s + 1);
          if (target.lyric) setCurrentLyric(target.lyric);
          const next = practiceIdx + 1;
          if (next >= tabPositions.length) {
            setPracticeMode(false);
            setPracticeIdx(0);
            SoundEngine.diamondGlow();
            unlockAchievement('pianist');
            confetti({
              particleCount: 110,
              spread: 95,
              origin: { y: 0.55 },
              colors: ['#f59e0b', '#fb7185', '#fde68a'],
            });
          } else {
            setPracticeIdx(next);
          }
        } else {
          setPracticeStreak(0);
        }
      }
    },
    [pluckMidi, ukeStrings, practiceMode, practiceIdx, tabPositions, unlockAchievement]
  );

  const handleToggleAutoStrum = () => {
    if (isAutoStrumming) {
      stopAll();
      return;
    }
    stopAll();
    const { ctx } = getAudio();
    setMode('chords');
    setIsAutoStrumming(true);

    const pattern = activeStrumPattern;
    const effectiveBpm = selectedSong.bpm * tempoScale;
    // In 6/8, BPM counts the 2 dotted-quarter beats per bar (3 eighth steps per beat)
    const stepsPerBeat = activeTimeSig === '6/8' ? 3 : 2;
    const stepMs = 60000 / effectiveBpm / stepsPerBeat;
    const stepSec = stepMs / 1000;
    const startAudioTime = ctx.currentTime + 0.06;
    let offsetSec = 0;

    songChords.forEach((bar, barIdx) => {
      pattern.forEach((step, beatIdx) => {
        const eventTime = startAudioTime + offsetSec;
        const uiDelayMs = Math.max(0, (offsetSec + 0.06) * 1000);

        // Sample-accurate Web Audio clock scheduling with musical beat dynamics
        if (metronomeOn && beatIdx % stepsPerBeat === 0) {
          playMetronomeClick(beatIdx === 0, eventTime);
        }
        const isChuck = step === 'X' || (chuckOn && step === 'D' && beatIdx === (activeTimeSig === '6/8' ? 3 : 2));
        const beatVel =
          beatIdx === 0
            ? 1.0 // warm anchor on beat 1
            : step === 'X'
            ? 0.9 // crisp muted percussive slap
            : activeTimeSig === '6/8' && beatIdx === 3
            ? 0.88 // secondary sway pulse on beat 4
            : beatIdx === 4
            ? 0.86 // gentle lift on beat 3
            : step === 'U'
            ? 0.62 // soft tucked up-strum
            : 0.78;
        if (step === 'D' || step === 'X') strumChord(bar.shape, 'D', beatVel, eventTime, isChuck);
        else if (step === 'U') strumChord(bar.shape, 'U', beatVel, eventTime, muteMode);

        const t = setTimeout(() => {
          setActiveChordIdx(barIdx);
          setActiveStrumBeat(beatIdx);
          setCurrentLyric(`${capo > 0 ? `${bar.shape} (sounds ${bar.sounding})` : bar.shape} — ${bar.lyric}`);
        }, uiDelayMs);
        timersRef.current.push(t);
        offsetSec += stepSec;
      });
    });

    const endT = setTimeout(() => {
      setIsAutoStrumming(false);
      setActiveStrumBeat(-1);
      setCurrentLyric(selectedSong.lyricsQuote);
      SoundEngine.chime();
    }, (offsetSec + 0.3) * 1000);
    timersRef.current.push(endT);
  };

  const handleToggleAutoTabs = () => {
    if (isAutoTabs) {
      stopAll();
      return;
    }
    stopAll();
    const { ctx } = getAudio();
    setMode('tabs');
    setPracticeMode(false);
    setIsAutoTabs(true);
    const startAudioTime = ctx.currentTime + 0.06;
    let offsetSec = 0;

    tabPositions.forEach((item, idx) => {
      const scaledDurSec = item.duration / 1000 / tempoScale;
      const scaledPauseSec = item.pauseAfter / 1000 / tempoScale;
      const eventTime = startAudioTime + offsetSec;
      const uiDelayMs = Math.max(0, (offsetSec + 0.06) * 1000);
      // Expressive melody dynamics: held notes & phrase starts bloom slightly warmer than passing notes
      const isHeld = item.duration >= 480;
      const prevPause = idx > 0 ? tabPositions[idx - 1].pauseAfter : 200;
      const isPhraseStart = prevPause >= 200;
      const noteVel = isHeld ? 1.08 : isPhraseStart ? 1.02 : 0.88 + Math.random() * 0.1;

      // Sample-accurate Web Audio clock scheduling with expressive dynamics
      pluckMidi(item.pos.midi, item.pos.stringIdx, 0, noteVel, eventTime);

      const t = setTimeout(() => {
        setActiveTabIdx(idx);
        setActivePluck(`${item.pos.stringIdx}-${item.pos.fret}`);
        if (item.lyric) setCurrentLyric(item.lyric);
        setTimeout(() => setActivePluck(null), Math.max(80, scaledDurSec * 1000 - 40));

        const colEl = tabScrollRef.current?.querySelector(`[data-tab-idx="${idx}"]`) as HTMLElement | null;
        colEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }, uiDelayMs);
      timersRef.current.push(t);
      offsetSec += scaledDurSec + scaledPauseSec;
    });

    const endT = setTimeout(() => {
      setIsAutoTabs(false);
      setActiveTabIdx(-1);
      setCurrentLyric(selectedSong.lyricsQuote);
      SoundEngine.chime();
      confetti({
        particleCount: 75,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#fb7185', '#fde68a'],
      });
    }, (offsetSec + 0.45) * 1000);
    timersRef.current.push(endT);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const bar = songChords[activeChordIdx] || songChords[0];
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (bar) strumChord(bar.shape, 'D', 1.0, undefined, muteMode);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (bar) strumChord(bar.shape, 'U', 0.92, undefined, muteMode);
        return;
      }
      if (e.key.toLowerCase() === 'm' || e.key.toLowerCase() === 'x') {
        e.preventDefault();
        if (bar) strumChord(bar.shape, 'D', 0.95, undefined, true);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (activeChordIdx - 1 + songChords.length) % songChords.length;
        setActiveChordIdx(prev);
        const b = songChords[prev];
        if (b) {
          setCurrentLyric(`${capo > 0 ? `${b.shape} (sounds ${b.sounding})` : b.shape} — ${b.lyric}`);
          strumChord(b.shape, 'D', 0.95);
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (activeChordIdx + 1) % songChords.length;
        setActiveChordIdx(next);
        const b = songChords[next];
        if (b) {
          setCurrentLyric(`${capo > 0 ? `${b.shape} (sounds ${b.sounding})` : b.shape} — ${b.lyric}`);
          strumChord(b.shape, 'D', 0.95);
        }
        return;
      }
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= uniqueChordNames.length) {
        const ch = uniqueChordNames[n - 1];
        const barIdx = songChords.findIndex((b) => b.shape === ch);
        if (barIdx >= 0) setActiveChordIdx(barIdx);
        strumChord(ch, 'D');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, songChords, activeChordIdx, uniqueChordNames, strumChord, capo]);

  const currentBar = songChords[activeChordIdx] || songChords[0];
  const practiceTarget = practiceMode ? tabPositions[practiceIdx] : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-3 md:p-5 select-none overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-5xl w-full bg-[#1a120d] border-2 border-amber-400/55 rounded-3xl p-4 md:p-7 shadow-[0_0_80px_rgba(245,158,11,0.28)] text-white text-center font-nunito my-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm cursor-pointer font-mono z-30"
          aria-label="Close Ukulele Serenade"
        >
          ✕
        </button>

        {/* Header */}
        <div className="mb-3">
          <div className="flex items-center justify-center gap-2 mb-0.5">
            <span className="text-3xl">🪕</span>
            <h2 className="font-serif text-2xl md:text-3xl text-amber-200 font-bold">
              The Ukulele Serenade
            </h2>
            <span className="text-2xl">🌺</span>
          </div>
          <p className="text-xs text-amber-100/70 font-mono">
            Karplus-Strong Nylon Acoustic &middot; {tuning === 'lowG' ? 'Low-G' : 'High-G'} G-C-E-A &middot; Chords, Strumming &amp; Tabs
          </p>
        </div>

        {/* Clean First Screen: Song Picker + One Big Play Button + Current Chord + Settings Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/40 border border-white/10 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {UKE_SONGS.map((song) => (
              <button
                key={song.id}
                onClick={() => {
                  stopAll();
                  setSelectedSong(song);
                  setActiveChordIdx(0);
                  setPracticeMode(false);
                  setPracticeIdx(0);
                  setCurrentLyric(song.lyricsQuote);
                  SoundEngine.click();
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-mono font-bold transition cursor-pointer flex items-center gap-1 ${
                  selectedSong.id === song.id
                    ? 'bg-gradient-to-r from-amber-400 to-rose-300 text-[#1a120d] shadow-md scale-105'
                    : 'bg-white/5 hover:bg-white/15 text-amber-100/80'
                }`}
              >
                <span>{song.emoji}</span>
                <span>{song.title}</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowSettings((v) => !v)}
            className={`px-3 py-1.5 rounded-full text-xs font-mono font-bold border cursor-pointer transition ${
              showSettings
                ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                : 'bg-white/5 border-white/15 text-amber-100/80 hover:bg-white/15'
            }`}
          >
            ⚙ Settings {capo > 0 ? `(Capo ${capo})` : ''}
          </button>
        </div>

        {/* Collapsible Settings Drawer (Tuning, Tone, Capo, Tempo, Metronome) */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-3"
            >
              <div className="flex flex-wrap items-center justify-center gap-2 p-2.5 rounded-2xl bg-black/50 border border-amber-400/25 font-mono text-[11px]">
                <div className="flex items-center gap-0.5 bg-white/5 p-1 rounded-xl border border-white/10">
                  {([
                    { id: 'nylon', label: 'Nylon' },
                    { id: 'koa', label: 'Koa' },
                    { id: 'lofi', label: 'Lo-Fi' },
                  ] as const).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { setPreset(p.id); SoundEngine.click(); }}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                        preset === p.id ? 'bg-amber-400/25 text-amber-200 border border-amber-400/40 font-bold' : 'text-gray-400'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setTuning((t) => (t === 'highG' ? 'lowG' : 'highG'))}
                  className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-amber-200 hover:bg-white/15 cursor-pointer"
                  title="Toggle High-G / Low-G tuning"
                >
                  Tuning: {tuning === 'highG' ? 'High-G' : 'Low-G'}
                </button>

                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10" title="Real capo: keeps chord shapes fixed, raises pitch">
                  <span className="text-amber-200/75">Capo</span>
                  <button onClick={() => setCapo((c) => Math.max(0, c - 1))} className="px-1.5 text-white cursor-pointer">-</button>
                  <span className="font-black text-amber-300 w-3">{capo}</span>
                  <button onClick={() => setCapo((c) => Math.min(6, c + 1))} className="px-1.5 text-white cursor-pointer">+</button>
                </div>

                <div className="flex items-center gap-0.5 bg-white/5 p-1 rounded-xl border border-white/10">
                  {[0.6, 0.8, 1.0, 1.2].map((s) => (
                    <button
                      key={s}
                      onClick={() => setTempoScale(s)}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        tempoScale === s ? 'bg-rose-400 text-[#1a120d] font-bold' : 'text-gray-400'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setMetronomeOn((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                    metronomeOn
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-white/5 border-white/15 text-gray-300'
                  }`}
                >
                  ⏱ Click: {metronomeOn ? 'ON' : 'OFF'}
                </button>

                <button
                  onClick={() => setMuteMode((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                    muteMode
                      ? 'bg-rose-500/30 border-rose-400 text-rose-100'
                      : 'bg-white/5 border-white/15 text-gray-300'
                  }`}
                  title="Palm-mute all manual strums (great for Haareya)"
                >
                  🔇 Mute: {muteMode ? 'ON' : 'OFF'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Transport Row: Mode Toggle + ONE Big Play Button + Current Chord Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3">
          <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/10 font-mono text-xs font-bold">
            <button
              onClick={() => { setMode('chords'); SoundEngine.click(); }}
              className={`px-4 py-1.5 rounded-full cursor-pointer transition ${
                mode === 'chords' ? 'bg-amber-400 text-[#1a120d]' : 'text-amber-100/75 hover:text-white'
              }`}
            >
              🎸 Chords &amp; Strum
            </button>
            <button
              onClick={() => { setMode('tabs'); SoundEngine.click(); }}
              className={`px-4 py-1.5 rounded-full cursor-pointer transition ${
                mode === 'tabs' ? 'bg-rose-400 text-[#1a120d]' : 'text-amber-100/75 hover:text-white'
              }`}
            >
              📜 Melody Tabs
            </button>
          </div>

          <button
            onClick={() => setShow3D((v) => !v)}
            className={`px-3.5 py-2 rounded-full font-mono text-xs font-bold border cursor-pointer transition ${
              show3D
                ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                : 'bg-white/5 border-white/15 text-amber-100/75 hover:bg-white/15'
            }`}
          >
            {show3D ? '🪕 3D: ON' : '🪕 3D: OFF'}
          </button>

          <button
            onClick={mode === 'chords' ? handleToggleAutoStrum : handleToggleAutoTabs}
            className={`px-7 py-2.5 rounded-full font-mono text-sm font-black shadow-lg cursor-pointer transition ${
              isAutoStrumming || isAutoTabs
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-amber-400 to-rose-400 text-[#1a120d] hover:scale-105 active:scale-95'
            }`}
          >
            {isAutoStrumming || isAutoTabs
              ? '⏹ Stop'
              : mode === 'chords'
              ? '▶ Play Song'
              : '▶ Play Tabs'}
          </button>

          {mode === 'chords' && currentBar && (
            <div className="px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/40 font-mono text-xs font-black text-amber-200">
              Chord: {currentBar.shape}
              {capo > 0 && <span className="text-[10px] text-amber-300/80"> (sounds {currentBar.sounding})</span>}
            </div>
          )}

          {mode === 'tabs' && (
            <button
              onClick={() => {
                stopAll();
                setPracticeMode((v) => !v);
                setPracticeIdx(0);
                setPracticeStreak(0);
                setCurrentLyric('Tap the glowing fret on the fretboard! ✨');
                SoundEngine.chime();
              }}
              className={`px-4 py-2 rounded-full font-mono text-xs font-bold cursor-pointer border transition ${
                practiceMode
                  ? 'bg-amber-400 text-black border-amber-200'
                  : 'bg-white/10 text-amber-100 border-white/20 hover:bg-white/20'
              }`}
            >
              {practiceMode
                ? `Step ${practiceIdx + 1}/${tabPositions.length} · ${practiceStreak}🔥`
                : '✨ Follow Tabs'}
            </button>
          )}
        </div>

        {/* Lyric Banner */}
        <div className="min-h-[46px] flex items-center justify-center p-2.5 rounded-2xl bg-gradient-to-r from-amber-950/60 via-rose-950/50 to-amber-950/60 border border-amber-400/25 mb-3">
          <AnimatePresence mode="wait">
            <motion.p
              key={currentLyric || selectedSong.lyricsQuote}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="font-caveat text-xl md:text-2xl text-amber-200 font-bold px-3"
            >
              &ldquo;{currentLyric || selectedSong.lyricsQuote}&rdquo;
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Interactive 3D Ukulele Model */}
        {show3D && (
          <div className="mb-3">
            <Ukulele3D
              activeFrets={CHORDS[currentBar?.shape || 'C']?.frets || [0, 0, 0, 0]}
              capo={capo}
              targetPos={practiceTarget ? practiceTarget.pos : null}
              vibratingStrings={vibratingStrings}
              onPluckFret={playFretNote}
              onStrum={(dir) => currentBar && strumChord(currentBar.shape, dir, 1.0)}
              preset={preset}
            />
          </div>
        )}

        {/* Touch-First Chord Stepper, Arrow Keys & Continuous Hand-Swipe Strum Zone */}
        {currentBar && (
          <div className="space-y-2 mb-3">
            <div className="flex flex-wrap items-center justify-center gap-2 p-2.5 rounded-2xl bg-black/45 border border-amber-400/30">
              <button
                onClick={() => {
                  const prev = (activeChordIdx - 1 + songChords.length) % songChords.length;
                  setActiveChordIdx(prev);
                  const b = songChords[prev];
                  setCurrentLyric(`${capo > 0 ? `${b.shape} (sounds ${b.sounding})` : b.shape} — ${b.lyric}`);
                  strumChord(b.shape, 'D');
                }}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-100 font-mono text-xs font-black cursor-pointer active:scale-95 touch-manipulation"
                aria-label="Previous Chord (Left Arrow)"
                title="Previous chord (← Arrow)"
              >
                ◀ Prev
              </button>
              <button
                onClick={() => strumChord(currentBar.shape, 'D', 1.0, undefined, muteMode)}
                className={`px-4 py-2.5 rounded-xl font-mono text-xs sm:text-sm font-black cursor-pointer transition active:scale-95 touch-manipulation shadow-md ${
                  lastStrumDir === 'D'
                    ? 'bg-amber-200 text-[#1a120d] scale-105 ring-2 ring-amber-300'
                    : 'bg-amber-400 text-[#1a120d] hover:brightness-110'
                }`}
                title="Strum down (↓ Arrow or Space)"
              >
                ↓ {muteMode ? 'MUTE ' : 'STRUM '}{currentBar.shape}
              </button>
              <button
                onClick={() => strumChord(currentBar.shape, 'D', 0.96, undefined, true)}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-rose-500/40 border border-rose-400/50 text-rose-200 font-mono text-xs sm:text-sm font-black cursor-pointer active:scale-95 touch-manipulation shadow-md"
                title="Play a crisp muted palm-slap (M or X key)"
              >
                ✋ MUTE [M]
              </button>
              <button
                onClick={() => strumChord(currentBar.shape, 'U', 0.92, undefined, muteMode)}
                className={`px-5 py-2.5 rounded-xl font-mono text-xs sm:text-sm font-black cursor-pointer transition active:scale-95 touch-manipulation shadow-md ${
                  lastStrumDir === 'U'
                    ? 'bg-rose-200 text-[#1a120d] scale-105 ring-2 ring-rose-300'
                    : 'bg-rose-400 text-[#1a120d] hover:brightness-110'
                }`}
                title="Strum up (↑ Arrow)"
              >
                ↑ UP-STRUM
              </button>
              <button
                onClick={() => {
                  const next = (activeChordIdx + 1) % songChords.length;
                  setActiveChordIdx(next);
                  const b = songChords[next];
                  setCurrentLyric(`${capo > 0 ? `${b.shape} (sounds ${b.sounding})` : b.shape} — ${b.lyric}`);
                  strumChord(b.shape, 'D');
                }}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-100 font-mono text-xs font-black cursor-pointer active:scale-95 touch-manipulation"
                aria-label="Next Chord (Right Arrow)"
                title="Next chord (→ Arrow)"
              >
                Next ▶
              </button>
            </div>

            {/* Wide Continuous Hand-Swipe Strum Pad (Phone & Touch) */}
            <div
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                swipeGestureRef.current = { lastY: e.clientY, lastDir: null, lastAt: 0 };
              }}
              onPointerMove={(e) => {
                const g = swipeGestureRef.current;
                if (!g || !currentBar) return;
                const dy = e.clientY - g.lastY;
                if (Math.abs(dy) >= 22) {
                  const dir: 'D' | 'U' = dy > 0 ? 'D' : 'U';
                  const now = performance.now();
                  if (dir !== g.lastDir || now - g.lastAt > 180) {
                    const strength = Math.min(1.15, Math.max(0.68, Math.abs(dy) / 36));
                    strumChord(currentBar.shape, dir, strength);
                    g.lastDir = dir;
                    g.lastAt = now;
                  }
                  g.lastY = e.clientY;
                }
              }}
              onPointerUp={() => { swipeGestureRef.current = null; }}
              onPointerCancel={() => { swipeGestureRef.current = null; }}
              onTouchMove={(e) => e.preventDefault()}
              className={`w-full py-3.5 px-4 rounded-2xl border-2 border-dashed flex items-center justify-center gap-3 font-mono text-xs font-black cursor-ns-resize select-none touch-none transition ${
                lastStrumDir === 'D'
                  ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                  : lastStrumDir === 'U'
                  ? 'bg-rose-400/20 border-rose-300 text-rose-200'
                  : 'bg-[#170f0a] border-amber-400/35 text-amber-100/80'
              }`}
            >
              <span className="text-base">{lastStrumDir === 'D' ? '👇👇' : lastStrumDir === 'U' ? '👆👆' : '↕️'}</span>
              <span>
                {lastStrumDir === 'D'
                  ? `STRUM ↓ ${currentBar.shape}`
                  : lastStrumDir === 'U'
                  ? `STRUM ↑ ${currentBar.shape}`
                  : 'Swipe finger ↑ / ↓ here to strum · Keyboard ← → chords · ↑ ↓ strum'}
              </span>
            </div>
          </div>
        )}

        {/* ────────── MODE 1: CHORDS & STRUMMING GUIDE ────────── */}
        {mode === 'chords' && (
          <div className="space-y-3">
            {/* Upgraded Strumming Pattern Engine & Interactive Beat Strip */}
            <div className="p-3 rounded-2xl bg-black/45 border border-amber-400/25 space-y-2.5">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                <div className="text-left">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-amber-300/85">
                    {activeTimeSig} Strumming &middot; {selectedSong.keyLabel} &middot; {Math.round(selectedSong.bpm * tempoScale)} BPM
                  </p>
                  <p className="text-xs text-amber-100/75 mt-0.5">{selectedSong.strumTip}</p>
                </div>
                {/* Pattern Preset Switcher */}
                <div className="flex flex-wrap items-center gap-1 justify-center">
                  {STRUM_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setStrumPresetId(p.id);
                        SoundEngine.click();
                      }}
                      className={`px-2 py-1 rounded-lg font-mono text-[10px] font-bold border cursor-pointer transition ${
                        strumPresetId === p.id
                          ? 'bg-amber-400 text-[#1a120d] border-amber-200'
                          : 'bg-white/5 text-amber-100/70 border-white/10 hover:bg-white/15'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-center sm:justify-end gap-1.5 flex-wrap">
                {activeStrumPattern.map((step, idx) => {
                  const isNow = activeStrumBeat === idx;
                  const isChuckBeat = step === 'X' || (chuckOn && step === 'D' && idx === (activeTimeSig === '6/8' ? 3 : 2));
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (!currentBar) return;
                        if (step === 'D' || step === 'X') strumChord(currentBar.shape, 'D', idx === 0 ? 1.0 : 0.88, undefined, isChuckBeat);
                        else if (step === 'U') strumChord(currentBar.shape, 'U', 0.78, undefined, muteMode);
                        setActiveStrumBeat(idx);
                        setTimeout(() => setActiveStrumBeat((cur) => (cur === idx ? -1 : cur)), 180);
                      }}
                      title={
                        step === '-'
                          ? `Count ${activeBeatCounts[idx]} (rest)`
                          : `Tap to play ${isChuckBeat ? 'Muted Chuck' : step === 'D' ? 'Down-strum' : 'Up-strum'}`
                      }
                      className={`w-9 h-14 rounded-xl flex flex-col items-center justify-center font-mono text-xs font-black border transition-transform cursor-pointer active:scale-95 ${
                        isNow
                          ? 'bg-amber-400 text-[#1a120d] border-amber-200 scale-110 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                          : isChuckBeat
                          ? 'bg-rose-500/25 text-rose-200 border-rose-400/60'
                          : step === '-'
                          ? 'bg-white/5 text-white/25 border-white/10'
                          : 'bg-white/10 text-amber-100 border-white/15 hover:bg-white/20'
                      }`}
                    >
                      <span className="text-[9px] opacity-65 leading-none">{activeBeatCounts[idx]}</span>
                      <span className="text-sm leading-tight mt-0.5">
                        {isChuckBeat ? '✋' : step === 'D' ? '↓' : step === 'U' ? '↑' : '·'}
                      </span>
                      <span className="text-[8px] leading-none mt-0.5">{step === 'X' ? 'MUTE' : isChuckBeat ? 'CHK' : step}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chord Progression Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {songChords.map((bar, idx) => {
                const isActive = activeChordIdx === idx;
                return (
                  <button
                    key={`${bar.shape}-${idx}`}
                    onClick={() => {
                      setActiveChordIdx(idx);
                      setCurrentLyric(`${capo > 0 ? `${bar.shape} (sounds ${bar.sounding})` : bar.shape} — ${bar.lyric}`);
                      strumChord(bar.shape, 'D');
                    }}
                    className={`p-2.5 rounded-2xl text-left border transition cursor-pointer active:scale-95 ${
                      isActive
                        ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.25)]'
                        : 'bg-black/35 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-mono text-base font-black ${isActive ? 'text-amber-300' : 'text-rose-300'}`}>
                        {bar.shape}
                      </span>
                      <span className="font-mono text-[9px] text-amber-200/55 uppercase">
                        {bar.section || `#${idx + 1}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-50/85 leading-snug">{bar.lyric}</p>
                  </button>
                );
              })}
            </div>

            {/* Chord Diagrams + Interactive Swipe Strum Pad */}
            <div className="flex flex-wrap items-center justify-center gap-3 p-3 rounded-2xl bg-[#241811] border border-amber-400/25">
              {uniqueChordNames.map((chName, idx) => {
                const def = CHORDS[chName];
                if (!def) return null;
                const isActive = currentBar?.shape === chName;
                return (
                  <button
                    key={chName}
                    onClick={() => {
                      const barIdx = songChords.findIndex((b) => b.shape === chName);
                      if (barIdx >= 0) setActiveChordIdx(barIdx);
                      strumChord(chName, 'D');
                    }}
                    className={`px-3 py-2 rounded-2xl border transition cursor-pointer active:scale-95 ${
                      isActive ? 'bg-amber-400/15 border-amber-400 scale-105' : 'bg-black/35 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-mono text-xs font-black text-amber-200 mb-0.5">
                      {def.name} <span className="text-[9px] text-white/40">[{idx + 1}]</span>
                    </div>
                    <ChordDiagram chord={def} active={isActive} strings={ukeStrings} />
                  </button>
                );
              })}

              {/* Swipeable Soundhole Strum Pad (touch-none prevents mobile page scroll while strumming!) */}
              <div
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  strumDragYRef.current = e.clientY;
                }}
                onPointerUp={(e) => {
                  if (strumDragYRef.current === null || !currentBar) return;
                  const dy = e.clientY - strumDragYRef.current;
                  strumDragYRef.current = null;
                  strumChord(currentBar.shape, dy < -12 ? 'U' : 'D', 1.0);
                }}
                onTouchMove={(e) => e.preventDefault()}
                className="flex flex-col items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-[#160f0a] border-2 border-amber-500/40 cursor-grab active:cursor-grabbing touch-none"
                title="Swipe down/up here to strum!"
              >
                <div className="w-16 h-16 rounded-full border-4 border-amber-300/60 bg-black/80 flex items-center justify-center font-mono text-[10px] font-black text-amber-200 shadow-inner">
                  SWIPE ↕
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={(e) => { e.stopPropagation(); currentBar && strumChord(currentBar.shape, 'D'); }}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#1a120d] font-mono text-[10px] font-black cursor-pointer"
                  >
                    ↓ {currentBar?.shape}
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); currentBar && strumChord(currentBar.shape, 'U', 0.85); }}
                    className="px-2.5 py-1 rounded-lg bg-rose-400 text-[#1a120d] font-mono text-[10px] font-black cursor-pointer"
                  >
                    ↑ UP
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ────────── MODE 2: MELODY TABS & PLAYABLE FRETBOARD ────────── */}
        {mode === 'tabs' && (
          <div className="space-y-3">
            {/* Scrollable 4-String Tablature Sheet */}
            <div
              ref={tabScrollRef}
              className="overflow-x-auto rounded-2xl bg-[#120d09] border border-amber-400/25 p-3 text-left font-mono text-xs"
            >
              <div className="inline-flex flex-col gap-1 min-w-max">
                {[3, 2, 1, 0].map((sIdx) => (
                  <div key={sIdx} className="flex items-center">
                    <span className="w-6 text-amber-300 font-black sticky left-0 bg-[#120d09] pr-1">
                      {ukeStrings[sIdx].name}|
                    </span>
                    {tabPositions.map((item, idx) => {
                      const isMatch = item.pos.stringIdx === sIdx;
                      const isNow = activeTabIdx === idx || (practiceMode && practiceIdx === idx);
                      return (
                        <button
                          key={idx}
                          data-tab-idx={sIdx === 3 ? idx : undefined}
                          onClick={() => playFretNote(item.pos.stringIdx, item.pos.fret)}
                          className={`w-7 h-5 flex items-center justify-center rounded cursor-pointer transition ${
                            isNow && isMatch
                              ? 'bg-amber-400 text-[#1a120d] font-black scale-110'
                              : isMatch
                              ? 'text-rose-200 font-bold hover:bg-white/10'
                              : 'text-white/20'
                          }`}
                          title={isMatch ? `${item.label} (${item.lyric || ''})` : undefined}
                        >
                          {isMatch ? item.pos.fret : '–'}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* String Tuner strip */}
            <div className="flex items-center justify-center gap-2 font-mono text-[10px]">
              <span className="text-amber-200/60">TUNER:</span>
              {ukeStrings.map((st, sIdx) => (
                <button
                  key={st.name}
                  onClick={() => pluckMidi(st.midi, sIdx, 0, 1.0)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-amber-400/25 border border-white/15 text-amber-200 font-bold cursor-pointer"
                >
                  {st.name} ({Math.round(midiToFreq(st.midi))}Hz)
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Always-Accessible Interactive Touch Fretboard (0–12) — shows active chord fingers + tab targets */}
        <div className="mt-3 overflow-x-auto rounded-2xl bg-gradient-to-b from-[#3d2516] to-[#26160d] border-2 border-amber-700/60 p-3 shadow-inner">
          <div className="flex items-center justify-between mb-1.5 px-1 font-mono text-[10px] text-amber-200/75">
            <span>Touch any string &amp; fret to pluck ({currentBar ? `${currentBar.shape} fingers shown` : 'Open'})</span>
            <span className="text-amber-300">{capo > 0 ? `Capo ${capo}` : 'Standard G-C-E-A'}</span>
          </div>
          <div className="min-w-[660px]">
            <div
              className="grid gap-0 mb-1 pl-8 font-mono text-[9px] text-amber-200/60"
              style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
            >
              {Array.from({ length: FRET_COUNT + 1 }).map((_, f) => (
                <span key={f} className="text-center">
                  {f === 0 ? 'OPEN' : FRET_MARKERS.has(f) ? `•${f}` : f}
                </span>
              ))}
            </div>

            {[3, 2, 1, 0].map((sIdx) => {
              const st = ukeStrings[sIdx];
              const isVib = vibratingStrings[sIdx] && Date.now() - vibratingStrings[sIdx] < 240;
              const rawChordFret = CHORDS[currentBar?.shape || 'C']?.frets[sIdx] ?? -1;
              const activeChordFret = rawChordFret > 0 ? rawChordFret + capo : -1;
              return (
                <div key={st.name} className="relative flex items-center h-10">
                  <span className="w-8 font-mono text-xs font-black text-amber-300 text-left shrink-0">
                    {st.name}
                  </span>
                  <div
                    className={`absolute left-8 right-0 top-1/2 -translate-y-1/2 pointer-events-none transition-all ${
                      isVib ? 'bg-amber-200 shadow-[0_0_8px_#fde68a]' : 'bg-amber-100/65'
                    }`}
                    style={{ height: `${st.gauge}px` }}
                  />
                  <div
                    className="flex-1 grid relative z-10"
                    style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
                  >
                    {Array.from({ length: FRET_COUNT + 1 }).map((_, fret) => {
                      const key = `${sIdx}-${fret}`;
                      const isPlucked = activePluck === key;
                      const isChordDot = activeChordFret === fret && fret > 0;
                      const isTarget =
                        practiceTarget &&
                        practiceTarget.pos.stringIdx === sIdx &&
                        practiceTarget.pos.fret === fret;
                      return (
                        <button
                          key={fret}
                          onClick={() => playFretNote(sIdx, fret)}
                          className={`h-9 flex items-center justify-center border-r border-amber-200/25 cursor-pointer group touch-manipulation ${
                            fret === 0 ? 'border-r-4 border-r-amber-100/80' : ''
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[10px] font-black transition ${
                              isTarget
                                ? 'bg-emerald-400 text-[#052e16] ring-2 ring-white animate-pulse'
                                : isPlucked
                                ? 'bg-rose-400 text-white scale-110'
                                : isChordDot
                                ? 'bg-amber-400 text-[#1a120d] shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                                : 'opacity-0 group-hover:opacity-100 bg-white/20 text-white'
                            }`}
                          >
                            {fret}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
