/* ---------- Phase 1: Procedural Web Audio Soundscape + Haareya Music Box ---------- */
let ac = null, masterGain = null, musicGain = null, sfxGain = null, noiseBuf = null;
let muted = false;
let musicVol = 0.7;
let sfxVol = 0.85;
let duckFactor = 1.0;
let sceneName = 'village';
let ambienceTimer = null;
let musicTimer = null;
let humOsc = null, humGain = null;
let breezeSrc = null, breezeGain = null;
let haareyaIdx = 0;

try {
  muted = localStorage.getItem('vale-muted') === '1';
  const sv = JSON.parse(localStorage.getItem('vale-save') || '{}');
  if (sv.settings) {
    if (typeof sv.settings.musicVol === 'number') musicVol = sv.settings.musicVol;
    if (typeof sv.settings.sfxVol === 'number') sfxVol = sv.settings.sfxVol;
  }
} catch (e) {}

const NOTE_FREQ = {
  D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, 'F#5': 739.99, G5: 783.99,
};

// Verified Haareya melody (123 BPM, G Major / Em) from features/instruments/data/ukuleleSongs.ts
const HAAREYA_MELODY = [
  ['E5',244],['E5',244],['B4',300],['A4',244],['G4',244],['A4',244],['B4',340],['A4',244],['A4',244],['G4',244],['G4',680],
  ['E5',244],['E5',244],['B4',300],['A4',244],['G4',244],['A4',244],['B4',340],['A4',244],['A4',244],['G4',244],['G4',680],
  ['E5',244],['E5',244],['B4',300],['A4',244],['G4',244],['A4',244],['B4',340],['A4',244],['G4',244],['G4',680],
  ['F#4',244],['F#4',244],['G4',244],['F#4',420],['D4',244],['E4',360],['B4',244],['A4',244],['A4',680],
  ['F#4',244],['F#4',244],['G4',244],['F#4',420],['D4',244],['E4',360],['F#4',244],['G4',244],['F#4',244],['F#4',680],
  ['B4',244],['D5',244],['B4',244],['D5',244],['E5',244],['D5',244],['E5',540],['G5',340],['F#5',244],['E5',244],['D5',960],
];

const jitter = (f, pct = 0.05) => f * (1 + (Math.random() * 2 - 1) * pct);

function syncGains(fadeSec = 0.12) {
  if (!ac || !musicGain || !sfxGain) return;
  const now = ac.currentTime;
  const mTarget = muted ? 0 : musicVol * duckFactor;
  const sTarget = muted ? 0 : sfxVol;
  musicGain.gain.cancelScheduledValues(now);
  sfxGain.gain.cancelScheduledValues(now);
  musicGain.gain.setTargetAtTime(mTarget, now, fadeSec);
  sfxGain.gain.setTargetAtTime(sTarget, now, fadeSec);
}

function ensureAudio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    masterGain = ac.createGain();
    masterGain.gain.value = 0.9;
    musicGain = ac.createGain();
    sfxGain = ac.createGain();
    musicGain.connect(comp);
    sfxGain.connect(comp);
    comp.connect(masterGain).connect(ac.destination);

    // Reusable noise buffer (0.6s)
    const len = Math.floor(ac.sampleRate * 0.6);
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    syncGains(0.05);
    startBeds();
    return ac;
  } catch (e) {
    return null;
  }
}

function tone(f, d = 0.12, type = 'sine', v = 0.12, slide = 1, bus = 'sfx', pct = 0.05) {
  if (muted || !ac || ac.state !== 'running') return;
  const target = bus === 'music' ? musicGain : sfxGain;
  if (!target) return;
  try {
    const freq = pct > 0 ? jitter(f, pct) : f;
    const o = ac.createOscillator();
    const g = ac.createGain();
    const t = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(target);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch (e) {}
}

function noiseBurst(d = 0.1, freq = 1200, q = 1.4, v = 0.06, type = 'bandpass', delay = 0) {
  if (muted || !ac || ac.state !== 'running' || !noiseBuf || !sfxGain) return;
  try {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = jitter(freq, 0.08);
    flt.Q.value = q;
    const g = ac.createGain();
    const t = ac.currentTime + delay;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(flt).connect(g).connect(sfxGain);
    src.start(t);
    src.stop(t + d + 0.03);
  } catch (e) {}
}

function musicBoxPluck(freq, dur = 0.9, vol = 0.065) {
  if (muted || !ac || ac.state !== 'running' || !musicGain) return;
  const t = ac.currentTime;
  [[1, vol], [2, vol * 0.28], [3, vol * 0.12]].forEach(([mult, amp]) => {
    try {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = mult === 1 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(freq * mult, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (mult === 1 ? 1 : 1.7));
      o.connect(g).connect(musicGain);
      o.start(t);
      o.stop(t + dur + 0.04);
    } catch (e) {}
  });
}

function startBeds() {
  if (!ac || breezeSrc) return;
  try {
    // Looping gentle breeze bed (village)
    breezeSrc = ac.createBufferSource();
    breezeSrc.buffer = noiseBuf;
    breezeSrc.loop = true;
    const bFlt = ac.createBiquadFilter();
    bFlt.type = 'lowpass';
    bFlt.frequency.value = 340;
    breezeGain = ac.createGain();
    breezeGain.gain.value = sceneName === 'village' ? 0.018 : 0.0001;
    breezeSrc.connect(bFlt).connect(breezeGain).connect(musicGain);
    breezeSrc.start();

    // Soft bakery conveyor hum bed
    humOsc = ac.createOscillator();
    humOsc.type = 'triangle';
    humOsc.frequency.value = 62;
    humGain = ac.createGain();
    humGain.gain.value = sceneName === 'cake' ? 0.022 : 0.0001;
    humOsc.connect(humGain).connect(musicGain);
    humOsc.start();
  } catch (e) {}

  // Gentle village ambience: birds & pond ripple plinks
  if (!ambienceTimer) {
    ambienceTimer = setInterval(() => {
      if (muted || !ac || ac.state !== 'running' || document.hidden) return;
      if (sceneName === 'village') {
        const r = Math.random();
        if (r < 0.28) {
          // Bird chirp
          const f = jitter(2100 + Math.random() * 700, 0.06);
          tone(f, 0.08, 'sine', 0.018, 1.32, 'music', 0.02);
          setTimeout(() => tone(f * 1.18, 0.07, 'sine', 0.014, 0.9, 'music', 0.02), 95);
        } else if (r < 0.42) {
          // Pond ripple plink
          tone(jitter(720, 0.12), 0.18, 'sine', 0.016, 1.45, 'music', 0.03);
        }
      }
    }, 1800);
  }

  // Adaptive music loop: pentatonic wander outside, Haareya music box in Memory Cottage
  const SCALE = [262, 294, 330, 392, 440, 523, 587];
  let noteIdx = 2, beat = 0;
  function tickMusic() {
    if (muted || !ac || ac.state !== 'running' || document.hidden) {
      musicTimer = setTimeout(tickMusic, 480);
      return;
    }
    if (sceneName === 'cottage') {
      const [nName, dur] = HAAREYA_MELODY[haareyaIdx % HAAREYA_MELODY.length];
      haareyaIdx++;
      const freq = NOTE_FREQ[nName] || 440;
      musicBoxPluck(freq, Math.max(0.65, dur / 520), 0.062);
      musicTimer = setTimeout(tickMusic, Math.max(240, dur * 1.12));
    } else {
      noteIdx = Math.max(0, Math.min(6, noteIdx + (Math.random() < 0.5 ? -1 : 1)));
      if (beat % 8 === 0) tone([131, 175, 196][beat % 3], 2.5, 'sine', 0.024, 1, 'music', 0);
      if (beat++ % 2 === 0 || Math.random() < 0.28) tone(SCALE[noteIdx], 1.25, 'sine', 0.015, 1, 'music', 0);
      musicTimer = setTimeout(tickMusic, 500);
    }
  }
  if (!musicTimer) musicTimer = setTimeout(tickMusic, 500);
}

/* ---------- Public Scene / Duck / SFX API ---------- */
window.setSoundScene = function (next) {
  sceneName = next || 'village';
  if (sceneName === 'cottage') haareyaIdx = 0;
  if (!ac) return;
  const now = ac.currentTime;
  if (breezeGain) {
    breezeGain.gain.cancelScheduledValues(now);
    breezeGain.gain.setTargetAtTime(sceneName === 'village' ? 0.018 : 0.0001, now, 0.35);
  }
  if (humGain) {
    humGain.gain.cancelScheduledValues(now);
    humGain.gain.setTargetAtTime(sceneName === 'cake' ? 0.022 : 0.0001, now, 0.35);
  }
};

window.setMusicDuck = function (on) {
  duckFactor = on ? 0.3 : 1.0;
  syncGains(0.22);
};

// Shared SFX helpers (5% pitch jitter applied inside tone/noiseBurst)
const sClack = () => tone(195, 0.09, 'triangle', 0.16, 0.6);
const sPop = () => tone(560, 0.085, 'sine', 0.095, 1.55);
const sWin = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'sine', 0.1, 1, 'sfx', 0.01), i * 110));
const sNo = () => tone(195, 0.22, 'sawtooth', 0.055, 0.7);
const sDoorCreak = () => {
  tone(150, 0.24, 'sawtooth', 0.026, 1.28);
  noiseBurst(0.18, 460, 2.2, 0.025, 'bandpass');
};
const sBatterPlop = () => tone(240, 0.14, 'sine', 0.14, 0.52);
const sFrostSquish = () => noiseBurst(0.15, 780, 1.6, 0.08, 'bandpass');
const sSprinkle = () => [0, 45, 90, 130].forEach((d) => noiseBurst(0.035, 3400 + Math.random() * 900, 2.4, 0.04, 'highpass', d / 1000));
const sOvenDing = () => {
  tone(1760, 0.55, 'sine', 0.09, 1, 'sfx', 0.01);
  tone(2637, 0.42, 'sine', 0.045, 1, 'sfx', 0.01);
};
const sWagonSqueak = () => {
  tone(1120, 0.09, 'triangle', 0.035, 1.22);
  setTimeout(() => tone(1040, 0.08, 'triangle', 0.03, 0.85), 140);
};
const sCardFlip = () => noiseBurst(0.07, 1900, 1.5, 0.06, 'bandpass');
const sMatch = () => {
  tone(523.25, 0.18, 'sine', 0.095, 1, 'sfx', 0.02);
  setTimeout(() => tone(783.99, 0.26, 'sine', 0.09, 1, 'sfx', 0.02), 85);
};
const sMiss = () => tone(155, 0.15, 'triangle', 0.12, 0.65);
const sSwish = () => noiseBurst(0.18, 1350, 0.9, 0.075, 'bandpass');
const sPaper = () => noiseBurst(0.16, 2600, 1.1, 0.055, 'highpass');
const sStoneStep = () => {
  tone(160, 0.065, 'triangle', 0.09, 0.55);
  noiseBurst(0.045, 1100, 1.5, 0.04, 'bandpass');
};
const sMemoryChime = () => {
  [523.25, 659.25, 783.99, 987.77].forEach((f, i) => setTimeout(() => tone(f, 0.55, 'sine', 0.065, 1, 'sfx', 0.01), i * 85));
};
const sSqueak = (mood = 'happy') => {
  if (mood === 'confused') tone(460, 0.22, 'sine', 0.07, 0.78);
  else if (mood === 'sleepy') tone(390, 0.34, 'sine', 0.055, 0.58);
  else {
    tone(660, 0.08, 'sine', 0.075, 1.38);
    setTimeout(() => tone(840, 0.09, 'sine', 0.065, 1.2), 75);
  }
};
const sMusicNote = (noteName) => {
  const f = NOTE_FREQ[noteName] || 440;
  musicBoxPluck(f, 0.75, 0.095);
};

// Unlock audio cleanly on first gesture
addEventListener('pointerdown', ensureAudio, { passive: true });
addEventListener('keydown', ensureAudio, { passive: true });

// Wire Mute button & optional Music / SFX sliders
const muteBtn = $('mute');
function syncMuteBtn() {
  if (!muteBtn) return;
  muteBtn.textContent = muted ? 'Sound off' : 'Sound on';
  muteBtn.setAttribute('aria-pressed', String(muted));
}
if (muteBtn) {
  muteBtn.onclick = () => {
    ensureAudio();
    muted = !muted;
    syncMuteBtn();
    try { localStorage.setItem('vale-muted', muted ? '1' : '0'); } catch (x) {}
    syncGains(0.08);
  };
  syncMuteBtn();
}

const audioBtn = $('audioBtn');
const audioPop = $('audioPop');
if (audioBtn && audioPop) {
  audioBtn.onclick = () => {
    ensureAudio();
    audioPop.hidden = !audioPop.hidden;
    audioBtn.setAttribute('aria-expanded', String(!audioPop.hidden));
  };
}
const mSlider = $('musicVol');
const sSlider = $('sfxVol');
if (mSlider) {
  mSlider.value = String(Math.round(musicVol * 100));
  mSlider.oninput = () => {
    ensureAudio();
    musicVol = Math.max(0, Math.min(1, Number(mSlider.value) / 100));
    syncGains(0.05);
    if (typeof save !== 'undefined' && save.settings) {
      save.settings.musicVol = musicVol;
      store();
    }
  };
}
if (sSlider) {
  sSlider.value = String(Math.round(sfxVol * 100));
  sSlider.oninput = () => {
    ensureAudio();
    sfxVol = Math.max(0, Math.min(1, Number(sSlider.value) / 100));
    syncGains(0.05);
    if (typeof save !== 'undefined' && save.settings) {
      save.settings.sfxVol = sfxVol;
      store();
    }
  };
}
