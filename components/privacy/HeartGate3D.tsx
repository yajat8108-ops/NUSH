'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { SoundEngine } from '@/lib/audio';

interface HeartGate3DProps {
  onEntered: () => void;
}

type GatePhase = 'aim' | 'arrow' | 'opening' | 'done';

function createHeartHalfGeometry(side: 'left' | 'right'): THREE.ExtrudeGeometry {
  const s = side === 'right' ? 1 : -1;
  const shape = new THREE.Shape();
  // Start at bottom tip (0, -1.35) -> curve up outer lobe -> curve back down to center cleft (0, 0.55)
  shape.moveTo(0, -1.35);
  shape.bezierCurveTo(
    s * 0.42, -0.95,
    s * 1.55, -0.25,
    s * 1.52, 0.58
  );
  shape.bezierCurveTo(
    s * 1.50, 1.32,
    s * 0.65, 1.62,
    s * 0.16, 1.05
  );
  shape.bezierCurveTo(
    s * 0.06, 0.90,
    s * 0.01, 0.72,
    0, 0.58
  );
  shape.lineTo(0, -1.35);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.09,
    bevelSegments: 5,
    curveSegments: 28,
  });
  // Center along Z depth so the pivot feels thick and sculpted
  geo.translate(0, 0, -0.17);
  return geo;
}

function createCupidArrow(): THREE.Group {
  const arrow = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd6b98c,
    emissive: 0xd6b98c,
    emissiveIntensity: 0.45,
    metalness: 0.85,
    roughness: 0.22,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xffe8c2,
    emissive: 0xffd08a,
    emissiveIntensity: 0.85,
    metalness: 0.9,
    roughness: 0.15,
  });
  const featherMat = new THREE.MeshStandardMaterial({
    color: 0xc77d91,
    emissive: 0x993556,
    emissiveIntensity: 0.4,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // Shaft pointing along -Z (towards the heart)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.4, 12), goldMat);
  shaft.rotation.x = Math.PI / 2;
  arrow.add(shaft);

  // Heart/spear tip at front (-Z)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), tipMat);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -1.32;
  arrow.add(tip);

  // Tail fletching feathers (+Z)
  [0, Math.PI / 3, -Math.PI / 3].forEach((rot) => {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.42), featherMat);
    fin.rotation.y = Math.PI / 2;
    fin.rotation.z = rot;
    fin.position.z = 1.0;
    arrow.add(fin);
  });

  return arrow;
}

export default function HeartGate3D({ onEntered }: HeartGate3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<GatePhase>('aim');
  const [phase, setPhase] = useState<GatePhase>('aim');
  const onEnteredRef = useRef(onEntered);
  onEnteredRef.current = onEntered;

  const fireArrow = () => {
    if (phaseRef.current !== 'aim') return;
    phaseRef.current = 'arrow';
    setPhase('arrow');
    SoundEngine.chime();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId = 0;
    const W = container.clientWidth || window.innerWidth;
    const H = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x211713, 0.07);

    const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 60);
    camera.position.set(0, 0.1, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Three-point Midnight Romance lighting
    scene.add(new THREE.HemisphereLight(0xffe6cc, 0x2a1813, 1.3));
    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.8);
    keyLight.position.set(3.5, 4.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xc77d91, 6.0, 12);
    rimLight.position.set(-3.2, 1.5, -2.2);
    scene.add(rimLight);

    const portalLight = new THREE.PointLight(0xffdfb0, 0.0, 10);
    portalLight.position.set(0, 0, -0.6);
    scene.add(portalLight);

    // Sculpted 3D Heart Material
    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0xa63a5a,
      emissive: 0x3b121e,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.18,
    });

    // Two hinged door pivots at the outer edges so the heart splits down the middle and swings open
    const leftPivot = new THREE.Group();
    leftPivot.position.set(-0.02, 0.1, 0);
    const leftMesh = new THREE.Mesh(createHeartHalfGeometry('left'), heartMat);
    leftPivot.add(leftMesh);
    scene.add(leftPivot);

    const rightPivot = new THREE.Group();
    rightPivot.position.set(0.02, 0.1, 0);
    const rightMesh = new THREE.Mesh(createHeartHalfGeometry('right'), heartMat);
    rightPivot.add(rightMesh);
    scene.add(rightPivot);

    // Luminous inner portal ring revealed as the heart opens
    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffe4be,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      })
    );
    portalDisc.position.set(0, 0.1, -0.8);
    scene.add(portalDisc);

    // Champagne gold floating dust particles
    const count = 90;
    const pPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 9;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xd6b98c, size: 0.065, transparent: true, opacity: 0.78 })
    );
    scene.add(particles);

    // 3D Cupid Arrow (hidden behind camera until shot)
    const arrow = createCupidArrow();
    arrow.position.set(0, 0.1, 7.2);
    arrow.visible = false;
    scene.add(arrow);

    const clock = new THREE.Clock();
    let hitDone = false;
    let openStart = 0;
    let finishTimer: number | null = null;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      particles.rotation.y = t * 0.06;

      if (phaseRef.current === 'aim') {
        const beat = 1 + Math.sin(t * 2.8) * 0.035;
        leftPivot.scale.setScalar(beat);
        rightPivot.scale.setScalar(beat);
        leftPivot.rotation.y = Math.sin(t * 0.7) * 0.04;
        rightPivot.rotation.y = Math.sin(t * 0.7) * 0.04;
      } else if (phaseRef.current === 'arrow') {
        arrow.visible = true;
        arrow.position.z -= 0.42;
        arrow.rotation.z += 0.18;
        if (arrow.position.z <= 0.15 && !hitDone) {
          hitDone = true;
          openStart = t;
          phaseRef.current = 'opening';
          setPhase('opening');
          SoundEngine.confettiPop();
          confetti({
            particleCount: 150,
            spread: 115,
            origin: { x: 0.5, y: 0.5 },
            colors: ['#D6B98C', '#C77D91', '#F4D5DC', '#FFFFFF'],
          });
        }
      } else if (phaseRef.current === 'opening') {
        const elapsed = t - openStart;
        const p = Math.min(elapsed / 1.45, 1);
        const eased = 1 - Math.pow(1 - p, 3);

        // Arrow fades forward out of sight
        arrow.position.z -= 0.25;
        if (arrow.position.z < -4) arrow.visible = false;

        // Heart halves swing open smoothly like grand doors
        leftPivot.position.x = -0.02 - eased * 1.35;
        rightPivot.position.x = 0.02 + eased * 1.35;
        leftPivot.rotation.y = -eased * 1.55;
        rightPivot.rotation.y = eased * 1.55;

        // Luminous warm portal expands
        portalLight.intensity = eased * 14;
        (portalDisc.material as THREE.MeshBasicMaterial).opacity = eased * 0.85;
        portalDisc.scale.setScalar(0.8 + eased * 1.5);

        // Camera zooms smoothly straight through the open heart into the website
        camera.position.z = 6.2 - eased * 4.4;

        if (p >= 1 && !finishTimer) {
          phaseRef.current = 'done';
          setPhase('done');
          finishTimer = window.setTimeout(() => {
            onEnteredRef.current();
          }, 260);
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
      if (finishTimer) window.clearTimeout(finishTimer);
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
      onClick={fireArrow}
      className="fixed inset-0 z-[1000000] flex flex-col items-center justify-between p-6 select-none cursor-crosshair overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at center, #493027 0%, #211713 58%, #130c0a 100%)',
      }}
    >
      {/* Fullscreen 3D Canvas */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Top Subtle Eyebrow */}
      <div className="relative z-10 text-center pt-4 pointer-events-none">
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#D6B98C] font-bold">
          ✦ Secret Portal Unlocked ✦
        </p>
      </div>

      {/* Bottom Interactive Prompt */}
      <AnimatePresence mode="wait">
        {phase === 'aim' && (
          <motion.div
            key="aim-cta"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="relative z-10 text-center pb-6 space-y-3"
          >
            <h2 className="font-caveat text-4xl sm:text-5xl font-bold text-[#F4ECE4]">
              Shoot Through My Heart
            </h2>
            <p className="font-mono text-xs text-[#CBB39B]">
              Tap the heart or click below to open the gate into our universe
            </p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                fireArrow();
              }}
              className="px-7 py-3 rounded-full font-mono text-xs font-bold shadow-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              style={{
                background: '#D6B98C',
                color: '#211713',
                boxShadow: '0 8px 30px rgba(214, 185, 140, 0.35)',
              }}
            >
              💘 Shoot Arrow &amp; Enter
            </button>
          </motion.div>
        )}

        {(phase === 'arrow' || phase === 'opening' || phase === 'done') && (
          <motion.div
            key="opening-msg"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative z-10 text-center pb-8 pointer-events-none"
          >
            <h2 className="font-caveat text-5xl sm:text-6xl font-bold text-[#F4ECE4]">
              Welcome Home, Nushi
            </h2>
            <p className="font-mono text-xs text-[#D6B98C] mt-1 tracking-widest uppercase">
              Opening the gate to our 2026 universe...
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
