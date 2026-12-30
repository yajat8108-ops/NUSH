'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

type ChapterId = 'library' | 'escape' | 'kiss' | 'hackathon' | 'finale';
type Phase = 'title' | 'playing' | 'chapter_clear' | 'gameover' | 'victory';
type OutfitSet = 'auto' | 'samvitya' | 'traditional' | 'squid';
type ResolvedFit = Exclude<OutfitSet, 'auto'>;

const OUTFIT_LABELS: Record<OutfitSet, string> = {
  auto: '✨ Auto Fit',
  samvitya: '🧥 Samvitya Puffers',
  traditional: '🪔 Traditional Fits',
  squid: '🟥 Squid Game Set',
};

interface ChapterMeta {
  id: ChapterId;
  num: number;
  title: string;
  date: string;
  emoji: string;
  sticker: string;
  stickerDesc: string;
  accent: string;
  bgHex: number;
  fogHex: number;
}

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'library',
    num: 1,
    title: 'Central Library 3D',
    date: 'Sept 2026',
    emoji: '📚',
    sticker: 'Folded Note',
    stickerDesc: 'Fine: 100 forehead kisses',
    accent: '#f5b041',
    bgHex: 0x1c131d,
    fogHex: 0x261820,
  },
  {
    id: 'escape',
    num: 2,
    title: '8 PM Escape 3D',
    date: 'Daily Mission',
    emoji: '🚨',
    sticker: '2 AM Maggi',
    stickerDesc: 'Outran the 8 PM guards to GB-2',
    accent: '#ff7096',
    bgHex: 0x11152c,
    fogHex: 0x171b36,
  },
  {
    id: 'kiss',
    num: 3,
    title: 'Past AB-2 3D',
    date: 'Aug 22, 2026',
    emoji: '💋',
    sticker: 'Aug 22 Spark',
    stickerDesc: 'Our first sacred kiss under fireflies',
    accent: '#e082ff',
    bgHex: 0x1d0f2e,
    fogHex: 0x2c163d,
  },
  {
    id: 'hackathon',
    num: 4,
    title: 'Indore Hackathon 3D',
    date: 'Nov 2026 · 02:00 AM',
    emoji: '🏆',
    sticker: 'Squid Game Cutout',
    stickerDesc: 'First win + 2 AM Maggi break!',
    accent: '#4cd9a9',
    bgHex: 0x0c1a24,
    fogHex: 0x122633,
  },
  {
    id: 'finale',
    num: 5,
    title: 'Samvitya Finale 3D',
    date: 'Dec 2026',
    emoji: '🎡',
    sticker: 'Doomsday Ticket',
    stickerDesc: 'Fairy lights, Ferris wheel & Dec 25',
    accent: '#ffd166',
    bgHex: 0x1b102c,
    fogHex: 0x281736,
  },
];

const SAVE_KEY = 'nush_stolen_minutes_3d_v1';

interface SaveData {
  bestScore: number;
  stickers: string[];
}

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { bestScore: 0, stickers: [] };
    const p = JSON.parse(raw);
    return {
      bestScore: typeof p.bestScore === 'number' ? p.bestScore : 0,
      stickers: Array.isArray(p.stickers) ? p.stickers : [],
    };
  } catch {
    return { bestScore: 0, stickers: [] };
  }
}

function persistSave(d: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch {
    // ignore
  }
}

// Gentle Web Audio chime engine tuned to Haareya's G-major pentatonic scale
class StoryAudio {
  private ctx: AudioContext | null = null;
  muted = false;
  private idx = 0;
  private scale = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99];

  private ensure() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.04), now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  collect() {
    const f = this.scale[this.idx++ % this.scale.length];
    this.tone(f, 0.22, 'triangle', 0.08);
    this.tone(f * 2, 0.12, 'sine', 0.025);
  }
  tick() {
    const f = this.scale[this.idx++ % this.scale.length];
    this.tone(f * 0.5, 0.09, 'sine', 0.032);
  }
  sparkle() {
    this.tone(587.33, 0.18, 'sine', 0.065);
    setTimeout(() => this.tone(783.99, 0.24, 'sine', 0.055), 70);
    setTimeout(() => this.tone(987.77, 0.34, 'triangle', 0.05), 140);
  }
  hit() {
    this.tone(185, 0.22, 'sawtooth', 0.06, 90);
  }
  dash() {
    this.tone(260, 0.14, 'sine', 0.04, 520);
  }
  clear() {
    [392.0, 493.88, 587.33, 783.99].forEach((f, i) => setTimeout(() => this.tone(f, 0.42, 'triangle', 0.068), i * 80));
  }
}

// Procedural CanvasTexture for the glowing 02:00 AM digital clock & landmark signs
function makeSignTexture(line1: string, line2?: string, bg = '#101826', border = '#ff9f1c', fg = '#ffd166') {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 160;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = fg;
  ctx.font = 'bold 64px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 256, line2 ? 64 : 82);
  if (line2) {
    ctx.fillStyle = 'rgba(255,240,210,0.85)';
    ctx.font = 'bold 28px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(line2, 256, 120);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural Kurta pattern CanvasTexture (from foodfest-traditional-golden.jpg)
function makeKurtaTexture() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(0, 0, 128, 128);
  const cols = ['#d96b6b', '#6ab09b', '#d9a441', '#c77f99'];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = cols[(r + c) % cols.length];
      ctx.fillRect(6 + c * 15, 4 + r * 16, 4, 10);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CharRig {
  group: THREE.Group;
  body: THREE.Mesh;
  shoulders: THREE.Mesh;
  neck: THREE.Mesh;
  pufferGroup: THREE.Group;
  hoodieCollar: THREE.Group;
  kurtaTrim: THREE.Group;
  hoodRing: THREE.Mesh;
  dupatta: THREE.Group;
  stripe: THREE.Mesh;
  belt: THREE.Mesh;
  longHair: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  sleeveMeshes: THREE.Mesh[];
  jacketMeshes: THREE.Mesh[];
  pantsMeshes: THREE.Mesh[];
}

function createCharacterRig(isYajat: boolean, kurtaTex: THREE.CanvasTexture): CharRig {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0xe8be9e : 0xefc7ab, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161015, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0x1d1b22 : 0xf2eee9, roughness: 0.65 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xded9d2, roughness: 0.8 });

  const pantsMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0x222128 : 0x7a808b, roughness: 0.82 });
  const pantsMeshes: THREE.Mesh[] = [];

  // Articulated Legs + Sneakers
  const makeLeg = (lx: number) => {
    const legG = new THREE.Group();
    legG.position.set(lx, 0.52, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.28, 6, 12), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    legG.add(thigh);
    pantsMeshes.push(thigh);

    // Rounded sneaker
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 6, 10), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.42, 0.08);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.06, 0.34), soleMat);
    sole.position.set(0, -0.48, 0.07);
    legG.add(shoe, sole);
    group.add(legG);
    return legG;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);

  // Sculpted Torso (capsule silhouette) + rounded shoulders
  const bodyMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0xebe5d8 : 0x231f24, roughness: 0.68 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.54, 10, 20), bodyMat);
  body.scale.set(1.06, 1.0, 0.78);
  body.position.y = 0.94;
  body.castShadow = true;
  group.add(body);

  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.58, 8, 16), bodyMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(1.0, 1.0, 0.85);
  shoulders.position.set(0, 1.26, 0);
  shoulders.castShadow = true;
  group.add(shoulders);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.2, 12), skinMat);
  neck.position.set(0, 1.44, 0);
  group.add(neck);

  // Articulated Arms with quilted sleeves, dark cuffs & rounded hands
  const sleeveMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0xc9973b : 0x524d50, roughness: 0.62 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0x3b3d42 : 0x262326, roughness: 0.85 });
  const sleeveMeshes: THREE.Mesh[] = [];
  const makeArm = (ax: number) => {
    const armG = new THREE.Group();
    armG.position.set(ax, 1.28, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.48, 8, 12), sleeveMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    armG.add(sleeve);
    sleeveMeshes.push(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.1, 12), cuffMat);
    cuff.position.y = -0.52;
    armG.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), skinMat);
    hand.position.y = -0.61;
    hand.castShadow = true;
    armG.add(hand);

    armG.rotation.z = ax < 0 ? 0.18 : -0.18;
    group.add(armG);
    return armG;
  };
  const leftArm = makeArm(-0.5);
  const rightArm = makeArm(0.5);

  // Quilted Puffer Jacket Group (Samvitya real photos: layered horizontal ribs!)
  const pufferGroup = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({ color: isYajat ? 0xc9973b : 0x524d50, roughness: 0.52 });
  const jacketMeshes: THREE.Mesh[] = [];
  [-0.27, 0.27].forEach((jx) => {
    for (let r = 0; r < 4; r++) {
      const puff = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.18, 6, 12), jacketMat);
      puff.rotation.z = Math.PI / 2;
      puff.scale.set(0.68, 1.0, 1.55);
      puff.position.set(jx, 0.68 + r * 0.2, 0.04);
      puff.castShadow = true;
      pufferGroup.add(puff);
      jacketMeshes.push(puff);
    }
  });
  // Puffer collar wrap
  const jCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 8, 18, Math.PI * 1.4), jacketMat);
  jCollar.rotation.x = Math.PI / 2;
  jCollar.rotation.z = Math.PI * 0.8;
  jCollar.position.set(0, 1.38, -0.02);
  pufferGroup.add(jCollar);
  jacketMeshes.push(jCollar);
  group.add(pufferGroup);

  // Cream hoodie collar + drawstrings (Yajat Samvitya photo)
  const hoodieCollar = new THREE.Group();
  const hcMat = new THREE.MeshStandardMaterial({ color: 0xebe5d8, roughness: 0.8 });
  const hcRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.065, 8, 18), hcMat);
  hcRing.rotation.x = Math.PI / 2;
  hcRing.position.set(0, 1.39, 0.02);
  hoodieCollar.add(hcRing);
  if (isYajat) {
    [-0.06, 0.06].forEach((dx) => {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0xd6cec0 }));
      str.position.set(dx, 1.24, 0.31);
      hoodieCollar.add(str);
    });
  }
  group.add(hoodieCollar);

  // Traditional Kurta / Kurti Embroidered Trim
  const kurtaTrim = new THREE.Group();
  if (isYajat) {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.04), new THREE.MeshStandardMaterial({ color: 0xe6d6bc }));
    placket.position.set(0, 1.22, 0.31);
    kurtaTrim.add(placket);
    for (let i = 0; i < 3; i++) {
      const bt = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc9973b, metalness: 0.5, roughness: 0.3 }));
      bt.position.set(0, 1.3 - i * 0.1, 0.34);
      kurtaTrim.add(bt);
    }
  } else {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.05), new THREE.MeshStandardMaterial({ color: 0xdf5c82, roughness: 0.6 }));
    panel.position.set(0, 0.96, 0.29);
    kurtaTrim.add(panel);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 20), new THREE.MeshStandardMaterial({ color: 0xffe082, metalness: 0.45, roughness: 0.35 }));
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.04, 0.78, 1);
    hem.position.set(0, 0.56, 0);
    kurtaTrim.add(hem);
  }
  group.add(kurtaTrim);

  // Squid Game black zipper + belt + hood rim
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161216, roughness: 0.55 });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.96, 0.06), darkMat);
  stripe.position.set(0, 0.94, 0.33);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.43, 0.11, 20), darkMat);
  belt.scale.set(1.04, 1, 0.78);
  belt.position.set(0, 0.76, 0);
  const hoodRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.43, 0.1, 12, 26),
    new THREE.MeshStandardMaterial({ color: 0xe02b20, roughness: 0.6 })
  );
  hoodRing.position.set(0, 1.72, -0.04);
  group.add(stripe, belt, hoodRing);

  // Flowing Blush-Pink Dupatta (Nush Traditional photo)
  const dupatta = new THREE.Group();
  const dupMat = new THREE.MeshStandardMaterial({ color: 0xf29eb0, transparent: true, opacity: 0.86, roughness: 0.72, side: THREE.DoubleSide });
  [-0.44, 0.44].forEach((dx) => {
    const dr = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.28), dupMat);
    dr.position.set(dx, 0.92, 0.12);
    dr.rotation.z = dx < 0 ? 0.08 : -0.08;
    dupatta.add(dr);
  });
  const backDrape = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.08), dupMat);
  backDrape.position.set(0, 1.12, -0.26);
  dupatta.add(backDrape);
  group.add(dupatta);

  // Sculpted Long Hair (Nush)
  const longHair = new THREE.Group();
  const backCurtain = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.58, 8, 14), hairMat);
  backCurtain.scale.set(1.22, 1.0, 0.55);
  backCurtain.position.set(0, 1.32, -0.22);
  longHair.add(backCurtain);
  [-0.29, 0.29].forEach((hx) => {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.52, 6, 10), hairMat);
    lock.position.set(hx, 1.42, 0.08);
    longHair.add(lock);
  });
  group.add(longHair);

  // Sculpted Head Group
  const head = new THREE.Group();
  head.position.y = 1.72;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), skinMat);
  skull.scale.set(0.96, 1.04, 0.98);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  [-0.32, 0.32].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
    ear.position.set(ex, -0.02, 0);
    head.add(ear);
  });

  // Subtle rounded nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
  nose.position.set(0, -0.04, 0.34);
  head.add(nose);

  // Sculpted Layered Hair Cap
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.365, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.position.y = 0.04;
  head.add(hairCap);
  if (isYajat) {
    // Wavy parted bangs matching samvitya-fairylights-1.jpg
    [-0.14, 0.14].forEach((bx, i) => {
      const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.16, 6, 10), hairMat);
      wave.rotation.z = i === 0 ? 0.65 : -0.65;
      wave.rotation.x = 0.2;
      wave.position.set(bx, 0.24, 0.22);
      head.add(wave);
    });
  } else {
    // Smooth center-part crown + tiny golden earrings
    const earRingMat = new THREE.MeshStandardMaterial({ color: 0xffd966, metalness: 0.7, roughness: 0.25 });
    [-0.33, 0.33].forEach((ex) => {
      const er = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), earRingMat);
      er.position.set(ex, -0.08, 0.04);
      head.add(er);
    });
  }

  // Glossy Eyes with white catchlight sparkles (blinking groups!)
  const makeEye = (ex: number) => {
    const eg = new THREE.Group();
    eg.position.set(ex, 0.02, 0.305);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), new THREE.MeshStandardMaterial({ color: 0x1e141c, roughness: 0.12 }));
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(0.016, 0.018, 0.036);
    eg.add(iris, shine);
    head.add(eg);
    return eg;
  };
  const leftEye = makeEye(-0.125);
  const rightEye = makeEye(0.125);

  // Expressive eyebrows
  [-0.125, 0.125].forEach((ex, i) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.02, 0.02), hairMat);
    brow.position.set(ex, 0.105, 0.31);
    brow.rotation.z = i === 0 ? 0.08 : -0.08;
    head.add(brow);
  });

  // Soft cheek blush
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff7096, transparent: true, opacity: 0.36 });
  [-0.19, 0.19].forEach((bx) => {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), blushMat);
    bl.scale.set(1.25, 0.62, 0.35);
    bl.position.set(bx, -0.075, 0.285);
    head.add(bl);
  });

  // Warm curved smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.014, 6, 14, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7a3e44 })
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.105, 0.31);
  head.add(smile);

  if (isYajat) {
    // Sleek dark rectangular eyeglasses with faint lens sheen
    const glMat = new THREE.MeshStandardMaterial({ color: 0x1d171f, roughness: 0.25, metalness: 0.5 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1 });
    [-0.125, 0.125].forEach((gx) => {
      const f = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.013, 6, 4), glMat);
      f.rotation.z = Math.PI / 4;
      f.scale.set(1.08, 0.85, 1);
      f.position.set(gx, 0.02, 0.34);
      head.add(f);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.085), lensMat);
      lens.position.set(gx, 0.02, 0.335);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.018), glMat);
    bridge.position.set(0, 0.02, 0.345);
    head.add(bridge);
    // Subtle light beard & mustache contour
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.328, 18, 12, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.28),
      new THREE.MeshStandardMaterial({ color: 0x2e211e, transparent: true, opacity: 0.36, roughness: 0.92 })
    );
    beard.position.set(0, -0.02, 0.03);
    head.add(beard);
  }

  group.add(head);
  group.userData.kurtaTex = kurtaTex;

  return {
    group, body, shoulders, neck, pufferGroup, hoodieCollar, kurtaTrim,
    hoodRing, dupatta, stripe, belt, longHair, head,
    leftArm, rightArm, leftLeg, rightLeg, leftEye, rightEye,
    sleeveMeshes, jacketMeshes, pantsMeshes,
  };
}

function applyRigOutfit(rig: CharRig, isYajat: boolean, fit: ResolvedFit) {
  const bMat = rig.body.material as THREE.MeshStandardMaterial;
  const sMat = rig.sleeveMeshes[0].material as THREE.MeshStandardMaterial;
  const jMat = rig.jacketMeshes[0].material as THREE.MeshStandardMaterial;
  const pMat = rig.pantsMeshes[0].material as THREE.MeshStandardMaterial;

  rig.pufferGroup.visible = false;
  rig.hoodieCollar.visible = false;
  rig.kurtaTrim.visible = false;
  rig.hoodRing.visible = false;
  rig.dupatta.visible = false;
  rig.stripe.visible = false;
  rig.belt.visible = false;
  rig.longHair.visible = !isYajat && fit !== 'squid';

  if (fit === 'squid') {
    bMat.map = null;
    bMat.color.setHex(0xe02b20);
    sMat.color.setHex(0xe02b20);
    pMat.color.setHex(0xc92218);
    rig.hoodRing.visible = true;
    rig.stripe.visible = true;
    rig.belt.visible = true;
  } else if (fit === 'traditional') {
    pMat.color.setHex(isYajat ? 0xe8dfd0 : 0xdf5c82);
    rig.kurtaTrim.visible = true;
    if (isYajat) {
      bMat.map = rig.group.userData.kurtaTex as THREE.CanvasTexture;
      bMat.color.setHex(0xffffff);
      sMat.color.setHex(0xf4ead8);
    } else {
      bMat.map = null;
      bMat.color.setHex(0xe5b23a);
      sMat.color.setHex(0xdf5c82);
      rig.dupatta.visible = true;
    }
  } else {
    // Samvitya matching puffers
    bMat.map = null;
    pMat.color.setHex(isYajat ? 0x222128 : 0x7a808b);
    rig.pufferGroup.visible = true;
    rig.hoodieCollar.visible = isYajat;
    if (isYajat) {
      bMat.color.setHex(0xebe5d8);
      jMat.color.setHex(0xc9973b);
      sMat.color.setHex(0xc9973b);
    } else {
      bMat.color.setHex(0x231f24);
      jMat.color.setHex(0x524d50);
      sMat.color.setHex(0x524d50);
    }
  }
  bMat.needsUpdate = true;
}

interface Guard3D {
  mesh: THREE.Group;
  cone: THREE.Mesh;
  x: number;
  z: number;
  dir: number;
  speed: number;
  sweepBase: number;
  sweepSpeed: number;
  distractedUntil: number;
}

interface Pickup3D {
  mesh: THREE.Mesh;
  kind: 'code' | 'maggi' | 'cheese' | 'coffee' | 'bug' | 'sleep' | 'lantern' | 'hibiscus' | 'ticket';
  vy: number;
  rotSpeed: number;
}

export default function StolenMinutes3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<StoryAudio | null>(null);
  if (!audioRef.current) audioRef.current = new StoryAudio();

  const [phase, setPhase] = useState<Phase>('title');
  const [chapterIdx, setChapterIdx] = useState<number>(0);
  const [outfit, setOutfit] = useState<OutfitSet>('auto');
  const [score, setScore] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(3);
  const [progress, setProgress] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [banner, setBanner] = useState<string>('');
  const [save, setSave] = useState<SaveData>({ bestScore: 0, stickers: [] });
  const [kissHits, setKissHits] = useState<number>(0);
  const [singleMode, setSingleMode] = useState<boolean>(false);

  useEffect(() => {
    setSave(loadSave());
  }, []);

  const simRef = useRef({
    phase: 'title' as Phase,
    chapterIdx: 0,
    outfit: 'auto' as OutfitSet,
    score: 0,
    hearts: 3,
    progress: 0,
    time: 0,
    invulnUntil: 0,
    singleMode: false,
    keys: {} as Record<string, boolean>,
    holdAction: false,
    touchX: 0,
    touchZ: 0,
    lastHud: 0,
    bannerTimer: 0,

    // Chapter 1: Library
    libMeter: 0,
    libCycle: 0,
    libNoteT: -1,
    libNoteCd: 0,

    // Chapter 2: Escape
    escX: -8,
    escZ: 0,
    escDashCd: 0,
    escDashT: 0,
    escShieldUntil: 0,
    escSpeedUntil: 0,
    escTimer: 52,

    // Chapter 3: AB-2 Kiss
    kissRadius: 2.3,
    kissHits: 0,
    kissCd: 0,
    kissGlow: 0,

    // Chapter 4 & 5: Catcher
    catX: 0,
    catMeter: 0,
    catTimer: 40,
    catSpawnT: 0.4,
    catDoubleUntil: 0,
  });

  const flashBanner = useCallback((msg: string) => {
    setBanner(msg);
    simRef.current.bannerTimer = 2.2;
  }, []);

  const syncHud = useCallback((force = false) => {
    const s = simRef.current;
    const now = performance.now();
    if (!force && now - s.lastHud < 90) return;
    s.lastHud = now;
    setScore(Math.round(s.score));
    setHearts(s.hearts);
    setProgress(Math.max(0, Math.min(100, Math.round(s.progress))));
    setKissHits(s.kissHits);
  }, []);

  const unlockSticker = useCallback((id: string) => {
    setSave((prev) => {
      const next = {
        bestScore: Math.max(prev.bestScore, Math.round(simRef.current.score)),
        stickers: prev.stickers.includes(id) ? prev.stickers : [...prev.stickers, id],
      };
      persistSave(next);
      return next;
    });
  }, []);

  const setupChapter = useCallback((idx: number) => {
    const s = simRef.current;
    s.chapterIdx = idx;
    s.progress = 0;
    s.invulnUntil = s.time + 0.6;
    s.holdAction = false;
    if (idx === 0) {
      s.libMeter = 0; s.libCycle = 0; s.libNoteT = -1; s.libNoteCd = 0;
    } else if (idx === 1) {
      s.escX = -8; s.escZ = 0; s.escDashCd = 0; s.escDashT = 0; s.escShieldUntil = 0; s.escSpeedUntil = 0; s.escTimer = 52;
    } else if (idx === 2) {
      s.kissRadius = 2.3; s.kissHits = 0; s.kissCd = 0; s.kissGlow = 0;
    } else {
      s.catX = 0; s.catMeter = 0; s.catTimer = 40; s.catSpawnT = 0.35; s.catDoubleUntil = 0;
    }
    setChapterIdx(idx);
    syncHud(true);
  }, [syncHud]);

  const startGame = useCallback((idx = 0, single = false) => {
    const s = simRef.current;
    s.score = 0;
    s.hearts = 3;
    s.singleMode = single;
    setSingleMode(single);
    setupChapter(idx);
    s.phase = 'playing';
    setPhase('playing');
    audioRef.current?.sparkle();
  }, [setupChapter]);

  const clearChapter = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'playing') return;
    s.score += 260 + s.hearts * 60;
    unlockSticker(CHAPTERS[s.chapterIdx].id);
    audioRef.current?.clear();
    s.phase = 'chapter_clear';
    setPhase('chapter_clear');
    syncHud(true);
  }, [syncHud, unlockSticker]);

  const damage = useCallback((msg: string) => {
    const s = simRef.current;
    if (s.time < s.invulnUntil || s.phase !== 'playing') return;
    s.hearts -= 1;
    s.invulnUntil = s.time + 1.2;
    audioRef.current?.hit();
    flashBanner(msg);
    if (s.hearts <= 0) {
      setSave((prev) => {
        const next = { bestScore: Math.max(prev.bestScore, Math.round(s.score)), stickers: prev.stickers };
        persistSave(next);
        return next;
      });
      s.phase = 'gameover';
      setPhase('gameover');
    }
    syncHud(true);
  }, [flashBanner, syncHud]);

  const primaryAction = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'playing') return;
    if (s.chapterIdx === 0) {
      if (s.libNoteT < 0 && s.libNoteCd <= 0) {
        s.libNoteT = 0;
        s.libNoteCd = 0.7;
        audioRef.current?.dash();
      }
    } else if (s.chapterIdx === 1) {
      if (s.escDashCd <= 0) {
        s.escDashT = 0.24;
        s.escDashCd = 1.25;
        audioRef.current?.dash();
        flashBanner('⚡ Dash!');
      }
    } else if (s.chapterIdx === 2) {
      if (s.kissCd > 0) return;
      const dist = Math.abs(s.kissRadius - 1.0);
      if (dist <= 0.36) {
        s.kissHits += 1;
        s.score += dist <= 0.16 ? 160 : 100;
        s.kissGlow = 1;
        s.kissCd = 0.28;
        s.progress = (s.kissHits / 5) * 100;
        audioRef.current?.sparkle();
        flashBanner(dist <= 0.16 ? '💋 Perfect! +160' : '✨ Sweet! +100');
        if (s.kissHits >= 5) clearChapter();
      } else {
        s.kissCd = 0.22;
        audioRef.current?.tick();
        flashBanner('Wait for the ring to meet the gold halo…');
      }
      syncHud(true);
    }
  }, [clearChapter, flashBanner, syncHud]);

  // Keyboard listeners
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && simRef.current.phase === 'playing') {
        e.preventDefault();
      }
      simRef.current.keys[k] = true;
      if (k === ' ' || k === 'enter' || k === 'shift') {
        simRef.current.holdAction = true;
        if (!e.repeat && (simRef.current.chapterIdx === 1 || simRef.current.chapterIdx === 2)) {
          primaryAction();
        }
      }
      if ((k === 'e' || k === 'f') && !e.repeat && simRef.current.chapterIdx === 0) {
        primaryAction();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      simRef.current.keys[k] = false;
      if (k === ' ' || k === 'enter' || k === 'shift') simRef.current.holdAction = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [primaryAction]);

  // Three.js Scene Setup + 5 3D Rooms + 3D Characters
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 460);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CHAPTERS[0].bgHex);
    scene.fog = new THREE.FogExp2(CHAPTERS[0].fogHex, 0.032);

    const camera = new THREE.PerspectiveCamera(48, (container.clientWidth || 800) / (container.clientHeight || 460), 0.1, 100);
    camera.position.set(0, 4.4, 9.6);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffe6cc, 0x261d3a, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffdca8, 1.35);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xff7aa8, 0.75, 22);
    rimLight.position.set(-4, 5, -3);
    scene.add(rimLight);

    // Shared texture & 3D character rigs
    const kurtaTex = makeKurtaTexture();
    const yajat = createCharacterRig(true, kurtaTex);
    const nush = createCharacterRig(false, kurtaTex);
    scene.add(yajat.group, nush.group);

    // =========================================================================
    // ROOM 1: CENTRAL LIBRARY 3D
    // =========================================================================
    const roomLib = new THREE.Group();
    const libFloor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.85 }));
    libFloor.position.y = -0.1; libFloor.receiveShadow = true; roomLib.add(libFloor);
    const libWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 0.3), new THREE.MeshStandardMaterial({ color: 0x291a20, roughness: 0.9 }));
    libWall.position.set(0, 3, -5); roomLib.add(libWall);
    // Bookshelves with colorful 3D book rows
    const bookCols = [0x9e3a52, 0x3b6e78, 0xb5835a, 0x5c5b8c, 0xc77d5c, 0x548a62];
    for (let s = -2; s <= 2; s++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x3a2319, roughness: 0.82 }));
      shelf.position.set(s * 2.8, 2.2, -4.6); roomLib.add(shelf);
      for (let r = 0; r < 3; r++) {
        for (let b = 0; b < 5; b++) {
          const bk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.32), new THREE.MeshStandardMaterial({ color: bookCols[(s + r + b + 6) % bookCols.length], roughness: 0.75 }));
          bk.position.set(s * 2.8 - 0.68 + b * 0.34, 1.15 + r * 1.1, -4.35);
          roomLib.add(bk);
        }
      }
    }
    // Study table
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 2.2), new THREE.MeshStandardMaterial({ color: 0x6e422e, roughness: 0.6 }));
    tableTop.position.set(0, 1.0, 0.2); tableTop.receiveShadow = true; tableTop.castShadow = true; roomLib.add(tableTop);
    [-2.4, 2.4].forEach((tx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.0, 1.8), new THREE.MeshStandardMaterial({ color: 0x45281c }));
      leg.position.set(tx, 0.5, 0.2); roomLib.add(leg);
    });
    // Librarian orb + sweeping red/gold gaze cone
    const libHead = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshStandardMaterial({ color: 0x7a6585, emissive: 0x332233 }));
    libHead.position.set(0, 2.35, -3.2); roomLib.add(libHead);
    const libCone = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 5.2, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
    );
    libCone.position.set(0, 1.5, -1.0);
    libCone.rotation.x = Math.PI * 0.68;
    roomLib.add(libCone);
    // Flying sticky note
    const stickyNote = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: 0xffe599, emissive: 0xd4a017, emissiveIntensity: 0.3 }));
    stickyNote.visible = false;
    roomLib.add(stickyNote);
    scene.add(roomLib);

    // =========================================================================
    // ROOM 2: 8:00 PM CAMPUS ESCAPE 3D
    // =========================================================================
    const roomEsc = new THREE.Group();
    const escGround = new THREE.Mesh(new THREE.BoxGeometry(28, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0x2a243d, roughness: 0.9 }));
    escGround.position.set(1, -0.1, 0); escGround.receiveShadow = true; roomEsc.add(escGround);
    const landmarks = [
      { x: -8, t: 'OPEN AUDI' },
      { x: -3.5, t: 'AB-1' },
      { x: 1, t: 'DR. MORPHIN' },
      { x: 5.5, t: 'GB-1' },
      { x: 10, t: 'GB-2 GATE ❤️' },
    ];
    landmarks.forEach((lm) => {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.68, 0.14), new THREE.MeshBasicMaterial({ map: makeSignTexture(lm.t, undefined, '#1a1530', '#ff85a2', '#ffe5b4') }));
      sign.position.set(lm.x, 2.75, -3.5);
      roomEsc.add(sign);
    });
    const escShadows = [
      { x: -5.2, z: -2.2 }, { x: -1.8, z: 2.1 }, { x: 2.2, z: -2.1 }, { x: 6.2, z: 2.0 },
    ];
    escShadows.forEach((sh) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x1e5c45, emissive: 0x123828, emissiveIntensity: 0.45 }));
      pad.position.set(sh.x, 0.04, sh.z); roomEsc.add(pad);
    });
    const goalPortal = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.14, 12, 28), new THREE.MeshBasicMaterial({ color: 0xff7096 }));
    goalPortal.position.set(10.2, 1.3, 0); goalPortal.rotation.y = Math.PI / 2; roomEsc.add(goalPortal);

    const guards: Guard3D[] = [];
    [-3.6, 0.5, 4.4, 7.6].forEach((gx, i) => {
      const gg = new THREE.Group();
      const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0xef476f }));
      gb.position.y = 0.55; gg.add(gb);
      const gh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffdcc0 }));
      gh.position.y = 1.32; gg.add(gh);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 3.2, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.45, 1.7);
      gg.add(cone);
      gg.position.set(gx, 0, i % 2 === 0 ? -1.2 : 1.2);
      roomEsc.add(gg);
      guards.push({ mesh: gg, cone, x: gx, z: gg.position.z, dir: i % 2 === 0 ? 1 : -1, speed: 1.55 + i * 0.22, sweepBase: 0, sweepSpeed: 1.4 + i * 0.2, distractedUntil: 0 });
    });
    scene.add(roomEsc);

    // =========================================================================
    // ROOM 3: PAST AB-2 (AUG 22, 3D)
    // =========================================================================
    const roomKiss = new THREE.Group();
    const kissFloor = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7, 0.25, 32), new THREE.MeshStandardMaterial({ color: 0x3b2242, roughness: 0.85 }));
    kissFloor.position.y = -0.12; kissFloor.receiveShadow = true; roomKiss.add(kissFloor);
    const targetRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 12, 36), new THREE.MeshBasicMaterial({ color: 0xfff0f6 }));
    targetRing.position.set(0, 2.5, 0.2); roomKiss.add(targetRing);
    const beatRing = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.07, 12, 36), new THREE.MeshBasicMaterial({ color: 0xff85c0 }));
    beatRing.position.set(0, 2.5, 0.25); roomKiss.add(beatRing);
    const fireflies: THREE.Mesh[] = [];
    const ffGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const ffMat = new THREE.MeshBasicMaterial({ color: 0xffe09a });
    for (let i = 0; i < 22; i++) {
      const ff = new THREE.Mesh(ffGeo, ffMat);
      ff.position.set((Math.random() - 0.5) * 9, 0.8 + Math.random() * 4, (Math.random() - 0.5) * 5);
      roomKiss.add(ff); fireflies.push(ff);
    }
    scene.add(roomKiss);

    // =========================================================================
    // ROOM 4: INDORE HACKATHON 02:00 AM + STEAMING MAGGI 3D
    // =========================================================================
    const roomHack = new THREE.Group();
    const hackFloor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0x16242f, roughness: 0.85 }));
    hackFloor.position.y = -0.1; hackFloor.receiveShadow = true; roomHack.add(hackFloor);
    const clockSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.2, 0.16),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('02:00 AM', 'INDORE · MAGGI TIME', '#0e1722', '#ff9f1c', '#ffcf70') })
    );
    clockSign.position.set(0, 3.8, -3.5); roomHack.add(clockSign);
    // Steaming 3D Maggi bowls on back desks
    const steamPuffs: THREE.Mesh[] = [];
    [-3.4, 3.4].forEach((bx) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 1.1), new THREE.MeshStandardMaterial({ color: 0x3b2c32 }));
      desk.position.set(bx, 1.0, -2.5); roomHack.add(desk);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.34, 16), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 }));
      bowl.position.set(bx, 1.25, -2.4); roomHack.add(bowl);
      const noodle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.7 }));
      noodle.position.set(bx, 1.42, -2.4); roomHack.add(noodle);
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
        sp.position.set(bx + (i - 1) * 0.14, 1.6 + i * 0.22, -2.4);
        sp.userData.baseX = bx + (i - 1) * 0.14;
        roomHack.add(sp);
        steamPuffs.push(sp);
      }
    });
    scene.add(roomHack);

    // =========================================================================
    // ROOM 5: SAMVITYA & DOOMSDAY FINALE 3D (Rotating Ferris Wheel + Fairy Lights)
    // =========================================================================
    const roomFin = new THREE.Group();
    const finFloor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.5, 0.22, 32), new THREE.MeshStandardMaterial({ color: 0x261833, roughness: 0.88 }));
    finFloor.position.y = -0.11; finFloor.receiveShadow = true; roomFin.add(finFloor);
    // Rotating 3D Ferris Wheel
    const wheel = new THREE.Group();
    wheel.position.set(3.2, 3.6, -4.5);
    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.12, 10, 32), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    wheel.add(rimMesh);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe69a : 0xff85b3 }));
      bulb.position.set(Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0);
      wheel.add(bulb);
    }
    roomFin.add(wheel);
    // Overhead fairy light bulbs
    for (let i = -5; i <= 5; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe599 }));
      b.position.set(i * 1.15, 4.4 - Math.cos(i * 0.25) * 0.55, -1.6);
      roomFin.add(b);
    }
    scene.add(roomFin);

    // Falling 3D pickups pool for chapters 4 & 5
    const pickups: Pickup3D[] = [];
    const clearPickups = () => {
      pickups.forEach((p) => scene.remove(p.mesh));
      pickups.length = 0;
    };

    const spawnPickup = (isFinale: boolean) => {
      const r = Math.random();
      let kind: Pickup3D['kind'] = 'code';
      let mesh: THREE.Mesh;
      if (!isFinale) {
        if (r < 0.30) { kind = 'code'; mesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshStandardMaterial({ color: 0x4cd9a9, emissive: 0x1a5e45 })); }
        else if (r < 0.48) { kind = 'maggi'; mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.38, 12), new THREE.MeshStandardMaterial({ color: 0xff595e, emissive: 0x701e14 })); }
        else if (r < 0.62) { kind = 'cheese'; mesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.46), new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x6b4e0a })); }
        else { kind = 'bug'; mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36), new THREE.MeshStandardMaterial({ color: 0x9b5de5, emissive: 0x3b1a61 })); }
      } else {
        if (r < 0.48) { kind = 'lantern'; mesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffbe55 })); }
        else if (r < 0.78) { kind = 'hibiscus'; mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.24, 0.08, 24, 6), new THREE.MeshBasicMaterial({ color: 0xff7096 })); }
        else { kind = 'ticket'; mesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.08), new THREE.MeshStandardMaterial({ color: 0xffe17d, emissive: 0x8a6d0f })); }
      }
      mesh.position.set((Math.random() - 0.5) * 9.5, 6.2, 0.2);
      mesh.castShadow = true;
      scene.add(mesh);
      pickups.push({ mesh, kind, vy: 2.3 + Math.random() * 1.4, rotSpeed: (Math.random() - 0.5) * 3 });
    };

    const setRoomVisibility = (idx: number) => {
      roomLib.visible = idx === 0;
      roomEsc.visible = idx === 1;
      roomKiss.visible = idx === 2;
      roomHack.visible = idx === 3;
      roomFin.visible = idx === 4 || simRef.current.phase !== 'playing';
      const meta = CHAPTERS[idx] || CHAPTERS[4];
      (scene.background as THREE.Color).setHex(simRef.current.phase === 'playing' ? meta.bgHex : CHAPTERS[4].bgHex);
      (scene.fog as THREE.FogExp2).color.setHex(simRef.current.phase === 'playing' ? meta.fogHex : CHAPTERS[4].fogHex);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let prev = performance.now();
    let lastFit: ResolvedFit | '' = '';
    let lastRoom = -1;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const s = simRef.current;
      s.time += dt;

      if (s.bannerTimer > 0) {
        s.bannerTimer -= dt;
        if (s.bannerTimer <= 0) setBanner('');
      }

      // Resolve outfit & update 3D rigs only when changed
      const fit: ResolvedFit =
        s.outfit !== 'auto'
          ? s.outfit
          : s.phase !== 'playing'
            ? 'samvitya'
            : s.chapterIdx === 3
              ? 'squid'
              : s.chapterIdx === 0 || s.chapterIdx === 2
                ? 'traditional'
                : 'samvitya';
      if (fit !== lastFit) {
        lastFit = fit;
        applyRigOutfit(yajat, true, fit);
        applyRigOutfit(nush, false, fit);
      }

      const activeRoom = s.phase === 'playing' ? s.chapterIdx : 4;
      if (activeRoom !== lastRoom) {
        lastRoom = activeRoom;
        setRoomVisibility(activeRoom);
        clearPickups();
      }

      // Animate Ferris wheel in Samvitya room
      wheel.rotation.z += dt * 0.22;

      // Lifelike breathing, blinking & gentle arm/head motion
      const breatheY = Math.sin(s.time * 2.1) * 0.018;
      const blinkY = Math.sin(s.time * 0.85) > 0.975 ? 0.14 : 1;
      const blinkN = Math.sin(s.time * 0.85 + 2.4) > 0.975 ? 0.14 : 1;
      yajat.leftEye.scale.y = yajat.rightEye.scale.y = blinkY;
      nush.leftEye.scale.y = nush.rightEye.scale.y = blinkN;
      yajat.head.position.y = 1.72 + breatheY;
      nush.head.position.y = 1.72 - breatheY * 0.8;
      yajat.head.rotation.z = Math.sin(s.time * 0.9) * 0.04;
      nush.head.rotation.z = Math.sin(s.time * 0.9 + 1.1) * 0.04;
      const walking = s.phase === 'playing' && s.chapterIdx === 1 && (Math.abs(s.touchX) > 0.1 || Math.abs(s.touchZ) > 0.1 || s.keys['a'] || s.keys['d'] || s.keys['w'] || s.keys['s'] || s.keys['arrowleft'] || s.keys['arrowright'] || s.keys['arrowup'] || s.keys['arrowdown']);
      const swing = walking ? Math.sin(s.time * 11) * 0.45 : Math.sin(s.time * 1.8) * 0.05;
      yajat.leftArm.rotation.x = swing;
      yajat.rightArm.rotation.x = -swing;
      yajat.leftLeg.rotation.x = -swing * 0.85;
      yajat.rightLeg.rotation.x = swing * 0.85;
      nush.leftArm.rotation.x = -swing;
      nush.rightArm.rotation.x = swing;
      nush.leftLeg.rotation.x = swing * 0.85;
      nush.rightLeg.rotation.x = -swing * 0.85;

      if (s.phase !== 'playing') {
        camera.position.lerp(new THREE.Vector3(Math.sin(s.time * 0.25) * 1.4, 3.3, 8.8), dt * 2.5);
        camera.lookAt(0, 1.4, -0.5);
        yajat.group.position.set(-0.95, Math.sin(s.time * 2.2) * 0.05, 0.3);
        nush.group.position.set(0.95, Math.sin(s.time * 2.2 + 0.8) * 0.05, 0.3);
        yajat.group.rotation.y = 0.35;
        nush.group.rotation.y = -0.35;
      } else if (s.chapterIdx === 0) {
        // Chapter 1: Central Library 3D
        camera.position.lerp(new THREE.Vector3(0, 3.9, 8.4), dt * 4);
        camera.lookAt(0, 1.3, -1);
        yajat.group.position.set(-1.95, 0, 0.2);
        nush.group.position.set(1.95, 0, 0.2);
        yajat.group.rotation.y = Math.PI * 0.46;
        nush.group.rotation.y = -Math.PI * 0.46;

        s.libCycle += dt;
        const sweep = (Math.sin(s.libCycle * 1.5 - Math.PI / 2) + 1) * 0.5;
        const watching = sweep > 0.72;
        const warning = sweep > 0.56 && !watching;
        (libCone.material as THREE.MeshBasicMaterial).color.setHex(watching ? 0xff4d6d : warning ? 0xffd166 : 0x80ed99);
        (libCone.material as THREE.MeshBasicMaterial).opacity = watching ? 0.36 : warning ? 0.22 : 0.08;
        (libHead.material as THREE.MeshStandardMaterial).emissive.setHex(watching ? 0xff2244 : 0x221122);

        s.libNoteCd = Math.max(0, s.libNoteCd - dt);
        if (s.holdAction) {
          if (watching) {
            damage('👀 Librarian caught you staring!');
            s.holdAction = false;
          } else {
            s.libMeter += dt * 16;
            s.score += dt * 40;
          }
        }
        if (s.libNoteT >= 0) {
          s.libNoteT += dt * 1.4;
          stickyNote.visible = true;
          stickyNote.position.set(-1.7 + s.libNoteT * 3.4, 1.6 + Math.sin(s.libNoteT * Math.PI) * 1.2, 0.2);
          stickyNote.rotation.y += dt * 8;
          if (s.libNoteT >= 1) {
            stickyNote.visible = false;
            s.libNoteT = -1;
            if (watching) damage('Librarian saw the sticky note!');
            else {
              s.libMeter += 16; s.score += 125;
              audioRef.current?.collect();
              flashBanner('💌 Sticky note delivered! +125');
            }
          }
        }
        s.progress = Math.min(100, s.libMeter);
        if (s.libMeter >= 100) clearChapter();
      } else if (s.chapterIdx === 1) {
        // Chapter 2: 8 PM Campus Escape 3D
        s.escTimer -= dt;
        s.escDashCd = Math.max(0, s.escDashCd - dt);
        s.escDashT = Math.max(0, s.escDashT - dt);
        let dx = s.touchX, dz = s.touchZ;
        if (s.keys['arrowleft'] || s.keys['a']) dx -= 1;
        if (s.keys['arrowright'] || s.keys['d']) dx += 1;
        if (s.keys['arrowup'] || s.keys['w']) dz -= 1;
        if (s.keys['arrowdown'] || s.keys['s']) dz += 1;
        const len = Math.hypot(dx, dz);
        if (len > 1) { dx /= len; dz /= len; }
        const sp = 3.8 * (s.escDashT > 0 ? 2.1 : 1);
        s.escX = Math.max(-9.5, Math.min(10.5, s.escX + dx * sp * dt));
        s.escZ = Math.max(-3.1, Math.min(3.1, s.escZ + dz * sp * dt));

        yajat.group.position.set(s.escX - 0.35, Math.abs(len) > 0.1 ? Math.abs(Math.sin(s.time * 10)) * 0.12 : 0, s.escZ);
        nush.group.position.set(s.escX + 0.35, Math.abs(len) > 0.1 ? Math.abs(Math.sin(s.time * 10 + 1)) * 0.12 : 0, s.escZ + 0.15);
        yajat.group.rotation.y = Math.PI * 0.5;
        nush.group.rotation.y = Math.PI * 0.5;

        const hidden = escShadows.some((sh) => Math.hypot(s.escX - sh.x, s.escZ - sh.z) < 1.15);
        guards.forEach((g) => {
          g.z += g.speed * g.dir * dt;
          if (g.z > 2.6 || g.z < -2.6) g.dir *= -1;
          g.mesh.position.set(g.x, 0, g.z);
          g.mesh.rotation.y = Math.sin(s.time * g.sweepSpeed) * 0.9;
          const d = Math.hypot(s.escX - g.x, s.escZ - g.z);
          if (!hidden && d < 1.75) damage('🚨 Guard spotted you! Hide in green pads');
        });
        goalPortal.rotation.z += dt * 1.5;
        camera.position.lerp(new THREE.Vector3(s.escX * 0.65, 5.2, 8.8), dt * 4);
        camera.lookAt(s.escX * 0.65 + 0.8, 0.8, 0);
        s.progress = Math.min(100, ((s.escX + 8) / 18) * 100);
        if (s.escX >= 9.6) clearChapter();
      } else if (s.chapterIdx === 2) {
        // Chapter 3: Past AB-2 3D
        s.kissCd = Math.max(0, s.kissCd - dt);
        s.kissGlow = Math.max(0, s.kissGlow - dt * 2.2);
        s.kissRadius -= dt * (1.05 + s.kissHits * 0.12);
        if (s.kissRadius < 0.4) s.kissRadius = 2.3;
        beatRing.scale.setScalar(s.kissRadius);
        const close = Math.abs(s.kissRadius - 1.0) <= 0.34;
        (beatRing.material as THREE.MeshBasicMaterial).color.setHex(close ? 0xffd166 : 0xff85c0);
        const gap = Math.max(0.55, 1.55 - s.kissHits * 0.2);
        yajat.group.position.set(-gap, 0, 0);
        nush.group.position.set(gap, 0, 0);
        yajat.group.rotation.y = Math.PI * 0.45;
        nush.group.rotation.y = -Math.PI * 0.45;
        fireflies.forEach((ff, i) => { ff.position.y += Math.sin(s.time * 1.8 + i) * 0.005; });
        camera.position.lerp(new THREE.Vector3(0, 2.7, 6.2), dt * 4);
        camera.lookAt(0, 1.6, 0);
      } else {
        // Chapter 4 (Indore 02:00 AM Maggi) & Chapter 5 (Samvitya Finale)
        const isFinale = s.chapterIdx === 4;
        let dx = s.touchX;
        if (s.keys['arrowleft'] || s.keys['a']) dx -= 1;
        if (s.keys['arrowright'] || s.keys['d']) dx += 1;
        s.catX = Math.max(-4.6, Math.min(4.6, s.catX + dx * 6.8 * dt));
        yajat.group.position.set(s.catX - 0.55, 0, 0.2);
        nush.group.position.set(s.catX + 0.55, 0, 0.2);
        yajat.group.rotation.y = 0;
        nush.group.rotation.y = 0;

        steamPuffs.forEach((sp, i) => {
          sp.position.y += dt * 0.7;
          if (sp.position.y > 2.8) sp.position.y = 1.55;
          sp.position.x = sp.userData.baseX + Math.sin(s.time * 2.5 + i) * 0.1;
        });

        s.catSpawnT -= dt;
        if (s.catSpawnT <= 0) {
          s.catSpawnT = isFinale ? 0.58 : 0.52;
          spawnPickup(isFinale);
        }
        const mult = s.time < s.catDoubleUntil ? 2 : 1;
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          p.mesh.position.y -= p.vy * dt;
          p.mesh.rotation.y += p.rotSpeed * dt;
          if (Math.abs(p.mesh.position.x - s.catX) < 1.15 && p.mesh.position.y < 1.75 && p.mesh.position.y > 0.2) {
            scene.remove(p.mesh);
            pickups.splice(i, 1);
            if (p.kind === 'bug') {
              damage('🐛 Runtime Bug! Dodge purple bugs');
            } else if (p.kind === 'maggi') {
              s.catDoubleUntil = s.time + 5;
              s.catMeter += 16; s.score += 150 * mult;
              if (s.hearts < 3) s.hearts += 1;
              audioRef.current?.sparkle();
              flashBanner('🍜 2:00 AM Maggi Break! +1❤️ & ×2!');
            } else if (p.kind === 'cheese') {
              s.catMeter += 13; s.score += 110 * mult;
              audioRef.current?.collect();
              flashBanner('🧀 Extra Cheese! +110');
            } else if (p.kind === 'hibiscus') {
              s.catDoubleUntil = s.time + 5;
              s.catMeter += 14; s.score += 120 * mult;
              audioRef.current?.sparkle();
              flashBanner('🌺 Hibiscus ×2 Boost!');
            } else {
              s.catMeter += 12; s.score += 90 * mult;
              audioRef.current?.collect();
            }
            continue;
          }
          if (p.mesh.position.y < -1) {
            scene.remove(p.mesh);
            pickups.splice(i, 1);
          }
        }
        camera.position.lerp(new THREE.Vector3(0, 4.1, 9.2), dt * 4);
        camera.lookAt(0, 1.5, -0.8);
        s.progress = Math.min(100, s.catMeter);
        if (s.catMeter >= 100) clearChapter();
      }

      if (s.phase === 'playing') syncHud(false);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      clearPickups();
      renderer.dispose();
    };
  }, [clearChapter, damage, flashBanner, syncHud]);

  const cycleOutfit = () => {
    const order: OutfitSet[] = ['auto', 'samvitya', 'traditional', 'squid'];
    const next = order[(order.indexOf(outfit) + 1) % order.length];
    setOutfit(next);
    simRef.current.outfit = next;
    audioRef.current?.tick();
  };

  const chapter = CHAPTERS[chapterIdx];

  return (
    <div className="rounded-3xl border border-white/15 bg-[#150f22]/95 shadow-2xl overflow-hidden text-white">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-white/10 bg-white/[0.03]">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">{phase === 'playing' ? chapter.emoji : '✨'}</span>
          <div>
            <h3 className="font-bold text-sm sm:text-base leading-tight">
              Stolen Minutes <span className="text-[#ff85a2] font-normal">· 3D Edition</span>
            </h3>
            <p className="text-[11px] font-mono text-white/60">
              {phase === 'playing' ? `Room ${chapter.num}/5 · ${chapter.title}` : `Best: ${save.bestScore} · Stickers: ${save.stickers.length}/5`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          {phase === 'playing' && (
            <>
              <span className="px-2.5 py-1 rounded-full bg-white/10">
                {'❤️'.repeat(Math.max(0, hearts))}{'🤍'.repeat(Math.max(0, 3 - hearts))}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-[#ffe17d]">{score} pts</span>
            </>
          )}
          <button
            onClick={cycleOutfit}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-[0.97] transition-[transform,background-color] duration-150"
          >
            {OUTFIT_LABELS[outfit]}
          </button>
          <button
            onClick={() => { const n = !muted; setMuted(n); if (audioRef.current) audioRef.current.muted = n; }}
            className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-[0.97] transition-transform duration-150"
          >
            {muted ? '🔇' : '🔊'}
          </button>
          {phase !== 'title' && (
            <button
              onClick={() => { simRef.current.phase = 'title'; setPhase('title'); }}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-[0.97] transition-transform duration-150"
            >
              Menu
            </button>
          )}
        </div>
      </div>

      {/* Progress */}
      {phase === 'playing' && (
        <div className="h-1.5 w-full bg-white/10">
          <div className="h-full transition-[width] duration-150" style={{ width: `${progress}%`, backgroundColor: chapter.accent }} />
        </div>
      )}

      {/* 3D Viewport */}
      <div className="relative w-full aspect-[800/460] bg-[#130d1e] overflow-hidden select-none touch-none">
        <div ref={mountRef} className="w-full h-full" />

        {banner && phase === 'playing' && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/65 border border-white/20 text-xs font-bold text-[#ffe6a8] pointer-events-none">
            {banner}
          </div>
        )}

        <AnimatePresence>
          {phase === 'title' && (
            <motion.div
              key="t"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#170f26]/55 via-transparent to-[#170f26]/85"
            >
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#ff9bb5] mb-1">
                5 Real 3D Rooms · Matching Photo Outfits
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">Stolen Minutes 3D</h2>
              <button
                onClick={() => startGame(0, false)}
                className="px-7 py-3 rounded-2xl bg-gradient-to-r from-[#ff5c8a] to-[#c77dff] text-white font-bold text-sm shadow-lg hover:brightness-110 active:scale-[0.97] transition-[transform,filter] duration-150 mb-4"
              >
                ▶ Play 3D Story
              </button>
              <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                {CHAPTERS.map((ch, i) => (
                  <button
                    key={ch.id}
                    onClick={() => startGame(i, true)}
                    className="px-3 py-1.5 rounded-xl bg-black/45 hover:bg-black/65 border border-white/20 text-xs font-medium active:scale-[0.97] transition-transform duration-150"
                  >
                    {ch.emoji} {ch.num}. {ch.title} {save.stickers.includes(ch.id) ? '★' : ''}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {phase === 'chapter_clear' && (
            <motion.div
              key="cc"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#140d1e]/82 backdrop-blur-sm"
            >
              <div className="text-4xl mb-2">{chapter.emoji}</div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#ffe17d] mb-1">Sticker: {chapter.sticker}</p>
              <h3 className="text-2xl font-bold mb-1">{chapter.title} Cleared!</h3>
              <p className="text-sm text-white/75 mb-5">{chapter.stickerDesc}</p>
              <button
                onClick={() => {
                  if (singleMode || chapterIdx >= CHAPTERS.length - 1) {
                    simRef.current.phase = 'victory'; setPhase('victory');
                  } else {
                    setupChapter(chapterIdx + 1); simRef.current.phase = 'playing'; setPhase('playing');
                  }
                }}
                className="px-6 py-2.5 rounded-2xl bg-white text-[#1b1228] font-bold text-sm active:scale-[0.97] transition-transform duration-150"
              >
                {singleMode || chapterIdx >= CHAPTERS.length - 1 ? 'See Keepsake Card →' : `Next Room: ${CHAPTERS[chapterIdx + 1].title} →`}
              </button>
            </motion.div>
          )}

          {phase === 'gameover' && (
            <motion.div
              key="go"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#140d1e]/85 backdrop-blur-sm"
            >
              <div className="text-4xl mb-2">🥺</div>
              <h3 className="text-2xl font-bold mb-1">Caught!</h3>
              <p className="text-sm text-white/75 mb-4">Fine: 100 forehead kisses before retrying.</p>
              <button
                onClick={() => startGame(chapterIdx, singleMode)}
                className="px-6 py-2.5 rounded-2xl bg-[#ff5c8a] text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150"
              >
                Retry Room
              </button>
            </motion.div>
          )}

          {phase === 'victory' && (
            <motion.div
              key="v"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#170f24]/90 backdrop-blur-sm"
            >
              <span className="text-xs font-mono uppercase tracking-widest text-[#ffe17d] mb-1">3D Keepsake Postcard</span>
              <h3 className="text-3xl font-extrabold mb-2">{score} pts</h3>
              <p className="text-xs italic text-[#ffb3c6] mb-5 max-w-sm">
                “From library stares and 2 AM Maggi to Indore wins and fairy lights — still picking you every single day.”
              </p>
              <button
                onClick={() => startGame(0, false)}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#ff5c8a] to-[#c77dff] text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150"
              >
                Play Again ↻
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls Bar */}
      {phase === 'playing' && (
        <div className="px-4 py-3 border-t border-white/10 bg-white/[0.02] flex flex-wrap items-center justify-center gap-3">
          {chapterIdx === 0 && (
            <>
              <button
                onPointerDown={() => { simRef.current.holdAction = true; }}
                onPointerUp={() => { simRef.current.holdAction = false; }}
                onPointerLeave={() => { simRef.current.holdAction = false; }}
                className="px-5 py-2.5 rounded-2xl bg-[#f5b041] text-[#1a1222] font-bold text-xs active:scale-[0.97] transition-transform duration-150"
              >
                👀 Hold to Stare (Space)
              </button>
              <button onClick={primaryAction} className="px-5 py-2.5 rounded-2xl bg-[#ff7096] text-white font-bold text-xs active:scale-[0.97] transition-transform duration-150">
                💌 Pass Note (E)
              </button>
            </>
          )}
          {chapterIdx === 1 && (
            <>
              {[{ l: '←', x: -1, z: 0 }, { l: '↑', x: 0, z: -1 }, { l: '↓', x: 0, z: 1 }, { l: '→', x: 1, z: 0 }].map((b) => (
                <button
                  key={b.l}
                  onPointerDown={() => { simRef.current.touchX = b.x; simRef.current.touchZ = b.z; }}
                  onPointerUp={() => { simRef.current.touchX = 0; simRef.current.touchZ = 0; }}
                  onPointerLeave={() => { simRef.current.touchX = 0; simRef.current.touchZ = 0; }}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-sm active:scale-[0.95] transition-transform duration-100"
                >
                  {b.l}
                </button>
              ))}
              <button onClick={primaryAction} className="px-5 py-2.5 rounded-2xl bg-[#ff7096] text-white font-bold text-xs active:scale-[0.97] transition-transform duration-150">
                ⚡ Dash (Space)
              </button>
            </>
          )}
          {chapterIdx === 2 && (
            <button onClick={primaryAction} className="px-7 py-2.5 rounded-2xl bg-gradient-to-r from-[#ff7096] to-[#e082ff] text-white font-bold text-sm active:scale-[0.97] transition-transform duration-150">
              💋 Tap on Gold Ring ({kissHits}/5)
            </button>
          )}
          {(chapterIdx === 3 || chapterIdx === 4) && (
            <>
              <button
                onPointerDown={() => { simRef.current.touchX = -1; }}
                onPointerUp={() => { simRef.current.touchX = 0; }}
                onPointerLeave={() => { simRef.current.touchX = 0; }}
                className="px-8 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 font-bold text-sm active:scale-[0.96] transition-transform duration-100"
              >
                ← Move Left
              </button>
              <button
                onPointerDown={() => { simRef.current.touchX = 1; }}
                onPointerUp={() => { simRef.current.touchX = 0; }}
                onPointerLeave={() => { simRef.current.touchX = 0; }}
                className="px-8 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 font-bold text-sm active:scale-[0.96] transition-transform duration-100"
              >
                Move Right →
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
