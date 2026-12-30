export type StrumStep = 'D' | 'U' | 'X' | '-';

export interface ChordDef {
  name: string;
  frets: [number, number, number, number]; // G, C, E, A
  fingers: [number, number, number, number]; // 0 = open, 1-4 = finger
}

export const CHORDS: Record<string, ChordDef> = {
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

export { transposeChord as transposeChordName } from '../chords';

export interface SongNote {
  note: string;
  duration: number;
  pauseAfter: number;
  lyric?: string;
}

export interface ChordBar {
  chord: string;
  lyric: string;
  section?: string;
}

export interface UkeSong {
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

export const STRUM_PRESETS = [
  { id: 'song', label: 'Song Default', pattern: null, counts: null },
  { id: 'haareya_mute', label: 'Haareya Mute', pattern: ['D', '-', 'X', 'U', '-', 'U', 'X', 'U'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'island', label: 'Island', pattern: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'ballad', label: 'Ballad', pattern: ['D', '-', 'D', 'U', '-', 'U', 'D', '-'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'campfire', label: 'Campfire', pattern: ['D', '-', 'D', 'U', 'D', 'U', 'D', 'U'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'down', label: 'Down-Only', pattern: ['D', '-', 'D', '-', 'D', '-', 'D', '-'] as StrumStep[], counts: ['1', '&', '2', '&', '3', '&', '4', '&'] },
  { id: 'waltz', label: 'Waltz 6/8', pattern: ['D', '-', 'D', 'D', '-', 'U'] as StrumStep[], counts: ['1', '2', '3', '4', '5', '6'] },
] as const;

export type StrumPresetId = (typeof STRUM_PRESETS)[number]['id'];

export const UKE_SONGS: UkeSong[] = [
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

