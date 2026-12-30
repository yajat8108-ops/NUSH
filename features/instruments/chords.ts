export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

const FLAT_TO_SHARP: Record<string, string> = {
  Db: 'C#',
  Eb: 'D#',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
};

/**
 * Transpose a pitch class (e.g. "C", "F#", "Bb") by `semitones`.
 */
export function transposeNote(note: string, semitones: number): string {
  const normalized = FLAT_TO_SHARP[note] ?? note;
  const idx = NOTE_NAMES.indexOf(normalized as (typeof NOTE_NAMES)[number]);
  if (idx === -1) return note;
  const next = ((idx + semitones) % 12 + 12) % 12;
  return NOTE_NAMES[next];
}

/**
 * Transpose a chord symbol (e.g. "Am7", "F#m", "Bb/D") by `semitones`.
 */
export function transposeChord(chord: string, semitones: number): string {
  if (!chord || semitones === 0) return chord;
  if (chord.includes('/')) {
    const [root, bass] = chord.split('/');
    return `${transposeChord(root, semitones)}/${transposeChord(bass, semitones)}`;
  }
  const match = chord.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chord;
  const [, root, suffix] = match;
  return `${transposeNote(root, semitones)}${suffix}`;
}
