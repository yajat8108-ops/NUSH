'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Human, Pose } from './sm3d/characters';
import { box, disposeTree, glow, lights, lit, mesh, sky, std, tree, V } from './sm3d/kit';
import { clock, motes, blob } from './sm3d/fx';
import { surface, textTex } from './sm3d/textures';
import { ResolvedFit } from './sm3d/types';

export type LocationId = 'audi' | 'library' | 'campus' | 'rooftop';

interface SceneBuilder3DProps {
  location: LocationId;
  outfit: ResolvedFit;
  pose: Pose;
  propsList: string[];
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

function addSign(parent: THREE.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, bg = '#0f2347', fg = '#ffffff') {
  const mat = new THREE.MeshStandardMaterial({
    map: textTex([text], { bg, fg, w: 512, h: 128, size: 38, font: 'ui-sans-serif, system-ui, sans-serif' }),
    roughness: 0.4,
    emissive: new THREE.Color(bg),
    emissiveIntensity: 0.25,
  });
  const m = mesh(new THREE.BoxGeometry(w, h, 0.08), mat, x, y, z, parent, false);
  return m;
}

function addStringLights(parent: THREE.Object3D, x1: number, x2: number, y: number, z: number, sag = 0.45, count = 11) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const px = THREE.MathUtils.lerp(x1, x2, t);
    const py = y - Math.sin(t * Math.PI) * sag;
    pts.push(V(px, py, z));
    const bulb = mesh(new THREE.SphereGeometry(0.065, 10, 8), lit(0xffdfa0, 2.2), px, py - 0.04, z, parent, false);
    const g = glow(0xffcf7a, 0.65, 0.48);
    g.position.copy(bulb.position);
    parent.add(g);
  }
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 6, false),
    std(0x201a24, 0.9)
  );
  parent.add(cable);
}

// Accurate VIT Bhopal architectural locations
function buildLocation(id: LocationId, scene: THREE.Scene) {
  const group = new THREE.Group();
  const concrete = surface('paving', '#8b909a', 8, 6);
  const crispWhite = std(0xebeff5, 0.55);
  const vitBlue = std(0x0d2b5c, 0.45, 0.15);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x6ea8d8, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.62,
  });
  const warmGlass = new THREE.MeshStandardMaterial({
    color: 0xffe4b3, emissive: 0xffb95c, emissiveIntensity: 0.85, roughness: 0.25,
  });

  if (id === 'audi') {
    // VIT Bhopal Open Audi — solid extruded curved amphitheatre bowl, paved stage, grass rim & stage truss
    sky(scene, 0x0a1126, 0x34244f, true);
    scene.fog = new THREE.FogExp2(0x1b1732, 0.022);
    lights(scene, { sky: 0xa4bcff, ground: 0x322030, hemi: 1.0, key: 0xffd7ab, keyI: 1.45, from: [5, 11, 8], area: 16 });

    // Surrounding landscaped grass ground
    const lawn = mesh(new THREE.PlaneGeometry(46, 46), surface('grass', '#2d5434', 12, 12), 0, -0.08, 0, group, false);
    lawn.rotation.x = -Math.PI / 2;
    lawn.receiveShadow = true;

    // Circular stone-paved stage plaza
    const stage = mesh(new THREE.CylinderGeometry(4.6, 4.85, 0.16, 48), concrete, 0, -0.08, 0, group, false);
    stage.receiveShadow = true;
    const trim = mesh(new THREE.TorusGeometry(4.62, 0.07, 8, 56), vitBlue, 0, 0.01, 0, group, false);
    trim.rotation.x = Math.PI / 2;

    // Solid curved amphitheatre tiers using ExtrudeGeometry (no pie-slice artifacts!)
    const stoneA = std(0x9a8f84, 0.86);
    const stoneB = std(0xb3a79a, 0.82);
    const coping = std(0xe6dfd6, 0.65);
    const arcStart = Math.PI * 0.14;
    const arcEnd = Math.PI * 0.86;

    const makeTier = (innerR: number, outerR: number, height: number, mat: THREE.Material) => {
      const sh = new THREE.Shape();
      sh.absarc(0, 0, outerR, arcStart, arcEnd, false);
      sh.absarc(0, 0, innerR, arcEnd, arcStart, true);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: height, bevelEnabled: false, curveSegments: 36 });
      // Map shape XY onto world XZ facing back behind the characters (-Z)
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, mat);
      m.position.y = -0.08;
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    };

    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const innerR = 4.65 + i * 0.92;
      const outerR = innerR + 0.96;
      const h = 0.42 + i * 0.42;
      makeTier(innerR, outerR, h, i % 2 === 0 ? stoneA : stoneB);
      // Thin crisp light-stone top lip on each step
      const lip = new THREE.Shape();
      lip.absarc(0, 0, innerR + 0.22, arcStart, arcEnd, false);
      lip.absarc(0, 0, innerR - 0.03, arcEnd, arcStart, true);
      lip.closePath();
      const lipGeo = new THREE.ExtrudeGeometry(lip, { depth: 0.06, bevelEnabled: false, curveSegments: 36 });
      lipGeo.rotateX(-Math.PI / 2);
      const lm = new THREE.Mesh(lipGeo, coping);
      lm.position.y = h - 0.08;
      lm.receiveShadow = true;
      group.add(lm);
    }

    // Warm low campus bollard lights along the curved front rim
    for (let i = 0; i < 7; i++) {
      const ang = THREE.MathUtils.lerp(arcStart + 0.14, arcEnd - 0.14, i / 6);
      const bx = Math.cos(ang) * 4.55;
      const bz = -Math.sin(ang) * 4.55;
      mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.52, 10), std(0x232732, 0.6, 0.4), bx, 0.26, bz, group);
      const cap = mesh(new THREE.SphereGeometry(0.07, 10, 8), lit(0xffdca0, 2.2), bx, 0.56, bz, group, false);
      const bg = glow(0xffc970, 0.85, 0.45);
      bg.position.copy(cap.position);
      group.add(bg);
    }

    // Steel stage-light truss pillars flanking the Open Audi
    const trussMat = std(0x2e3340, 0.45, 0.65);
    [-4.35, 4.35].forEach((tx) => {
      mesh(new THREE.BoxGeometry(0.18, 4.6, 0.18), trussMat, tx, 2.3, -2.4, group);
      const spot = mesh(new THREE.SphereGeometry(0.14, 10, 8), lit(0xffe1b0, 2.0), tx, 4.5, -2.25, group, false);
      const sg = glow(0xffcfa0, 1.35, 0.45);
      sg.position.copy(spot.position);
      group.add(sg);
    });
    mesh(new THREE.BoxGeometry(8.9, 0.16, 0.16), trussMat, 0, 4.55, -2.4, group);

    // Modern concrete/glass VIT Bhopal Academic Block behind the bowl
    mesh(box(13.5, 5.4, 1.6, 0.08), std(0x747b86, 0.78), 0, 3.8, -12.6, group);
    mesh(new THREE.BoxGeometry(13.6, 0.48, 1.7), vitBlue, 0, 6.25, -12.6, group, false);
    for (let i = -4; i <= 4; i++) {
      mesh(new THREE.BoxGeometry(0.95, 1.15, 0.08), i % 3 === 0 ? warmGlass : glass, i * 1.32, 4.45, -11.76, group, false);
      mesh(new THREE.BoxGeometry(0.95, 1.05, 0.08), i % 2 === 0 ? warmGlass : glass, i * 1.32, 2.9, -11.76, group, false);
    }
    addSign(group, 'VIT BHOPAL · OPEN AUDI', 5.2, 0.8, 0, 5.65, -11.68, '#0d2b5c', '#ffffff');

    // Warm fest fairy lights draped overhead & surrounding trees
    addStringLights(group, -4.3, 4.3, 4.45, -2.4, 0.48, 11);
    addStringLights(group, -5.2, 5.2, 3.85, 2.2, 0.42, 10);
    group.add(tree(-6.6, -4.2, 3.8, 0.35), tree(6.7, -4.0, 3.9, 0.4), tree(-8.2, -7.8, 4.2, 0.3), tree(8.1, -7.6, 4.1, 0.38));
    group.add(motes(0xffd0a8));
  } else if (id === 'library') {
    // VIT Bhopal Central Library — warm wood reading desks, open-access stacks, crisp white/glass partitions
    sky(scene, 0x162236, 0x263a52, false);
    scene.fog = new THREE.FogExp2(0x1b2638, 0.025);
    lights(scene, { sky: 0xffe8cc, ground: 0x3b2c24, hemi: 1.05, key: 0xffe0b2, keyI: 1.5, from: [3, 9, 6], area: 12 });

    // Polished terrazzo floor
    const fl = mesh(new THREE.BoxGeometry(16, 0.2, 12), surface('paving', '#c7beb2', 8, 6), 0, -0.1, 0, group, false);
    fl.receiveShadow = true;

    // Back wall with AB-1 style glass corridor bays & midnight-blue stripe
    mesh(box(15, 5.6, 0.3, 0.04), crispWhite, 0, 2.8, -4.8, group);
    mesh(new THREE.BoxGeometry(15, 0.38, 0.34), vitBlue, 0, 4.9, -4.78, group, false);
    addSign(group, 'CENTRAL LIBRARY · AB-1', 4.6, 0.72, 0, 4.15, -4.55, '#0d2b5c', '#ffe8a8');

    // Tall wooden open-access book stacks
    const wood = surface('wood', '#6e472f', 2, 3);
    const bookCols = [0x9e3a52, 0x2b5d87, 0xc7923e, 0x4b7f62, 0x6f5b95, 0xd1754f];
    [-4.3, -2.2, 2.2, 4.3].forEach((sx, si) => {
      mesh(box(1.75, 3.6, 0.45, 0.03), wood, sx, 1.8, -4.2, group);
      for (let r = 0; r < 4; r++) {
        for (let b = 0; b < 5; b++) {
          mesh(
            new THREE.BoxGeometry(0.24, 0.48, 0.28),
            std(bookCols[(si + r + b) % bookCols.length], 0.75),
            sx - 0.56 + b * 0.28, 0.65 + r * 0.78, -3.96, group, false
          );
        }
      }
    });

    // Glass atrium window in center
    mesh(new THREE.BoxGeometry(2.2, 2.9, 0.08), glass, 0, 1.9, -4.62, group, false);
    // Warm wooden reading table behind characters
    mesh(box(3.8, 0.14, 1.2, 0.04), surface('wood', '#8a5a3a', 3, 2), 0, 0.78, -1.65, group);
    [-1.6, 1.6].forEach((lx) => mesh(box(0.14, 0.78, 0.9, 0.02), std(0x3a2a24, 0.7), lx, 0.39, -1.65, group));
    // Warm banker desk lamp
    mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 12), std(0xd4a442, 0.35, 0.6), -1.1, 0.89, -1.65, group);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), std(0xd4a442, 0.35, 0.6), -1.1, 1.08, -1.65, group);
    const lShade = mesh(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), lit(0xffcf7a, 1.9), -1.1, 1.26, -1.65, group, false);
    const lg = glow(0xffd580, 1.6, 0.45);
    lg.position.copy(lShade.position);
    group.add(lg);
    group.add(motes(0xffdf9e));
  } else if (id === 'campus') {
    // 8 PM Campus Route — concrete/white/glass Academic Block + colorful shipping-container cafe + streetlamps
    sky(scene, 0x0a0d22, 0x2a2346, true);
    scene.fog = new THREE.FogExp2(0x191730, 0.026);
    lights(scene, { sky: 0x8eaaff, ground: 0x251d2e, hemi: 0.85, key: 0xffc88c, keyI: 1.35, from: [-6, 10, 7], area: 14 });

    // Pedestrian stone walkway
    const path = mesh(new THREE.BoxGeometry(18, 0.2, 10), concrete, 0, -0.1, 0, group, false);
    path.receiveShadow = true;
    // White kerb edges
    [-2.4, 2.4].forEach((kz) => mesh(new THREE.BoxGeometry(18, 0.14, 0.2), crispWhite, 0, 0.04, kz, group, false));

    // Left: AB-1 concrete + white + tinted glass Academic Block
    mesh(box(7.2, 5.2, 2.4, 0.06), std(0x888f99, 0.72), -2.4, 2.6, -5.0, group);
    mesh(new THREE.BoxGeometry(7.3, 0.45, 2.5), vitBlue, -2.4, 4.9, -5.0, group, false);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        mesh(new THREE.BoxGeometry(1.25, 1.15, 0.1), (r + c) % 2 === 0 ? warmGlass : glass, -4.6 + c * 1.5, 1.7 + r * 1.65, -3.76, group, false);
      }
    }
    addSign(group, 'ACADEMIC BLOCK · AB-1', 4.0, 0.65, -2.4, 4.15, -3.72, '#0d2b5c', '#ffffff');

    // Right: VIT Bhopal's signature colorful recycled shipping-container cafe!
    const container = mesh(box(4.4, 2.35, 2.0, 0.04), std(0xc94959, 0.6), 4.0, 1.18, -4.4, group);
    container.castShadow = true;
    mesh(new THREE.BoxGeometry(4.42, 0.25, 2.06), crispWhite, 4.0, 2.35, -4.4, group, false);
    mesh(new THREE.BoxGeometry(2.6, 0.95, 0.08), warmGlass, 4.0, 1.25, -3.38, group, false);
    addSign(group, "DR. MORPHIN'S CAFE", 3.2, 0.52, 4.0, 2.7, -3.36, '#23172c', '#ffd97d');

    // Warm glowing campus pole streetlamps
    [-3.6, 3.6].forEach((lx) => {
      mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.7, 10), std(0x282d38, 0.6, 0.4), lx, 1.85, -2.15, group);
      const lamp = mesh(new THREE.SphereGeometry(0.18, 12, 10), lit(0xffdfa0, 2.4), lx, 3.75, -2.15, group, false);
      const lg = glow(0xffcf78, 1.9, 0.55);
      lg.position.copy(lamp.position);
      group.add(lg);
    });
    group.add(tree(-6.4, -3.6, 3.5, 0.3), tree(6.8, -3.4, 3.4, 0.35));
    group.add(motes(0xffb5c8));
  } else {
    // Starlit Rooftop — clean white/concrete parapet overlooking glowing distant blocks
    sky(scene, 0x050614, 0x261a44, true);
    scene.fog = new THREE.FogExp2(0x131028, 0.024);
    lights(scene, { sky: 0x99b3ff, ground: 0x2a1c38, hemi: 0.9, key: 0xffd1e6, keyI: 1.35, from: [4, 9, 7], area: 12 });

    const deck = mesh(new THREE.BoxGeometry(14, 0.25, 10), surface('paving', '#555866', 6, 5), 0, -0.12, 0, group, false);
    deck.receiveShadow = true;
    // Low parapet wall with white coping
    mesh(box(14, 0.92, 0.36, 0.04), std(0x6d717f, 0.78), 0, 0.46, -3.6, group);
    mesh(new THREE.BoxGeometry(14.1, 0.12, 0.48), crispWhite, 0, 0.95, -3.6, group, false);

    // Distant lit campus blocks on the horizon
    [-6.2, -2.4, 2.8, 6.2].forEach((bx, i) => {
      const h = 2.6 + (i % 2) * 1.5;
      mesh(new THREE.BoxGeometry(2.4, h, 1.8), std(0x1c1a30, 0.85), bx, h / 2 - 0.8, -9.5, group, false);
      for (let w = 0; w < 3; w++) {
        mesh(new THREE.BoxGeometry(0.4, 0.32, 0.05), warmGlass, bx - 0.65 + w * 0.65, h - 1.1, -8.58, group, false);
      }
    });

    // Overhead string lights & cozy glowing bench
    addStringLights(group, -5.0, 5.0, 3.8, -2.4, 0.55, 11);
    mesh(box(2.4, 0.12, 0.68, 0.04), surface('wood', '#7a5238', 2, 1), 0, 0.48, -1.65, group);
    [-0.95, 0.95].forEach((lx) => mesh(box(0.12, 0.48, 0.56, 0.02), std(0x282633, 0.6), lx, 0.24, -1.65, group));
    group.add(motes(0xd4c2ff));
  }

  scene.add(group);
  return group;
}

// 3D Props spawned dynamically around Yajat & Nush
function buildProps(propsList: string[]) {
  const g = new THREE.Group();
  const steam: THREE.Mesh[] = [];
  const slotPos: [number, number][] = [
    [-1.45, 0.48],
    [1.45, 0.48],
    [-1.12, 1.12],
    [1.12, 1.12],
    [0, 1.08],
    [-1.88, -0.18],
    [1.88, -0.18],
  ];

  const steamGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false });
  const addSteam = (parent: THREE.Object3D, baseY: number) => {
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(steamGeo, steamMat);
      puff.position.set((s - 1) * 0.06, baseY + s * 0.14, 0);
      puff.userData = { baseY, phase: s * 2.1, baseX: (s - 1) * 0.06 };
      parent.add(puff);
      steam.push(puff);
    }
  };

  propsList.forEach((id, i) => {
    const [px, pz] = slotPos[i % slotPos.length];
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    // Soft grounded contact shadow under each prop
    const sh = blob();
    sh.scale.setScalar(0.58);
    sh.position.y = 0.015;
    p.add(sh);

    if (id === 'maggi') {
      mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.19, 16), std(0xd93838, 0.38, 0.08), 0, 0.1, 0, p);
      mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.04, 16), std(0xffcf56, 0.68), 0, 0.19, 0, p, false);
      const chop = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8), std(0x7c4e2f, 0.65), 0.09, 0.26, 0, p, false);
      chop.rotation.z = 0.68;
      addSteam(p, 0.24);
    } else if (id === 'teddy') {
      const fur = std(0xb37c52, 0.92);
      const belly = std(0xd9b38c, 0.9);
      mesh(new THREE.SphereGeometry(0.22, 16, 14), fur, 0, 0.22, 0, p);
      mesh(new THREE.SphereGeometry(0.12, 12, 10), belly, 0, 0.21, 0.14, p, false);
      mesh(new THREE.SphereGeometry(0.16, 16, 14), std(0xc28b60, 0.92), 0, 0.48, 0, p);
      [-0.12, 0.12].forEach((ex) => mesh(new THREE.SphereGeometry(0.055, 10, 8), fur, ex, 0.61, 0, p));
      [-0.055, 0.055].forEach((ex) => mesh(new THREE.SphereGeometry(0.022, 8, 8), std(0x1f1612, 0.25), ex, 0.5, 0.14, p, false));
      mesh(new THREE.SphereGeometry(0.028, 8, 8), std(0x3a241c, 0.35), 0, 0.45, 0.155, p, false);
    } else if (id === 'books') {
      const cols = [0x9e3a52, 0x3b6e8c, 0xd4a442];
      cols.forEach((c, bi) => {
        const bk = mesh(box(0.42, 0.09, 0.3, 0.015), std(c, 0.72), 0, 0.045 + bi * 0.09, 0, p);
        bk.rotation.y = bi * 0.22;
      });
    } else if (id === 'chai') {
      mesh(new THREE.CylinderGeometry(0.12, 0.085, 0.2, 14), std(0xc47b52, 0.85), 0, 0.1, 0, p);
      mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 14), std(0x8c5230, 0.42), 0, 0.19, 0, p, false);
      addSteam(p, 0.24);
    } else if (id === 'airpods') {
      mesh(box(0.22, 0.18, 0.11, 0.045), std(0xf5f5f7, 0.18, 0.12), 0, 0.09, 0, p);
      mesh(new THREE.SphereGeometry(0.015, 8, 8), lit(0x4cd964, 2.2), 0, 0.1, 0.06, p, false);
    } else if (id === 'rose') {
      const stem = mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.48, 8), std(0x3a7d44, 0.7), 0, 0.24, 0, p);
      stem.rotation.z = 0.25;
      mesh(new THREE.SphereGeometry(0.105, 14, 12), std(0xd92650, 0.5), -0.06, 0.48, 0, p);
    } else if (id === 'letter') {
      mesh(box(0.36, 0.04, 0.24, 0.01), std(0xfff5e4, 0.72), 0, 0.025, 0, p);
      mesh(new THREE.SphereGeometry(0.045, 10, 10), std(0xd9385a, 0.35), 0, 0.05, 0.02, p, false);
    }
    g.add(p);
  });
  return { group: g, steam };
}

export default function SceneBuilder3D({ location, outfit, pose, propsList, onCanvasReady }: SceneBuilder3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ location, outfit, pose, propsList });
  stateRef.current = { location, outfit, pose, propsList };

  const rebuildRef = useRef<{ loc?: (id: LocationId) => void; props?: (list: string[]) => void }>({});

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(el.clientWidth || 560, el.clientHeight || 290);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);
    onCanvasReady?.(renderer.domElement);

    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();

    const scene = new THREE.Scene();
    scene.environment = env;
    scene.environmentIntensity = 0.36;

    const camera = new THREE.PerspectiveCamera(42, (el.clientWidth || 560) / (el.clientHeight || 290), 0.1, 120);

    // Exact 3D Yajat & Nush models from Stolen Minutes 3D!
    const yajat = new Human('yajat');
    const nush = new Human('nush');
    yajat.root.position.set(-0.56, 0, 0);
    nush.root.position.set(0.56, 0, 0);
    yajat.root.rotation.y = 0.18;
    nush.root.rotation.y = -0.18;
    scene.add(yajat.root, nush.root);

    let locGroup = buildLocation(stateRef.current.location, scene);
    let builtProps = buildProps(stateRef.current.propsList);
    let propsGroup = builtProps.group;
    let steamPuffs = builtProps.steam;
    scene.add(propsGroup);

    // Soft rose back rim accent for cinematic figure-ground separation
    const rimPt = new THREE.PointLight(0xff8fab, 0.85, 10);
    rimPt.position.set(0, 2.2, -1.8);
    scene.add(rimPt);

    const clearLightsAndSky = () => {
      for (const ch of [...scene.children]) {
        if (ch !== yajat.root && ch !== nush.root && ch !== propsGroup && ch !== locGroup && ch !== rimPt) {
          scene.remove(ch);
          disposeTree(ch);
        }
      }
    };

    rebuildRef.current.loc = (id: LocationId) => {
      scene.remove(locGroup);
      disposeTree(locGroup);
      clearLightsAndSky();
      locGroup = buildLocation(id, scene);
      renderer.compile(scene, camera);
    };

    rebuildRef.current.props = (list: string[]) => {
      scene.remove(propsGroup);
      disposeTree(propsGroup);
      builtProps = buildProps(list);
      propsGroup = builtProps.group;
      steamPuffs = builtProps.steam;
      scene.add(propsGroup);
    };

    // Smooth damped drag-to-orbit + scroll zoom + tap-to-wave
    let targetYaw = 0;
    let targetPitch = 0.16;
    let yaw = 0;
    let pitch = 0.16;
    let targetDist = 5.2;
    let dist = 5.2;
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    let waveUntil = 0;

    const onDown = (e: PointerEvent) => { dragging = true; moved = false; lastX = e.clientX; lastY = e.clientY; };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      targetYaw = THREE.MathUtils.clamp(targetYaw - dx * 0.0085, -1.15, 1.15);
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0055, -0.02, 0.56);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      if (dragging && !moved) waveUntil = t + 2.0;
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetDist = THREE.MathUtils.clamp(targetDist + e.deltaY * 0.003, 3.6, 7.6);
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 560;
      const h = el.clientHeight || 290;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    const lookTarget = V(0, 1.08, -0.2);
    const lookVec = V(0, 1.45, 3.5);
    let raf = 0;
    let prev = performance.now();
    let t = 0;
    let lastFit: ResolvedFit | '' = '';

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) { prev = now; return; }
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      t += dt;
      clock.value = t;

      const st = stateRef.current;
      if (st.outfit !== lastFit) {
        lastFit = st.outfit;
        yajat.wear(st.outfit);
        nush.wear(st.outfit);
      }
      const activePose: Pose = t < waveUntil ? 'wave' : st.pose;
      yajat.pose = activePose;
      nush.pose = activePose;
      yajat.love = activePose === 'lean' || activePose === 'cheer' || t < waveUntil ? 0.92 : 0.35;
      nush.love = yajat.love;
      yajat.lookAt = lookVec;
      nush.lookAt = lookVec;

      yajat.update(dt, t);
      nush.update(dt, t);

      // Animate rising steam on Maggi & Chai props
      for (let i = 0; i < steamPuffs.length; i++) {
        const sp = steamPuffs[i];
        const cycle = ((t * 0.65 + sp.userData.phase) % 1);
        sp.position.y = sp.userData.baseY + cycle * 0.42;
        sp.position.x = sp.userData.baseX + Math.sin(t * 2.4 + sp.userData.phase) * 0.04;
        sp.scale.setScalar(0.65 + cycle * 0.85);
      }

      // Exponentially smoothed camera orbit & zoom
      const drift = dragging ? 0 : Math.sin(t * 0.24) * 0.14;
      const dampK = 1 - Math.exp(-7.5 * dt);
      yaw += (targetYaw + drift - yaw) * dampK;
      pitch += (targetPitch - pitch) * dampK;
      dist += (targetDist - dist) * dampK;

      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        1.12 + Math.sin(pitch) * dist,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeTree(scene);
      env.dispose();
      renderer.dispose();
      el.innerHTML = '';
    };
  }, [onCanvasReady]);

  useEffect(() => {
    rebuildRef.current.loc?.(location);
  }, [location]);

  useEffect(() => {
    rebuildRef.current.props?.(propsList);
  }, [propsList]);

  return <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
}
