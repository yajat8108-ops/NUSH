'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { motion, AnimatePresence } from 'framer-motion';
import { SoundEngine } from '@/lib/audio';

// ─── Teddy quotes ────────────────────────────────────────────────────────────
const TEDDY_QUOTES = [
  "Nush named me Yajat. I protect her every night 🧸",
  "She hugs me when she misses you. I get it — you're huggable 💕",
  "I've heard all her 2 AM thoughts. You're in every one 🌙",
  "She talks to me like I'm you. I try my best 🤍",
  "Guard duty: active. Nush is safe. Yajat approved ✦",
  "Sometimes she whispers your name before sleeping 💫",
];

// ─── Procedural teddy — always used (no GLB dependency) ──────────────────────
// ─── Procedural Teddy Bear — Adorable Sitting Plush ──────────────────────────
function buildProceduralTeddy(): THREE.Group {
  const group = new THREE.Group();

  // Cozy honey-brown plush fur materials
  const furMat   = new THREE.MeshStandardMaterial({ color: 0xa86e3b, roughness: 0.9, metalness: 0.0, emissive: 0x42260e, emissiveIntensity: 0.1 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0xdfb482, roughness: 0.92, metalness: 0.0 });
  const noseMat  = new THREE.MeshStandardMaterial({ color: 0x22110c, roughness: 0.5 });
  const eyeMat   = new THREE.MeshStandardMaterial({ color: 0x0f0705, roughness: 0.15, emissive: 0x2b0f0a, emissiveIntensity: 0.4 });
  const shineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.0 });
  const bowMat   = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35, emissive: 0x880e28, emissiveIntensity: 0.2 });
  const heartMat = new THREE.MeshStandardMaterial({ color: 0xff2462, emissive: 0xff0d48, emissiveIntensity: 0.85, roughness: 0.3 });

  // 1. Plump Body (sitting)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), furMat);
  body.scale.set(1.08, 1.15, 0.98);
  body.position.set(0, 0.18, 0);
  body.castShadow = true;
  group.add(body);

  // Soft belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 14), snoutMat);
  belly.scale.set(1.0, 1.1, 0.4);
  belly.position.set(0, 0.17, 0.21);
  group.add(belly);

  // 2. Cute Rounded Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 18), furMat);
  head.position.set(0, 0.44, 0.02);
  head.castShadow = true;
  group.add(head);

  // Snout (cute rounded muzzle)
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), snoutMat);
  snout.scale.set(1.1, 0.75, 0.7);
  snout.position.set(0, 0.41, 0.17);
  group.add(snout);

  // Nose (little button)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), noseMat);
  nose.scale.set(1.2, 0.8, 0.7);
  nose.position.set(0, 0.438, 0.245);
  group.add(nose);

  // Eyes with glistening catchlights
  [-0.062, 0.062].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), eyeMat);
    eye.position.set(x, 0.475, 0.165);
    group.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), shineMat);
    shine.position.set(x + 0.008, 0.485, 0.184);
    group.add(shine);
  });

  // Big cute rounded ears with inner pads
  [-0.145, 0.145].forEach((x) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), furMat);
    ear.position.set(x, 0.58, 0.02);
    ear.castShadow = true;
    group.add(ear);
    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), snoutMat);
    innerEar.scale.set(0.9, 0.9, 0.35);
    innerEar.position.set(x, 0.58, 0.07);
    group.add(innerEar);
  });

  // 3. Cute Red Satin Bowtie at the neck
  const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 6), bowMat);
  bowL.rotation.z = Math.PI / 2;
  bowL.position.set(-0.035, 0.33, 0.20);
  group.add(bowL);
  const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 6), bowMat);
  bowR.rotation.z = -Math.PI / 2;
  bowR.position.set(0.035, 0.33, 0.20);
  group.add(bowR);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), bowMat);
  knot.position.set(0, 0.33, 0.215);
  group.add(knot);

  // 4. Little glowing love heart held at chest ❤️
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), heartMat);
  heart.position.set(0, 0.23, 0.23);
  group.add(heart);

  // 5. Sitting Arms (curved gently around the belly/heart)
  [-0.22, 0.22].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.12, 8, 8), furMat);
    arm.rotation.x = -0.65;
    arm.rotation.z = x < 0 ? 0.45 : -0.45;
    arm.rotation.y = x < 0 ? 0.35 : -0.35;
    arm.position.set(x, 0.22, 0.11);
    arm.castShadow = true;
    group.add(arm);
  });

  // 6. Sitting Legs (laid flat forward across the bed comforter!)
  [-0.12, 0.12].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.14, 8, 8), furMat);
    leg.rotation.x = -Math.PI / 2.15;
    leg.rotation.z = x < 0 ? 0.15 : -0.15;
    leg.position.set(x, 0.05, 0.18);
    leg.castShadow = true;
    group.add(leg);

    // Cute foot paw pads
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), snoutMat);
    pad.rotation.x = -Math.PI / 2.15;
    pad.rotation.z = x < 0 ? 0.15 : -0.15;
    pad.position.set(x, 0.06, 0.27);
    group.add(pad);
  });

  return group;
}

// ─── Fairy lights ─────────────────────────────────────────────────────────────
function buildFairyLights(scene: THREE.Scene) {
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0, emissive: 0xffe066, emissiveIntensity: 3.0, roughness: 0.1,
  });
  const wirePts: THREE.Vector3[] = [];
  const count = 22;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = -2.3 + t * 4.6;
    // Positioned up near the top of the wall
    const y = 2.62 + Math.sin(t * Math.PI) * -0.08 + Math.sin(i * 1.4) * 0.025;
    const z = -2.95;
    wirePts.push(new THREE.Vector3(x, y, z));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), bulbMat);
    b.position.set(x, y, z);
    scene.add(b);
    if (i === 5 || i === 16) {
      const glow = new THREE.PointLight(0xd6b98c, 2.2, 4.8);
      glow.position.set(x, y - 0.08, z + 0.35);
      scene.add(glow);
    }
  }
  const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePts);
  scene.add(new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: 0x3a2d1a })));
}

// ─── Real photo frames on back wall (exact photograph aspect ratios) ──────────
interface PhotoItem {
  url: string;
  w: number;
  h: number;
  caption: string;
}

const PHOTO_DATA: PhotoItem[] = [
  { url: '/photos/recap2026/hackathon-squidgame.jpg',     w: 0.34, h: 0.45, caption: 'First Hackathon Win in Indore 🏆💻' },
  { url: '/photos/recap2026/diwali-makeup.jpg',           w: 0.34, h: 0.45, caption: 'Diwali glow from home · Winter break 🪔' },
  { url: '/photos/recap2026/foodfest-traditional-golden.jpg', w: 0.34, h: 0.45, caption: 'Food Fest golden hour · Nov 26–27 ✨' },
  { url: '/photos/recap2026/samvitya-fairylights-2.jpg',  w: 0.34, h: 0.45, caption: 'Samvitya under the fairy lights 🎡' },
  { url: '/photos/recap2026/samvitya-embrace.jpg',        w: 0.34, h: 0.45, caption: 'Home in your arms · Forever 2026 🤎' },
];

function buildPhotoFrames(scene: THREE.Scene): THREE.Mesh[] {
  const txLoader = new THREE.TextureLoader();
  const clickablePhotoMeshes: THREE.Mesh[] = [];

  // Raised up cleanly beneath the fairy lights (center y around 2.15 - 2.25)
  const framePositions: Array<[number, number, number]> = [
    [-1.50, 2.12, -3.17],
    [-0.75, 2.24, -3.17],
    [ 0.00, 2.12, -3.17],
    [ 0.75, 2.24, -3.17],
    [ 1.50, 2.12, -3.17],
  ];

  framePositions.forEach(([px, py, pz], i) => {
    const item = PHOTO_DATA[i % PHOTO_DATA.length];

    // Frame outer wood dimensions matching the photo's exact aspect ratio
    const frameW = item.w + 0.05;
    const frameH = item.h + 0.05;

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x2e170a, // rich walnut wood
      roughness: 0.75,
      metalness: 0.1,
    });

    // Outer wooden frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.03), frameMat);
    frame.position.set(px, py, pz);
    frame.castShadow = true;
    scene.add(frame);

    // Elegant inner white matting (passe-partout)
    const mattingMat = new THREE.MeshBasicMaterial({ color: 0xf5eedd });
    const matting = new THREE.Mesh(new THREE.PlaneGeometry(item.w + 0.016, item.h + 0.016), mattingMat);
    matting.position.set(px, py, pz + 0.015);
    scene.add(matting);

    // Inner photo canvas with true, vivid colors matching exact aspect ratio
    const photoMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: true,
    });
    const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(item.w, item.h), photoMat);
    photoMesh.position.set(px, py, pz + 0.017);
    photoMesh.userData = { isPhoto: true, item };
    scene.add(photoMesh);
    clickablePhotoMeshes.push(photoMesh);

    // Load actual couple photograph texture
    txLoader.load(item.url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      photoMat.map = tex;
      photoMat.needsUpdate = true;
    });
  });

  return clickablePhotoMeshes;
}

// ─── Heart particles ──────────────────────────────────────────────────────────
interface Particle { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; maxLife: number; }

function spawnHeart(scene: THREE.Scene, origin: THREE.Vector3): Particle {
  const cols = [0xff6b9d, 0xfbbf24, 0xc084fc, 0xff4d6d];
  const col = cols[Math.floor(Math.random() * cols.length)];
  const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.022 + Math.random() * 0.018, 6, 6), mat);
  mesh.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 0.8));
  scene.add(mesh);
  return { mesh, vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.22 + Math.random() * 0.28, 0), life: 0, maxLife: 2.5 + Math.random() * 2 };
}

// ─── 3D "I am sorry" Banner (Wide Tapestry Covering Fairy Lights Span) ────────
function buildSorryBanner(scene: THREE.Scene): { group: THREE.Group; hitMesh: THREE.Mesh; baseY: number } {
  const group = new THREE.Group();

  // 1. Ultra-crisp high-res canvas (4096 x 1024) for wide wall tapestry
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm rich ivory canvas fabric base with subtle soft gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 1024);
    bgGrad.addColorStop(0, '#FFFBF8');
    bgGrad.addColorStop(0.5, '#FFF5EF');
    bgGrad.addColorStop(1, '#FEEDF4');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 4096, 1024);

    // Fine woven fabric texture
    ctx.fillStyle = 'rgba(215, 175, 190, 0.08)';
    for (let x = 0; x < 4096; x += 8) {
      ctx.fillRect(x, 0, 3, 1024);
    }
    for (let y = 0; y < 1024; y += 8) {
      ctx.fillRect(0, y, 4096, 3);
    }

    // Inner decorative framed border
    const borderInset = 40;
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#D9487D';
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(borderInset, borderInset, 4096 - borderInset * 2, 1024 - borderInset * 2, 36);
    } else {
      ctx.rect(borderInset, borderInset, 4096 - borderInset * 2, 1024 - borderInset * 2);
    }
    ctx.stroke();

    // Inner stitched dashed line
    ctx.lineWidth = 6;
    ctx.setLineDash([28, 18]);
    ctx.strokeStyle = '#B85078';
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(borderInset + 20, borderInset + 20, 4096 - (borderInset + 20) * 2, 1024 - (borderInset + 20) * 2, 28);
    } else {
      ctx.rect(borderInset + 20, borderInset + 20, 4096 - (borderInset + 20) * 2, 1024 - (borderInset + 20) * 2);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Decorative corner stamps
    ctx.font = '72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌸', 160, 150);
    ctx.fillText('🌸', 4096 - 160, 150);
    ctx.fillText('🤍', 160, 1024 - 150);
    ctx.fillText('🤍', 4096 - 160, 1024 - 150);

    // Top eyebrow line
    ctx.fillStyle = '#C77D91';
    ctx.font = 'bold 56px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.letterSpacing = '12px';
    ctx.fillText('✦  JUNE — DECEMBER 2026  ✦', 2048, 200);

    // Main romantic headline — deep espresso contrast
    ctx.fillStyle = '#211713';
    ctx.font = '900 142px Quicksand, "Arial Black", sans-serif';
    ctx.letterSpacing = '4px';
    ctx.fillText('OUR 2026 RECAP · YAJAT & NUSH', 2048, 490);

    // Subtitle promise — rich cocoa brown
    ctx.fillStyle = '#493027';
    ctx.font = 'italic 700 80px Nunito, sans-serif';
    ctx.letterSpacing = '1px';
    ctx.fillText('Indore win · Food Fest · Samvitya · Dec 25 Doomsday ✨', 2048, 730);

    // Bottom garland divider
    ctx.fillStyle = '#C77D91';
    ctx.font = 'bold 50px sans-serif';
    ctx.letterSpacing = '18px';
    ctx.fillText('✦  •  ♡  •  ✦  •  ♡  •  ✦  •  ♡  •  ✦', 2048, 880);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  // 2. Wide banner covering the span of fairy lights (-2.2 to +2.2 = 4.4m)
  // Dimensions tailored so it fills the wall width while resting below the photos
  const bannerW = 4.4;
  const bannerH = 0.82;
  const bannerGeo = new THREE.PlaneGeometry(bannerW, bannerH, 48, 16);

  // Subtle fabric ripple folds
  const pos = bannerGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const wave = Math.sin((x / bannerW) * Math.PI * 6.0) * 0.005 + Math.cos((y / bannerH) * Math.PI * 2.5) * 0.003;
    pos.setZ(i, wave);
  }
  bannerGeo.computeVertexNormals();

  // Pure matte with self-illumination (emissive map) so text stays 100% visible and punchy regardless of shadows
  const bannerMat = new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  const hitMesh = new THREE.Mesh(bannerGeo, bannerMat);
  hitMesh.position.set(0, -bannerH / 2, 0);
  hitMesh.castShadow = true;
  hitMesh.userData = { isSorryBanner: true };
  group.add(hitMesh);

  // 3. Wooden dowel rod spanning the top
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x3d2012, // dark rich wood
    roughness: 0.85,
    metalness: 0.05,
  });
  const rodLength = bannerW + 0.24;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, rodLength, 20), woodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0, 0.012);
  rod.castShadow = true;
  group.add(rod);

  // Finial balls on both rod tips
  [-rodLength / 2, rodLength / 2].forEach((x) => {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 16), woodMat);
    finial.position.set(x, 0, 0.012);
    finial.castShadow = true;
    group.add(finial);
  });

  // 4. Brass wall mounting brackets on the rod (no cords cutting across the photo area above)
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc89e30,
    roughness: 0.4,
    metalness: 0.7,
  });
  [-1.8, -0.6, 0.6, 1.8].forEach((pinX) => {
    const wallPin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.04, 10), brassMat);
    wallPin.rotation.x = Math.PI / 2;
    wallPin.position.set(pinX, 0.02, -0.01);
    group.add(wallPin);
  });

  // 5. Hanging tassels along bottom edge
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0xd9487d, roughness: 0.95 });
  [-bannerW / 2 + 0.15, -bannerW / 4, 0, bannerW / 4, bannerW / 2 - 0.15].forEach((x) => {
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 10), tasselMat);
    tassel.position.set(x, -bannerH - 0.04, 0.008);
    group.add(tassel);
  });

  // 6. Mount centered on back wall cleanly BELOW the photo frames
  // Photo frames sit at y = 2.12 - 2.24 with bottom edge at ~ y = 1.88.
  // Tapestry rod at y = 1.65 hangs down to y = 0.83 (above bed skirting).
  // No overlap with photos, perfectly framed and unblocked.
  const baseY = 1.65;
  group.position.set(0.0, baseY, -3.14);
  scene.add(group);

  return { group, hitMesh, baseY };
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function DormRoom() {
  const mountRef   = useRef<HTMLDivElement>(null);
  const [quote,    setQuote]   = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; caption: string } | null>(null);
  const [sorryBannerModal, setSorryBannerModal] = useState(false);
  const [quoteIdx, setIdx]     = useState(0);
  const [loading,  setLoading] = useState(true);
  const [manualMode, setManualMode] = useState<'auto' | 'day' | 'night'>('auto');

  const tapTeddy = (particles: Particle[], scene: THREE.Scene, origin: THREE.Vector3) => {
    setQuote(TEDDY_QUOTES[quoteIdx % TEDDY_QUOTES.length]);
    setIdx(i => i + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate([60, 40, 60]); } catch (_) {}
    }
    for (let i = 0; i < 10; i++) particles.push(spawnHeart(scene, origin));
  };

  const hour    = new Date().getHours();
  const isNight = manualMode === 'auto' ? (hour < 6 || hour >= 20) : manualMode === 'night';
  const timeLbl = isNight ? '🌙 Night · Asteroids' : '☀️ Day · Sunrays';

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let animId: number;
    const W = container.clientWidth  || 700;
    const H = container.clientHeight || 520;

    // ── Scene ──────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(isNight ? 0x160e0b : 0x5d4537, isNight ? 0.032 : 0.022);

    // ── Camera ─────────────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 60);
    // Front-facing, eye-level: slightly left-of-centre, looking at bed + back wall
    camera.position.set(-0.3, 1.55, 4.8);

    // ── Renderer ────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x0c0817);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // ── Controls ────────────────────────────────────────────────────────────
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping   = true;
    controls.dampingFactor   = 0.06;
    controls.target.set(-0.3, 0.9, -1.2); // aim at centre of bed/teddy
    controls.maxPolarAngle   = Math.PI / 2.1;   // can't go below floor
    controls.minPolarAngle   = Math.PI / 4;     // can't look straight down from top
    controls.minDistance     = 2.5;
    controls.maxDistance     = 6.5;
    controls.autoRotate      = false;
    controls.enableZoom      = false; // allow mouse wheel to scroll the page naturally!
    renderer.domElement.style.touchAction = 'pan-y'; // allow mobile page scrolling through canvas!

    // ── Lights (Dynamic Day Sunlit vs Night Midnight Romance) ──────────────
    scene.add(
      new THREE.HemisphereLight(
        isNight ? 0xffe0c4 : 0xfff3d9,
        isNight ? 0x2b1b15 : 0x7a5948,
        isNight ? 1.15 : 2.2
      )
    );

    // Main directional key — in Day mode shines straight IN from the left window!
    const moonDir = new THREE.DirectionalLight(isNight ? 0xcfdcff : 0xffe4b0, isNight ? 1.5 : 3.4);
    moonDir.position.set(isNight ? -2.5 : -5.6, isNight ? 6.2 : 3.8, isNight ? 2.8 : -0.9);
    moonDir.target.position.set(0.4, 0.4, -1.25);
    moonDir.castShadow = true;
    moonDir.shadow.mapSize.set(1024, 1024);
    moonDir.shadow.camera.left  = -6; moonDir.shadow.camera.right = 6;
    moonDir.shadow.camera.top   =  6; moonDir.shadow.camera.bottom = -6;
    moonDir.shadow.bias = -0.001;
    scene.add(moonDir.target);
    scene.add(moonDir);

    // Dusty rose bedside accent glow
    const pinkGlow = new THREE.PointLight(0xc77d91, isNight ? 4.8 : 1.6, 5.2);
    pinkGlow.position.set(0.6, 1.25, -0.6);
    scene.add(pinkGlow);

    // Warm cocoa fill light
    const purpleFill = new THREE.PointLight(0x896653, isNight ? 1.8 : 2.4, 7.5);
    purpleFill.position.set(-3, 2.8, 0.5);
    scene.add(purpleFill);

    // Desk champagne gold lamp
    const deskWarm = new THREE.PointLight(0xd6b98c, isNight ? 3.8 : 1.2, 3.8);
    deskWarm.position.set(1.8, 1.3, -1.8);
    scene.add(deskWarm);

    // Window bounce light (bright warm sun in day, gentle moonlight at night)
    const winBounce = new THREE.PointLight(isNight ? 0xaec6ff : 0xffebb8, isNight ? 1.6 : 5.5, 6.2);
    winBounce.position.set(-2.35, 1.85, -1.25);
    scene.add(winBounce);

    // ★ Teddy spotlight
    const tSpot = new THREE.SpotLight(0xffe7c9, isNight ? 4.8 : 2.4, 4.8, Math.PI / 6, 0.5, 1.0);
    tSpot.position.set(-0.35, 2.6, 0.2);
    tSpot.target.position.set(-0.35, 0.48, -1.25);
    scene.add(tSpot);
    scene.add(tSpot.target);

    // ── Room Shell (Midnight Romance Palette: Espresso, Cocoa, Gold) ────────
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x211713, roughness: 0.86, metalness: 0.05 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle hardwood plank lines on floor
    const plankMat = new THREE.MeshStandardMaterial({ color: 0x19100d, roughness: 0.9 });
    for (let i = -4; i <= 4; i++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.014), plankMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.001, i * 0.65);
      scene.add(strip);
    }

    // Plush woven rug under bed area (Cocoa Brown + Champagne Gold border)
    const rugBorder = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 2.45),
      new THREE.MeshStandardMaterial({ color: 0xd6b98c, roughness: 0.95 })
    );
    rugBorder.rotation.x = -Math.PI / 2;
    rugBorder.position.set(-0.4, 0.003, -1.25);
    scene.add(rugBorder);

    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(3.25, 2.25),
      new THREE.MeshStandardMaterial({ color: 0x493027, roughness: 0.97 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-0.4, 0.005, -1.25);
    rug.receiveShadow = true;
    scene.add(rug);

    // Warm espresso-cocoa walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a1c17, roughness: 0.98, side: THREE.FrontSide });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), wallMat);
    backWall.position.set(0, 2.5, -3.2);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.2, 2.5, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.2, 2.5, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // Ceiling
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshStandardMaterial({ color: 0x1b120e, roughness: 1, side: THREE.BackSide })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 3.5;
    scene.add(ceil);

    // Clean wainscot / dado rail + baseboard trim on all 3 walls
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x493027, roughness: 0.72, metalness: 0.08 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd6b98c, roughness: 0.45, metalness: 0.55 });

    const backBase = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 0.05), trimMat);
    backBase.position.set(0, 0.08, -3.175);
    scene.add(backBase);

    const backRail = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.045, 0.055), goldTrimMat);
    backRail.position.set(0, 1.32, -3.172);
    scene.add(backRail);

    const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 6.4), trimMat);
    leftBase.position.set(-3.175, 0.08, 0);
    scene.add(leftBase);

    const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 6.4), trimMat);
    rightBase.position.set(3.175, 0.08, 0);
    scene.add(rightBase);

    // ── Fairy lights on back wall top ───────────────────────────────────────
    buildFairyLights(scene);

    // ── Photo frames (2026 couple photos) ───────────────────────────────────
    const photoMeshes = buildPhotoFrames(scene);

    // ── Procedural Flush Moonlight Window on Left Wall (straight & zero-tilt) ─
    const winGroup = new THREE.Group();
    winGroup.position.set(-3.16, 1.78, -1.25); // flush against x = -3.2 left wall
    winGroup.rotation.y = Math.PI / 2;         // faces straight into the room (+X)

    const woodFrameMat = new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.65, metalness: 0.1 });
    const winW = 1.48;
    const winH = 1.34;
    const frameThick = 0.09;
    const frameDepth = 0.08;

    // Dynamic Day Sky (clouds + sun) OR Night Sky (stars + moon + animated asteroid shower!)
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512;
    skyCanvas.height = 512;
    const sctx = skyCanvas.getContext('2d');

    const asteroids = Array.from({ length: 6 }).map((_, idx) => ({
      x: (idx * 110) % 520,
      y: (idx * 72) % 340,
      speed: 220 + (idx % 3) * 85,
      len: 75 + (idx % 2) * 45,
      delay: idx * 1.15,
    }));

    const drawWindowSky = (elapsed: number) => {
      if (!sctx) return;
      if (!isNight) {
        // Warm golden morning / daytime sky
        const grad = sctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, '#6db6f2');
        grad.addColorStop(0.55, '#b8ddf8');
        grad.addColorStop(1, '#ffe8c2');
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 512, 512);

        // Soft glowing sun orb
        const sunGrad = sctx.createRadialGradient(130, 120, 18, 130, 120, 150);
        sunGrad.addColorStop(0, 'rgba(255,250,220,0.98)');
        sunGrad.addColorStop(0.35, 'rgba(255,228,155,0.65)');
        sunGrad.addColorStop(1, 'rgba(255,228,155,0)');
        sctx.fillStyle = sunGrad;
        sctx.beginPath();
        sctx.arc(130, 120, 150, 0, Math.PI * 2);
        sctx.fill();

        // Soft drifting clouds
        const drift = (elapsed * 14) % 640;
        sctx.fillStyle = 'rgba(255,250,245,0.82)';
        [
          { cx: (160 + drift) % 620 - 60, cy: 230, r: 46 },
          { cx: (410 + drift * 0.65) % 620 - 60, cy: 170, r: 38 },
        ].forEach(({ cx, cy, r }) => {
          sctx.beginPath();
          sctx.arc(cx, cy, r, 0, Math.PI * 2);
          sctx.arc(cx + r * 0.85, cy + 6, r * 0.78, 0, Math.PI * 2);
          sctx.arc(cx - r * 0.8, cy + 10, r * 0.72, 0, Math.PI * 2);
          sctx.fill();
        });
      } else {
        // Deep starry night sky + crescent moon
        const grad = sctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, '#090717');
        grad.addColorStop(0.55, '#191330');
        grad.addColorStop(1, '#3b242c');
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 512, 512);

        // Twinkling stars
        for (let i = 0; i < 72; i++) {
          const sx = (i * 97) % 490 + 11;
          const sy = (i * 61) % 390 + 12;
          const sr = i % 5 === 0 ? 2.6 : 1.3;
          const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 2.5 + i);
          sctx.fillStyle = i % 3 === 0 ? `rgba(255,232,184,${twinkle})` : `rgba(255,255,255,${twinkle})`;
          sctx.beginPath();
          sctx.arc(sx, sy, sr, 0, Math.PI * 2);
          sctx.fill();
        }

        // Warm glowing crescent moon
        sctx.save();
        sctx.fillStyle = '#fde6b8';
        sctx.shadowColor = '#d6b98c';
        sctx.shadowBlur = 24;
        sctx.beginPath();
        sctx.arc(375, 118, 42, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();
        sctx.fillStyle = '#140f25';
        sctx.beginPath();
        sctx.arc(393, 108, 36, 0, Math.PI * 2);
        sctx.fill();

        // Live Asteroid / Shooting-Star Shower streaking across the window!
        asteroids.forEach((a) => {
          const cycle = (elapsed + a.delay) % 3.6;
          if (cycle > 1.7) return;
          const p = cycle / 1.7;
          const headX = -40 + p * 600 + (a.x * 0.25);
          const headY = (a.y * 0.4) + p * 340;
          const tailX = headX - a.len;
          const tailY = headY - a.len * 0.58;
          const alpha = Math.sin(p * Math.PI);

          const mGrad = sctx.createLinearGradient(tailX, tailY, headX, headY);
          mGrad.addColorStop(0, 'rgba(214,185,140,0)');
          mGrad.addColorStop(0.6, `rgba(255,220,165,${alpha * 0.65})`);
          mGrad.addColorStop(1, `rgba(255,252,240,${alpha})`);

          sctx.strokeStyle = mGrad;
          sctx.lineWidth = 3.5;
          sctx.lineCap = 'round';
          sctx.beginPath();
          sctx.moveTo(tailX, tailY);
          sctx.lineTo(headX, headY);
          sctx.stroke();

          // Glowing asteroid head
          sctx.fillStyle = `rgba(255,248,225,${alpha})`;
          sctx.beginPath();
          sctx.arc(headX, headY, 3.8, 0, Math.PI * 2);
          sctx.fill();
        });
      }
    };
    drawWindowSky(0);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(winW - frameThick, winH - frameThick),
      new THREE.MeshBasicMaterial({ map: skyTex })
    );
    glassPane.position.z = -0.01;
    winGroup.add(glassPane);

    // Outer frame bars (top, bottom, left, right)
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(winW + frameThick, frameThick, frameDepth), woodFrameMat);
    topBar.position.set(0, winH / 2, 0.01);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, 0.07, 0.18), woodFrameMat); // deep sill
    botBar.position.set(0, -winH / 2 - 0.01, 0.06);
    const lBar = new THREE.Mesh(new THREE.BoxGeometry(frameThick, winH + frameThick, frameDepth), woodFrameMat);
    lBar.position.set(-winW / 2, 0, 0.01);
    const rBar = new THREE.Mesh(new THREE.BoxGeometry(frameThick, winH + frameThick, frameDepth), woodFrameMat);
    rBar.position.set(winW / 2, 0, 0.01);
    // Clean cross mullions
    const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, winH - 0.05, 0.05), woodFrameMat);
    vMullion.position.z = 0.015;
    const hMullion = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.05, 0.04, 0.05), woodFrameMat);
    hMullion.position.z = 0.015;
    winGroup.add(topBar, botBar, lBar, rBar, vMullion, hMullion);

    // Brass curtain rod & symmetrical dusty-rose sheer curtains
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, winW + 0.56, 12), goldTrimMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, winH / 2 + 0.14, 0.11);
    winGroup.add(rod);
    [-1, 1].forEach((side) => {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), goldTrimMat);
      finial.position.set(side * (winW / 2 + 0.28), winH / 2 + 0.14, 0.11);
      winGroup.add(finial);
      const curtain = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, winH + 0.28, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xc77d91, roughness: 0.92, side: THREE.DoubleSide })
      );
      curtain.position.set(side * (winW / 2 + 0.04), -0.02, 0.10);
      curtain.castShadow = true;
      winGroup.add(curtain);
    });
    scene.add(winGroup);

    // ── Day Mode: Volumetric Sunray Shafts Streaming Through Window ────────
    const sunRays: THREE.Mesh[] = [];
    if (!isNight) {
      const rayGeo = new THREE.PlaneGeometry(4.4, 0.92);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0xffe8b0,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      [-0.28, 0.08, 0.42].forEach((zOff) => {
        const ray = new THREE.Mesh(rayGeo, rayMat.clone());
        ray.position.set(-1.35, 1.35, -1.25 + zOff);
        ray.rotation.z = -0.34;
        ray.rotation.y = 0.08;
        scene.add(ray);
        sunRays.push(ray);
      });
    }

    // ── Floating Plant Shelf — Right Wall (no collision with window!) ──────
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.06, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x493027, roughness: 0.72 })
    );
    shelf.position.set(3.07, 1.62, -0.55);
    shelf.rotation.y = -Math.PI / 2;
    shelf.castShadow = true;
    scene.add(shelf);

    [-0.32, 0, 0.32].forEach((dz, idx) => {
      const potH = 0.09 + idx * 0.012;
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.034, potH, 12),
        new THREE.MeshStandardMaterial({ color: idx === 1 ? 0xc77d91 : 0xd6b98c, roughness: 0.78 })
      );
      pot.position.set(3.06, 1.65 + potH / 2, -0.55 + dz);
      scene.add(pot);
      const plant = new THREE.Mesh(
        new THREE.SphereGeometry(0.058 + idx * 0.008, 12, 12),
        new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x2d6a4f : 0x40916c, roughness: 0.88 })
      );
      plant.position.set(3.06, 1.65 + potH + 0.048, -0.55 + dz);
      scene.add(plant);
    });

    // ── Procedural Nightstand (properly aligned + legs + brass knob) ────────
    const nsX = 0.88;
    const nsZ = -1.05;
    const nsGroup = new THREE.Group();
    nsGroup.position.set(nsX, 0, nsZ);

    const nsBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.38, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.72 })
    );
    nsBody.position.y = 0.27;
    nsBody.castShadow = true;
    nsBody.receiveShadow = true;
    nsGroup.add(nsBody);

    // Drawer front + Champagne Gold knob
    const drawer = new THREE.Mesh(
      new THREE.BoxGeometry(0.39, 0.14, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x493027, roughness: 0.68 })
    );
    drawer.position.set(0, 0.30, 0.225);
    nsGroup.add(drawer);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), goldTrimMat);
    knob.position.set(0, 0.30, 0.25);
    nsGroup.add(knob);

    // 4 tapered legs grounded cleanly at y = 0
    [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.09, 8), goldTrimMat);
      leg.position.set(lx, 0.045, lz);
      nsGroup.add(leg);
    });
    scene.add(nsGroup);

    // Surface top of nightstand is y = 0.46
    const nsTopY = 0.46;

    // 2 AM Cheese Maggi bowl (centered right side of nightstand)
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.072, 0.078, 18),
      new THREE.MeshStandardMaterial({ color: 0xd6b98c, roughness: 0.32, metalness: 0.25 })
    );
    bowl.position.set(nsX + 0.10, nsTopY + 0.039, nsZ + 0.04);
    bowl.castShadow = true;
    scene.add(bowl);
    const noodle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.022, 16),
      new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.85 })
    );
    noodle.position.set(nsX + 0.10, nsTopY + 0.078, nsZ + 0.04);
    scene.add(noodle);

    // Bedside Lamp (properly centered on LEFT side of nightstand — no floating!)
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.024, 16), goldTrimMat);
    lampBase.position.set(nsX - 0.11, nsTopY + 0.012, nsZ - 0.05);
    scene.add(lampBase);
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.020, 0.22, 10), goldTrimMat);
    lampPost.position.set(nsX - 0.11, nsTopY + 0.125, nsZ - 0.05);
    scene.add(lampPost);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.115, 0.15, 18, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xfff0d8,
        emissive: 0xd6b98c,
        emissiveIntensity: 0.85,
        roughness: 0.55,
        side: THREE.DoubleSide,
      })
    );
    shade.position.set(nsX - 0.11, nsTopY + 0.27, nsZ - 0.05);
    scene.add(shade);

    // ── Procedural Acoustic Guitar leaning cleanly by the left corner ───────
    const guitarGroup = new THREE.Group();
    guitarGroup.position.set(-2.55, 0, -2.55);
    guitarGroup.rotation.y = Math.PI / 4;
    guitarGroup.rotation.x = -0.14;
    const gWood = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.52, metalness: 0.08 });
    const gDark = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.7 });
    const gBodyLow = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.10, 20), gWood);
    gBodyLow.rotation.x = Math.PI / 2;
    gBodyLow.position.y = 0.20;
    const gBodyTop = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.10, 20), gWood);
    gBodyTop.rotation.x = Math.PI / 2;
    gBodyTop.position.y = 0.44;
    const gHole = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), gDark);
    gHole.position.set(0, 0.36, 0.052);
    const gNeck = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.56, 0.025), gDark);
    gNeck.position.set(0, 0.78, 0.01);
    const gHead = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.028), gWood);
    gHead.position.set(0, 1.11, 0.01);
    guitarGroup.add(gBodyLow, gBodyTop, gHole, gNeck, gHead);
    guitarGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; }
    });
    scene.add(guitarGroup);

    // ── Load Bed & Desk GLB models (properly grounded & spaced) ─────────────
    const loader = new GLTFLoader();
    const models = [
      { url: '/models/bed.glb',  pos: [-0.5, 0, -1.6] as [number, number, number], scale: 0.85, rot: [0, 0, 0] as [number, number, number] },
      { url: '/models/desk.glb', pos: [ 2.1, 0, -2.25] as [number, number, number], scale: 0.68, rot: [0, -Math.PI / 2, 0] as [number, number, number] },
    ];

    models.forEach((m) => {
      loader.load(
        m.url,
        (gltf) => {
          const obj = gltf.scene;
          obj.position.set(...m.pos);
          obj.scale.setScalar(m.scale);
          obj.rotation.set(...m.rot);
          obj.traverse((c) => {
            if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; }
          });
          scene.add(obj);
        },
        undefined,
        () => { /* silently skip */ }
      );
    });

    // ── Procedural Teddy Bear (always visible, no GLB) ───────────────────────
    const teddy = buildProceduralTeddy();
    // Sit snugly on the bed comforter in front of the pillows
    teddy.position.set(-0.35, 0.42, -1.25);
    teddy.scale.setScalar(0.48);
    teddy.rotation.x = -0.08; // slight comfortable lean back against pillows
    teddy.rotation.y = 0.2;   // turned slightly towards camera
    scene.add(teddy);

    // ── 3D I Am Sorry Banner ─────────────────────────────────────────────────
    const sorryBanner = buildSorryBanner(scene);

    setLoading(false);

    // ── Heart particles ───────────────────────────────────────────────────────
    const particles: Particle[] = [];
    const teddyHead = new THREE.Vector3(-0.35, 0.76, -1.25); // right above sitting teddy's head
    let pTimer = 0;

    // ── Raycaster for clicking teddy ─────────────────────────────────────────
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // Invisible hit-sphere covering the sitting teddy for easy tapping
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.position.set(-0.35, 0.60, -1.25);
    scene.add(hitSphere);

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
      mouse.x = ((cx - rect.left) / rect.width)  *  2 - 1;
      mouse.y = ((cy - rect.top)  / rect.height) * -2 + 1;
      raycaster.setFromCamera(mouse, camera);

      // 1. Teddy tap
      const hits = raycaster.intersectObjects([hitSphere, ...teddy.children], true);
      if (hits.length > 0) {
        tapTeddy(particles, scene, teddyHead);
        return;
      }

      // 2. Photo frame tap (enlarge picture)
      const photoHits = raycaster.intersectObjects(photoMeshes, false);
      if (photoHits.length > 0) {
        const item = photoHits[0].object.userData?.item;
        if (item) {
          SoundEngine.pop();
          setSelectedPhoto(item);
        }
        return;
      }

      // 3. Sorry banner tap
      const bannerHits = raycaster.intersectObjects([sorryBanner.hitMesh], true);
      if (bannerHits.length > 0) {
        SoundEngine.chime();
        setSorryBannerModal(true);
        return;
      }
    };
    renderer.domElement.addEventListener('click', onPointerDown);
    renderer.domElement.addEventListener('touchend', onPointerDown, { passive: true });

    // ── Animation ─────────────────────────────────────────────────────────────
    const clock = new THREE.Clock();
    const baseY = teddy.position.y;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Teddy gentle idle
      teddy.rotation.y = 0.2 + Math.sin(t * 0.55) * 0.06;
      teddy.position.y = baseY + Math.sin(t * 1.25) * 0.005;

      // Sorry banner gentle cloth pendulum sway
      sorryBanner.group.rotation.z = Math.sin(t * 1.2) * 0.012;
      sorryBanner.group.position.y = sorryBanner.baseY + Math.sin(t * 1.2) * 0.004;

      // Pulse dusty-rose bedside glow
      pinkGlow.intensity = (isNight ? 4.2 : 1.5) + Math.sin(t * 1.7) * 0.4;

      // Refresh window sky canvas (~30fps for smooth clouds & asteroid shower)
      if (Math.floor(t * 30) !== Math.floor((t - 0.016) * 30)) {
        drawWindowSky(t);
        skyTex.needsUpdate = true;
      }

      // Gently breathe sunray shafts in Day mode
      if (sunRays.length > 0) {
        sunRays.forEach((ray, idx) => {
          (ray.material as THREE.MeshBasicMaterial).opacity =
            0.10 + 0.05 * Math.sin(t * 0.8 + idx * 1.1);
        });
      }

      // Fairy flicker
      scene.children.forEach(c => {
        if (c instanceof THREE.PointLight && c.color.r > 0.9 && c.color.g > 0.85) {
          c.intensity = 0.5 + Math.sin(t * 3.5 + c.position.x * 7) * 0.2;
        }
      });

      // Heart particles
      pTimer += 0.016;
      if (pTimer > 4 && particles.length < 10) {
        particles.push(spawnHeart(scene, teddyHead));
        pTimer = 0;
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 0.016;
        const ratio = p.life / p.maxLife;
        p.mesh.position.addScaledVector(p.vel, 0.016);
        p.mesh.position.y += 0.007;
        p.mesh.scale.setScalar(1 - ratio * 0.5);
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = 1 - ratio;
        p.mesh.rotation.z += 0.035;
        if (p.life >= p.maxLife) { scene.remove(p.mesh); particles.splice(i, 1); }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth, h = container.clientHeight;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('click', onPointerDown);
      renderer.domElement.removeEventListener('touchend', onPointerDown);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, [isNight]);

  return (
    <section id="dorm-room" className="relative w-full font-nunito select-none py-14 px-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <p
          className="text-[11px] font-mono uppercase tracking-[0.22em] mb-2 font-bold"
          style={{ color: 'var(--accent-strong)' }}
        >
          ✦ our cozy 3d sanctuary ✦
        </p>
        <h2
          className="text-4xl sm:text-5xl font-bold font-caveat flex items-center justify-center gap-2"
          style={{ color: 'var(--text-main)' }}
        >
          <span>Nush&apos;s Dorm Room</span><span>🏠</span>
        </h2>
        <p className="text-xs sm:text-sm mt-2 max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
          Rebuilt with a flush moonlight window, aligned nightstand lamp &amp; Maggi bowl, acoustic guitar, and our 2026 photos. Drag to explore.
        </p>
      </div>

      {/* 3D Canvas */}
      <div
        className="relative w-full h-[520px] sm:h-[620px] rounded-3xl overflow-hidden photo-glow-frame"
        style={{
          background: '#211713',
          border: '1.5px solid var(--accent-strong)',
        }}
      >
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Badges */}
        <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-[10px] font-mono text-zinc-300 pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse" />
          <span>Interactive 3D Sanctuary</span>
        </div>
        <button
          onClick={() => setManualMode(isNight ? 'day' : 'night')}
          className="absolute top-4 right-4 px-3.5 py-1.5 rounded-full text-[11px] font-mono font-bold transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            background: isNight ? 'rgba(33,23,19,0.85)' : 'rgba(255,245,245,0.9)',
            color: isNight ? '#D6B98C' : '#4A2430',
            border: '1px solid rgba(214,185,140,0.55)',
          }}
          title="Toggle Day (sunrays) / Night (asteroid shower)"
        >
          {timeLbl} · Switch
        </button>

        {/* Loading */}
        <AnimatePresence>
          {loading && (
            <motion.div initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#0c0817]/95 z-10">
              <div className="text-5xl mb-3 animate-bounce">🧸</div>
              <p className="text-pink-300 font-mono text-sm">Setting up our cozy room...</p>
              <div className="mt-4 flex gap-1.5">
                {[0,1,2].map(i=>(
                  <span key={i} className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" style={{animationDelay:`${i*0.2}s`}} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hint bar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 text-[10px] font-mono text-white/70 whitespace-nowrap">
            🖱️ drag to orbit · scroll to zoom · tap 🧸 Teddy, 🖼️ Photos, or 🎀 4th Anniversary Banner
          </div>
        </div>
      </div>

      {/* 3D Sorry Banner Modal */}
      <AnimatePresence>
        {sorryBannerModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
            onClick={() => setSorryBannerModal(false)}
          >
            <motion.div
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              transition={{ type: 'spring', stiffness: 350, damping: 25 }}
              className="bg-[#181028] border-2 border-pink-500/60 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-[0_0_80px_rgba(236,72,153,0.5)] text-center cursor-pointer select-none"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-5xl mb-3 animate-bounce">👑💖</div>
              <h3 className="text-xl sm:text-2xl font-bold font-quicksand text-white mb-2">
                Our 2026 Recap · Yajat &amp; Nush 🤎✨
              </h3>
              <p className="text-pink-200/90 font-nunito text-sm sm:text-base leading-relaxed mb-6">
                Four whole months of pure magic, our all-night calls, library dates, laughter, and building our entire universe together. You are my whole world, my favourite person, and my forever choice.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href="#letter"
                  onClick={() => setSorryBannerModal(false)}
                  className="px-6 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-quicksand font-bold text-sm shadow-lg hover:shadow-pink-500/30 transition-all hover:scale-105 active:scale-95"
                >
                  Read Our 4-Month Love Letter ↓
                </a>
                <button
                  type="button"
                  onClick={() => setSorryBannerModal(false)}
                  className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white/80 font-quicksand font-semibold text-sm transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Frame Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
            onClick={() => setSelectedPhoto(null)}
          >
            <motion.div
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              transition={{ type: 'spring', stiffness: 350, damping: 25 }}
              className="bg-[#181028] border-2 border-pink-500/50 rounded-3xl p-5 max-w-sm w-full shadow-[0_0_60px_rgba(236,72,153,0.4)] text-center cursor-pointer select-none"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden mb-4 border border-white/10 shadow-lg bg-black/40">
                <img
                  src={selectedPhoto.url}
                  alt="Couple Memory"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-white font-nunito text-sm font-bold leading-relaxed">
                &ldquo;{selectedPhoto.caption}&rdquo;
              </p>
              <p className="text-pink-300/70 text-[11px] font-mono mt-3">
                ✦ Tap anywhere to return to room ✦
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quote popup */}
      <AnimatePresence>
        {quote && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
            onClick={()=>setQuote(null)}>
            <motion.div initial={{scale:0.8,y:30}} animate={{scale:1,y:0}} exit={{scale:0.8,y:30}}
              transition={{type:'spring',stiffness:380,damping:24}}
              className="bg-[#180e2a] border-2 border-pink-500/60 rounded-3xl p-7 max-w-sm w-full shadow-[0_0_60px_rgba(236,72,153,0.5)] text-center cursor-pointer"
              onClick={e=>e.stopPropagation()}>
              <div className="text-5xl mb-4 animate-bounce">🧸</div>
              <p className="text-white font-nunito text-base leading-relaxed font-bold">&ldquo;{quote}&rdquo;</p>
              <p className="text-pink-300/70 text-[11px] font-mono mt-4">— Teddy Yajat · tap anywhere to close</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
