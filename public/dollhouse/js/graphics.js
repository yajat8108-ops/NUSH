import { col } from './materials.js';

// Repeatable randomness so the garden looks the same on every visit
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const d = new THREE.Object3D();

function instances(parent, geo, color, count, place, shadow = true) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide }), count);
  const c = col(color);
  for (let i = 0; i < count; i++) {
    d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
    place(i);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, c.clone().multiplyScalar(0.75 + rnd() * 0.55));
  }
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function foliage(scene, x, y, z, r) {
  instances(scene, new THREE.IcosahedronGeometry(1, 0), 0x4f8a4f, Math.round(44 + r * 64), () => {
    const a = rnd() * Math.PI * 2, u = rnd() * 2 - 1, k = r * (0.65 + rnd() * 0.35), s = Math.sqrt(1 - u * u);
    d.position.set(x + Math.cos(a) * s * k, y + u * k, z + Math.sin(a) * s * k);
    d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    const size = 0.09 + r * 0.08;
    d.scale.set(size, size * 0.38, size * 0.72);
  }, false);
}

export function grassMaterial() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const k = cv.getContext('2d');
  k.fillStyle = '#739a52'; k.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    k.fillStyle = ['#668c45', '#83aa5d', '#779f50', '#8db366'][i % 4];
    k.fillRect(rnd() * 256, rnd() * 256, 2, 3 + rnd() * 4);
  }
  const map = new THREE.CanvasTexture(cv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.3, 0.3);
  map.encoding = THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

export function addGrass(scene, mobile) {
  const blade = new THREE.ConeGeometry(0.04, 0.24, 3);
  blade.translate(0, 0.12, 0);
  instances(scene, blade, 0x709c48, mobile ? 550 : 1400, () => {
    let x, z;
    do { x = -15 + rnd() * 35; z = 4.3 + rnd() * 12; }
    while ((x > 1.9 && x < 3.7) || (z < 5.6 && ((x > -9.7 && x < -4.3) || (x > 4.3 && x < 9.7))));
    d.position.set(x, -0.2, z);
    d.rotation.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
    d.scale.setScalar(0.65 + rnd() * 0.85);
  }, false);
}

// Soft darkening where floors meet walls
export function addCornerShade(scene) {
  const cv = document.createElement('canvas');
  cv.width = 4; cv.height = 64;
  const k = cv.getContext('2d');
  const g = k.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(35,18,30,.42)'); g.addColorStop(1, 'rgba(35,18,30,0)');
  k.fillStyle = g; k.fillRect(0, 0, 4, 64);
  const map = new THREE.CanvasTexture(cv);
  const strip = (w, h, x, y, z, rx) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    m.position.set(x, y, z);
    m.rotation.x = rx;
    scene.add(m);
  };
  for (const [a, b, y] of [[-12, -4, 0], [4, 12, 0], [-12, -4, 4], [4, 12, 4], [12, 17, 4]]) {
    const w = b - a - 0.2, x = (a + b) / 2;
    strip(w, 1, x, y + 0.02, -3.45, -Math.PI / 2); // floor
    strip(w, 0.8, x, y + 3.24, -3.94, 0); // under ceiling
  }
}

// Gives glossy and metal surfaces something to reflect
export function addReflections(ren, scene) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0x6f747c, side: THREE.BackSide })));
  for (const [x, y, z, c] of [[0, 8, 0, 0xffffff], [7, 3, 4, 0xffe0b0], [-7, 2, 2, 0xb8d4ff]]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: c }));
    p.position.set(x, y, z);
    room.add(p);
  }
  const gen = new THREE.PMREMGenerator(ren);
  scene.environment = gen.fromScene(room, 0.04).texture;
  gen.dispose();
}
