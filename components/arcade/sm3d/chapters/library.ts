import * as THREE from 'three';
import type { Chapter, Game } from '../engine';
import { Human } from '../characters';
import { box, damp, glow, lights, lit, mesh, std, V } from '../kit';
import { rand, surface, textTex } from '../textures';

type Watch = 'reading' | 'hm' | 'watching';

export function makeLibrary(g: Game): Chapter {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x120b10);
  scene.fog = new THREE.FogExp2(0x160d12, 0.035);
  lights(scene, { sky: 0x8d7aa8, ground: 0x2a160c, hemi: 0.65, key: 0xaec4ff, keyI: 1.1, from: [-5, 9, 4], area: 9 });

  const floor = surface('wood', '#4a2c1d', 4, 3);
  mesh(new THREE.PlaneGeometry(22, 16), floor, 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(box(20, 7, 0.3), surface('plaster', '#35232b', 6, 2), 0, 3.5, -5.6, scene);
  const rug = mesh(new THREE.PlaneGeometry(6.4, 3.8), surface('fabric', '#6b2231', 6, 4), 0, 0.006, 0.3, scene, false);
  rug.rotation.x = -Math.PI / 2;

  // bookshelves packed with instanced books
  const shelfMat = surface('wood', '#3a2015', 1, 1);
  const books = new THREE.InstancedMesh(box(1, 1, 1, 0.08), std(0xffffff, 0.65), 1100);
  const cols = [0x8e2f47, 0x2f5f6b, 0xa9724a, 0x4c4a7e, 0xb86b49, 0x3f7350, 0xc3a35a, 0x6d2e2e];
  const d = new THREE.Object3D(), col = new THREE.Color();
  let n = 0;
  const shelves: THREE.Mesh[] = [];
  for (const sx of [-6.3, -3.9, 3.9, 6.3]) {
    shelves.push(mesh(box(2.3, 5, 0.18), shelfMat, sx, 2.5, -5.35, scene));
    for (const e of [-1.12, 1.12]) mesh(box(0.1, 5, 0.6), shelfMat, sx + e, 2.5, -5.05, scene);
    for (let r = 0; r <= 5; r++) mesh(box(2.3, 0.08, 0.6), shelfMat, sx, 0.12 + r * 0.95, -5.05, scene);
    for (let r = 0; r < 5; r++) {
      let x = sx - 1.04;
      while (x < sx + 0.95 && n < 1100) {
        const w = 0.07 + rand() * 0.1, h = 0.55 + rand() * 0.28, tilt = rand() < 0.05 ? 0.22 : 0;
        d.position.set(x + w / 2, 0.16 + r * 0.95 + h / 2, -5.02);
        d.scale.set(w, h, 0.4); d.rotation.set(0, 0, tilt); d.updateMatrix();
        books.setMatrixAt(n, d.matrix);
        books.setColorAt(n++, col.setHex(cols[Math.floor(rand() * cols.length)]).multiplyScalar(0.7 + rand() * 0.5));
        x += w + 0.008 + tilt * 0.4;
      }
    }
  }
  books.count = n; books.receiveShadow = true; scene.add(books);

  // moonlit arched window
  mesh(new THREE.PlaneGeometry(3.6, 3.4), lit(0x33508f, 0.75), 0, 3.3, -5.44, scene, false);
  mesh(new THREE.CircleGeometry(1.8, 40, 0, Math.PI), lit(0x3b5ca0, 0.75), 0, 5.0, -5.44, scene, false);
  const frame = std(0x24140f, 0.5);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) mesh(box(0.1, 3.5, 0.1), frame, x, 3.3, -5.4, scene);
  for (const y of [1.6, 2.75, 3.9, 5.0]) mesh(box(3.7, 0.09, 0.1), frame, 0, y, -5.4, scene);
  mesh(new THREE.TorusGeometry(1.8, 0.07, 8, 40, Math.PI), frame, 0, 5, -5.4, scene);
  const moon = glow(0x9fb8ff, 7, 0.28); moon.position.set(0, 3.6, -5.2); scene.add(moon);
  mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshBasicMaterial({ map: textTex(['SILENCE PLEASE'], { bg: '#22150f', fg: '#e8c78a', border: '#8a6437', size: 46, font: 'Georgia, serif' }) }), -5.1, 5.5, -5.4, scene, false);

  // study table, chairs, lamps and clutter
  const wood = surface('wood', '#7a4628', 2, 1, { roughness: 0.55 });
  mesh(box(2.0, 0.09, 1.5, 0.04), wood, 0, 0.92, 0.3, scene);
  for (const x of [-0.85, 0.85]) for (const z of [-0.3, 0.9]) mesh(box(0.11, 0.9, 0.11), wood, x, 0.45, z, scene);
  for (const s of [-1, 1]) {
    mesh(box(0.55, 0.08, 0.6), wood, s * 1.4, 0.5, 0.3, scene);
    mesh(box(0.08, 0.9, 0.6), wood, s * 1.69, 0.98, 0.3, scene);
    for (const x of [-0.22, 0.22]) for (const z of [-0.24, 0.24]) mesh(box(0.06, 0.5, 0.06), wood, s * 1.4 + x, 0.25, 0.3 + z, scene);
    const page = std(0xf1e8d6, 0.85);
    for (const h of [-1, 1]) mesh(box(0.21, 0.02, 0.3, 0.006), page, s * 0.66 + h * 0.107, 0.98, 0.38, scene).rotation.z = h * 0.07;
  }
  const brass = std(0xb8893a, 0.25, 0.9);
  const lamps: THREE.PointLight[] = [];
  for (const x of [-0.55, 0.55]) {
    mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.04, 20), brass, x, 0.98, -0.2, scene);
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 8), brass, x, 1.18, -0.2, scene);
    const shade = mesh(new THREE.CylinderGeometry(0.09, 0.19, 0.15, 24, 1, true), std(0x1f6b48, 0.2, 0.1, { side: THREE.DoubleSide, emissive: 0x0f4a2c }), x, 1.42, -0.2, scene);
    mesh(new THREE.SphereGeometry(0.05, 12, 10), lit(0xffd59a, 4), x, 1.38, -0.2, shade.parent!, false);
    const p = new THREE.PointLight(0xffb76a, 1.5, 5, 1.7); p.position.set(x, 1.34, -0.15); scene.add(p); lamps.push(p);
  }
  for (let i = 0; i < 4; i++) mesh(box(0.34, 0.07, 0.24, 0.008), std(cols[i], 0.6), 0.02 + rand() * 0.04, 1.0 + i * 0.072, -0.1, scene).rotation.y = rand() * 0.5 - 0.25;

  // librarian behind her own desk
  const lib = new Human('librarian');
  lib.root.position.set(0, 0, -3.3);
  scene.add(lib.root);
  mesh(box(2.6, 1.05, 0.7), shelfMat, 0, 0.52, -2.75, scene);
  mesh(box(2.8, 0.08, 0.85), wood, 0, 1.08, -2.75, scene);
  mesh(box(0.45, 0.05, 0.32), std(0x7d2b3a), 0.1, 1.15, -2.7, scene);
  const spot = new THREE.SpotLight(0x9dffb0, 0, 12, 0.42, 0.7, 1.2);
  spot.position.set(0, 3.4, -3.1); spot.target.position.set(0, 0.8, 0.5);
  scene.add(spot, spot.target);

  const falling = mesh(box(0.3, 0.4, 0.09), std(0x8e2f47), 0, -5, -4.8, scene);
  const note = mesh(box(0.2, 0.012, 0.14, 0.004), std(0xffe58a, 0.7, 0, { emissive: 0x6b5200 }), 0, 1, 0.3, scene);
  note.visible = false;

  const yaj = g.yajat, nu = g.nush;
  yaj.root.position.set(-1.33, 0, 0.3); yaj.root.rotation.y = Math.PI / 2;
  nu.root.position.set(1.33, 0, 0.3); nu.root.rotation.y = -Math.PI / 2;

  let state: Watch = 'reading', left = 3, meter = 0, noteT = -1, noteCd = 0, dropCd = 0, dropT = -1, heartT = 0, lastHold = false;
  const camPos = V(0, 3.0, 6.3), camLook = V(0, 1.45, -0.9);
  const head = () => V(0, 2.25, -3.2);
  const mid = () => V(0, 2.05, 0.3);

  const drop = () => {
    if (dropCd > 0) return;
    dropCd = 9; dropT = 0;
    falling.position.set(-6.3, 3.6, -4.7);
  };

  return {
    scene, camPos, camLook,
    action(name) {
      if (name === 'secondary' && noteT < 0 && noteCd <= 0) { noteT = 0; noteCd = 1.6; note.visible = true; g.audio.paper(); }
      if (name === 'distract') drop();
    },
    pointer(type, ray) { if (type === 'down' && ray.intersectObjects([...shelves, books], false).length) drop(); },
    update(dt) {
      noteCd = Math.max(0, noteCd - dt); dropCd = Math.max(0, dropCd - dt);
      left -= dt;
      if (left <= 0) {
        if (state === 'reading') { state = 'hm'; left = 0.65 + Math.random() * 0.35; g.float('hm?', head(), '#ffd166', 20); g.audio.tick(); }
        else if (state === 'hm') {
          if (Math.random() < 0.22) { state = 'reading'; left = 1.6; g.float('…nothing', head(), '#b9f5c6'); }
          else { state = 'watching'; left = 1.1 + Math.random() * 1.2; g.audio.alert(); }
        } else { state = 'reading'; left = 2.2 + Math.random() * 2.6; }
      }
      lib.lookAt = state === 'watching' ? mid() : state === 'hm' ? V(2.5, 2, 0) : V(0.1, 0.6, -2.6);
      if (dropT >= 0 && dropT < 2.4) lib.lookAt = V(-6.3, 1, -4.5);
      lib.root.rotation.y = damp(lib.root.rotation.y, dropT >= 0 && dropT < 2.4 ? -1.9 : 0, 6, dt);
      lib.update(dt, g.time);
      spot.color.setHex(state === 'watching' ? 0xff3355 : state === 'hm' ? 0xffc24a : 0x7dffa0);
      spot.intensity = damp(spot.intensity, state === 'watching' ? 55 : state === 'hm' ? 24 : 0, 8, dt);

      if (dropT >= 0) {
        const before = dropT;
        dropT += dt;
        falling.position.y = Math.max(0.05, 3.6 - 6 * dropT * dropT);
        falling.rotation.x += falling.position.y > 0.06 ? dt * 6 : 0;
        if (before < 0.77 && dropT >= 0.77) {
          g.audio.thud(); g.kick(0.06);
          g.particles.emit('dust', falling.position, 0xcbb59a, 8);
          g.float('THUD!', V(-4.5, 1.8, -4), '#ffe6a8', 20);
          state = 'reading'; left = 2.8;
        }
        if (dropT > 3) { dropT = -1; falling.position.y = -5; }
      }

      const hold = g.holding;
      if (hold && !lastHold) g.audio.heartbeat();
      lastHold = hold;
      yaj.pose = nu.pose = 'sit';
      yaj.lookAt = hold ? nu.root.localToWorld(V(0, 1.45, 0)) : V(-0.66, 0.9, 0.4);
      nu.lookAt = hold && state !== 'watching' ? yaj.root.localToWorld(V(0, 1.5, 0)) : V(0.66, 0.9, 0.4);
      yaj.love = nu.love = damp(yaj.love, hold ? 1 : 0, 4, dt);
      g.love = yaj.love;
      camPos.z = damp(camPos.z, hold ? 5.3 : 6.3, 2.5, dt);
      if (hold) {
        if (state === 'watching') {
          if (g.damage('👀 Caught staring!', mid())) { meter = Math.max(0, meter - 8); g.holding = false; }
        } else {
          const risk = state === 'hm' ? 3 : 1;
          meter += dt * 9 * risk; g.score += dt * 40 * risk;
          heartT -= dt;
          if (heartT <= 0) {
            heartT = state === 'hm' ? 0.1 : 0.32;
            g.particles.emit('heart', V((Math.random() - 0.5) * 1.6, 1.65, 0.35), state === 'hm' ? 0xffc04a : 0xff6f9c, 1, 0.4);
          }
        }
      }

      if (noteT >= 0) {
        noteT += dt * 1.15;
        const k = Math.min(1, noteT);
        note.position.set(-0.9 + k * 1.8, 1.15 + Math.sin(k * Math.PI) * 0.95, 0.35);
        note.rotation.set(k * 7, k * 5, k * 3);
        if (noteT >= 1) {
          noteT = -1; note.visible = false;
          if (state === 'watching') g.damage('She read the note!', mid());
          else {
            const m = g.addCombo();
            meter += 11; g.addScore(125 * m, mid(), '💌');
            g.audio.collect(g.combo);
            g.particles.emit('heart', V(1.25, 1.85, 0.35), 0xff6f9c, 7, 0.9);
          }
        }
      }
      lamps.forEach((l, i) => (l.intensity = 1.5 + Math.sin(g.time * 13 + i * 2) * 0.06));
      meter = Math.min(100, meter);
      if (meter >= 100) g.clear();
    },
    hud: () => ({
      progress: meter,
      status: state === 'watching' ? 'She is watching. Eyes on the book!' : state === 'hm' ? 'hm? Stare now for ×3, if you dare' : 'She is reading. Steal a look',
      statusTone: state === 'watching' ? 'bad' : state === 'hm' ? 'warn' : 'good',
      cooldowns: { secondary: noteCd / 1.6, distract: dropCd / 9 },
    }),
  };
}
