'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface Ukulele3DProps {
  /** Current chord fret numbers [G, C, E, A] (0 = open) */
  activeFrets: [number, number, number, number];
  /** Current capo fret (0 = off, 1-6 = slides brass capo onto neck) */
  capo: number;
  /** Highlighted target fret during Follow Tabs practice mode */
  targetPos?: { stringIdx: number; fret: number } | null;
  /** String vibration timestamps keyed by stringIdx (0..3) */
  vibratingStrings: Record<number, number>;
  /** Called when user taps a fret on the 3D fretboard */
  onPluckFret: (stringIdx: number, fret: number) => void;
  /** Called when user clicks/swipes across the 3D soundhole strings */
  onStrum: (dir: 'D' | 'U') => void;
  /** Visual wood finish matching audio preset */
  preset: 'nylon' | 'koa' | 'lofi';
}

const FRET_COUNT = 12;
const FRET_MARKERS = new Set([3, 5, 7, 10, 12]);
const STRING_NAMES = ['G', 'C', 'E', 'A'] as const;

// Procedural woodgrain CanvasTexture for rich koa/spruce look (zero external image downloads)
function createWoodTexture(baseHex: string, grainHex: string, darkHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, c.width, c.height);

  for (let i = 0; i < 68; i++) {
    const x = (i / 68) * c.width;
    ctx.strokeStyle = i % 3 === 0 ? darkHex : grainHex;
    ctx.globalAlpha = 0.14 + (i % 5) * 0.04;
    ctx.lineWidth = 1.4 + (i % 4) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= c.height; y += 32) {
      ctx.lineTo(x + Math.sin(y * 0.015 + i * 0.45) * 6, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export default function Ukulele3D({
  activeFrets,
  capo,
  targetPos,
  vibratingStrings,
  onPluckFret,
  onStrum,
  preset,
}: Ukulele3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  // Latest props stored in refs so the Three.js loop stays allocation-free
  const propsRef = useRef({ activeFrets, capo, targetPos, vibratingStrings, onPluckFret, onStrum });
  propsRef.current = { activeFrets, capo, targetPos, vibratingStrings, onPluckFret, onStrum };

  const bodyMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const capoMeshRef = useRef<THREE.Group | null>(null);
  const fingerDotsRef = useRef<THREE.Mesh[]>([]);
  const targetDotRef = useRef<THREE.Mesh | null>(null);
  const stringMeshesRef = useRef<THREE.Mesh[]>([]);
  const baseStringXRef = useRef<number[]>([]);
  const woodTexturesRef = useRef<Record<'nylon' | 'koa' | 'lofi', THREE.CanvasTexture> | null>(null);

  // Update wood tone when preset changes
  useEffect(() => {
    if (!bodyMatRef.current || !woodTexturesRef.current) return;
    bodyMatRef.current.map = woodTexturesRef.current[preset];
    bodyMatRef.current.roughness = preset === 'koa' ? 0.34 : preset === 'lofi' ? 0.58 : 0.42;
    bodyMatRef.current.needsUpdate = true;
  }, [preset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 340;

    // Render instance created before fitCamera uses it
    const scene = new THREE.Scene();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    const fitCamera = (w: number, h: number) => {
      const aspect = Math.max(0.45, w / Math.max(1, h));
      camera.aspect = aspect;
      // Pull camera back on narrow phone screens so headstock + full neck + body always fit
      const dist = aspect < 1.1 ? Math.min(18.5, 9.6 / (aspect * 0.72)) : 9.2;
      camera.position.set(0.3, -1.65, dist);
      controls.maxDistance = Math.max(14.5, dist + 5);
      camera.updateProjectionMatrix();
    };
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 20;
    controls.target.set(0, 0.1, 0);
    fitCamera(width, height);

    // Warm studio lighting
    scene.add(new THREE.HemisphereLight('#fff7ed', '#2a1810', 0.95));
    const keyLight = new THREE.DirectionalLight('#ffe8c2', 2.2);
    keyLight.position.set(4.5, 5, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#fb7185', 0.9);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight('#bae6fd', 0.55);
    fillLight.position.set(-4, -3, 5);
    scene.add(fillLight);

    // Textures
    const woodTextures = {
      nylon: createWoodTexture('#c88a4a', '#a8692f', '#6b3e19'),
      koa: createWoodTexture('#9e5324', '#7a3914', '#421d08'),
      lofi: createWoodTexture('#8d6e53', '#6d503a', '#3f2e21'),
    };
    woodTexturesRef.current = woodTextures;

    // Root ukulele group tilted nicely so the whole instrument reads immediately
    const ukeGroup = new THREE.Group();
    ukeGroup.rotation.set(0.08, -0.08, -Math.PI / 2 + 0.18);
    scene.add(ukeGroup);

    // ── Figure-8 Acoustic Body ──
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, -2.15);
    bodyShape.bezierCurveTo(1.25, -2.15, 1.52, -1.25, 1.38, -0.58);
    bodyShape.bezierCurveTo(1.26, -0.1, 0.78, 0.02, 0.78, 0.25);
    bodyShape.bezierCurveTo(0.78, 0.5, 1.15, 0.68, 1.1, 1.25);
    bodyShape.bezierCurveTo(1.06, 1.72, 0.62, 1.98, 0, 1.98);
    bodyShape.bezierCurveTo(-0.62, 1.98, -1.06, 1.72, -1.1, 1.25);
    bodyShape.bezierCurveTo(-1.15, 0.68, -0.78, 0.5, -0.78, 0.25);
    bodyShape.bezierCurveTo(-0.78, 0.02, -1.26, -0.1, -1.38, -0.58);
    bodyShape.bezierCurveTo(-1.52, -1.25, -1.25, -2.15, 0, -2.15);

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 28,
    });
    bodyGeo.translate(0, 0, -0.36);
    // Normalize UV scale for woodgrain
    const uvAttr = bodyGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * 0.35 + 0.5, uvAttr.getY(i) * 0.25 + 0.5);
    }

    const bodyMat = new THREE.MeshStandardMaterial({
      map: woodTextures[preset],
      roughness: 0.42,
      metalness: 0.05,
    });
    bodyMatRef.current = bodyMat;
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    ukeGroup.add(bodyMesh);

    const topZ = 0.42;

    // ── Soundhole & Rosette ──
    const soundholeMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 36),
      new THREE.MeshBasicMaterial({ color: '#0b0705' })
    );
    soundholeMesh.position.set(0, 0.52, topZ + 0.006);
    soundholeMesh.userData = { role: 'soundhole' };
    ukeGroup.add(soundholeMesh);

    const rosette = new THREE.Mesh(
      new THREE.RingGeometry(0.47, 0.54, 48),
      new THREE.MeshStandardMaterial({ color: '#f4d5a6', roughness: 0.35, metalness: 0.25 })
    );
    rosette.position.set(0, 0.52, topZ + 0.007);
    ukeGroup.add(rosette);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.585, 48),
      new THREE.MeshStandardMaterial({ color: '#5c2c16', roughness: 0.5 })
    );
    innerRing.position.set(0, 0.52, topZ + 0.007);
    ukeGroup.add(innerRing);

    // ── Bridge & Saddle ──
    const rosewoodMat = new THREE.MeshStandardMaterial({ color: '#2b1912', roughness: 0.65, metalness: 0.05 });
    const bridgeY = -1.02;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.11), rosewoodMat);
    bridge.position.set(0, bridgeY, topZ + 0.05);
    ukeGroup.add(bridge);

    const ivoryMat = new THREE.MeshStandardMaterial({ color: '#f8f0df', roughness: 0.35 });
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.14), ivoryMat);
    saddle.position.set(0, bridgeY + 0.03, topZ + 0.075);
    ukeGroup.add(saddle);

    // ── Neck & Rosewood Fretboard ──
    const nutY = 4.32;
    const fretBoardStart = 1.48;
    const neckLen = 2.95;
    const neckMat = new THREE.MeshStandardMaterial({ color: '#7a4522', roughness: 0.5 });
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.56, neckLen, 0.26), neckMat);
    neck.position.set(0, fretBoardStart + neckLen / 2 - 0.1, 0.26);
    ukeGroup.add(neck);

    const fbLen = nutY - fretBoardStart;
    const fretboard = new THREE.Mesh(new THREE.BoxGeometry(0.62, fbLen, 0.08), rosewoodMat);
    fretboard.position.set(0, fretBoardStart + fbLen / 2, topZ + 0.035);
    ukeGroup.add(fretboard);

    const nut = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.12), ivoryMat);
    nut.position.set(0, nutY + 0.02, topZ + 0.065);
    ukeGroup.add(nut);

    // Real logarithmic fret spacing from nutY downward toward soundhole
    const scaleLen = nutY - (bridgeY + 0.03);
    const fretYPositions: number[] = [nutY];
    for (let f = 1; f <= FRET_COUNT; f++) {
      const distFromNut = scaleLen * (1 - Math.pow(2, -f / 12));
      fretYPositions.push(nutY - distFromNut);
    }

    const metalMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.88 });
    const inlayMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.3, metalness: 0.2 });

    for (let f = 1; f <= FRET_COUNT; f++) {
      const fy = fretYPositions[f];
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), metalMat);
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, fy, topZ + 0.082);
      ukeGroup.add(wire);

      if (FRET_MARKERS.has(f)) {
        const midY = (fretYPositions[f - 1] + fy) / 2;
        if (f === 12) {
          [-0.14, 0.14].forEach((ox) => {
            const dot = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), inlayMat);
            dot.position.set(ox, midY, topZ + 0.078);
            ukeGroup.add(dot);
          });
        } else {
          const dot = new THREE.Mesh(new THREE.CircleGeometry(0.038, 16), inlayMat);
          dot.position.set(0, midY, topZ + 0.078);
          ukeGroup.add(dot);
        }
      }
    }

    // ── Headstock & 4 Tuning Pegs ──
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.12, 0.2), neckMat);
    head.position.set(0, nutY + 0.62, 0.22);
    head.rotation.x = -0.14;
    ukeGroup.add(head);

    const pegCoords: [number, number][] = [
      [-0.24, nutY + 0.45],
      [-0.24, nutY + 0.88],
      [0.24, nutY + 0.88],
      [0.24, nutY + 0.45],
    ];
    pegCoords.forEach(([px, py], i) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 12), metalMat);
      post.rotation.x = Math.PI / 2;
      post.position.set(px, py, 0.34);
      ukeGroup.add(post);

      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 14), ivoryMat);
      const side = i < 2 ? -1 : 1;
      knob.position.set(side * 0.56, py, 0.18);
      knob.rotation.z = Math.PI / 2;
      ukeGroup.add(knob);
    });

    // ── 4 Nylon Strings (G, C, E, A) ──
    const stringMatBase = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      roughness: 0.28,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92,
    });
    const stringX = [-0.21, -0.07, 0.07, 0.21];
    const stringRadii = [0.015, 0.02, 0.015, 0.011];
    baseStringXRef.current = stringX;
    const stringLen = nutY - bridgeY + 0.06;

    const createdStrings: THREE.Mesh[] = [];
    stringX.forEach((sx, idx) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(stringRadii[idx], stringRadii[idx], stringLen, 8),
        stringMatBase.clone()
      );
      mesh.position.set(sx, (nutY + bridgeY) / 2, topZ + 0.125);
      mesh.userData = { role: 'string', stringIdx: idx };
      ukeGroup.add(mesh);
      createdStrings.push(mesh);
    });
    stringMeshesRef.current = createdStrings;

    // ── Interactive Hit Zones for each (stringIdx, fret) ──
    const hitMeshes: THREE.Object3D[] = [soundholeMesh];
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    for (let s = 0; s < 4; s++) {
      for (let f = 0; f <= FRET_COUNT; f++) {
        const yTop = f === 0 ? nutY + 0.18 : fretYPositions[f - 1];
        const yBot = f === 0 ? nutY - 0.02 : fretYPositions[f];
        const h = Math.max(0.14, yTop - yBot);
        const zone = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, 0.12), hitMat);
        zone.position.set(stringX[s], (yTop + yBot) / 2, topZ + 0.12);
        zone.userData = { role: 'fret', stringIdx: s, fret: f };
        ukeGroup.add(zone);
        hitMeshes.push(zone);
      }
    }

    // ── Live Chord Fingering Dots (4 amber spheres) ──
    const fingerDotMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const dots: THREE.Mesh[] = [];
    for (let s = 0; s < 4; s++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), fingerDotMat);
      dot.visible = false;
      ukeGroup.add(dot);
      dots.push(dot);
    }
    fingerDotsRef.current = dots;

    // ── Practice Target Ring Dot ──
    const targetDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 18, 18),
      new THREE.MeshStandardMaterial({
        color: '#34d399',
        emissive: '#10b981',
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    targetDot.visible = false;
    ukeGroup.add(targetDot);
    targetDotRef.current = targetDot;

    // ── Sliding Brass Capo Bar ──
    const capoGroup = new THREE.Group();
    const capoBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.11, 0.12),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.85 })
    );
    capoBar.position.set(0, 0, topZ + 0.155);
    capoGroup.add(capoBar);
    const capoClamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 0.26),
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.55 })
    );
    capoClamp.position.set(-0.37, 0, topZ + 0.06);
    capoGroup.add(capoClamp);
    capoGroup.visible = false;
    ukeGroup.add(capoGroup);
    capoMeshRef.current = capoGroup;

    // ── Raycasting for Direct 3D Playing ──
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPt: { x: number; y: number } | null = null;
    let lastStrumDirTime = 0;

    const getHit = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      return hits[0]?.object ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!downPt) return;
      const dist = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
      downPt = null;
      if (dist > 12) return; // User was orbiting camera
      const hit = getHit(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.userData.role === 'fret') {
        propsRef.current.onPluckFret(hit.userData.stringIdx, hit.userData.fret);
      } else if (hit.userData.role === 'soundhole') {
        const now = performance.now();
        if (now - lastStrumDirTime > 80) {
          lastStrumDirTime = now;
          propsRef.current.onStrum(e.shiftKey ? 'U' : 'D');
        }
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const hit = getHit(e.clientX, e.clientY);
      if (!hit) {
        setHoveredLabel(null);
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      renderer.domElement.style.cursor = 'pointer';
      if (hit.userData.role === 'soundhole') {
        setHoveredLabel('Click soundhole to strum');
      } else if (hit.userData.role === 'fret') {
        const s = hit.userData.stringIdx as number;
        const f = hit.userData.fret as number;
        setHoveredLabel(`${STRING_NAMES[s]} string · ${f === 0 ? 'Open' : `Fret ${f}`}`);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // Resize observer — refits camera smoothly on phone rotation/resize
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 340;
      fitCamera(w, h);
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Render & Physics Loop (string vibration + chord dots + capo)
    let rafId = 0;
    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      controls.update();

      const { activeFrets: af, capo: cp, targetPos: tp, vibratingStrings: vib } = propsRef.current;

      // Subtle breathing sway when idle
      ukeGroup.position.y = Math.sin(nowMs * 0.0012) * 0.04;

      // Slide brass capo bar to current capo fret
      if (capoMeshRef.current) {
        capoMeshRef.current.visible = cp > 0 && cp <= 6;
        if (cp > 0 && cp <= 6) {
          capoMeshRef.current.position.y = (fretYPositions[cp - 1] + fretYPositions[cp]) / 2;
        }
      }

      // Position chord fingering dots offset by active Capo (so C + Capo 2 shows at fret 5!)
      fingerDotsRef.current.forEach((dot, s) => {
        const fret = af[s] > 0 ? af[s] + cp : 0;
        if (fret > 0 && fret <= FRET_COUNT) {
          const midY = (fretYPositions[fret - 1] + fretYPositions[fret]) / 2;
          dot.position.set(stringX[s], midY, topZ + 0.14);
          dot.visible = true;
        } else {
          dot.visible = false;
        }
      });

      // Position practice target dot
      if (targetDotRef.current) {
        if (tp && tp.fret >= 0 && tp.fret <= FRET_COUNT) {
          const ty =
            tp.fret === 0
              ? nutY + 0.06
              : (fretYPositions[tp.fret - 1] + fretYPositions[tp.fret]) / 2;
          targetDotRef.current.position.set(stringX[tp.stringIdx], ty, topZ + 0.16);
          const pulse = 1 + Math.sin(nowMs * 0.01) * 0.22;
          targetDotRef.current.scale.setScalar(pulse);
          targetDotRef.current.visible = true;
        } else {
          targetDotRef.current.visible = false;
        }
      }

      // Damped sinusoidal vibration on plucked strings
      const wallNow = Date.now();
      stringMeshesRef.current.forEach((mesh, s) => {
        const elapsed = wallNow - (vib[s] || 0);
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (elapsed >= 0 && elapsed < 360) {
          const decay = Math.exp(-elapsed / 120);
          mesh.position.x = baseStringXRef.current[s] + Math.sin(elapsed * 0.14) * 0.028 * decay;
          mat.emissive.set('#fbbf24');
          mat.emissiveIntensity = 0.85 * decay;
        } else {
          mesh.position.x = baseStringXRef.current[s];
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
        }
      });

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      Object.values(woodTextures).forEach((t) => t.dispose());
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative w-full h-[300px] sm:h-[360px] rounded-2xl overflow-hidden border border-amber-400/35 bg-gradient-to-b from-[#231712] via-[#170f0b] to-[#100a07] shadow-inner">
      <div ref={mountRef} className="w-full h-full touch-none" />
      <div className="pointer-events-none absolute top-2.5 left-3 px-2.5 py-1 rounded-full bg-black/55 border border-amber-400/30 font-mono text-[10px] text-amber-200">
        {hoveredLabel || 'Drag to rotate · Tap frets to pluck · Click soundhole to strum'}
      </div>
      <div className="pointer-events-none absolute bottom-2.5 right-3 flex items-center gap-1.5 font-mono text-[9px] text-amber-100/75 bg-black/50 px-2 py-1 rounded-full border border-white/10">
        <span className="inline-block w-2 h-2 rounded-full bg-amber-400" /> Chord fingers
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 ml-1" /> Target tab
      </div>
    </div>
  );
}
