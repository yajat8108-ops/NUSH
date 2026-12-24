'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { SoundEngine } from '@/lib/audio';

interface HeartGate3DProps {
  onEntered: () => void;
}

type GatePhase = 'target' | 'zoomOut' | 'opening' | 'enter';

function createHeartHalfGeometry(side: 'left' | 'right'): THREE.ExtrudeGeometry {
  const s = side === 'right' ? 1 : -1;
  const shape = new THREE.Shape();
  shape.moveTo(0, -1.4);
  shape.bezierCurveTo(s * 0.45, -0.98, s * 1.62, -0.25, s * 1.58, 0.62);
  shape.bezierCurveTo(s * 1.56, 1.38, s * 0.68, 1.68, s * 0.16, 1.1);
  shape.bezierCurveTo(s * 0.06, 0.94, s * 0.01, 0.74, 0, 0.6);
  shape.lineTo(0, -1.4);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.1,
    bevelSegments: 5,
    curveSegments: 28,
  });
  geo.translate(0, 0, -0.18);
  return geo;
}

export default function HeartGate3D({ onEntered }: HeartGate3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<GatePhase>('target');
  const [phase, setPhase] = useState<GatePhase>('target');
  const [hint, setHint] = useState('Aim & shoot the glowing heart in the top-right corner!');
  const [shot, setShot] = useState<{ x: number; y: number; hit: boolean; key: number } | null>(null);
  const [missCount, setMissCount] = useState(0);
  const onEnteredRef = useRef(onEntered);
  onEnteredRef.current = onEntered;

  const triggerHitSequence = (clientX: number, clientY: number) => {
    if (phaseRef.current !== 'target') return;
    setShot({ x: clientX, y: clientY, hit: true, key: Date.now() });
    phaseRef.current = 'zoomOut';
    setPhase('zoomOut');
    SoundEngine.confettiPop();
    confetti({
      particleCount: 110,
      spread: 95,
      origin: {
        x: Math.min(0.95, Math.max(0.05, clientX / window.innerWidth)),
        y: Math.min(0.95, Math.max(0.05, clientY / window.innerHeight)),
      },
      colors: ['#D6B98C', '#C77D91', '#F4D5DC', '#FFFFFF'],
    });
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'target') return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Target center is in the top-right corner
    const targetX = w * 0.87;
    const targetY = h * 0.16;
    const dist = Math.hypot(e.clientX - targetX, e.clientY - targetY);
    const hitRadius = Math.max(92, Math.min(w, h) * 0.15);

    if (dist <= hitRadius) {
      triggerHitSequence(targetX, targetY);
    } else {
      SoundEngine.click();
      setMissCount((c) => c + 1);
      setShot({ x: e.clientX, y: e.clientY, hit: false, key: Date.now() });
      setHint('Almost! Aim at the glowing heart in the top-right corner ↗');
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId = 0;
    const W = container.clientWidth || window.innerWidth;
    const H = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x211713, 0.045);

    const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 80);
    // Start VERY close inside the glowing atmosphere so hitting the target zooms OUT to reveal the 3D heart!
    camera.position.set(0, 0.1, 1.35);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffe6cc, 0x2a1813, 1.45));
    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.8);
    keyLight.position.set(3.8, 4.8, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xc77d91, 6.5, 14);
    rimLight.position.set(-3.2, 1.5, -2.5);
    scene.add(rimLight);

    const portalLight = new THREE.PointLight(0xffe4be, 2.0, 12);
    portalLight.position.set(0, 0, -0.4);
    scene.add(portalLight);

    // Sculpted 3D Heart Doors
    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0xa63a5a,
      emissive: 0x451222,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.24,
      clearcoat: 0.92,
      clearcoatRoughness: 0.16,
    });

    const leftPivot = new THREE.Group();
    leftPivot.position.set(-0.02, 0.1, 0);
    leftPivot.add(new THREE.Mesh(createHeartHalfGeometry('left'), heartMat));
    scene.add(leftPivot);

    const rightPivot = new THREE.Group();
    rightPivot.position.set(0.02, 0.1, 0);
    rightPivot.add(new THREE.Mesh(createHeartHalfGeometry('right'), heartMat));
    scene.add(rightPivot);

    // Inner glowing portal disc
    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffe8c6,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      })
    );
    portalDisc.position.set(0, 0.1, -0.85);
    scene.add(portalDisc);

    // Champagne Gold + Dusty Rose ambient star dust
    const count = 110;
    const pPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 10;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xd6b98c, size: 0.07, transparent: true, opacity: 0.8 })
    );
    scene.add(particles);

    const clock = new THREE.Clock();
    let stageStart = 0;
    let entered = false;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      particles.rotation.y = t * 0.055;

      const phaseNow = phaseRef.current;
      if (phaseNow === 'target') {
        // Gentle breathing behind the target game
        const beat = 1 + Math.sin(t * 2.4) * 0.025;
        leftPivot.scale.setScalar(beat);
        rightPivot.scale.setScalar(beat);
        leftPivot.position.x = -0.02;
        rightPivot.position.x = 0.02;
        camera.position.z = 1.35 + Math.sin(t * 0.8) * 0.06;
      } else if (phaseNow === 'zoomOut') {
        if (stageStart === 0) stageStart = t;
        const p = Math.min((t - stageStart) / 1.35, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        // Zoom OUT smoothly to reveal the full giant sculpted 3D heart!
        camera.position.z = 1.35 + eased * 5.35; // -> 6.7
        if (p >= 1) {
          stageStart = t;
          phaseRef.current = 'opening';
          setPhase('opening');
          SoundEngine.chime();
        }
      } else if (phaseNow === 'opening') {
        const p = Math.min((t - stageStart) / 1.35, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        // Split & swing open the giant 3D heart like grand double doors
        leftPivot.position.x = -0.02 - eased * 1.48;
        rightPivot.position.x = 0.02 + eased * 1.48;
        leftPivot.rotation.y = -eased * 1.6;
        rightPivot.rotation.y = eased * 1.6;

        portalLight.intensity = 2 + eased * 14;
        (portalDisc.material as THREE.MeshBasicMaterial).opacity = eased * 0.88;
        portalDisc.scale.setScalar(0.8 + eased * 1.6);

        if (p >= 1) {
          stageStart = t;
          phaseRef.current = 'enter';
          setPhase('enter');
        }
      } else if (phaseNow === 'enter') {
        const p = Math.min((t - stageStart) / 0.95, 1);
        const eased = p * p * (3 - 2 * p);
        // Zoom straight IN through the open heart into the website!
        camera.position.z = 6.7 - eased * 6.9;
        if (p >= 1 && !entered) {
          entered = true;
          onEnteredRef.current();
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      pGeo.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      onClick={handleStageClick}
      className="fixed inset-0 z-[1000000] select-none overflow-hidden cursor-crosshair"
      style={{
        background: 'radial-gradient(ellipse at center, #493027 0%, #211713 58%, #130c0a 100%)',
      }}
    >
      {/* Fullscreen 3D Heart Stage */}
      <div ref={mountRef} className="absolute inset-0 pointer-events-none" />

      {/* Top-Right Interactive Glowing Target Heart */}
      <AnimatePresence>
        {phase === 'target' && (
          <motion.button
            key="target-heart"
            type="button"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{
              scale: [1, 1.14, 1],
              opacity: 1,
              y: [0, -8, 0],
            }}
            exit={{ scale: 2.2, opacity: 0 }}
            transition={{
              scale: { repeat: Infinity, duration: 1.5, ease: 'easeInOut' },
              y: { repeat: Infinity, duration: 2.6, ease: 'easeInOut' },
            }}
            onClick={(e) => {
              e.stopPropagation();
              triggerHitSequence(e.clientX, e.clientY);
            }}
            aria-label="Shoot the target heart"
            className="absolute top-[10%] right-[8%] sm:right-[9%] z-20 flex flex-col items-center cursor-crosshair group"
          >
            <div
              className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center"
              style={{
                border: '2px dashed rgba(214, 185, 140, 0.78)',
                boxShadow: '0 0 36px rgba(199, 64, 108, 0.7), inset 0 0 22px rgba(214, 185, 140, 0.35)',
              }}
            >
              <span className="text-3xl sm:text-4xl drop-shadow-[0_0_16px_rgba(255,140,175,0.95)] group-hover:scale-110 transition-transform">
                💖
              </span>
            </div>
            <span className="mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#D6B98C] drop-shadow">
              Shoot Here ↗
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Flying Golden Arrow Animation from Bottom-Left toward Clicked Point */}
      <AnimatePresence>
        {shot && (
          <motion.div
            key={shot.key}
            initial={{ left: '10%', top: '86%', scale: 0.9, opacity: 1, rotate: -38 }}
            animate={{
              left: shot.x,
              top: shot.y,
              scale: shot.hit ? 1.25 : 0.7,
              opacity: shot.hit ? 0 : 0.1,
            }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="fixed z-30 pointer-events-none text-4xl drop-shadow-[0_0_18px_rgba(214,185,140,0.95)]"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            🏹
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Left Bow Visual */}
      {phase === 'target' && (
        <div className="absolute bottom-8 left-8 z-10 pointer-events-none flex items-center gap-2 text-[#D6B98C] font-mono text-[11px] opacity-85">
          <span className="text-3xl -rotate-45">🏹</span>
          <span className="hidden sm:inline tracking-widest uppercase">Cupid Bow Ready</span>
        </div>
      )}

      {/* Center Minimal Prompt / Sequence Caption */}
      <div className="absolute inset-x-0 bottom-10 z-20 text-center px-6 pointer-events-none">
        <AnimatePresence mode="wait">
          {phase === 'target' && (
            <motion.div
              key={`hint-${missCount}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-1.5"
            >
              <h2 className="font-caveat text-4xl sm:text-5xl font-bold text-[#F4ECE4]">
                Hit The Heart To Enter
              </h2>
              <p className="font-mono text-xs text-[#D6B98C]">{hint}</p>
            </motion.div>
          )}
          {phase === 'zoomOut' && (
            <motion.h2
              key="zoomOut"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="font-caveat text-4xl sm:text-5xl font-bold text-[#D6B98C]"
            >
              Direct Hit… Watch My Heart Reveal
            </motion.h2>
          )}
          {(phase === 'opening' || phase === 'enter') && (
            <motion.h2
              key="enter"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="font-caveat text-5xl sm:text-6xl font-bold text-[#F4ECE4]"
            >
              Welcome Home, Nushi
            </motion.h2>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
