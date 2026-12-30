// Procedural Web Audio: chimes in G-major pentatonic, noise-based SFX and a soft generative score.
const SCALE = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99];
const CHORDS = [[196, 246.94, 293.66], [164.81, 196, 246.94], [130.81, 196, 261.63], [146.83, 220, 293.66]];

export class StoryAudio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private wet!: GainNode;
  private noiseBuf!: AudioBuffer;
  private timer: number | null = null;
  private step = 0;
  private idx = 0;
  muted = false;
  mood = 4;

  private ensure() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(ctx.destination);
      const len = ctx.sampleRate * 2;
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;
      this.wet = ctx.createGain();
      this.wet.gain.value = 0.35;
      this.wet.connect(conv);
      conv.connect(this.master);
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const n = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0, slideTo?: number, attack = 0.012) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    g.connect(this.wet);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, freq: number, gain: number, delay = 0, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); g.connect(this.wet);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  startMusic() {
    if (!this.ensure() || this.timer !== null) return;
    this.timer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const chord = CHORDS[Math.floor(this.step / 8) % CHORDS.length];
      if (this.step % 8 === 0) chord.forEach((f) => this.tone(f, 4.2, 'sine', 0.018, 0, undefined, 1.2));
      const busy = this.mood === 1 || this.mood === 3;
      if (busy && this.step % 2 === 0) this.tone(chord[0] / 2, 0.3, 'triangle', 0.035);
      if (Math.random() < (busy ? 0.6 : 0.4)) this.tone(SCALE[Math.floor(Math.random() * SCALE.length)], 0.9, 'triangle', 0.016);
      this.step++;
    }, 460);
  }

  collect(combo = 0) {
    const f = SCALE[(this.idx++ + combo) % SCALE.length] * (combo > 6 ? 2 : 1);
    this.tone(f, 0.3, 'triangle', 0.09);
    this.tone(f * 2, 0.18, 'sine', 0.03, 0.02);
  }
  tick() { this.tone(SCALE[this.idx++ % SCALE.length] / 2, 0.09, 'sine', 0.05); }
  sparkle() { [587.33, 783.99, 987.77].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.06, i * 0.07)); }
  clear() { [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => this.tone(f, 0.8, 'triangle', 0.07, i * 0.09)); }
  hit() { this.tone(185, 0.35, 'sawtooth', 0.07, 0, 70); this.noise(0.25, 300, 0.25); }
  dash() { this.noise(0.28, 500, 0.18, 0, 2400); }
  step_() { this.noise(0.05, 900 + Math.random() * 500, 0.05); }
  heartbeat() { this.tone(70, 0.16, 'sine', 0.2); this.tone(62, 0.18, 'sine', 0.16, 0.17); }
  alert() { this.tone(660, 0.12, 'square', 0.035); this.tone(880, 0.16, 'square', 0.035, 0.11); }
  thud() { this.noise(0.22, 180, 0.5); this.tone(90, 0.2, 'sine', 0.15); }
  paper() { this.noise(0.18, 3000, 0.1, 0, 1500); }
  firework() {
    this.tone(400, 0.5, 'sine', 0.03, 0, 1400);
    this.noise(0.7, 900, 0.3, 0.5, 200);
    for (let i = 0; i < 9; i++) this.noise(0.05, 4000, 0.09, 0.65 + Math.random() * 0.6);
  }

  dispose() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
