export interface PianoKey {
  note: string;
  freq: number;
  isBlack: boolean;
  keyLabel: string;
  keyChar: string;
  pan: number; // -1 to 1
}

export const PIANO_KEYS: PianoKey[] = [
  // Octave 4
  { note: 'C4', freq: 261.63, isBlack: false, keyLabel: 'A', keyChar: 'a', pan: -0.5 },
  { note: 'C#4', freq: 277.18, isBlack: true, keyLabel: 'W', keyChar: 'w', pan: -0.45 },
  { note: 'D4', freq: 293.66, isBlack: false, keyLabel: 'S', keyChar: 's', pan: -0.4 },
  { note: 'D#4', freq: 311.13, isBlack: true, keyLabel: 'E', keyChar: 'e', pan: -0.35 },
  { note: 'E4', freq: 329.63, isBlack: false, keyLabel: 'D', keyChar: 'd', pan: -0.3 },
  { note: 'F4', freq: 349.23, isBlack: false, keyLabel: 'F', keyChar: 'f', pan: -0.2 },
  { note: 'F#4', freq: 369.99, isBlack: true, keyLabel: 'T', keyChar: 't', pan: -0.15 },
  { note: 'G4', freq: 392.0, isBlack: false, keyLabel: 'G', keyChar: 'g', pan: -0.1 },
  { note: 'G#4', freq: 415.3, isBlack: true, keyLabel: 'Y', keyChar: 'y', pan: -0.05 },
  { note: 'A4', freq: 440.0, isBlack: false, keyLabel: 'H', keyChar: 'h', pan: 0.0 },
  { note: 'A#4', freq: 466.16, isBlack: true, keyLabel: 'U', keyChar: 'u', pan: 0.05 },
  { note: 'B4', freq: 493.88, isBlack: false, keyLabel: 'J', keyChar: 'j', pan: 0.1 },

  // Octave 5
  { note: 'C5', freq: 523.25, isBlack: false, keyLabel: 'K', keyChar: 'k', pan: 0.2 },
  { note: 'C#5', freq: 554.37, isBlack: true, keyLabel: 'O', keyChar: 'o', pan: 0.25 },
  { note: 'D5', freq: 587.33, isBlack: false, keyLabel: 'L', keyChar: 'l', pan: 0.3 },
  { note: 'D#5', freq: 622.25, isBlack: true, keyLabel: 'P', keyChar: 'p', pan: 0.35 },
  { note: 'E5', freq: 659.25, isBlack: false, keyLabel: ';', keyChar: ';', pan: 0.4 },
  { note: 'F5', freq: 698.46, isBlack: false, keyLabel: "'", keyChar: "'", pan: 0.45 },
  { note: 'F#5', freq: 739.99, isBlack: true, keyLabel: '[', keyChar: '[', pan: 0.48 },
  { note: 'G5', freq: 783.99, isBlack: false, keyLabel: 'Z', keyChar: 'z', pan: 0.5 },
  { note: 'G#5', freq: 830.61, isBlack: true, keyLabel: ']', keyChar: ']', pan: 0.52 },
  { note: 'A5', freq: 880.0, isBlack: false, keyLabel: 'X', keyChar: 'x', pan: 0.55 },
  { note: 'A#5', freq: 932.33, isBlack: true, keyLabel: '\\', keyChar: '\\', pan: 0.58 },
  { note: 'B5', freq: 987.77, isBlack: false, keyLabel: 'C', keyChar: 'c', pan: 0.6 },
];

export interface SongNote {
  note: string;
  duration: number; // ms
  pauseAfter: number; // ms
  lyric?: string;
}

export interface Song {
  id: string;
  title: string;
  movie: string;
  emoji: string;
  lyricsQuote: string;
  notes: SongNote[];
}

export const SERENADE_SONGS: Song[] = [
  {
    id: 'haareya',
    title: 'Haareya',
    movie: 'Meri Pyaari Bindu (Our Song)',
    emoji: '❤️🎶',
    lyricsQuote: 'Dekheya main chaand dekheya, par tere jaisa na koi dekheya... o haareya main dil haareya ❤️',
    // Notes adapted from PianoDaddy (E minor / G major scale)
    notes: [
      // Dekheya main chaand dekheya: E+ E+ B, A G A B A A G G
      { note: 'E5',  duration: 320, pauseAfter: 25,  lyric: 'De-...' },
      { note: 'E5',  duration: 320, pauseAfter: 25,  lyric: '-khe-ya...' },
      { note: 'B4',  duration: 420, pauseAfter: 40,  lyric: 'main...' },
      { note: 'A4',  duration: 300, pauseAfter: 20,  lyric: 'chaand...' },
      { note: 'G4',  duration: 300, pauseAfter: 20,  lyric: 'de-...' },
      { note: 'A4',  duration: 300, pauseAfter: 20,  lyric: '-khe-...' },
      { note: 'B4',  duration: 360, pauseAfter: 25,  lyric: '-ya...' },
      { note: 'A4',  duration: 280, pauseAfter: 20,  lyric: 'chaand...' },
      { note: 'A4',  duration: 280, pauseAfter: 20,  lyric: 'de-...' },
      { note: 'G4',  duration: 340, pauseAfter: 25,  lyric: '-khe-...' },
      { note: 'G4',  duration: 580, pauseAfter: 220, lyric: 'Dekheya main chaand dekheya 🌙' },

      // Nooran waale sitaare dekheya: E+ E+ B, A G A B A A G G
      { note: 'E5',  duration: 320, pauseAfter: 25,  lyric: 'Noo-...' },
      { note: 'E5',  duration: 320, pauseAfter: 25,  lyric: '-ran...' },
      { note: 'B4',  duration: 420, pauseAfter: 40,  lyric: 'waa-le...' },
      { note: 'A4',  duration: 300, pauseAfter: 20,  lyric: 'si-...' },
      { note: 'G4',  duration: 300, pauseAfter: 20,  lyric: '-taa-...' },
      { note: 'A4',  duration: 300, pauseAfter: 20,  lyric: '-re...' },
      { note: 'B4',  duration: 360, pauseAfter: 25,  lyric: 'de-...' },
      { note: 'A4',  duration: 280, pauseAfter: 20,  lyric: '-khe-...' },
      { note: 'A4',  duration: 280, pauseAfter: 20,  lyric: '-ya...' },
      { note: 'G4',  duration: 340, pauseAfter: 25,  lyric: 'de-...' },
      { note: 'G4',  duration: 580, pauseAfter: 220, lyric: 'Nooran waale sitaare dekheya ✨' },

      // Par tere jaisa na koi dekheya main
      { note: 'E5',  duration: 300, pauseAfter: 20,  lyric: 'Par...' },
      { note: 'E5',  duration: 300, pauseAfter: 20,  lyric: 'te-re...' },
      { note: 'B4',  duration: 420, pauseAfter: 35,  lyric: 'jai-sa...' },
      { note: 'A4',  duration: 300, pauseAfter: 20,  lyric: 'na...' },
      { note: 'G4',  duration: 300, pauseAfter: 20,  lyric: 'ko-...' },
      { note: 'A4',  duration: 300, pauseAfter: 20,  lyric: '-i...' },
      { note: 'B4',  duration: 360, pauseAfter: 25,  lyric: 'de-...' },
      { note: 'A4',  duration: 280, pauseAfter: 20,  lyric: '-khe-...' },
      { note: 'G4',  duration: 340, pauseAfter: 25,  lyric: '-ya...' },
      { note: 'G4',  duration: 620, pauseAfter: 280, lyric: 'Par tere jaisa na koi dekheya main ❤️' },

      // O haareya main dil haareya: F# F# G F# D E B A A
      { note: 'F#4', duration: 300, pauseAfter: 25,  lyric: 'O...' },
      { note: 'F#4', duration: 320, pauseAfter: 25,  lyric: 'haa-...' },
      { note: 'G4',  duration: 360, pauseAfter: 25,  lyric: '-re-...' },
      { note: 'F#4', duration: 300, pauseAfter: 20,  lyric: '-ya...' },
      { note: 'D4',  duration: 360, pauseAfter: 30,  lyric: 'main...' },
      { note: 'E4',  duration: 420, pauseAfter: 30,  lyric: 'dil...' },
      { note: 'B4',  duration: 400, pauseAfter: 25,  lyric: 'haa-...' },
      { note: 'A4',  duration: 340, pauseAfter: 25,  lyric: '-re-...' },
      { note: 'A4',  duration: 620, pauseAfter: 220, lyric: 'O haareya main dil haareya 🥹' },

      // O haareya main dil haareya: F# F# G F# D E F# G F# F#
      { note: 'F#4', duration: 300, pauseAfter: 25,  lyric: 'O...' },
      { note: 'F#4', duration: 320, pauseAfter: 25,  lyric: 'haa-...' },
      { note: 'G4',  duration: 360, pauseAfter: 25,  lyric: '-re-...' },
      { note: 'F#4', duration: 300, pauseAfter: 20,  lyric: '-ya...' },
      { note: 'D4',  duration: 340, pauseAfter: 25,  lyric: 'main...' },
      { note: 'E4',  duration: 360, pauseAfter: 25,  lyric: 'dil...' },
      { note: 'F#4', duration: 340, pauseAfter: 25,  lyric: 'haa-...' },
      { note: 'G4',  duration: 360, pauseAfter: 25,  lyric: '-re-...' },
      { note: 'F#4', duration: 320, pauseAfter: 20,  lyric: '-ya...' },
      { note: 'F#4', duration: 640, pauseAfter: 260, lyric: 'O haareya main dil haareya ❤️' },

      // Main haara tujhpe o...: B D B D E D E .. G F# E D
      { note: 'B4',  duration: 320, pauseAfter: 25,  lyric: 'Main...' },
      { note: 'D5',  duration: 320, pauseAfter: 25,  lyric: 'haa-...' },
      { note: 'B4',  duration: 300, pauseAfter: 25,  lyric: '-ra...' },
      { note: 'D5',  duration: 340, pauseAfter: 25,  lyric: 'tujh-...' },
      { note: 'E5',  duration: 380, pauseAfter: 25,  lyric: '-pe...' },
      { note: 'D5',  duration: 300, pauseAfter: 20,  lyric: 'o...' },
      { note: 'E5',  duration: 500, pauseAfter: 120, lyric: 'main haara...' },
      { note: 'G5',  duration: 420, pauseAfter: 30,  lyric: 'tujh-...' },
      { note: 'F#5', duration: 360, pauseAfter: 25,  lyric: '-pe...' },
      { note: 'E5',  duration: 380, pauseAfter: 25,  lyric: 'o...' },
      { note: 'D5',  duration: 900, pauseAfter: 500, lyric: 'Main haara tujhpe, Nush ❤️🎶' },
    ],
  },
  {
    id: 'tum-se-hi',
    title: 'Tum Se Hi',
    movie: 'Jab We Met',
    emoji: '🌸✨',
    lyricsQuote: 'Tum se hi din hota hai, surmaiye shaam aati hai... tumse hi 🌸✨',
    // ~76 BPM, 4/4. Quarter = 789ms. Eighth = 395ms. Each syllable ~250-400ms.
    notes: [
      // Tum  se  hi   din   ho-ta  hai      (upbeat, bright 8th notes)
      // G#   G#  G#   G#    A#  G#  F#   F#
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'Tum...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'se...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'hi...' },
      { note: 'G#4', duration: 320, pauseAfter: 30,  lyric: 'din...' },
      { note: 'A#4', duration: 360, pauseAfter: 35,  lyric: 'ho-...' },
      { note: 'G#4', duration: 300, pauseAfter: 30,  lyric: '-ta...' },
      { note: 'F#4', duration: 420, pauseAfter: 30,  lyric: 'hai...' },
      { note: 'F#4', duration: 600, pauseAfter: 250, lyric: 'Tum se hi din hota hai 🌸' },

      // Sur-mai-ye  shaam   aa-ti  hai
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'Sur-...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: '-mai-...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: '-ye...' },
      { note: 'G#4', duration: 340, pauseAfter: 30,  lyric: 'shaam...' },
      { note: 'A#4', duration: 360, pauseAfter: 35,  lyric: 'aa-...' },
      { note: 'G#4', duration: 300, pauseAfter: 30,  lyric: '-ti...' },
      { note: 'F#4', duration: 420, pauseAfter: 30,  lyric: 'hai...' },
      { note: 'F#4', duration: 600, pauseAfter: 250, lyric: 'Surmaiye shaam aati hai ✨' },

      // Tum-se  hi    tum-se  hi    (soulful, melismatic)
      // G#  F#  F F#  G# F#  F  F#
      { note: 'G#4', duration: 320, pauseAfter: 30,  lyric: 'Tum-...' },
      { note: 'F#4', duration: 290, pauseAfter: 25,  lyric: '-se...' },
      { note: 'F4',  duration: 310, pauseAfter: 25,  lyric: 'hi...' },
      { note: 'F#4', duration: 520, pauseAfter: 120, lyric: 'tumse hi...' },
      { note: 'G#4', duration: 320, pauseAfter: 30,  lyric: 'tum-...' },
      { note: 'F#4', duration: 290, pauseAfter: 25,  lyric: '-se...' },
      { note: 'F4',  duration: 310, pauseAfter: 25,  lyric: 'hi...' },
      { note: 'F#4', duration: 750, pauseAfter: 300, lyric: 'hi 🌸' },

      // Har  gha-ri  saans   aa-ti  hai
      // G#   G# G#   B       A# G#  F#  F#
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'Har...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'gha-...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: '-ri...' },
      { note: 'B4',  duration: 480, pauseAfter: 45,  lyric: 'saans...' },
      { note: 'A#4', duration: 360, pauseAfter: 35,  lyric: 'aa-...' },
      { note: 'G#4', duration: 300, pauseAfter: 30,  lyric: '-ti...' },
      { note: 'F#4', duration: 420, pauseAfter: 30,  lyric: 'hai...' },
      { note: 'F#4', duration: 600, pauseAfter: 250, lyric: 'Har ghari saans aati hai 💫' },

      // Zin-da-gi   keh-laa-ti  hai
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: 'Zin-...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: '-da-...' },
      { note: 'G#4', duration: 250, pauseAfter: 25,  lyric: '-gi...' },
      { note: 'G#4', duration: 340, pauseAfter: 30,  lyric: 'keh-...' },
      { note: 'A#4', duration: 360, pauseAfter: 35,  lyric: '-laa-...' },
      { note: 'G#4', duration: 300, pauseAfter: 30,  lyric: '-ti...' },
      { note: 'F#4', duration: 420, pauseAfter: 30,  lyric: 'hai...' },
      { note: 'F#4', duration: 600, pauseAfter: 250, lyric: 'Zindagi kehlati hai ✨' },

      // Tum-se  hi    tum-se  hi    (finale, held longer)
      { note: 'G#4', duration: 320, pauseAfter: 30,  lyric: 'Tum-...' },
      { note: 'F#4', duration: 290, pauseAfter: 25,  lyric: '-se...' },
      { note: 'F4',  duration: 310, pauseAfter: 25,  lyric: 'hi...' },
      { note: 'F#4', duration: 520, pauseAfter: 120, lyric: 'tumse hi...' },
      { note: 'G#4', duration: 320, pauseAfter: 30,  lyric: 'tum-...' },
      { note: 'F#4', duration: 290, pauseAfter: 25,  lyric: '-se...' },
      { note: 'F4',  duration: 310, pauseAfter: 25,  lyric: 'hi...' },
      { note: 'F#4', duration: 1000, pauseAfter: 500, lyric: 'hi ✨❤️' },
    ],
  },
  {
    id: 'kesariya',
    title: 'Kesariya',
    movie: 'Brahmastra',
    emoji: '🌅🧡',
    lyricsQuote: 'Kesariya tera ishq hai piya, rang jaaun jo main haath lagaun 🧡',
    // ~94 BPM, 4/4. Quarter = 638ms. Eighth = 319ms. 16th = 160ms. Has syncopation.
    notes: [
      // Ke-sa-ri-ya   te-ra        (light, flowing 8ths with a held "te-ra")
      // C5 E5 D5 E5   C5  B4
      { note: 'C5', duration: 200, pauseAfter: 20,  lyric: 'Ke-...' },
      { note: 'E5', duration: 200, pauseAfter: 20,  lyric: '-sa-...' },
      { note: 'D5', duration: 200, pauseAfter: 20,  lyric: '-ri-...' },
      { note: 'E5', duration: 240, pauseAfter: 20,  lyric: '-ya...' },
      { note: 'C5', duration: 260, pauseAfter: 25,  lyric: 'te-...' },
      { note: 'B4', duration: 560, pauseAfter: 280, lyric: '-ra...' },

      // ishq  hai  pi-ya        (climb up, dramatic)
      // G5    G5   G5  A5  F5 E5 D5
      { note: 'G5', duration: 220, pauseAfter: 25,  lyric: 'ishq...' },
      { note: 'G5', duration: 220, pauseAfter: 25,  lyric: 'ishq hai...' },
      { note: 'G5', duration: 220, pauseAfter: 25,  lyric: 'hai...' },
      { note: 'A5', duration: 280, pauseAfter: 25,  lyric: 'hai piya...' },
      { note: 'F5', duration: 220, pauseAfter: 20,  lyric: 'pi-...' },
      { note: 'E5', duration: 220, pauseAfter: 20,  lyric: '-ya...' },
      { note: 'D5', duration: 700, pauseAfter: 400, lyric: '-ya 🧡' },

      // Rang  jaa-un  jo   main   (steady 8ths)
      // D5    D5  B4  B4   D5 D5  D5
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'Rang...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'jaa-...' },
      { note: 'B4', duration: 240, pauseAfter: 20,  lyric: '-un...' },
      { note: 'B4', duration: 240, pauseAfter: 20,  lyric: 'jo...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'main...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'jo main...' },
      { note: 'D5', duration: 280, pauseAfter: 160, lyric: 'rang jaaun jo main...' },

      // haath  la-gaa-un       (ascending climb, held end)
      // B4     D5  E5  F5  E5 D5 C5
      { note: 'B4', duration: 240, pauseAfter: 20,  lyric: 'haath...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'la-...' },
      { note: 'E5', duration: 280, pauseAfter: 20,  lyric: '-gaa-...' },
      { note: 'F5', duration: 300, pauseAfter: 20,  lyric: '-un...' },
      { note: 'E5', duration: 240, pauseAfter: 20,  lyric: 'haath lagaun...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'haath lagaun...' },
      { note: 'C5', duration: 800, pauseAfter: 420, lyric: 'Rang jaaun main haath lagaun 🧡' },

      // Din  bee-te  saa-ra  (second verse, same rhythm)
      // C5   E5  D5  E5  C5  B4
      { note: 'C5', duration: 200, pauseAfter: 20,  lyric: 'Din...' },
      { note: 'E5', duration: 200, pauseAfter: 20,  lyric: 'bee-...' },
      { note: 'D5', duration: 200, pauseAfter: 20,  lyric: '-te...' },
      { note: 'E5', duration: 240, pauseAfter: 20,  lyric: 'saa-...' },
      { note: 'C5', duration: 260, pauseAfter: 25,  lyric: '-ra...' },
      { note: 'B4', duration: 560, pauseAfter: 280, lyric: 'Din beete saara...' },

      // te-ri  fikr  mein
      // G5     G5    G5  A5  F5 E5 D5
      { note: 'G5', duration: 220, pauseAfter: 25,  lyric: 'te-...' },
      { note: 'G5', duration: 220, pauseAfter: 25,  lyric: '-ri...' },
      { note: 'G5', duration: 220, pauseAfter: 25,  lyric: 'fikr...' },
      { note: 'A5', duration: 280, pauseAfter: 25,  lyric: 'mein...' },
      { note: 'F5', duration: 220, pauseAfter: 20,  lyric: 'teri fikr mein...' },
      { note: 'E5', duration: 220, pauseAfter: 20,  lyric: 'teri fikr mein...' },
      { note: 'D5', duration: 700, pauseAfter: 400, lyric: '🧡' },

      // Rain  saa-ri  (steady)
      // D5    D5  B4  B4   D5 D5  D5
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'Rain...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'saa-...' },
      { note: 'B4', duration: 240, pauseAfter: 20,  lyric: '-ri...' },
      { note: 'B4', duration: 240, pauseAfter: 20,  lyric: 'rain saari...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'te-...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: '-ri...' },
      { note: 'D5', duration: 280, pauseAfter: 160, lyric: 'rain saari teri...' },

      // khair  ma-naa-u   (finale climb)
      // B4     D5 E5  F5  E5 D5 C5
      { note: 'B4', duration: 240, pauseAfter: 20,  lyric: 'khair...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'ma-...' },
      { note: 'E5', duration: 280, pauseAfter: 20,  lyric: '-naa-...' },
      { note: 'F5', duration: 300, pauseAfter: 20,  lyric: '-u...' },
      { note: 'E5', duration: 240, pauseAfter: 20,  lyric: 'khair manaau...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'khair manaau...' },
      { note: 'C5', duration: 1000, pauseAfter: 500, lyric: 'Rain saari teri khair manaau ✨🧡' },
    ],
  },
  {
    id: 'perfect',
    title: 'Perfect',
    movie: 'Ed Sheeran (Key of G Major)',
    emoji: '💫💕',
    lyricsQuote: "Baby, I'm dancing in the dark, with you between my arms... darling, you look perfect tonight 💕",
    // ~60 BPM, 12/8 feel (compound triple). Dotted quarter = 750ms. Eighth = 250ms.
    // Verse: gentle, spacious. Chorus: builds energy with shorter inter-note gaps.
    notes: [
      // ── VERSE ──
      // I    found  a   love   for    me       (pickup → held "me")
      // D4   E4     G4  G4     B4  A4  G4
      { note: 'D4', duration: 220, pauseAfter: 20,  lyric: 'I...' },
      { note: 'E4', duration: 260, pauseAfter: 25,  lyric: 'found...' },
      { note: 'G4', duration: 280, pauseAfter: 25,  lyric: 'a...' },
      { note: 'G4', duration: 380, pauseAfter: 30,  lyric: 'love...' },
      { note: 'B4', duration: 360, pauseAfter: 30,  lyric: 'for...' },
      { note: 'A4', duration: 280, pauseAfter: 25,  lyric: 'for me...' },
      { note: 'G4', duration: 800, pauseAfter: 480, lyric: 'I found a love for me 💕' },

      // Dar-ling  just  dive   right  in
      // A4  B4    B4    B4     A4     G4
      { note: 'A4', duration: 260, pauseAfter: 20,  lyric: 'Dar-...' },
      { note: 'B4', duration: 280, pauseAfter: 25,  lyric: '-ling,...' },
      { note: 'B4', duration: 260, pauseAfter: 20,  lyric: 'just...' },
      { note: 'B4', duration: 300, pauseAfter: 25,  lyric: 'dive...' },
      { note: 'A4', duration: 280, pauseAfter: 25,  lyric: 'right...' },
      { note: 'G4', duration: 750, pauseAfter: 420, lyric: 'Darling, just dive right in ✨' },

      // And  fol-low  my    lead    (gentle)
      // D4   G4  G4   A4    B4  A4  G4
      { note: 'D4', duration: 220, pauseAfter: 20,  lyric: 'And...' },
      { note: 'G4', duration: 260, pauseAfter: 25,  lyric: 'fol-...' },
      { note: 'G4', duration: 260, pauseAfter: 20,  lyric: '-low...' },
      { note: 'A4', duration: 300, pauseAfter: 25,  lyric: 'my...' },
      { note: 'B4', duration: 360, pauseAfter: 30,  lyric: 'lead...' },
      { note: 'A4', duration: 300, pauseAfter: 25,  lyric: 'and follow...' },
      { note: 'G4', duration: 900, pauseAfter: 550, lyric: 'And follow my lead 🥹' },

      // ── CHORUS ── (more energy, shorter gaps)
      // Ba-by  I'm   dan-cing  in the  dark
      // D5  B4  A4    B4   A4  G4  G4   G4
      { note: 'D5', duration: 380, pauseAfter: 35,  lyric: 'Ba-...' },
      { note: 'B4', duration: 340, pauseAfter: 30,  lyric: '-by,...' },
      { note: 'A4', duration: 280, pauseAfter: 25,  lyric: "I'm..." },
      { note: 'B4', duration: 300, pauseAfter: 25,  lyric: 'dan-...' },
      { note: 'A4', duration: 280, pauseAfter: 25,  lyric: '-cing...' },
      { note: 'G4', duration: 300, pauseAfter: 25,  lyric: 'in the...' },
      { note: 'G4', duration: 800, pauseAfter: 450, lyric: 'dark 💕' },

      // With  you   be-tween  my   arms
      // D5    C5    B4   A4   G4
      { note: 'D5', duration: 360, pauseAfter: 30,  lyric: 'With...' },
      { note: 'C5', duration: 320, pauseAfter: 25,  lyric: 'you...' },
      { note: 'B4', duration: 320, pauseAfter: 25,  lyric: 'be-...' },
      { note: 'A4', duration: 340, pauseAfter: 30,  lyric: '-tween...' },
      { note: 'G4', duration: 900, pauseAfter: 500, lyric: 'my arms 🫂' },

      // Bare-foot  on the  grass  (high octave climax!)
      // G5   F#5   E5       F#5  B4
      { note: 'G5',  duration: 360, pauseAfter: 30,  lyric: 'Bare-...' },
      { note: 'F#5', duration: 320, pauseAfter: 25,  lyric: '-foot...' },
      { note: 'E5',  duration: 320, pauseAfter: 25,  lyric: 'on the...' },
      { note: 'F#5', duration: 360, pauseAfter: 30,  lyric: 'grass...' },
      { note: 'B4',  duration: 800, pauseAfter: 440, lyric: 'Barefoot on the grass...' },

      // Lis-ten-ing  to our  fa-vor-ite  song
      // D5  D5   D5  D5      E5   B4  A4  G4
      { note: 'D5', duration: 220, pauseAfter: 20,  lyric: 'Lis-...' },
      { note: 'D5', duration: 220, pauseAfter: 20,  lyric: '-ten-...' },
      { note: 'D5', duration: 220, pauseAfter: 20,  lyric: '-ing...' },
      { note: 'D5', duration: 240, pauseAfter: 20,  lyric: 'to our...' },
      { note: 'E5', duration: 380, pauseAfter: 30,  lyric: 'fa-...' },
      { note: 'B4', duration: 320, pauseAfter: 25,  lyric: '-vor-ite...' },
      { note: 'A4', duration: 360, pauseAfter: 30,  lyric: 'song...' },
      { note: 'G4', duration: 900, pauseAfter: 500, lyric: '🎶❤️' },

      // When you  said  you  looked  a  mess
      // B4   D5   G5    F#5  E5     F#5 B4
      { note: 'B4',  duration: 260, pauseAfter: 25,  lyric: 'When you...' },
      { note: 'D5',  duration: 300, pauseAfter: 25,  lyric: 'said you...' },
      { note: 'G5',  duration: 380, pauseAfter: 30,  lyric: 'looked...' },
      { note: 'F#5', duration: 280, pauseAfter: 25,  lyric: 'a...' },
      { note: 'E5',  duration: 300, pauseAfter: 25,  lyric: 'mess,...' },
      { note: 'F#5', duration: 340, pauseAfter: 30,  lyric: 'you looked a mess...' },
      { note: 'B4',  duration: 750, pauseAfter: 420, lyric: 'When you said you looked a mess...' },

      // I  whis-pered  un-der-neath  my  breath
      // G4  A4   B4     D5     C5    B4  A4  G4
      { note: 'G4', duration: 220, pauseAfter: 20,  lyric: 'I...' },
      { note: 'A4', duration: 240, pauseAfter: 20,  lyric: 'whis-...' },
      { note: 'B4', duration: 260, pauseAfter: 20,  lyric: '-pered...' },
      { note: 'D5', duration: 320, pauseAfter: 25,  lyric: 'un-der-...' },
      { note: 'C5', duration: 280, pauseAfter: 20,  lyric: '-neath...' },
      { note: 'B4', duration: 300, pauseAfter: 25,  lyric: 'my...' },
      { note: 'A4', duration: 320, pauseAfter: 25,  lyric: 'breath...' },
      { note: 'G4', duration: 750, pauseAfter: 420, lyric: 'I whispered underneath my breath...' },

      // Dar-ling  you look  per-fect  to-ni-ght  (the final LINE)
      // G4   A4   B4        A4   A4   G4  F#4  G4
      { note: 'G4',  duration: 300, pauseAfter: 25,  lyric: 'Dar-...' },
      { note: 'A4',  duration: 320, pauseAfter: 25,  lyric: '-ling,...' },
      { note: 'B4',  duration: 480, pauseAfter: 35,  lyric: 'you look...' },
      { note: 'A4',  duration: 360, pauseAfter: 30,  lyric: 'per-...' },
      { note: 'A4',  duration: 340, pauseAfter: 25,  lyric: '-fect...' },
      { note: 'G4',  duration: 360, pauseAfter: 30,  lyric: 'to-...' },
      { note: 'F#4', duration: 380, pauseAfter: 30,  lyric: '-ni-...' },
      { note: 'G4',  duration: 1200, pauseAfter: 700, lyric: '-ght 💍✨❤️' },
    ],
  },
];


