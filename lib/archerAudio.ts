'use client';

// Procedural Web Audio SFX engine for Stickman Archer.
// Zero external audio assets — crisp synthesized bow twangs, crunches, clangs & elemental hits.

export type ArcherSpellSfx = 'none' | 'ember' | 'frost' | 'storm' | 'chainsaw' | 'hook' | 'vortex' | 'rail' | 'cluster';

class ArcherAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  public muted = false;
  public musicEnabled = false;

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuf) {
        const len = Math.floor(this.ctx.sampleRate * 0.35);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuf = buf;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.12,
    delay = 0
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, q = 1.2, gainPeak = 0.08, type: BiquadFilterType = 'bandpass', delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuf) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  click() {
    this.tone(520, 680, 0.055, 'sine', 0.06);
  }

  error() {
    this.tone(210, 145, 0.14, 'sawtooth', 0.07);
  }

  jump() {
    this.tone(180, 390, 0.11, 'sine', 0.08);
    this.noise(0.08, 700, 0.8, 0.035, 'highpass');
  }

  bowRelease(power: number, spell: ArcherSpellSfx = 'none') {
    const p = Math.max(0.2, Math.min(1, power));
    // String twang
    this.tone(150 + p * 85, 78 + p * 22, 0.14, 'triangle', 0.11 + p * 0.05);
    // Air whoosh
    this.noise(0.12 + p * 0.06, 950 + p * 900, 1.4, 0.055 + p * 0.03, 'bandpass');
    // Elemental accent
    if (spell === 'ember') this.noise(0.18, 420, 0.9, 0.06, 'lowpass');
    else if (spell === 'frost') this.tone(920, 1480, 0.14, 'sine', 0.06);
    else if (spell === 'storm') this.tone(760, 260, 0.11, 'sawtooth', 0.06);
    else if (spell === 'chainsaw') this.tone(135, 95, 0.18, 'sawtooth', 0.075);
    else if (spell === 'hook') this.tone(420, 220, 0.12, 'square', 0.05);
    else if (spell === 'vortex') this.tone(240, 620, 0.22, 'sine', 0.075);
    else if (spell === 'rail') {
      this.tone(1400, 320, 0.14, 'sawtooth', 0.08);
      this.noise(0.1, 2400, 1.8, 0.06, 'bandpass');
    } else if (spell === 'cluster') this.tone(480, 740, 0.11, 'triangle', 0.07);
  }

  arrowHit(isHead: boolean, spell: ArcherSpellSfx = 'none') {
    if (isHead) {
      this.tone(260, 88, 0.14, 'triangle', 0.16);
      this.tone(1180, 520, 0.09, 'sine', 0.09);
      this.noise(0.09, 1800, 1.1, 0.1, 'bandpass');
    } else {
      this.tone(175, 72, 0.09, 'triangle', 0.11);
      this.noise(0.05, 1100, 1.0, 0.05, 'lowpass');
    }
    if (spell === 'ember') this.noise(0.22, 650, 0.8, 0.065, 'bandpass', 0.02);
    else if (spell === 'frost') {
      this.tone(1420, 980, 0.15, 'sine', 0.07, 0.01);
      this.tone(1980, 1520, 0.12, 'triangle', 0.045, 0.03);
    } else if (spell === 'storm') {
      this.noise(0.18, 2600, 1.8, 0.09, 'bandpass');
      this.tone(880, 180, 0.14, 'sawtooth', 0.065);
    } else if (spell === 'chainsaw') {
      this.tone(150, 110, 0.15, 'sawtooth', 0.085);
      this.noise(0.12, 1300, 1.5, 0.06, 'bandpass');
    } else if (spell === 'hook') {
      this.tone(540, 290, 0.12, 'square', 0.06);
      this.tone(840, 620, 0.09, 'triangle', 0.06, 0.03);
    }
  }

  shieldBlock() {
    this.tone(620, 410, 0.09, 'square', 0.065);
    this.tone(1240, 880, 0.08, 'triangle', 0.05);
  }

  shieldBreak() {
    this.noise(0.24, 1500, 0.7, 0.12, 'bandpass');
    this.tone(420, 92, 0.24, 'sawtooth', 0.11);
    this.tone(1460, 440, 0.18, 'triangle', 0.08, 0.02);
  }

  pickup(kind: 'apple' | 'maggi' | 'bomb' | 'shield' | 'berserk' | 'triple') {
    if (kind === 'bomb') {
      this.noise(0.32, 240, 0.5, 0.16, 'lowpass');
      this.tone(130, 34, 0.34, 'sawtooth', 0.16);
      return;
    }
    if (kind === 'shield') {
      this.tone(440, 880, 0.14, 'sine', 0.09);
      this.tone(660, 1320, 0.16, 'triangle', 0.07, 0.05);
      return;
    }
    if (kind === 'berserk' || kind === 'triple') {
      this.tone(523, 784, 0.08, 'sawtooth', 0.07);
      this.tone(784, 1175, 0.14, 'triangle', 0.09, 0.06);
      return;
    }
    this.tone(587, 784, 0.09, 'sine', 0.09);
    this.tone(880, 1175, 0.14, 'sine', 0.08, 0.06);
    if (kind === 'maggi') this.tone(1175, 1568, 0.18, 'triangle', 0.08, 0.12);
  }

  upgrade() {
    this.tone(523, 659, 0.08, 'triangle', 0.09);
    this.tone(659, 784, 0.09, 'triangle', 0.09, 0.06);
    this.tone(1046, 1318, 0.14, 'sine', 0.08, 0.12);
  }

  waveClear() {
    this.tone(440, 554, 0.1, 'triangle', 0.08);
    this.tone(554, 659, 0.12, 'triangle', 0.08, 0.08);
    this.tone(659, 880, 0.22, 'sine', 0.09, 0.16);
  }

  victory() {
    this.tone(523, 523, 0.12, 'triangle', 0.09);
    this.tone(659, 659, 0.12, 'triangle', 0.09, 0.1);
    this.tone(784, 784, 0.12, 'triangle', 0.09, 0.2);
    this.tone(1046, 1046, 0.32, 'sine', 0.11, 0.3);
  }

  defeat() {
    this.tone(330, 262, 0.16, 'triangle', 0.09);
    this.tone(247, 196, 0.22, 'sawtooth', 0.07, 0.14);
    this.tone(165, 110, 0.34, 'triangle', 0.09, 0.3);
  }

  deflect() {
    this.tone(980, 1480, 0.09, 'sine', 0.08);
    this.tone(1480, 1960, 0.08, 'triangle', 0.05, 0.04);
  }

  dash() {
    this.noise(0.11, 1200, 0.7, 0.06, 'highpass');
    this.tone(320, 160, 0.1, 'sine', 0.06);
  }

  achievement() {
    this.tone(523, 659, 0.1, 'triangle', 0.08);
    this.tone(784, 1046, 0.14, 'sine', 0.09, 0.08);
    this.tone(1046, 1318, 0.22, 'sine', 0.08, 0.16);
  }

  toggleMusic(enable?: boolean): boolean {
    this.musicEnabled = typeof enable === 'boolean' ? enable : !this.musicEnabled;
    if (this.musicEnabled) {
      if (!this.musicTimer) {
        const notes = [261.6, 329.6, 392.0, 493.9, 220.0, 261.6, 329.6, 392.0, 174.6, 220.0, 261.6, 349.2, 196.0, 246.9, 293.7, 392.0];
        this.musicTimer = setInterval(() => {
          if (this.muted || !this.musicEnabled) return;
          const freq = notes[this.musicStep % notes.length];
          this.tone(freq, freq * 1.002, 0.42, 'sine', 0.022);
          if (this.musicStep % 4 === 0) {
            this.tone(freq * 0.5, freq * 0.5, 0.85, 'triangle', 0.018);
          }
          this.musicStep += 1;
        }, 420);
      }
    } else if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    return this.musicEnabled;
  }
}

export const ArcherAudio = new ArcherAudioEngine();
