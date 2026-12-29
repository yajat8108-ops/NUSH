import { rooms, buildHouse } from './house.js';
import { createCharacter } from './character.js';
import { addGrass, addCornerShade, addReflections } from './graphics.js';

const mobile = innerWidth < 700;
const view = document.getElementById('view');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8ebe7, 0.011);

const ren = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.15 : 1.5));
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFShadowMap;
ren.shadowMap.autoUpdate = false;
ren.outputEncoding = THREE.sRGBEncoding;
ren.toneMapping = THREE.ACESFilmicToneMapping;
ren.toneMappingExposure = 0.92;
ren.physicallyCorrectLights = false;
view.prepend(ren.domElement);

const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
const hemi = new THREE.HemisphereLight(0xfffcf5, 0x6a5a50, 0.42);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffdcae, 1.35);
sun.position.set(10, 19, 16);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16 });
sun.shadow.mapSize.setScalar(mobile ? 1024 : 1536);
sun.shadow.normalBias = 0.04;
sun.shadow.bias = -0.001;
scene.add(sun);

const rim = new THREE.DirectionalLight(0xaad2ff, 0.35);
rim.position.set(-14, 12, -12);
scene.add(rim);

const inStairs = (x, z) => x > -3 && x < 3 && z < -2;

const { solids, occ, door, gate, lampLights, lampShades, windowPanes, sunPatches, floatingMotes } = buildHouse(scene);
addReflections(ren, scene);
addGrass(scene, mobile);
addCornerShade(scene);
const { me, animate, setDressColor, triggerWave } = createCharacter(scene, inStairs);

// ── Night starfield & garden fireflies ──────────────────────────────────────
const starGeo = new THREE.BufferGeometry();
const starCount = 280;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 48 + Math.random() * 24;
  const th = Math.random() * Math.PI * 2;
  const ph = Math.random() * Math.PI * 0.44;
  starPos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
  starPos[i * 3 + 1] = 8 + Math.cos(ph) * r;
  starPos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0xfff5d6, size: 0.42, transparent: true, opacity: 0 })
);
scene.add(stars);

const fireflies = [];
const ffGeo = new THREE.SphereGeometry(0.06, 6, 6);
const ffMat = new THREE.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0 });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(ffGeo, ffMat);
  const base = {
    x: -11 + Math.random() * 26,
    y: 0.8 + Math.random() * 3.4,
    z: 5 + Math.random() * 9,
    speed: 0.6 + Math.random() * 0.9,
    offset: Math.random() * Math.PI * 2,
  };
  m.position.set(base.x, base.y, base.z);
  scene.add(m);
  fireflies.push({ mesh: m, base });
}

// ── Procedural Web Audio (soft footsteps + discovery chime) ─────────────────
let audioCtx = null;
let soundOn = true;
function ensureAudio() {
  if (!soundOn) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
}
function playChime(freq = 523.25) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  [freq, freq * 1.25, freq * 1.5].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t + i * 0.06);
    g.gain.setValueAtTime(0.0001, t + i * 0.06);
    g.gain.linearRampToValueAtTime(0.045, t + i * 0.06 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + 0.45);
    o.connect(g).connect(ctx.destination);
    o.start(t + i * 0.06);
    o.stop(t + i * 0.06 + 0.5);
  });
}
function playStep() {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(125 + Math.random() * 28, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.06);
  g.gain.setValueAtTime(0.028, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.07);
}

// ── Room memory whispers + discovery tracker ────────────────────────────────
const ROOM_NOTES = {
  Kitchen: 'Kitchen — 2 AM Maggi & late-night laughs',
  'Dining hall': 'Dining hall — candles, stories & second helpings',
  'Living room': 'Living room — movie nights & falling asleep on call',
  Porch: 'Porch — holding hands watching the evening sky',
  Bedroom: 'Bedroom — cozy mornings & quiet little promises',
  'Study landing': 'Study landing — building tiny dreams together',
  Bathroom: 'Bathroom — warm steam, skincare & giggles',
  Nursery: 'Nursery — the softest corner of our little world',
};
const visitedKey = 'nush_dollhouse_visited_v1';
let visited = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(visitedKey) || '[]');
  if (Array.isArray(saved)) visited = new Set(saved);
} catch {}

const visitedEl = document.getElementById('visited');
const memoryEl = document.getElementById('memory');
let memoryTimer = null;
let lastRoom = '';
function updateVisitedUI() {
  visitedEl.textContent = `${visited.size} / ${rooms.length} rooms`;
}
updateVisitedUI();

function showMemory(text) {
  memoryEl.textContent = text;
  memoryEl.classList.add('show');
  if (memoryTimer) clearTimeout(memoryTimer);
  memoryTimer = setTimeout(() => memoryEl.classList.remove('show'), 3600);
}

// ── 3-way Lighting Mood: Daylight -> Golden Hour -> Cozy Night ──────────────
const MOODS = ['day', 'sunset', 'night'];
const MOOD_LABELS = {
  day: 'Daylight (L)',
  sunset: 'Golden hour (L)',
  night: 'Cozy night (L)',
};
let moodIdx = 0;
const moodBtn = document.getElementById('mood');

function applyMood() {
  const m = MOODS[moodIdx];
  document.body.classList.toggle('sunset', m === 'sunset');
  document.body.classList.toggle('night', m === 'night');
  moodBtn.textContent = MOOD_LABELS[m];
  moodBtn.classList.toggle('active', m !== 'day');

  if (m === 'night') {
    scene.fog.color.setHex(0x1b2238);
    hemi.intensity = 0.14;
    envMats.forEach((mt) => (mt.envMapIntensity = 0.12));
    sun.color.setHex(0x88a8ff);
    sun.intensity = 0.36;
    rim.intensity = 0.24;
    ren.toneMappingExposure = 1.06;
    lampLights.forEach((l) => (l.intensity = 1.4));
    lampShades.forEach((s) => (s.material.emissiveIntensity = 1.2));
    windowPanes.forEach((w) => {
      w.material.emissive.setHex(0x1c2c4d);
      w.material.emissiveIntensity = 0.85;
    });
    sunPatches.forEach((p) => (p.visible = false));
    stars.material.opacity = 0.92;
    ffMat.opacity = 0.9;
  } else if (m === 'sunset') {
    scene.fog.color.setHex(0xd99b8d);
    hemi.intensity = 0.28;
    envMats.forEach((mt) => (mt.envMapIntensity = 0.3));
    sun.color.setHex(0xffa75e);
    sun.intensity = 1.2;
    rim.intensity = 0.32;
    ren.toneMappingExposure = 0.96;
    lampLights.forEach((l) => (l.intensity = 1.05));
    lampShades.forEach((s) => (s.material.emissiveIntensity = 0.92));
    windowPanes.forEach((w) => {
      w.material.emissive.setHex(0x9b5a4e);
      w.material.emissiveIntensity = 0.6;
    });
    sunPatches.forEach((p) => (p.visible = true));
    stars.material.opacity = 0.28;
    ffMat.opacity = 0.55;
  } else {
    scene.fog.color.setHex(0xd8ebe7);
    hemi.intensity = 0.42;
    envMats.forEach((mt) => (mt.envMapIntensity = 0.45));
    sun.color.setHex(0xffe2b8);
    sun.intensity = 1.35;
    rim.intensity = 0.35;
    ren.toneMappingExposure = 0.92;
    lampLights.forEach((l) => (l.intensity = 0.65));
    lampShades.forEach((s) => (s.material.emissiveIntensity = 0.55));
    windowPanes.forEach((w) => {
      w.material.emissive.setHex(0x3f6780);
      w.material.emissiveIntensity = 0.45;
    });
    sunPatches.forEach((p) => (p.visible = true));
    stars.material.opacity = 0;
    ffMat.opacity = 0;
  }
}
function toggleMood() {
  moodIdx = (moodIdx + 1) % MOODS.length;
  applyMood();
  playChime(moodIdx === 2 ? 392 : moodIdx === 1 ? 493.88 : 587.33);
}
moodBtn.onclick = () => {
  toggleMood();
  moodBtn.blur();
};

// ── Dress color presets ─────────────────────────────────────────────────────
const DRESSES = [
  { name: 'Rose', hex: 0xc2185b },
  { name: 'Lavender', hex: 0x7e57c2 },
  { name: 'Sage', hex: 0x4f8a6e },
  { name: 'Ivory', hex: 0xf4e7d7 },
  { name: 'Ruby', hex: 0x9b1c31 },
];
let dressIdx = 0;
const dressBtn = document.getElementById('dress');
dressBtn.onclick = () => {
  dressIdx = (dressIdx + 1) % DRESSES.length;
  setDressColor(DRESSES[dressIdx].hex);
  dressBtn.textContent = `Dress: ${DRESSES[dressIdx].name}`;
  playChime(659.25);
  dressBtn.blur();
};

const waveBtn = document.getElementById('wave');
waveBtn.onclick = () => {
  triggerWave();
  playChime(783.99);
  waveBtn.blur();
};

const soundBtn = document.getElementById('sound');
soundBtn.onclick = () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
  if (soundOn) playChime(523.25);
  soundBtn.blur();
};

const keys = {};
const pos = new THREE.Vector3(2.8, 0, 13.2);
let third = false;
let whole = false;
let autoOrbit = false;
let yaw = 0;
let dist = 11;
let drag = null;
let intro = true;
let stepAccum = 0;

function step(x, z) {
  if (x < -11.6 || x > 16.6 || z < -3.7 || z > (pos.y < 2 ? 13.4 : 3.8)) return null;
  let h;
  if (inStairs(x, z)) h = ((x + 3) / 6) * 4;
  else h = pos.y < 2 ? 0 : 4;
  if (Math.abs(h - pos.y) > 0.6) return null;
  for (const w of [-4, 4, 12]) {
    if (z < 4 && Math.abs(x - w) < 0.4 && (z < -0.7 || z > 1.7)) return null;
  }
  const cr = (l) => h === 0 && (Math.abs(z - l) < 0.2 || (pos.z - l) * (z - l) < 0) && (x < 2.25 || x > 3.35);
  if ((x < 12 && cr(4)) || cr(12.5)) return null;
  if (!inStairs(x, z)) {
    for (const s of solids) {
      if (s.L === h && Math.abs(x - s.x) < s.w + 0.25 && Math.abs(z - s.z) < s.d + 0.25) return null;
    }
  }
  return h;
}

function tryMove(dx, dz) {
  const h = step(pos.x + dx, pos.z + dz);
  if (h === null) return;
  pos.set(pos.x + dx, h, pos.z + dz);
}

// ── Input handling ──────────────────────────────────────────────────────────
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    try { window.parent?.postMessage({ type: 'dollhouse-close' }, '*'); } catch {}
    return;
  }
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  keys[e.code] = 1;
  if (e.code === 'KeyL' && !e.repeat) toggleMood();
  else if (e.code === 'KeyC' && !e.repeat) toggleThird();
  else if (e.code === 'KeyR' && !e.repeat) toggleOrbit();
  else if (e.code === 'Space' && !e.repeat) { triggerWave(); playChime(783.99); }
  intro = false;
});
addEventListener('keyup', (e) => (keys[e.code] = 0));
addEventListener('blur', () => {
  for (const k in keys) keys[k] = 0;
});

for (const b of document.querySelectorAll('[data-k]')) {
  b.onpointerdown = () => {
    keys[b.dataset.k] = 1;
    intro = false;
  };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => (keys[b.dataset.k] = 0);
}

const c = ren.domElement;
c.onpointerdown = (e) => {
  drag = e.clientX;
  autoOrbit = false;
  orbitBtn.classList.remove('active');
  c.setPointerCapture(e.pointerId);
};
c.onpointerup = c.onpointercancel = () => (drag = null);
c.onpointermove = (e) => {
  if (drag === null) return;
  yaw -= (e.clientX - drag) * 0.008;
  if (!third && !whole) yaw = Math.max(-1.2, Math.min(1.2, yaw));
  drag = e.clientX;
};
c.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    dist = Math.max(6, Math.min(22, dist + e.deltaY * 0.01));
  },
  { passive: false }
);

// ── Navigation UI ───────────────────────────────────────────────────────────
const nav = document.getElementById('nav');
const camBtn = document.getElementById('cam');
camBtn.onclick = () => {
  whole = !whole;
  camBtn.textContent = whole ? 'Follow character' : 'See whole house';
  camBtn.classList.toggle('active', whole);
  camBtn.blur();
};

const orbitBtn = document.getElementById('orbit');
function toggleOrbit() {
  autoOrbit = !autoOrbit;
  if (autoOrbit) {
    whole = true;
    camBtn.textContent = 'Follow character';
    camBtn.classList.add('active');
  }
  orbitBtn.classList.toggle('active', autoOrbit);
}
orbitBtn.onclick = () => {
  toggleOrbit();
  orbitBtn.blur();
};

for (const [n, a, b, y] of rooms) {
  const t = document.createElement('button');
  t.textContent = n;
  t.onclick = () => {
    intro = false;
    autoOrbit = false;
    orbitBtn.classList.remove('active');
    pos.set(n === 'Dining hall' || n === 'Study landing' ? 1.5 : (a + b) / 2, y, 2.4);
    whole = false;
    camBtn.textContent = 'See whole house';
    camBtn.classList.remove('active');
    playChime(587.33);
    t.blur();
  };
  nav.append(t);
}

const tb = document.getElementById('third');
function toggleThird() {
  third = !third;
  autoOrbit = false;
  orbitBtn.classList.remove('active');
  yaw = third ? me.rotation.y - Math.PI : 0;
  whole = false;
  camBtn.textContent = 'See whole house';
  camBtn.classList.remove('active');
  tb.textContent = third ? 'Dollhouse view (C)' : 'Follow behind (C)';
  tb.classList.toggle('active', third);
}
tb.onclick = () => {
  toggleThird();
  tb.blur();
};

// ── Occlusion fading in third-person view ───────────────────────────────────
const ray = new THREE.Raycaster();
const head = new THREE.Vector3();
const dir = new THREE.Vector3();
let faded = [];

function fade() {
  for (const m of faded) {
    m.material.transparent = false;
    m.material.opacity = 1;
    m.material.depthWrite = true;
  }
  faded = [];
  if (!third) return;

  for (const s of [-0.6, 0, 0.6]) {
    head.set(pos.x + Math.cos(yaw) * s, pos.y + 1.4, pos.z - Math.sin(yaw) * s);
    dir.copy(cam.position).sub(head);
    const len = dir.length();
    ray.set(head, dir.normalize());
    ray.far = len + 0.5;
    for (const h of ray.intersectObjects(occ)) {
      const m = h.object;
      m.material.transparent = true;
      m.material.opacity = 0.12;
      m.material.depthWrite = false;
      faded.push(m);
    }
  }
}

function size() {
  const w = view.clientWidth || window.innerWidth;
  const h = view.clientHeight || window.innerHeight;
  ren.setSize(w, h);
  cam.aspect = w / Math.max(1, h);
  cam.updateProjectionMatrix();
}
size();
new ResizeObserver(size).observe(view);

const envMats = [];
scene.traverse((o) => {
  if (o.material && 'envMapIntensity' in o.material) {
    o.material.envMapIntensity = 0.45;
    envMats.push(o.material);
  }
});
ren.shadowMap.needsUpdate = true;

const clock = new THREE.Clock();
const look = new THREE.Vector3(0, 2, 0);
const goal = new THREE.Vector3();
const eye = new THREE.Vector3();
let face = Math.PI;
let time = 0;
let frameCount = 0;

cam.position.set(0, 8, 20);

(function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (intro) {
    if (pos.z > 2.4) {
      tryMove(0, -0.11);
      face = Math.PI;
    } else {
      intro = false;
    }
  }

  if (autoOrbit && whole) {
    yaw += dt * 0.22;
  }

  for (const [g, z] of [[door, 4], [gate, 12.5]]) {
    const near = pos.y < 1 && Math.hypot(pos.x - 2.8, pos.z - z) < 2.6;
    g.rotation.y += ((near ? 1.6 : 0) - g.rotation.y) * 0.12;
  }

  for (const item of floatingMotes) {
    const { mesh, base } = item;
    mesh.position.y = base.y + Math.sin(time * base.speed + base.offset) * 0.25;
    mesh.position.x = base.x + Math.cos(time * base.speed * 0.6 + base.offset) * 0.18;
  }
  for (const f of fireflies) {
    f.mesh.position.y = f.base.y + Math.sin(time * f.base.speed + f.base.offset) * 0.45;
    f.mesh.position.x = f.base.x + Math.cos(time * f.base.speed * 0.7 + f.base.offset) * 0.55;
  }

  const x = !!(keys.ArrowRight || keys.KeyD) - !!(keys.ArrowLeft || keys.KeyA);
  const z = !!(keys.ArrowDown || keys.KeyS) - !!(keys.ArrowUp || keys.KeyW);
  const sprint = !!(keys.ShiftLeft || keys.ShiftRight);

  if (third && x) yaw -= x * dt * 0.9;
  if (x || z) {
    const a = Math.atan2(x, z) + yaw;
    const v = (sprint ? 5.6 : 3.6) * dt;
    face = a;
    tryMove(Math.sin(a) * v, 0);
    tryMove(0, Math.cos(a) * v);
    stepAccum += dt * (sprint ? 1.45 : 1);
    if (stepAccum > 0.34) {
      stepAccum = 0;
      playStep();
    }
  }

  me.rotation.y += Math.atan2(Math.sin(face - me.rotation.y), Math.cos(face - me.rotation.y)) * 0.25;
  time += dt;
  animate(dt, intro || !!(x || z), time, pos);
  me.position.set(pos.x, me.position.y + (pos.y - me.position.y) * 0.5, pos.z);

  if (third) {
    goal.set(pos.x - Math.sin(yaw) * 1.5, pos.y + 1.3, pos.z - Math.cos(yaw) * 1.5);
    eye.set(pos.x + Math.sin(yaw) * 4.5, pos.y + 3, pos.z + Math.cos(yaw) * 4.5);
  } else if (whole) {
    const d = Math.max(30, 34 / cam.aspect);
    goal.set(2.5, 4, 0);
    eye.set(2.5 + Math.sin(yaw) * d, 9, Math.cos(yaw) * d);
  } else {
    const d = dist * Math.max(1, 1 / cam.aspect);
    goal.set(pos.x, pos.y + 1.3, pos.z - 1);
    eye.set(pos.x + Math.sin(yaw) * d, pos.y + 1.3 + d * 0.3, pos.z + Math.cos(yaw) * d);
  }

  look.lerp(goal, 0.1);
  cam.position.lerp(eye, 0.1);
  cam.lookAt(look);
  frameCount += 1;
  if (third && frameCount % 3 === 0) fade();
  else if (!third && faded.length) fade();
  if ((intro || x || z) && frameCount % 3 === 0) ren.shadowMap.needsUpdate = true;

  const r = rooms.find((r) => pos.x >= r[1] && pos.x <= r[2] && r[3] === (pos.y < 2 ? 0 : 4));
  const name = pos.z > 4 ? 'Garden' : inStairs(pos.x, pos.z) ? 'Stairs' : r ? r[0] : '';
  const el = document.getElementById('where');
  if (el.textContent !== name) el.textContent = name;

  if (name && name !== lastRoom) {
    lastRoom = name;
    if (ROOM_NOTES[name]) {
      showMemory(ROOM_NOTES[name]);
      if (!visited.has(name)) {
        visited.add(name);
        try { localStorage.setItem(visitedKey, JSON.stringify(Array.from(visited))); } catch {}
        updateVisitedUI();
        playChime(visited.size === rooms.length ? 783.99 : 659.25);
        if (visited.size === rooms.length) {
          showMemory('All 8 rooms discovered! Our dream house is home.');
        }
      }
    }
  }

  ren.render(scene, cam);
})();
