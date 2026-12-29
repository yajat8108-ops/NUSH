import { col, mat, glassMat, brassMat, blob, wood, white, dark, gold } from './materials.js';

import { foliage, grassMaterial } from './graphics.js';

export const rooms = [
  ['Kitchen', -12, -4, 0, 0xf6dfa6, 0xd9c7a5],
  ['Dining hall', -4, 4, 0, 0xe9c3b4, 0xb98a62],
  ['Living room', 4, 12, 0, 0xb9d3c2, 0xc29a70],
  ['Porch', 12, 17, 0, 0, 0x8f7a68],
  ['Bedroom', -12, -4, 4, 0xc9bfe3, 0xb98a62],
  ['Study landing', -4, 4, 4, 0xd6d9a8, 0xa87c58],
  ['Bathroom', 4, 12, 4, 0xbfe0ea, 0xe8eef0],
  ['Nursery', 12, 17, 4, 0xf5c6d6, 0xd5ae86],
];

export function rbox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const u = g.attributes.uv;
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(w, h, d) < 0.1 || w > 4 ? 0 : Math.min(0.09, Math.min(w, h, d) * 0.3);

  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    const q = v.map((a, j) => (Math.abs(a) > half[j] * 0.9 ? a : Math.sign(a) * (half[j] - r)));
    const c = q.map((a, j) => Math.max(r - half[j], Math.min(half[j] - r, a)));
    const o = q.map((a, j) => a - c[j]);
    const len = Math.hypot(...o);
    if (r && len) {
      o.forEach((a, j) => (o[j] = a / len));
      n.setXYZ(i, ...o);
      p.setXYZ(i, ...c.map((a, j) => a + o[j] * r));
    } else {
      p.setXYZ(i, ...q);
    }
    const f = Math.floor(i / 16);
    u.setXY(i, f < 2 ? v[2] : v[0], f >= 2 && f < 4 ? v[2] : v[1]);
  }
  return g;
}

export function buildHouse(scene) {
  const solids = [];
  const occ = [];
  const lampLights = [];
  const lampShades = [];
  const windowPanes = [];
  const sunPatches = [];
  const floatingMotes = [];
  let L = 0;

  function add(geo, c, x, y, z, p = scene, customMat = null) {
    const m = new THREE.Mesh(geo, customMat || mat(c));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    return m;
  }

  function flat(x, y, z, w, d, o) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }

  const contact = (x, z, w, d) => flat(x, L + 0.045, z, w * 1.4, d * 1.5, { map: blob });

  function B(x, y, z, w, h, d, c, solid, customMat = null) {
    if (solid) solids.push({ L, x, z, w: w / 2, d: d / 2 });
    const m = add(rbox(w, h, d), c, x, L + y + h / 2, z, scene, customMat);
    if (solid && w > 0.6) contact(x, z, w, d);
    if (w < 30 && (w >= 3 || d >= 1.9 || h >= 2.5)) occ.push(m);
    return m;
  }

  const C = (x, y, z, r, h, c, r2 = r, customMat = null) =>
    add(new THREE.CylinderGeometry(r, r2, h, 20), c, x, L + y + h / 2, z, scene, customMat);
  const S = (x, y, z, r, c, p, customMat = null) =>
    add(new THREE.SphereGeometry(r, 16, 12), c, x, p ? y : L + y, z, p, customMat);

  function table(x, z, w, d, h, c = wood) {
    B(x, h, z, w, 0.15, d, c);
    solids.push({ L, x, z, w: w / 2, d: d / 2 });
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        B(x + i * (w / 2 - 0.12), 0, z + j * (d / 2 - 0.12), 0.12, h, 0.12, c);
      }
    }
  }

  function lamp(x, y, z) {
    C(x, y, z, 0.16, 0.08, dark, 0.18, brassMat());
    C(x, y, z, 0.04, 0.42, dark, 0.04, brassMat());
    const s = C(x, y + 0.36, z, 0.18, 0.3, gold, 0.3);
    s.material.emissive.set(0xbb7818);
    s.material.emissiveIntensity = 0.55;
    lampShades.push(s);
    const l = new THREE.PointLight(0xffcb78, 0.65, 6.5, 1.5);
    l.position.set(x, L + y + 0.62, z);
    scene.add(l);
    lampLights.push(l);
  }

  function plant(x, z) {
    C(x, 0, z, 0.3, 0.5, 0xc4704f, 0.22);
    C(x, 0.48, z, 0.32, 0.06, 0xd4805f, 0.3);
    foliage(scene, x, L + 0.95, z, 0.45);
    foliage(scene, x + 0.18, L + 1.3, z, 0.27);
  }

  function art(x, y, c) {
    B(x, y, -3.85, 1.5, 1.1, 0.08, wood);
    B(x, y + 0.12, -3.79, 1.25, 0.85, 0.06, c);
    S(x + 0.25, y + 0.65, -3.74, 0.14, gold);
  }

  // Floors, baseboards, & walls
  for (const [n, a, b, y, wall, floor] of rooms) {
    L = y;
    const x = (a + b) / 2;
    const w = b - a;
    if (n === 'Study landing') {
      B(x, -0.2, 1, w, 0.2, 6, floor);
      B(-3.5, -0.2, -3, 1, 0.2, 2, floor);
      B(3.5, -0.2, -3, 1, 0.2, 2, floor);
      B(0, 0.8, -1.95, 5.6, 0.1, 0.1, wood);
      for (let i = -2.7; i < 3; i += 0.9) B(i, 0, -1.95, 0.08, 0.8, 0.08, wood);
    } else {
      B(x, -0.2, 0, w, 0.2, 8, floor);
    }
    if (wall) {
      B(x, 0, -4.1, w, 3.8, 0.2, wall);
      // Baseboard & crown molding trim
      B(x, 0, -3.98, w, 0.18, 0.05, white);
      B(x, 3.64, -3.98, w, 0.16, 0.06, white);
    } else {
      for (let i = a + 0.5; i < b; i += 1) B(i, 0, -3.9, 0.12, 1, 0.12, white);
    }
  }

  for (const y of [0, 4]) {
    L = y;
    for (const x of [-12, -4, 4, 12, 17]) {
      if (x === 17 && !y) {
        B(17, 0, 0, 0.1, 0.9, 8, white);
        continue;
      }
      if (x === -12 || x === 17) {
        B(x, 0, 0, 0.2, 3.8, 8, 0xb75d69);
        continue;
      }
      B(x, 0, -2.5, 0.2, 3.8, 3, white);
      B(x, 0, 3, 0.2, 0.5, 2, white);
      B(x, 3.3, 0.5, 0.2, 0.5, 3, white);
    }
  }

  // Roof gable, eaves, chimney, and ground lawn
  L = 0;
  B(2.5, -0.6, 3.5, 36, 0.4, 26, 0x86ad6e, 0, grassMaterial());
  const tri = new THREE.Shape();
  tri.moveTo(-12.5, 0);
  tri.lineTo(2.5, 4);
  tri.lineTo(17.5, 0);
  occ.push(add(new THREE.ExtrudeGeometry(tri, { depth: 0.4, bevelEnabled: false }), 0x8f3f52, 0, 7.8, -4.3));
  // Chimney
  B(11.5, 7.6, -4.1, 1.4, 3.2, 1.2, 0x9b5a55);
  B(11.5, 10.7, -4.1, 1.7, 0.25, 1.5, white);

  // Decorative warm-glowing attic window in the gable
  L = 0;
  B(2.5, 9.2, -3.86, 1.4, 1.4, 0.08, white);
  const atticGlass = B(2.5, 9.3, -3.8, 1.15, 1.15, 0.05, 0xbfe6ff, 0, glassMat());
  windowPanes.push(atticGlass);

  // Stairs
  for (let i = 0; i < 12; i++) {
    B(-2.75 + i * 0.5, 0, -3, 0.5, (i + 1) / 3, 2, i % 2 ? wood : 0xa97854);
    B(-2.75 + i * 0.5, (i + 1) / 3, -3, 0.5, 0.02, 0.9, 0xb83b5e);
  }

  // Kitchen
  B(-9.2, 0, -3.4, 4.6, 1.1, 1, 0x6f9c97, 1);
  B(-9.2, 1.1, -3.4, 4.7, 0.12, 1.1, white).material.roughness = 0.08;
  B(-9, 1.23, -3.4, 1, 0.03, 0.7, dark);
  C(-9, 1.25, -3.65, 0.05, 0.5, 0xaab4bb, 0.05, brassMat());
  B(-5, 0, -3.4, 1.2, 2.7, 1, white, 1);
  B(-4.6, 1.3, -2.87, 0.08, 0.8, 0.06, dark, 0, brassMat());
  B(-11.2, 0, -3.4, 1.1, 1.15, 1, dark, 1);
  for (const i of [-0.25, 0.25]) C(-11.2 + i, 1.15, -3.3, 0.18, 0.04, 0xd9534f);
  S(-10.3, 1.45, -3.3, 0.25, 0xd9534f);
  for (const i of [-7.9, -7.4]) {
    C(i, 1.23, -3.2, 0.22, 0.04, white);
    S(i, 1.33, -3.2, 0.09, gold);
  }
  B(-9, 2.3, -3.8, 3, 0.1, 0.4, wood);
  for (let i = -10; i < -7.5; i += 0.6) C(i, 2.4, -3.8, 0.14, 0.3, 0xe07a5f);

  // Dining hall
  B(0, 0.01, 1, 4, 0.03, 3, 0x7d5a7a);
  table(0, 0.6, 2.2, 1.4, 0.9);
  for (const x of [-1.6, 1.6]) {
    B(x, 0.45, 0.6, 0.6, 0.12, 0.6, wood, 1);
    B(x + Math.sign(x) * 0.25, 0.55, 0.6, 0.1, 0.8, 0.6, wood);
    B(x, 0, 0.6, 0.15, 0.45, 0.15, wood);
  }
  for (const x of [-0.6, 0.6]) {
    C(x, 1.05, 0.6, 0.3, 0.04, white);
    C(x, 1.09, 0.95, 0.1, 0.2, 0x5b8fc9);
  }

  // Living room
  B(8, 0.01, 0, 5, 0.03, 4, 0xd9715f);
  B(8, 0, -3.1, 3.6, 0.7, 1.3, 0x3f6f8f, 1);
  B(8, 0.7, -3.6, 3.6, 0.9, 0.35, 0x3f6f8f);
  for (const x of [6.3, 9.7]) B(x, 0.7, -3.1, 0.3, 0.4, 1.3, 0x355e7a);
  for (const x of [7.2, 8.8]) B(x, 0.7, -3.3, 0.7, 0.55, 0.25, gold);
  table(8, -1, 1.8, 0.9, 0.5);
  C(8, 0.65, -1, 0.14, 0.25, white);
  table(11, -3.2, 1, 1, 0.8);
  lamp(11, 0.95, -3.2);
  plant(5, -3.2);
  art(8, 2.1, 0x9fc5e8);

  // Porch
  table(15.5, -1, 1.1, 1.1, 0.7, white);
  C(15.5, 0.85, -1, 0.18, 0.3, 0x5b8fc9);
  plant(13, -3);
  plant(16.3, -3);
  plant(16.3, 3.3);
  B(13.8, 0, -3, 1.4, 0.5, 0.6, wood, 1);

  // Bedroom
  L = 4;
  B(-8, 0.01, -0.3, 5, 0.03, 3.6, 0xe8a0a0);
  B(-9, 0, -2.4, 2.4, 0.6, 3, wood, 1);
  B(-9, 0.6, -2.3, 2.3, 0.3, 2.8, white);
  B(-9, 0.9, -1.8, 2.35, 0.15, 1.8, 0x7b6bb0);
  B(-9, 0.9, -3.3, 1.4, 0.25, 0.6, white);
  B(-9, 0, -3.85, 2.5, 1.8, 0.15, wood);
  table(-7.1, -3.4, 0.8, 0.8, 0.7);
  lamp(-7.1, 0.85, -3.4);
  B(-5.2, 0, -3.4, 1.4, 2.6, 0.9, 0xa97854, 1);
  art(-9, 2.2, 0xf4a6a6);

  // Study landing
  table(-1, 1, 2, 1, 0.9);
  B(-1, 1.05, 0.9, 0.8, 0.05, 0.55, 0x5b8fc9);
  lamp(-1.7, 1.05, 1);
  B(-1, 0, 2, 0.7, 0.55, 0.7, 0xb83b5e, 1);
  B(3.4, 0, 1, 0.6, 0.1, 0.1, wood);
  B(-3.4, 0, -1.2, 0.7, 2.4, 0.8, wood, 1);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 4; i++) {
      B(-3.05, 0.3 + j * 0.7, -1.45 + i * 0.17, 0.1, 0.5, 0.13, [0xd9534f, gold, 0x5b8fc9, 0x4f8a5b][(i + j) % 4]);
    }
  }

  // Bathroom
  B(10, 0, -3, 2.8, 0.9, 1.6, white, 1);
  B(10, 0.9, -3, 2.4, 0.03, 1.2, 0x7cc6e0);
  for (const i of [0, 1, 2, 3]) S(9.3 + i * 0.35, 1, -2.8, 0.18, white);
  B(5.3, 0, -3.4, 0.8, 0.65, 0.9, white, 1);
  B(5.3, 0.65, -3.75, 0.9, 0.8, 0.3, white);
  C(5.3, 0.65, -3.2, 0.4, 0.1, 0xd6dde0);
  B(7, 0, -3.5, 1.2, 1, 0.8, 0x6f9c97, 1);
  C(7, 1, -3.45, 0.4, 0.15, white, 0.3);
  B(7, 1.7, -3.95, 1, 1.3, 0.08, 0xcfefff, 0, glassMat(0xd8f2ff));
  B(7.5, 0.01, -0.8, 2, 0.03, 1.2, 0xf2a65a);

  // Nursery
  B(15.6, 0, -3, 1.8, 0.5, 1.2, white, 1);
  for (let i = 14.8; i < 16.5; i += 0.32) B(i, 0.5, -2.45, 0.07, 0.7, 0.07, white);
  B(15.6, 0.5, -3, 1.6, 0.2, 1, 0x9fd3c7);
  B(13, 0, -3.4, 1.2, 0.9, 0.8, 0x5b8fc9, 1);
  S(13, 1.25, -3.4, 0.35, 0xb98a62);
  S(13, 1.75, -3.4, 0.25, 0xb98a62);
  for (const i of [-0.18, 0.18]) S(13 + i, 1.98, -3.4, 0.1, wood);
  C(14.5, 0, 0.2, 1.2, 0.03, gold);
  [0xd9534f, 0x5b8fc9, 0x4f8a5b].forEach((c, i) => B(14.2 + i * 0.4, 0.03, 0, 0.3, 0.3, 0.3, c));

  // Garden and entrance
  L = 0;
  B(-5, 0, 4, 14, 0.8, 0.15, 0xf4e7d3);
  B(7.8, 0, 4, 8.4, 0.8, 0.15, 0xf4e7d3);
  for (const x of [2, 3.6]) B(x, 0, 4, 0.18, 2.9, 0.25, white);
  B(2.8, 2.9, 4, 1.9, 0.18, 0.3, white);

  function hinge(x, z, w, h, c) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    add(new THREE.BoxGeometry(w, h, 0.1), c, w / 2, h / 2, 0, g);
    S(w - 0.2, h * 0.5, 0.1, 0.07, gold, g, brassMat());
    return g;
  }

  const door = hinge(2.08, 4, 1.44, 2.8, 0x8f3f52);
  const gate = hinge(2.1, 12.5, 1.4, 0.9, white);

  for (let z = 4.6; z < 13; z += 0.8) B(2.8, -0.19, z, 1.3, 0.22, 0.65, 0xb9b4ac);
  for (let x = -12; x <= 17; x += 0.55) {
    if (x < 2 || x > 3.6) B(x, -0.2, 12.5, 0.14, 1.1, 0.1, white);
  }
  for (let z = 4.3; z < 12.5; z += 0.55) {
    for (const x of [-12, 17]) B(x, -0.2, z, 0.1, 1.1, 0.14, white);
  }
  for (const [x, z] of [[-10.5, 6.5], [15, 6.5], [-10.5, 11]]) {
    C(x, -0.2, z, 0.25, 1.8, wood);
    foliage(scene, x, 2.3, z, 1.15);
    foliage(scene, x + 0.7, 1.9, z, 0.7);
    solids.push({ L: 0, x, z, w: 0.3, d: 0.3 });
  }
  for (const x of [-7, 7]) {
    B(x, -0.2, 5, 5, 0.3, 0.8, 0x6b4a38, 1);
    for (let i = -2.2; i < 2.4; i += 0.45) {
      S(x + i, 0.25, 5 + ((i * 7) % 1) * 0.3, 0.18, 0x4f8a5b);
      S(x + i, 0.45, 5 + ((i * 7) % 1) * 0.3, 0.11, [0xe86a92, gold, 0x9b7ede][Math.round(i * 3 + 9) % 3]);
    }
  }
  B(-1, 0.35, 8, 2.2, 0.15, 0.7, wood, 1);
  B(-1, 0.6, 7.7, 2.2, 0.6, 0.1, wood);
  for (const x of [-1.9, -0.1]) B(x, -0.2, 8, 0.15, 0.55, 0.6, dark);

  // Windows, curtains, sunlight patches, decor
  for (const [x, y, h, c] of [
    [-6.8, 0, 1.5, 0xf2a65a],
    [-2, 0, 2.3, 0xe8a0a0],
    [10.8, 0, 1.7, 0xd9715f],
    [-10.9, 4, 1.5, 0x7b6bb0],
    [1.6, 4, 1.5, 0x9fd3c7],
    [8.8, 4, 1.8, 0xe8a0a0],
    [14.4, 4, 1.7, 0x7b6bb0],
  ]) {
    L = y;
    B(x, h - 0.08, -3.96, 1.35, 1.35, 0.06, white);
    const g = B(x, h, -3.91, 1.2, 1.2, 0.04, 0xbfe6ff, 0, glassMat());
    windowPanes.push(g);
    B(x, h, -3.87, 0.06, 1.2, 0.03, white);
    B(x, h + 0.58, -3.87, 1.2, 0.06, 0.03, white);
    B(x, h + 1.35, -3.8, 2, 0.06, 0.08, gold, 0, brassMat());
    for (const i of [-0.78, 0.78]) {
      for (const j of [0, 0.13]) {
        B(x + i + j - 0.06, h - 0.3, -3.82 + j * 0.3, 0.16, 1.65, 0.1, c);
      }
    }
    const patch = flat(x + 0.5, y + 0.05, -1.6, 1.3, 1.8, {
      map: blob,
      color: 0xffd890,
      blending: THREE.AdditiveBlending,
    });
    sunPatches.push(patch);
  }

  // Ambient floating dust/pollen motes for depth
  const moteGeo = new THREE.SphereGeometry(0.045, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xfff5d6,
    transparent: true,
    opacity: 0.6,
  });
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    const base = {
      x: -11 + Math.random() * 27,
      y: 0.8 + Math.random() * 7.5,
      z: -3 + Math.random() * 14,
      speed: 0.5 + Math.random() * 0.8,
      offset: Math.random() * Math.PI * 2,
    };
    m.position.set(base.x, base.y, base.z);
    scene.add(m);
    floatingMotes.push({ mesh: m, base });
  }

  L = 0;
  lamp(-7.6, 1.35, -3.6);
  lamp(0.35, 1.2, 0.3);
  plant(11.4, 3.2);

  L = 4;
  lamp(7.4, 1.15, -3.5);
  lamp(13.3, 0.95, -3);
  plant(-11.2, 3.2);
  plant(3.4, 3);
  for (let i = 0; i < 4; i++) {
    B(-0.6 + i * 0.02, 1.05 + i * 0.09, 1.3, 0.5, 0.09, 0.35, [0xd9534f, 0x5b8fc9, gold, 0x4f8a5b][i]);
  }
  B(14.5, 0.02, 0.2, 3, 0.02, 2.6, 0x9fd3c7);

  L = 0;
  B(-8, 0.01, -1.6, 4, 0.03, 1.4, 0x7d5a7a);
  for (let i = 0; i < 4; i++) {
    C(-10.4 + i * 0.35, 1.23, -3, 0.15, 0.03, white);
    B(7.4 + i * 0.02, 0.65 + i * 0.08, -0.9, 0.5, 0.08, 0.35, [0x5b8fc9, gold, 0xd9534f, 0x4f8a5b][i]);
  }

  return { solids, occ, door, gate, lampLights, lampShades, windowPanes, sunPatches, floatingMotes };
}
