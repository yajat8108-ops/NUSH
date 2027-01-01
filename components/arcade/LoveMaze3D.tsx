'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Human } from './sm3d/characters';
import { box, disposeTree, glow, lights, lit, mesh, sky, std, V } from './sm3d/kit';
import { clock, motes } from './sm3d/fx';
import { surface } from './sm3d/textures';

const CELL = 1.35;

interface LoveMaze3DProps {
  grid: number[][];
  mazeKey: string;
  playerPos: { r: number; c: number };
  goalPos: { r: number; c: number };
  won: boolean;
  topView: boolean;
  roastKeys: string[];
  collectibles: { r: number; c: number; collected: boolean }[];
}

export default function LoveMaze3D({
  grid,
  mazeKey,
  playerPos,
  goalPos,
  won,
  topView,
  roastKeys,
  collectibles,
}: LoveMaze3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ playerPos, won, topView, collectibles });
  stateRef.current = { playerPos, won, topView, collectibles };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const rows = grid.length;
    const cols = grid[0].length;
    const toWorld = (r: number, c: number) => ({
      x: (c - (cols - 1) / 2) * CELL,
      z: (r - (rows - 1) / 2) * CELL,
    });

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth || 520, el.clientHeight || 340);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();

    const scene = new THREE.Scene();
    scene.environment = env;
    scene.environmentIntensity = 0.34;
    sky(scene, 0x0b1026, 0x2f234c, true);
    scene.fog = new THREE.FogExp2(0x18152e, 0.024);

    lights(scene, {
      sky: 0xa4bcff,
      ground: 0x2c1d2e,
      hemi: 0.95,
      key: 0xffd7ab,
      keyI: 1.4,
      from: [6, 14, 8],
      area: 12,
    });

    const camera = new THREE.PerspectiveCamera(46, (el.clientWidth || 520) / (el.clientHeight || 340), 0.1, 90);

    // Ground stone courtyard
    const floor = mesh(
      new THREE.BoxGeometry(cols * CELL + 1.8, 0.24, rows * CELL + 1.8),
      surface('paving', '#6e6a7c', cols, rows),
      0, -0.12, 0, scene, false
    );
    floor.receiveShadow = true;

    // Instanced maze walls (ultra-smooth: just 2 draw calls for the whole maze!)
    const wallCells: { r: number; c: number }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === 1) wallCells.push({ r, c });
      }
    }
    const wallGeo = box(CELL * 0.96, 0.92, CELL * 0.96, 0.08);
    const wallMat = surface('grass', '#2d5c46', 2, 2);
    const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCells.length);
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;

    const capGeo = new THREE.BoxGeometry(CELL * 0.92, 0.08, CELL * 0.92);
    const capMat = std(0xd8d2e2, 0.65);
    const capInst = new THREE.InstancedMesh(capGeo, capMat, wallCells.length);
    capInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    wallCells.forEach((wc, i) => {
      const p = toWorld(wc.r, wc.c);
      dummy.position.set(p.x, 0.46, p.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x, 0.96, p.z);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    });
    scene.add(wallInst, capInst);

    // Dead-end glow warning pads
    roastKeys.forEach((key) => {
      const [rr, cc] = key.split(',').map(Number);
      const p = toWorld(rr, cc);
      const pad = mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.04, 16), lit(0xff7096, 1.3), p.x, 0.02, p.z, scene, false);
      const g = glow(0xff7096, 1.1, 0.35);
      g.position.set(p.x, 0.25, p.z);
      scene.add(pad, g);
    });

    // Collectible floating 3D golden stars / notes
    const collectMeshes: THREE.Mesh[] = [];
    const cGeo = new THREE.OctahedronGeometry(0.22, 0);
    const cMat = lit(0xffd966, 1.8);
    collectibles.forEach((item) => {
      const p = toWorld(item.r, item.c);
      const m = new THREE.Mesh(cGeo, cMat);
      m.position.set(p.x, 0.55, p.z);
      m.userData = { r: item.r, c: item.c };
      scene.add(m);
      collectMeshes.push(m);
    });

    // Goal arch + glowing heart beacon where Nush is waiting
    const gp = toWorld(goalPos.r, goalPos.c);
    const arch = mesh(new THREE.TorusGeometry(0.75, 0.065, 10, 28, Math.PI), lit(0xff8fab, 1.9), gp.x, 0.95, gp.z - 0.15, scene, false);
    const goalGlow = glow(0xff8fab, 2.2, 0.48);
    goalGlow.position.set(gp.x, 1.1, gp.z);
    scene.add(arch, goalGlow);

    // Exact 3D Yajat & Nush rigs from Stolen Minutes 3D!
    const yajat = new Human('yajat');
    const nush = new Human('nush');
    yajat.wear('samvitya');
    nush.wear('samvitya');
    yajat.root.scale.setScalar(0.72);
    nush.root.scale.setScalar(0.69);

    const startW = toWorld(stateRef.current.playerPos.r, stateRef.current.playerPos.c);
    yajat.root.position.set(startW.x, 0, startW.z);
    nush.root.position.set(gp.x, 0, gp.z);
    nush.pose = 'wave';
    nush.love = 0.7;
    scene.add(yajat.root, nush.root);

    scene.add(motes(0xffb8d1));

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 520;
      const h = el.clientHeight || 340;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    const camGoal = V();
    const lookGoal = V();
    const currentLook = V(startW.x, 0.6, startW.z);
    const lookAtNush = V(gp.x, 0.9, gp.z);
    let raf = 0;
    let prev = performance.now();
    let t = 0;
    let faceYaw = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) { prev = now; return; }
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      t += dt;
      clock.value = t;

      const st = stateRef.current;
      const target = toWorld(st.playerPos.r, st.playerPos.c);
      const dx = target.x - yajat.root.position.x;
      const dz = target.z - yajat.root.position.z;
      const dist = Math.hypot(dx, dz);
      const dampMove = 1 - Math.exp(-12 * dt);
      yajat.root.position.x += dx * dampMove;
      yajat.root.position.z += dz * dampMove;

      if (dist > 0.04) {
        const wantYaw = Math.atan2(dx, dz);
        faceYaw += Math.atan2(Math.sin(wantYaw - faceYaw), Math.cos(wantYaw - faceYaw)) * Math.min(1, dt * 14);
        yajat.pose = 'walk';
        yajat.speed = 1.4;
      } else {
        yajat.pose = st.won ? 'cheer' : 'idle';
        yajat.speed = 1;
      }
      yajat.root.rotation.y = faceYaw;
      yajat.love = st.won ? 1 : 0.35;
      yajat.lookAt = lookAtNush;

      nush.pose = st.won ? 'cheer' : 'wave';
      nush.love = st.won ? 1 : 0.7;
      nush.lookAt = yajat.root.position;
      nush.root.rotation.y = Math.atan2(yajat.root.position.x - nush.root.position.x, yajat.root.position.z - nush.root.position.z);

      yajat.update(dt, t);
      nush.update(dt, t);

      // Rotate & hide collected items
      for (const m of collectMeshes) {
        const found = st.collectibles.find((c) => c.r === m.userData.r && c.c === m.userData.c);
        m.visible = found ? !found.collected : false;
        if (m.visible) {
          m.rotation.y += dt * 2.2;
          m.position.y = 0.5 + Math.sin(t * 3 + m.userData.r) * 0.09;
        }
      }

      if (st.won) {
        camGoal.set(gp.x + Math.sin(t * 0.55) * 3.2, 2.7, gp.z + Math.cos(t * 0.55) * 3.2);
        lookGoal.set(gp.x, 0.9, gp.z);
      } else if (st.topView) {
        const span = Math.max(rows, cols);
        camGoal.set(0, span * 1.55, span * 0.56);
        lookGoal.set(0, 0, 0.2);
      } else {
        camGoal.set(yajat.root.position.x, 5.2, yajat.root.position.z + 5.6);
        lookGoal.set(yajat.root.position.x, 0.5, yajat.root.position.z - 0.5);
      }

      const camK = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(camGoal, camK);
      currentLook.lerp(lookGoal, camK);
      camera.lookAt(currentLook);

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      disposeTree(scene);
      env.dispose();
      renderer.dispose();
      el.innerHTML = '';
    };
  }, [mazeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} className="w-full h-full" />;
}
