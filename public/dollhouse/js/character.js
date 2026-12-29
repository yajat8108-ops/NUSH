import { mat, brassMat, white, gold } from './materials.js';

export function createCharacter(scene, inStairs) {
  const me = new THREE.Group();
  const body = new THREE.Group();
  scene.add(me);
  me.add(body);

  const skin = 0xe8b894;
  const hair = 0x6b2d1f;
  const dress = 0xc2185b;
  const dressMeshes = [];

  const add = (geo, c, x, y, z, p, customMat = null) => {
    const m = new THREE.Mesh(geo, customMat || mat(c));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    if (c === dress && !customMat) dressMeshes.push(m);
    return m;
  };
  const S = (x, y, z, r, c, p) => add(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, p);
  const grp = (p, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };
  const cyl = (p, a, b, h, c, y, customMat = null) =>
    add(new THREE.CylinderGeometry(a, b, h, 14), c, 0, y, 0, p, customMat);
  const ball = (p, x, y, z, r, c, sx = 1, sy = 1, sz = 1) => {
    const m = S(x, y, z, r, c, p);
    m.scale.set(sx, sy, sz);
    return m;
  };

  function limb(p, x, y, len, r, c) {
    const top = grp(p, x, y, 0);
    cyl(top, r, r * 0.75, len, c, -len / 2);
    ball(top, 0, 0, 0, r, c);
    const low = grp(top, 0, -len, 0);
    ball(low, 0, 0, 0, r * 0.75, c);
    cyl(low, r * 0.75, r * 0.5, len, c, -len / 2);
    return { top, low };
  }

  const legs = [-0.11, 0.11].map((x) => {
    const l = limb(body, x, 0.98, 0.46, 0.085, skin);
    ball(l.low, 0, -0.48, 0.06, 0.08, 0x8e1b4a, 0.9, 0.7, 1.8);
    cyl(l.low, 0.025, 0.012, 0.1, 0x8e1b4a, -0.51).position.z = -0.04;
    return l;
  });

  cyl(body, 0.14, 0.38, 0.46, dress, 0.88);
  cyl(body, 0.15, 0.14, 0.1, gold, 1.15, brassMat());
  cyl(body, 0.2, 0.13, 0.34, dress, 1.34);
  for (const x of [-0.08, 0.08]) ball(body, x, 1.38, 0.11, 0.085, dress);
  cyl(body, 0.06, 0.07, 0.16, skin, 1.59);

  const arms = [-1, 1].map((i) => {
    const l = limb(body, i * 0.23, 1.47, 0.32, 0.055, skin);
    ball(l.low, 0, -0.35, 0, 0.045, skin);
    ball(l.top, 0, 0, 0, 0.085, dress);
    l.top.rotation.z = i * 0.12;
    return l;
  });

  const headG = grp(body, 0, 1.82, 0);
  ball(headG, 0, 0, 0, 0.19, skin, 0.92, 1.08, 0.95);
  for (const x of [-0.068, 0.068]) {
    ball(headG, x, 0.02, 0.165, 0.042, white, 1.2, 0.85, 0.5);
    ball(headG, x, 0.02, 0.187, 0.022, 0x2f7f9f);
    ball(headG, x, 0.02, 0.206, 0.01, 0x111111);
    ball(headG, x, 0.085, 0.17, 0.03, hair, 1.7, 0.25, 0.5);
    ball(headG, x * 1.5, -0.05, 0.15, 0.028, 0xe98a8a, 1, 0.6, 0.3);
  }
  ball(headG, 0, -0.025, 0.185, 0.018, skin);
  ball(headG, 0, -0.085, 0.165, 0.035, 0xc8324f, 1.3, 0.5, 0.6);
  ball(headG, 0, 0.06, -0.035, 0.21, hair, 1, 1.05, 1);
  ball(headG, 0.07, 0.17, 0.08, 0.11, hair, 1.3, 0.6, 1);

  const mane = grp(headG, 0, 0, -0.11);
  ball(mane, 0, -0.22, -0.02, 0.17, hair, 1.25, 2, 0.7);
  for (const x of [-0.18, 0.18]) {
    ball(mane, x, -0.2, 0.09, 0.085, hair, 1, 2.8, 1);
    ball(mane, x * 0.9, -0.45, 0.08, 0.09, hair);
  }

  me.scale.setScalar(0.95);

  let phase = 0;
  let blend = 0;
  let waveTimer = 0;

  function setDressColor(hex) {
    dressMeshes.forEach((m) => m.material && m.material.color && m.material.color.setHex(hex));
  }

  function triggerWave() {
    waveTimer = 1.4;
  }

  function animate(dt, moving, t, pos) {
    blend += ((moving ? 1 : 0) - blend) * 0.15;
    const stair = inStairs(pos.x, pos.z) ? 1 : 0;
    if (moving) phase += dt * (stair ? 8 : 9.5);

    legs.forEach((l, i) => {
      const s = Math.sin(phase + i * Math.PI);
      const c = Math.max(0, Math.cos(phase + i * Math.PI));
      l.top.rotation.x = -(s * 0.5 + stair * c * 0.5) * blend;
      l.low.rotation.x = c * (0.7 + stair * 0.6) * blend;
    });
    arms.forEach((l, i) => {
      l.top.rotation.x = Math.sin(phase + i * Math.PI) * 0.45 * blend;
      l.low.rotation.x = -0.15 - 0.25 * blend;
      l.top.rotation.z = (i === 0 ? -1 : 1) * 0.12;
    });

    if (waveTimer > 0) {
      waveTimer = Math.max(0, waveTimer - dt);
      const p = Math.sin((waveTimer / 1.4) * Math.PI);
      arms[1].top.rotation.z = 2.55 * p + 0.12;
      arms[1].low.rotation.z = Math.sin(t * 16) * 0.45 * p;
      body.rotation.y = Math.sin((1 - waveTimer / 1.4) * Math.PI * 2) * 0.65 * p;
    } else {
      arms[1].low.rotation.z *= 0.85;
      body.rotation.y *= 0.85;
    }

    body.position.y = Math.abs(Math.sin(phase)) * 0.04 * blend + Math.sin(t * 2) * 0.006;
    body.rotation.x = stair * blend * 0.1;
    headG.rotation.y = Math.sin(t * 0.7) * 0.3 * (1 - blend);
    mane.rotation.x = 0.12 * blend + Math.sin(phase * 2) * 0.03 * blend;
  }

  return { me, animate, setDressColor, triggerWave };
}
