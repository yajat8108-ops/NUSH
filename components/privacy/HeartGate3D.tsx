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

interface FlyingArrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
}

const GRAVITY = 860; // px / s^2
const MIN_SPEED = 620; // px / s
const MAX_SPEED = 1650; // px / s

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
  const [hint, setHint] = useState('Grab & pull BACK from the bow to aim · Release to shoot ↗');
  const [dragVec, setDragVec] = useState<{ dx: number; dy: number }>({ dx: -120, dy: 92 }); // default aim toward top-right
  const [drawing, setDrawing] = useState(false);
  const [flying, setFlying] = useState<FlyingArrow | null>(null);

  const dragOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragVecRef = useRef<{ dx: number; dy: number }>({ dx: -120, dy: 92 });
  const flightRafRef = useRef<number>(0);
  const onEnteredRef = useRef(onEntered);
  onEnteredRef.current = onEntered;

  const MAX_PULL_PX = 210;

  const getBowOrigin = () => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const h = typeof window !== 'undefined' ? window.innerHeight : 800;
    return { x: Math.max(130, w * 0.16), y: Math.min(h - 140, h * 0.78) };
  };

  const getTargetCenter = () => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const h = typeof window !== 'undefined' ? window.innerHeight : 800;
    return { x: w * 0.88, y: h * 0.16 };
  };

  // Convert pull vector (pointing backward) into forward launch angle & power
  const getLaunchParams = (vec: { dx: number; dy: number }) => {
    const len = Math.hypot(vec.dx, vec.dy);
    const clamped = Math.min(len, MAX_PULL_PX);
    const power = Math.max(0.18, clamped / MAX_PULL_PX);
    // Slingshot: pulling DOWN-LEFT fires UP-RIGHT (-dx, -dy)
    const angle = Math.atan2(-vec.dy, -vec.dx);
    const speed = MIN_SPEED + power * (MAX_SPEED - MIN_SPEED);
    return { angle, power, speed, clamped };
  };

  const triggerHitSequence = (tx: number, ty: number) => {
    if (phaseRef.current !== 'target') return;
    cancelAnimationFrame(flightRafRef.current);
    setFlying(null);
    phaseRef.current = 'zoomOut';
    setPhase('zoomOut');
    setDrawing(false);
    SoundEngine.confettiPop();
    confetti({
      particleCount: 125,
      spread: 98,
      origin: {
        x: Math.min(0.95, Math.max(0.05, tx / window.innerWidth)),
        y: Math.min(0.95, Math.max(0.05, ty / window.innerHeight)),
      },
      colors: ['#D6B98C', '#C77D91', '#F4D5DC', '#FFFFFF'],
    });
  };

  const launchArrowWithGravity = (vec: { dx: number; dy: number }) => {
    if (phaseRef.current !== 'target' || flying) return;
    const bow = getBowOrigin();
    const target = getTargetCenter();
    const hitRadius = Math.max(68, Math.min(window.innerWidth, window.innerHeight) * 0.09);

    const { angle, speed } = getLaunchParams(vec);

    let x = bow.x;
    let y = bow.y;
    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;
    let lastTime = performance.now();

    SoundEngine.click();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;

      const flyAngle = (Math.atan2(vy, vx) * 180) / Math.PI;
      setFlying({ x, y, vx, vy, angle: flyAngle });

      // Real-time collision check against top-right glowing heart target
      const dist = Math.hypot(x - target.x, y - target.y);
      if (dist <= hitRadius) {
        triggerHitSequence(target.x, target.y);
        return;
      }

      if (x > window.innerWidth + 120 || x < -120 || y > window.innerHeight + 120) {
        setFlying(null);
        if (y > target.y + 40 && x > target.x * 0.5) {
          setHint('Dropped low! Pull back FURTHER & LOWER to arc higher ↗');
        } else {
          setHint('Missed! Grab & pull back opposite the target heart ↗');
        }
        return;
      }

      flightRafRef.current = requestAnimationFrame(step);
    };

    flightRafRef.current = requestAnimationFrame(step);
  };

  const startDraw = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'target' || flying) return;
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setDrawing(true);
    const initialVec = { dx: -75, dy: 55 };
    dragVecRef.current = initialVec;
    setDragVec(initialVec);
  };

  const moveAim = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawing || phaseRef.current !== 'target') return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    const len = Math.hypot(dx, dy);
    if (len < 12) return;
    const clampedLen = Math.min(len, MAX_PULL_PX);
    const vec = { dx: (dx / len) * clampedLen, dy: (dy / len) * clampedLen };
    dragVecRef.current = vec;
    setDragVec(vec);
  };

  const releaseShot = () => {
    if (!drawing) return;
    setDrawing(false);
    launchArrowWithGravity(dragVecRef.current);
  };

  // Three.js sculpted 3D heart scene (zoom-out reveal -> doors open -> zoom-in entry)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId = 0;
    const W = container.clientWidth || window.innerWidth;
    const H = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x211713, 0.045);

    const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 80);
    camera.position.set(0, 0.1, 1.35);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
        camera.position.z = 1.35 + eased * 5.35;
        if (p >= 1) {
          stageStart = t;
          phaseRef.current = 'opening';
          setPhase('opening');
          SoundEngine.chime();
        }
      } else if (phaseNow === 'opening') {
        const p = Math.min((t - stageStart) / 1.35, 1);
        const eased = 1 - Math.pow(1 - p, 3);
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
      cancelAnimationFrame(flightRafRef.current);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      pGeo.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, []);

  const bow = getBowOrigin();
  const { angle: launchAngle, power: previewPower, speed: previewSpeed } = getLaunchParams(dragVec);
  const bowAngleDeg = (launchAngle * 180) / Math.PI;
  const pullPx = (drawing ? previewPower : 0.35) * 34;

  // Calculate exact parabolic trajectory preview dots matching launch physics
  const pvx = Math.cos(launchAngle) * previewSpeed;
  const pvy = Math.sin(launchAngle) * previewSpeed;
  const arcDots = Array.from({ length: 14 }).map((_, i) => {
    const t = (i + 1) * 0.085;
    return {
      x: bow.x + pvx * t,
      y: bow.y + pvy * t + 0.5 * GRAVITY * t * t,
      opacity: Math.max(0.12, 0.9 - i * 0.06),
      r: Math.max(2.2, 4.6 - i * 0.18),
    };
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      onPointerDown={startDraw}
      onPointerMove={moveAim}
      onPointerUp={releaseShot}
      className="fixed inset-0 z-[1000000] select-none overflow-hidden cursor-crosshair touch-none"
      style={{
        background: 'radial-gradient(ellipse at center, #493027 0%, #211713 58%, #130c0a 100%)',
      }}
    >
      {/* Fullscreen 3D Heart Stage */}
      <div ref={mountRef} className="absolute inset-0 pointer-events-none" />

      {/* Live Parabolic Gravity Trajectory Preview */}
      {phase === 'target' && !flying && (
        <svg className="fixed inset-0 w-full h-full pointer-events-none z-10">
          {arcDots.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.x}
              cy={dot.y}
              r={drawing ? dot.r : dot.r * 0.8}
              fill="#D6B98C"
              opacity={drawing ? dot.opacity : dot.opacity * 0.45}
            />
          ))}
        </svg>
      )}

      {/* Top-Right Glowing Target Heart (visual target — hit it by pulling & releasing the bow!) */}
      <AnimatePresence>
        {phase === 'target' && (
          <motion.div
            key="target-heart"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{
              scale: [1, 1.12, 1],
              opacity: 1,
              y: [0, -7, 0],
            }}
            exit={{ scale: 2.2, opacity: 0 }}
            transition={{
              scale: { repeat: Infinity, duration: 1.5, ease: 'easeInOut' },
              y: { repeat: Infinity, duration: 2.6, ease: 'easeInOut' },
            }}
            className="absolute top-[10%] right-[8%] sm:right-[9%] z-20 flex flex-col items-center pointer-events-none"
          >
            <div
              className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center"
              style={{
                border: '2px dashed rgba(214, 185, 140, 0.85)',
                boxShadow: '0 0 38px rgba(199, 64, 108, 0.72), inset 0 0 22px rgba(214, 185, 140, 0.35)',
              }}
            >
              <span className="text-3xl sm:text-4xl drop-shadow-[0_0_16px_rgba(255,140,175,0.95)]">
                💖
              </span>
            </div>
            <span className="mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#D6B98C] drop-shadow">
              Hit With Bow ↗
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Rotating SVG Recurve Bow in Bottom-Left */}
      {phase === 'target' && (
        <div
          className="fixed z-20 pointer-events-none"
          style={{
            left: bow.x,
            top: bow.y,
            transform: `translate(-50%, -50%) rotate(${bowAngleDeg}deg)`,
          }}
        >
          <svg width="132" height="132" viewBox="-66 -66 132 132" className="overflow-visible drop-shadow-[0_0_14px_rgba(214,185,140,0.65)]">
            <path
              d={`M -6 -48 Q ${-14 - pullPx * 1.15} 0 -6 48`}
              fill="none"
              stroke="#F4ECE4"
              strokeWidth="2"
            />
            <path
              d="M -6 -48 C 28 -36, 36 -14, 24 0 C 36 14, 28 36, -6 48"
              fill="none"
              stroke="#D6B98C"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path d="M 21 -8 L 21 8" stroke="#C77D91" strokeWidth="9" strokeLinecap="round" />
            {!flying && (
              <g transform={`translate(${-pullPx}, 0)`}>
                <line x1="-18" y1="0" x2="54" y2="0" stroke="#F4ECE4" strokeWidth="3.2" strokeLinecap="round" />
                <polygon points="62,0 48,-7 51,0 48,7" fill="#D6B98C" />
                <path d="M -18 0 L -28 -7 L -22 0 L -28 7 Z" fill="#C77D91" />
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Live Gravity Power Meter Bar */}
      {phase === 'target' && (
        <div className="fixed bottom-8 left-24 sm:left-32 z-20 pointer-events-none flex flex-col gap-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D6B98C]">
            Power {Math.round(previewPower * 100)}%
          </span>
          <div className="w-28 h-2 rounded-full bg-white/15 overflow-hidden border border-[#D6B98C]/40">
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${previewPower * 100}%`,
                background: 'linear-gradient(90deg, #C77D91, #D6B98C)',
              }}
            />
          </div>
        </div>
      )}

      {/* Physics-Simulated Flying Golden Arrow */}
      {flying && (
        <div
          className="fixed z-30 pointer-events-none"
          style={{
            left: flying.x,
            top: flying.y,
            transform: `translate(-50%, -50%) rotate(${flying.angle}deg)`,
          }}
        >
          <svg width="78" height="22" viewBox="-40 -11 78 22" className="drop-shadow-[0_0_14px_rgba(214,185,140,0.95)]">
            <line x1="-30" y1="0" x2="26" y2="0" stroke="#F4ECE4" strokeWidth="3.2" strokeLinecap="round" />
            <polygon points="36,0 20,-7 24,0 20,7" fill="#D6B98C" />
            <path d="M -30 0 L -40 -7 L -34 0 L -40 7 Z" fill="#C77D91" />
          </svg>
        </div>
      )}

      {/* Center Minimal Prompt / Sequence Caption */}
      <div className="absolute inset-x-0 bottom-8 z-20 text-center px-6 pointer-events-none">
        <AnimatePresence mode="wait">
          {phase === 'target' && (
            <motion.div
              key="target-hint"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-1.5"
            >
              <h2 className="font-caveat text-4xl sm:text-5xl font-bold text-[#F4ECE4]">
                Draw, Beat Gravity &amp; Hit The Heart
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
