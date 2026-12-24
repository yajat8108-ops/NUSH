'use client';

// Built-in Web Audio API Romantic Soundtrack Engine
// Generates a distinct warm romantic chord progression & melody for each chapter
// Zero external MP3 failures, instant playback on both Web and Android WebView.

export interface ChapterTrack {
  id: string;
  title: string;
  mood: string;
  bpm: number;
  wave: OscillatorType;
  padWave: OscillatorType;
  chords: number[][]; // Frequencies in Hz for each bar
  melody: number[];   // Optional delicate top-line notes
  gain: number;
}

export const CHAPTER_TRACKS: Record<string, ChapterTrack> = {
  intro: {
    id: 'intro',
    title: 'Candlelight Prelude',
    mood: 'Soft Piano & Warm Pad',
    bpm: 64,
    wave: 'triangle',
    padWave: 'sine',
    chords: [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [196.00, 246.94, 293.66, 392.00], // G
    ],
    melody: [523.25, 659.25, 587.33, 493.88],
    gain: 0.08,
  },
  '01': {
    id: '01',
    title: 'First Guitar Serenade',
    mood: 'Warm Acoustic Arpeggio',
    bpm: 76,
    wave: 'triangle',
    padWave: 'sine',
    chords: [
      [196.00, 246.94, 293.66, 392.00], // G
      [164.81, 196.00, 246.94, 329.63], // Em
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [293.66, 369.99, 440.00, 587.33], // D
    ],
    melody: [587.33, 659.25, 783.99, 659.25],
    gain: 0.09,
  },
  '02': {
    id: '02',
    title: '4:23 AM Lullaby',
    mood: 'Midnight Lo-Fi Keys',
    bpm: 58,
    wave: 'sine',
    padWave: 'sine',
    chords: [
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [164.81, 246.94, 329.63, 392.00], // Em7
    ],
    melody: [440.00, 523.25, 493.88, 392.00],
    gain: 0.08,
  },
  '03': {
    id: '03',
    title: 'Safe In Your Arms',
    mood: 'Gentle Strings Pad',
    bpm: 60,
    wave: 'sine',
    padWave: 'triangle',
    chords: [
      [293.66, 349.23, 440.00, 523.25], // Dm7
      [233.08, 293.66, 349.23, 440.00], // Bbmaj7
      [261.63, 329.63, 392.00, 523.25], // C
      [174.61, 220.00, 261.63, 349.23], // F
    ],
    melody: [523.25, 587.33, 523.25, 440.00],
    gain: 0.075,
  },
  '04': {
    id: '04',
    title: 'Indore Victory Waltz',
    mood: 'Golden Synth & Chimes',
    bpm: 84,
    wave: 'triangle',
    padWave: 'sine',
    chords: [
      [293.66, 369.99, 440.00, 554.37], // Dmaj7
      [246.94, 293.66, 369.99, 440.00], // Bm7
      [196.00, 246.94, 293.66, 369.99], // Gmaj7
      [220.00, 277.18, 329.63, 440.00], // A
    ],
    melody: [587.33, 739.99, 880.00, 739.99],
    gain: 0.085,
  },
  '05': {
    id: '05',
    title: 'Diya Glow Nocturne',
    mood: 'Warm Music Box',
    bpm: 66,
    wave: 'sine',
    padWave: 'sine',
    chords: [
      [246.94, 311.13, 369.99, 440.00], // B7/warm
      [164.81, 207.65, 246.94, 329.63], // E
      [220.00, 277.18, 329.63, 415.30], // Amaj7
      [246.94, 311.13, 369.99, 493.88], // B
    ],
    melody: [659.25, 622.25, 554.37, 493.88],
    gain: 0.08,
  },
  '06': {
    id: '06',
    title: 'Golden Hour Folk',
    mood: 'Sunset Harp & Strings',
    bpm: 74,
    wave: 'triangle',
    padWave: 'sine',
    chords: [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [293.66, 349.23, 440.00, 523.25], // Dm7
      [233.08, 293.66, 349.23, 440.00], // Bbmaj7
    ],
    melody: [659.25, 523.25, 587.33, 440.00],
    gain: 0.085,
  },
  '07': {
    id: '07',
    title: 'Fairy Lights Dance',
    mood: 'Dreamy Celesta',
    bpm: 78,
    wave: 'sine',
    padWave: 'triangle',
    chords: [
      [261.63, 311.13, 392.00, 466.16], // Cm7
      [207.65, 261.63, 311.13, 392.00], // Abmaj7
      [311.13, 392.00, 466.16, 587.33], // Ebmaj7
      [233.08, 293.66, 349.23, 466.16], // Bb
    ],
    melody: [622.25, 783.99, 698.46, 587.33],
    gain: 0.08,
  },
  '08': {
    id: '08',
    title: 'Doomsday & Forever',
    mood: 'Cinematic Multiverse Pad',
    bpm: 62,
    wave: 'triangle',
    padWave: 'sine',
    chords: [
      [164.81, 196.00, 246.94, 329.63], // Em
      [130.81, 196.00, 246.94, 329.63], // Cmaj7
      [196.00, 246.94, 293.66, 392.00], // G
      [146.83, 220.00, 293.66, 369.99], // D
    ],
    melody: [659.25, 587.33, 493.88, 739.99],
    gain: 0.09,
  },
};

class StorySoundtrackEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private chordIndex = 0;
  private currentTrackId: string | null = null;
  private isMuted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 1, this.ctx.currentTime + 0.18);
    }
  }

  public playTrack(trackId: string) {
    const track = CHAPTER_TRACKS[trackId] || CHAPTER_TRACKS.intro;
    if (this.currentTrackId === track.id && this.timer !== null) {
      this.ensureContext();
      return;
    }

    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.currentTrackId = track.id;
    this.chordIndex = 0;

    const barMs = (60 / track.bpm) * 4 * 1000;

    const playBar = () => {
      if (!this.ctx || !this.masterGain || this.currentTrackId !== track.id) return;
      const now = this.ctx.currentTime;
      const barSec = barMs / 1000;
      const chord = track.chords[this.chordIndex % track.chords.length];
      const note = track.melody[this.chordIndex % track.melody.length];

      // Warm sustained chord pad
      chord.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();

        osc.type = idx === 0 ? track.padWave : track.wave;
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);

        const peak = track.gain / (idx === 0 ? 1.8 : 2.8);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + barSec + 0.35);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(now + idx * 0.09);
        osc.stop(now + barSec + 0.45);
      });

      // Delicate bell/piano top melody line
      if (note) {
        const mOsc = this.ctx.createOscillator();
        const mGain = this.ctx.createGain();
        mOsc.type = 'sine';
        mOsc.frequency.setValueAtTime(note, now + 0.3);
        mGain.gain.setValueAtTime(0.0001, now + 0.3);
        mGain.gain.linearRampToValueAtTime(track.gain * 0.55, now + 0.4);
        mGain.gain.exponentialRampToValueAtTime(0.0001, now + barSec * 0.85);
        mOsc.connect(mGain);
        mGain.connect(this.masterGain);
        mOsc.start(now + 0.3);
        mOsc.stop(now + barSec * 0.9);
      }

      this.chordIndex += 1;
    };

    playBar();
    this.timer = window.setInterval(playBar, barMs);
  }

  public stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.currentTrackId = null;
  }
}

export const storySoundtrack = new StorySoundtrackEngine();
