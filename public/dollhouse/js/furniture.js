import { mat, brassMat, white, wood, gold, dark } from './materials.js';

function lathe(pts, segs = 14) {
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(Math.max(0.002, x), y)),
    Math.min(segs, 16)
  );
}

function tube(pts, radius, tubularSegs = 12, radialSegs = 6) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, Math.min(tubularSegs, 14), radius, Math.min(radialSegs, 7), false);
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  const rr = Math.min(r, hw, hh);
  s.moveTo(-hw + rr, -hh);
  s.lineTo(hw - rr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr);
  s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr);
  s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  return s;
}

function extrudeRounded(w, h, d, r = 0.12, bevel = 0.05) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth: d,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 5,
  });
  geo.center();
  return geo;
}

function place(parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Turned wooden furniture leg (LatheGeometry!)
export function turnedLeg(h, r = 0.065) {
  return lathe([
    [r * 0.65, 0],
    [r * 0.95, h * 0.12],
    [r * 0.55, h * 0.28],
    [r * 1.1, h * 0.52],
    [r * 0.62, h * 0.72],
    [r * 0.95, h * 0.92],
    [r * 0.85, h],
  ], 16);
}

// Plush Sculpted Velvet Sofa
export function buildSofa(scene, L, x, z, color = 0x3f6f8f) {
  const g = new THREE.Group();
  g.position.set(x, L, z);
  const fabric = new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x4b7fa1, roughness: 0.74 });
  const legMat = brassMat();
  const pillowMat = new THREE.MeshStandardMaterial({ color: gold, roughness: 0.68 });
  const rosePillow = new THREE.MeshStandardMaterial({ color: 0xe890a4, roughness: 0.72 });

  // Turned brass-tipped legs
  for (const lx of [-1.48, 1.48]) {
    for (const lz of [-0.46, 0.46]) {
      place(g, turnedLeg(0.24, 0.06), legMat, lx, 0, lz);
    }
  }
  // Curved plush seat base
  place(g, extrudeRounded(3.3, 0.34, 1.05, 0.16, 0.08), fabric, 0, 0.42, 0);
  // Two plump seat cushions
  for (const cx of [-0.74, 0.74]) {
    place(g, extrudeRounded(1.38, 0.22, 0.95, 0.12, 0.06), cushionMat, cx, 0.66, 0.05);
  }
  // Rounded scalloped backrest
  place(g, extrudeRounded(3.32, 0.92, 0.28, 0.24, 0.08), fabric, 0, 1.06, -0.45);
  // Rolled curved armrests
  for (const ax of [-1.62, 1.62]) {
    place(g, new THREE.CylinderGeometry(0.22, 0.22, 1.15, 20), fabric, ax, 0.78, 0, Math.PI / 2, 0, 0);
    place(g, extrudeRounded(0.28, 0.42, 1.05, 0.1, 0.05), fabric, ax, 0.56, 0);
  }
  // Soft plump throw pillows
  const p1 = place(g, new THREE.SphereGeometry(0.32, 18, 14), pillowMat, -1.05, 0.98, -0.18, 0.18, 0.28, -0.2);
  p1.scale.set(1.05, 0.95, 0.48);
  const p2 = place(g, new THREE.SphereGeometry(0.3, 18, 14), rosePillow, 1.02, 0.96, -0.18, 0.15, -0.32, 0.18);
  p2.scale.set(1.05, 0.92, 0.48);

  scene.add(g);
  return g;
}

// Sculpted Dining Chair with curved backrest & turned legs
export function buildDiningChair(scene, L, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, L, z);
  g.rotation.y = rotY;
  const wMat = mat(wood);
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xb83b5e, roughness: 0.72 });

  for (const lx of [-0.24, 0.24]) {
    for (const lz of [-0.24, 0.24]) {
      place(g, turnedLeg(0.46, 0.036), wMat, lx, 0, lz);
    }
  }
  // Plush rounded seat cushion
  place(g, extrudeRounded(0.56, 0.1, 0.54, 0.12, 0.035), seatMat, 0, 0.5, 0);
  // Curved arched backrest frame (TubeGeometry!)
  place(g, tube([[-0.25, 0.52, -0.24], [-0.26, 0.95, -0.28], [0, 1.18, -0.3], [0.26, 0.95, -0.28], [0.25, 0.52, -0.24]], 0.042, 24, 10), wMat, 0, 0, 0);
  // Inner backrest cushion pad
  const pad = place(g, new THREE.SphereGeometry(0.22, 16, 12), seatMat, 0, 0.92, -0.26);
  pad.scale.set(1.05, 0.85, 0.28);

  scene.add(g);
  return g;
}

// Sculpted Dining / Side Table with turned legs & beveled top
export function buildTable(scene, L, x, z, w, d, h, color = wood) {
  const g = new THREE.Group();
  g.position.set(x, L, z);
  const wMat = mat(color);
  // Beveled smooth tabletop
  place(g, extrudeRounded(w, 0.11, d, Math.min(0.22, Math.min(w, d) * 0.25), 0.035), wMat, 0, h + 0.05, 0);
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      place(g, turnedLeg(h, 0.055), wMat, i * (w / 2 - 0.18), 0, j * (d / 2 - 0.18));
    }
  }
  scene.add(g);
  return g;
}

// Sculpted Four-Poster Bed with arched headboard, puffed duvet & plump pillows
export function buildBed(scene, L, x, z) {
  const g = new THREE.Group();
  g.position.set(x, L, z);
  const wMat = mat(wood);
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.78 });
  const duvetMat = new THREE.MeshStandardMaterial({ color: 0x7b6bb0, roughness: 0.76 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf4c4cf, roughness: 0.74 });
  const gMat = brassMat();

  // Four turned posts with golden finials
  for (const px of [-1.22, 1.22]) {
    for (const pz of [-1.45, 1.45]) {
      const h = pz < 0 ? 2.15 : 1.2;
      place(g, turnedLeg(h, 0.075), wMat, px, 0, pz);
      place(g, new THREE.SphereGeometry(0.11, 16, 12), gMat, px, h + 0.09, pz);
    }
  }
  // Curved arched headboard
  place(g, extrudeRounded(2.38, 1.32, 0.12, 0.35, 0.04), wMat, 0, 1.15, -1.45);
  // Base frame + plush mattress
  place(g, extrudeRounded(2.42, 0.38, 2.86, 0.12, 0.04), wMat, 0, 0.36, 0);
  place(g, extrudeRounded(2.26, 0.28, 2.72, 0.14, 0.06), sheetMat, 0, 0.7, 0);
  // Puffed curved duvet blanket with folded white turn-down lip
  place(g, extrudeRounded(2.34, 0.2, 1.75, 0.22, 0.08), duvetMat, 0, 0.9, 0.44);
  place(g, new THREE.CylinderGeometry(0.12, 0.12, 2.3, 18), sheetMat, 0, 0.94, -0.45, 0, 0, Math.PI / 2);
  // Two plump layered pillows
  for (const px of [-0.52, 0.52]) {
    const pil = place(g, new THREE.SphereGeometry(0.42, 18, 14), sheetMat, px, 1.0, -1.0);
    pil.scale.set(1.18, 0.42, 0.78);
    const accent = place(g, new THREE.SphereGeometry(0.28, 16, 12), pillowMat, px, 1.08, -0.78, 0.25, 0, 0);
    accent.scale.set(1.1, 0.48, 0.65);
  }

  scene.add(g);
  return g;
}

// Sculpted Clawfoot Porcelain Bathtub with curved brass gooseneck faucet & bubbles
export function buildBathtub(scene, L, x, z) {
  const g = new THREE.Group();
  g.position.set(x, L, z);
  const porc = new THREE.MeshStandardMaterial({ color: 0xfbfdff, roughness: 0.12, metalness: 0.04 });
  const water = new THREE.MeshStandardMaterial({ color: 0x7cc6e0, roughness: 0.08, transparent: true, opacity: 0.85 });
  const brass = brassMat();

  // Golden claw feet
  for (const fx of [-0.88, 0.88]) {
    for (const fz of [-0.46, 0.46]) {
      place(g, new THREE.SphereGeometry(0.11, 14, 10), brass, fx, 0.1, fz);
      place(g, turnedLeg(0.2, 0.055), brass, fx, 0.05, fz);
    }
  }
  // Smooth curved porcelain basin stretched along X
  const tub = place(
    g,
    lathe([
      [0.42, 0.2],
      [0.54, 0.3],
      [0.62, 0.56],
      [0.66, 0.82],
      [0.72, 0.88],
      [0.62, 0.9],
      [0.56, 0.82],
      [0.48, 0.36],
      [0.02, 0.32],
    ], 28),
    porc,
    0,
    0,
    0
  );
  tub.scale.set(1.75, 1, 1.05);

  // Shimmering water surface
  const ws = place(g, new THREE.CylinderGeometry(0.55, 0.55, 0.03, 24), water, 0, 0.78, 0);
  ws.scale.set(1.72, 1, 0.96);

  // Soap bubbles cluster
  for (let i = 0; i < 6; i++) {
    place(g, new THREE.SphereGeometry(0.12 + (i % 3) * 0.04, 14, 10), porc, -0.5 + i * 0.18, 0.84, (i % 2 ? 0.14 : -0.1));
  }

  // Curved brass gooseneck faucet (TubeGeometry!)
  place(g, tube([[1.08, 0.75, 0], [1.14, 1.28, 0], [0.92, 1.42, 0], [0.76, 1.22, 0]], 0.042, 20, 10), brass, 0, 0, 0);
  place(g, new THREE.CylinderGeometry(0.06, 0.08, 0.12, 14), brass, 1.08, 0.8, 0);

  scene.add(g);
  return g;
}

// Sculpted Rocking Baby Crib / Cradle with curved runners & turned slats
export function buildCrib(scene, L, x, z) {
  const g = new THREE.Group();
  g.position.set(x, L, z);
  const frame = new THREE.MeshStandardMaterial({ color: 0xfffaf6, roughness: 0.52 });
  const mattress = new THREE.MeshStandardMaterial({ color: 0x9fd3c7, roughness: 0.78 });
  const canopy = new THREE.MeshStandardMaterial({ color: 0xf5c6d6, roughness: 0.8, transparent: true, opacity: 0.72, side: THREE.DoubleSide });

  // Curved rocking runners
  for (const rx of [-0.72, 0.72]) {
    place(g, tube([[rx, 0.16, -0.58], [rx, 0.04, -0.25], [rx, 0.04, 0.25], [rx, 0.16, 0.58]], 0.045, 16, 10), frame, 0, 0, 0);
  }
  // Curved crib tray & mattress
  place(g, extrudeRounded(1.66, 0.2, 1.04, 0.14, 0.04), frame, 0, 0.44, 0);
  place(g, extrudeRounded(1.5, 0.18, 0.9, 0.12, 0.04), mattress, 0, 0.58, 0);
  // Corner posts + top rail
  for (const px of [-0.78, 0.78]) {
    for (const pz of [-0.46, 0.46]) {
      place(g, turnedLeg(0.95, 0.042), frame, px, 0.15, pz);
    }
  }
  for (const pz of [-0.46, 0.46]) {
    place(g, new THREE.CylinderGeometry(0.036, 0.036, 1.6, 14), frame, 0, 1.08, pz, 0, 0, Math.PI / 2);
    for (let sx = -0.62; sx <= 0.64; sx += 0.25) {
      place(g, new THREE.CylinderGeometry(0.02, 0.02, 0.58, 10), frame, sx, 0.78, pz);
    }
  }
  // Curved blush canopy arch
  place(g, new THREE.TorusGeometry(0.68, 0.025, 8, 22, Math.PI), canopy, 0, 1.12, -0.46);

  scene.add(g);
  return g;
}

// Sculpted Ceramic Teapot (Lathe body + curved spout + loop handle!)
export function buildTeapot(scene, L, x, y, z, color = 0x5b8fc9) {
  const g = new THREE.Group();
  g.position.set(x, L + y, z);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.08 });
  place(g, lathe([[0.08, 0], [0.18, 0.06], [0.22, 0.18], [0.16, 0.3], [0.09, 0.34], [0.11, 0.37], [0.03, 0.41]], 20), m, 0, 0, 0);
  // Spout
  place(g, tube([[0.16, 0.14, 0], [0.28, 0.22, 0], [0.33, 0.34, 0]], 0.032, 12, 8), m, 0, 0, 0);
  // Loop handle
  place(g, tube([[-0.16, 0.28, 0], [-0.31, 0.26, 0], [-0.3, 0.12, 0], [-0.16, 0.1, 0]], 0.024, 14, 8), m, 0, 0, 0);
  scene.add(g);
  return g;
}

// Sculpted Cute Plush Teddy Bear
export function buildTeddy(scene, L, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, L + y, z);
  const fur = new THREE.MeshStandardMaterial({ color: 0xb98a62, roughness: 0.92 });
  const snout = new THREE.MeshStandardMaterial({ color: 0xecd2b8, roughness: 0.85 });
  const bow = new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.7 });
  const nose = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.3 });

  const tummy = place(g, new THREE.SphereGeometry(0.32, 18, 14), fur, 0, 0.3, 0);
  tummy.scale.set(1.0, 1.12, 0.9);
  place(g, new THREE.SphereGeometry(0.24, 18, 14), fur, 0, 0.74, 0.02);
  for (const s of [-1, 1]) {
    place(g, new THREE.SphereGeometry(0.088, 12, 10), fur, s * 0.18, 0.95, 0);
    place(g, new THREE.SphereGeometry(0.095, 12, 10), fur, s * 0.28, 0.42, 0.08);
    place(g, new THREE.SphereGeometry(0.11, 12, 10), fur, s * 0.16, 0.1, 0.22);
    place(g, new THREE.SphereGeometry(0.028, 10, 8), nose, s * 0.08, 0.79, 0.23);
  }
  place(g, new THREE.SphereGeometry(0.095, 14, 10), snout, 0, 0.69, 0.22);
  place(g, new THREE.SphereGeometry(0.036, 10, 8), nose, 0, 0.72, 0.3);
  place(g, new THREE.TorusGeometry(0.16, 0.032, 8, 18), bow, 0, 0.56, 0, Math.PI / 2);
  scene.add(g);
  return g;
}
