import { mat, brassMat, white, gold } from './materials.js';

function lathe(pts, segs = 24) {
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(Math.max(0.002, x), y)),
    segs
  );
}

function tube(pts, radius, tubularSegs = 24, radialSegs = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
}

// Sculpted articulated 3D doll built with Lathe, Tube, and Torus silhouettes
export function createCharacter(scene, inStairs) {
  const me = new THREE.Group();
  const body = new THREE.Group();
  scene.add(me);
  me.add(body);

  const skin = 0xedc09c;
  const hair = 0x5c2619;
  const shoe = 0x7d1642;
  const dressHex = 0xc2185b;

  const dressMat = new THREE.MeshStandardMaterial({
    color: dressHex,
    roughness: 0.58,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfff5f8,
    roughness: 0.72,
    metalness: 0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hair,
    roughness: 0.42,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skin,
    roughness: 0.62,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: shoe,
    roughness: 0.28,
    metalness: 0.12,
  });
  const goldMat = brassMat();

  const addM = (geo, material, x, y, z, p) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const grp = (p, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };

  // Sculpted leg (tapered thigh -> rounded knee -> calf -> ankle -> Mary-Jane heel!)
  function sculptLeg(p, x, y) {
    const top = grp(p, x, y, 0);
    addM(
      lathe([
        [0.058, -0.46],
        [0.068, -0.32],
        [0.078, -0.16],
        [0.088, -0.02],
        [0.072, 0.05],
      ], 20),
      skinMat,
      0,
      0,
      0,
      top
    );
    const low = grp(top, 0, -0.46, 0);
    addM(new THREE.SphereGeometry(0.058, 16, 12), skinMat, 0, 0, 0, low);
    addM(
      lathe([
        [0.038, -0.46],
        [0.046, -0.32],
        [0.064, -0.14],
        [0.058, 0],
      ], 20),
      skinMat,
      0,
      0,
      0,
      low
    );
    // Rounded Mary-Jane shoe with delicate strap and heel
    const foot = grp(low, 0, -0.48, 0.035);
    const sole = addM(new THREE.SphereGeometry(0.068, 18, 12), shoeMat, 0, 0.01, 0.035, foot);
    sole.scale.set(0.95, 0.65, 1.65);
    const strap = addM(new THREE.TorusGeometry(0.052, 0.012, 8, 18, Math.PI), shoeMat, 0, 0.045, 0.01, foot);
    strap.rotation.z = 0;
    addM(new THREE.CylinderGeometry(0.02, 0.012, 0.09, 12), shoeMat, 0, -0.02, -0.055, foot);
    return { top, low };
  }

  const legs = [-0.105, 0.105].map((x) => sculptLeg(body, x, 0.99));

  // Sculpted hourglass bodice + flared pleated skirt (LatheGeometry!)
  const skirt = addM(
    lathe([
      [0.44, 0.56],
      [0.41, 0.62],
      [0.36, 0.72],
      [0.27, 0.88],
      [0.18, 1.04],
      [0.135, 1.12],
    ], 32),
    dressMat,
    0,
    0,
    0,
    body
  );
  skirt.castShadow = true;

  // Delicate scalloped white lace hem around the skirt bottom
  const hem = addM(new THREE.TorusGeometry(0.425, 0.026, 10, 32), trimMat, 0, 0.57, 0, body);
  hem.rotation.x = Math.PI / 2;

  // Sculpted waist bodice
  addM(
    lathe([
      [0.135, 1.11],
      [0.145, 1.2],
      [0.19, 1.32],
      [0.205, 1.42],
      [0.14, 1.5],
      [0.068, 1.52],
    ], 28),
    dressMat,
    0,
    0,
    0,
    body
  );

  // Sweetheart lace collar & gold waist sash with sculpted bow
  const collar = addM(new THREE.TorusGeometry(0.115, 0.022, 10, 24), trimMat, 0, 1.495, 0.01, body);
  collar.rotation.x = Math.PI / 2 + 0.15;

  const sash = addM(new THREE.TorusGeometry(0.142, 0.028, 12, 28), goldMat, 0, 1.12, 0, body);
  sash.rotation.x = Math.PI / 2;
  // Back bow loops
  for (const s of [-1, 1]) {
    const loop = addM(new THREE.TorusGeometry(0.055, 0.016, 8, 16), goldMat, s * 0.055, 1.13, -0.155, body);
    loop.rotation.y = s * 0.35;
  }

  // Smooth sculpted neck
  addM(
    lathe([
      [0.068, 1.49],
      [0.052, 1.57],
      [0.058, 1.67],
    ], 18),
    skinMat,
    0,
    0,
    0,
    body
  );

  // Sculpted arms with puff sleeves & rounded hands
  function sculptArm(p, side) {
    const top = grp(p, side * 0.215, 1.45, 0);
    // Puff sleeve
    const puff = addM(new THREE.SphereGeometry(0.092, 18, 14), dressMat, side * 0.015, 0, 0, top);
    puff.scale.set(1.05, 0.92, 1.0);
    const cuff = addM(new THREE.TorusGeometry(0.056, 0.014, 8, 18), trimMat, side * 0.01, -0.06, 0, top);
    cuff.rotation.x = Math.PI / 2;
    // Upper arm
    addM(
      lathe([
        [0.042, -0.3],
        [0.048, -0.15],
        [0.054, -0.04],
      ], 16),
      skinMat,
      0,
      0,
      0,
      top
    );
    const low = grp(top, 0, -0.3, 0);
    addM(new THREE.SphereGeometry(0.042, 14, 10), skinMat, 0, 0, 0, low);
    // Forearm
    addM(
      lathe([
        [0.032, -0.28],
        [0.038, -0.14],
        [0.042, 0],
      ], 16),
      skinMat,
      0,
      0,
      0,
      low
    );
    // Dainty rounded hand
    const hand = addM(new THREE.SphereGeometry(0.042, 14, 12), skinMat, 0, -0.31, 0.01, low);
    hand.scale.set(0.85, 1.15, 0.72);
    top.rotation.z = side * 0.14;
    return { top, low };
  }
  const arms = [-1, 1].map((s) => sculptArm(body, s));

  // Sculpted expressive head
  const headG = grp(body, 0, 1.82, 0);
  const cranium = addM(new THREE.SphereGeometry(0.205, 28, 22), skinMat, 0, 0.01, 0, headG);
  cranium.scale.set(0.92, 1.05, 0.96);

  // Cute ears
  for (const s of [-1, 1]) {
    const ear = addM(new THREE.SphereGeometry(0.038, 12, 10), skinMat, s * 0.185, -0.01, 0, headG);
    ear.scale.set(0.55, 1.0, 0.75);
    addM(new THREE.SphereGeometry(0.014, 10, 8), goldMat, s * 0.19, -0.045, 0.005, headG);
  }

  // Glossy expressive eyes with catchlight sparkles, lashes & blush
  const eyeWhite = new THREE.MeshStandardMaterial({ color: white, roughness: 0.12 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2d7b9b, roughness: 0.08 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.05 });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xf1949c, roughness: 0.85, transparent: true, opacity: 0.78 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xd1385b, roughness: 0.35 });

  for (const x of [-0.068, 0.068]) {
    const ew = addM(new THREE.SphereGeometry(0.044, 16, 12), eyeWhite, x, 0.025, 0.165, headG);
    ew.scale.set(1.12, 0.95, 0.45);
    addM(new THREE.SphereGeometry(0.024, 14, 10), irisMat, x, 0.022, 0.185, headG);
    addM(new THREE.SphereGeometry(0.012, 12, 8), pupilMat, x, 0.022, 0.203, headG);
    // Tiny eye glint sparkle
    addM(new THREE.SphereGeometry(0.006, 8, 8), eyeWhite, x + 0.009, 0.032, 0.21, headG);
    // Soft arched brow
    const brow = addM(new THREE.TorusGeometry(0.032, 0.006, 6, 12, Math.PI * 0.75), hairMat, x, 0.068, 0.175, headG);
    brow.rotation.z = Math.PI * 0.12;
    // Rosy cheek blush
    const cheek = addM(new THREE.SphereGeometry(0.034, 12, 10), blushMat, x * 1.6, -0.042, 0.15, headG);
    cheek.scale.set(1.15, 0.65, 0.35);
  }
  // Tiny sculpted button nose
  addM(new THREE.SphereGeometry(0.018, 12, 10), skinMat, 0, -0.022, 0.195, headG);
  // Warm curved smile
  const smile = addM(new THREE.TorusGeometry(0.032, 0.009, 8, 16, Math.PI * 0.85), lipMat, 0, -0.068, 0.17, headG);
  smile.rotation.z = Math.PI * 1.07;

  // Sculpted hair cap + curved side bangs
  const hairCap = addM(new THREE.SphereGeometry(0.218, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat, 0, 0.028, -0.025, headG);
  hairCap.rotation.x = -0.35;
  // Curved front bangs (TubeGeometry!)
  addM(tube([[-0.16, 0.11, 0.08], [-0.06, 0.18, 0.15], [0.06, 0.16, 0.16], [0.16, 0.09, 0.09]], 0.052, 20, 10), hairMat, 0, 0, 0, headG);

  // Cute sculpted hair bow on top
  const bowG = grp(headG, 0.09, 0.21, 0.03);
  bowG.rotation.z = -0.25;
  for (const s of [-1, 1]) {
    const bLoop = addM(new THREE.TorusGeometry(0.042, 0.015, 8, 16), dressMat, s * 0.04, 0, 0, bowG);
    bLoop.rotation.y = s * 0.3;
  }
  addM(new THREE.SphereGeometry(0.022, 10, 8), goldMat, 0, 0, 0.01, bowG);

  // Flowing sculpted curved ponytail & side locks (TubeGeometry!)
  const mane = grp(headG, 0, 0.02, -0.14);
  addM(tube([[0, 0.04, 0], [0, -0.14, -0.08], [0, -0.38, -0.11], [0, -0.58, -0.04]], 0.115, 22, 12), hairMat, 0, 0, 0, mane);
  for (const s of [-1, 1]) {
    addM(tube([[s * 0.14, 0.02, 0.06], [s * 0.2, -0.18, 0.04], [s * 0.18, -0.4, 0.08], [s * 0.14, -0.5, 0.1]], 0.048, 18, 10), hairMat, 0, 0, 0, mane);
  }

  me.scale.setScalar(0.95);

  let phase = 0;
  let blend = 0;
  let waveTimer = 0;

  function setDressColor(hex) {
    dressMat.color.setHex(hex);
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
      l.top.rotation.x = Math.sin(phase + i * Math.PI) * 0.42 * blend;
      l.low.rotation.x = -0.15 - 0.25 * blend;
      l.top.rotation.z = (i === 0 ? -1 : 1) * 0.14;
    });

    if (waveTimer > 0) {
      waveTimer = Math.max(0, waveTimer - dt);
      const p = Math.sin((waveTimer / 1.4) * Math.PI);
      arms[1].top.rotation.z = 2.55 * p + 0.14;
      arms[1].low.rotation.z = Math.sin(t * 16) * 0.45 * p;
      body.rotation.y = Math.sin((1 - waveTimer / 1.4) * Math.PI * 2) * 0.65 * p;
    } else {
      arms[1].low.rotation.z *= 0.85;
      body.rotation.y *= 0.85;
    }

    body.position.y = Math.abs(Math.sin(phase)) * 0.04 * blend + Math.sin(t * 2) * 0.006;
    body.rotation.x = stair * blend * 0.1;
    headG.rotation.y = Math.sin(t * 0.7) * 0.28 * (1 - blend);
    mane.rotation.x = 0.14 * blend + Math.sin(phase * 2) * 0.04 * blend;
  }

  return { me, animate, setDressColor, triggerWave };
}
