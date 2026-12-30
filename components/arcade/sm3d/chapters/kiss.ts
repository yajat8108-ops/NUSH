import * as THREE from 'three';
import type { Chapter, Game } from '../engine';
import { building, bush, damp, glow, lampPost, lights, lit, mesh, sky, std, stringLights, tree, V, box } from '../kit';
import { rand, surface } from '../textures';

const BEATS = 6;

export function makeKiss(g: Game): Chapter {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x241338, 0.03);
  sky(scene, 0x0b0722, 0x5a2a68);
  lights(scene, { sky: 0xa98ce0, ground: 0x2a1630, hemi: 0.95, key: 0xc3cdff, keyI: 1.5, from: [-4, 8, 5], area: 9 });
  const rim = new THREE.PointLight(0xff7ab0, 16, 12, 1.6); rim.position.set(0, 2.6, -2.4); scene.add(rim);

  const flat = (w: number, d: number, m: THREE.Material, y: number) => (mesh(new THREE.PlaneGeometry(w, d), m, 0, y, 0, scene, false).rotation.x = -Math.PI / 2);
  flat(60, 40, surface('grass', '#1b2a26', 22, 14), -0.01);
  flat(16, 3.2, surface('paving', '#6e5a70', 7, 1.5), 0.006);
  scene.add(building(-6.5, -9, 6, 5.5, 'AB-2'));
  for (const [x, z, h] of [[-4.6, -3, 4], [4.4, -3.4, 4.4], [-7.5, -1, 3.2], [7.6, -0.8, 3.5], [1.8, -7, 3.6], [9, -6, 4]]) scene.add(tree(x, z, h, 0.29));
  for (const [x, z] of [[-3.2, -2], [3, -2.2], [-5.6, 1.9], [5.8, 1.8]]) scene.add(bush(x, z, 0.8).group);
  scene.add(lampPost(-3.9, -1.8), lampPost(3.9, -1.8));
  scene.add(stringLights(V(-4.6, 3.4, -2.6), V(0, 3.7, -2.8), 16, 0.35), stringLights(V(0, 3.7, -2.8), V(4.4, 3.5, -2.8), 16, 0.35));
  const wood = surface('wood', '#6b4128', 1, 1);
  for (let i = 0; i < 3; i++) mesh(box(2, 0.07, 0.16), wood, 0, 0.5, -2.15 + i * 0.18, scene);
  for (let i = 0; i < 2; i++) mesh(box(2, 0.13, 0.06), wood, 0, 0.76 + i * 0.2, -2.3, scene);
  for (const x of [-0.85, 0.85]) mesh(box(0.08, 0.5, 0.45), std(0x22202a, 0.4, 0.8), x, 0.25, -1.98, scene);

  // flowers in the grass
  const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 0), std(0xffffff, 0.6, 0, { emissive: 0x2a0a18 }), 320);
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 320; i++) {
    d.position.set((rand() - 0.5) * 16, 0.05 + rand() * 0.06, (rand() < 0.6 ? -1 : 1) * (1.8 + rand() * 2.8));
    d.updateMatrix(); blooms.setMatrixAt(i, d.matrix);
    blooms.setColorAt(i, c.setHSL(rand() < 0.6 ? 0.93 : 0.12, 0.8, 0.7));
  }
  scene.add(blooms);

  const flies = Array.from({ length: 46 }, () => {
    const s = glow(0xffe09a, 0.17, 0.95);
    const home = V((rand() - 0.5) * 9, 0.6 + rand() * 3, (rand() - 0.5) * 3.5);
    s.position.copy(home); scene.add(s);
    return { s, home, seed: rand() * 10, v: V() };
  });

  const ringMat = lit(0xffd166, 3), beatMat = lit(0xff85c0, 2.6);
  const target = mesh(new THREE.TorusGeometry(0.34, 0.014, 10, 64), ringMat, 0, 2.3, 0.2, scene, false);
  const beat = mesh(new THREE.TorusGeometry(0.34, 0.02, 10, 64), beatMat, 0, 2.3, 0.21, scene, false);

  let r = 2.4, hits = 0, streak = 0, cd = 0, lean = 0, holding = false, petalT = 0, gap = 1.35, done = false, pulse = 0;
  let pointer: THREE.Vector3 | null = null;
  const camPos = V(0, 2.0, 5.4), camLook = V(0, 1.5, 0);
  const y = g.yajat, n = g.nush;
  y.root.position.set(-gap, 0, 0); n.root.position.set(gap, 0, 0);
  y.root.rotation.y = Math.PI / 2; n.root.rotation.y = -Math.PI / 2;
  const at = V(0, 2.45, 0.3);
  const final = () => hits >= BEATS - 1;

  const tap = () => {
    if (done) return;
    if (final()) { holding = true; return; }
    if (cd > 0) return;
    const dist = Math.abs(r - 1);
    cd = 0.25;
    if (dist <= 0.3) {
      hits++; streak++;
      const perfect = dist <= 0.12;
      g.combo = streak;
      g.addScore((perfect ? 160 : 100) * (1 + Math.min(streak - 1, 4) * 0.25), at, perfect ? '💋 Perfect' : '✨ Sweet');
      pulse = 1; r = 2.4;
      g.audio.heartbeat(); g.audio.sparkle(); g.buzz(30);
      g.particles.emit('heart', V(0, 1.9, 0.1), 0xff6f9c, perfect ? 14 : 7, 1.4);
    } else {
      streak = 0; g.combo = 0; g.audio.tick();
      g.float(r > 1 ? 'a little early…' : 'a little late…', at, '#d9c4ff');
    }
  };
  const letGo = () => {
    if (!holding || done) return;
    holding = false;
    if (lean >= 0.72 && lean <= 0.95) {
      hits++; done = true;
      g.addScore(400, at, '💋 First kiss');
      g.clear();
      lean = 1;
    } else {
      cd = 0.4;
      g.float(lean < 0.72 ? 'closer…' : 'too fast, breathe', at, '#d9c4ff');
    }
  };

  return {
    scene, camPos, camLook,
    action(name) { if (name === 'primary') tap(); },
    release: letGo,
    pointer(type, ray) {
      const p = V();
      pointer = ray.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -0.4), p) ? p : null;
      if (type === 'down') tap();
      if (type === 'up') { letGo(); pointer = null; }
    },
    update(dt) {
      cd = Math.max(0, cd - dt); pulse = damp(pulse, 0, 4, dt);
      r -= dt * (0.95 + hits * 0.11);
      if (r < 0.55) { r = 2.4; if (!final()) { streak = 0; g.combo = 0; } }
      beat.scale.setScalar(r); beat.visible = !final() && !done; target.visible = !done;
      const close = Math.abs(r - 1) <= 0.3;
      beatMat.emissive.setHex(close && !final() ? 0xfff0a0 : 0xff5aa8);
      target.scale.setScalar(1 + pulse * 0.25);
      if (holding) {
        lean = Math.min(1.1, lean + dt * 0.55);
        if (lean >= 1.1) { holding = false; cd = 0.6; g.float('too fast, breathe', at, '#d9c4ff'); }
        if (Math.floor(g.time * 2.4) !== Math.floor((g.time - dt) * 2.4)) g.audio.heartbeat();
      } else if (!done) lean = damp(lean, 0, 3, dt);
      target.position.y = 2.3; if (final()) target.scale.setScalar(0.5 + lean);
      ringMat.emissive.setHex(final() && lean >= 0.72 && lean <= 0.95 ? 0x8dff9e : 0xffd166);

      const want = done ? 0.27 : 1.35 - (hits / BEATS) * 0.85 - (final() ? lean * 0.26 : 0);
      gap = damp(gap, want, done ? 2.2 : 4, dt);
      const walking = Math.abs(gap - want) > 0.05 && !done;
      y.root.position.x = -gap; n.root.position.x = gap;
      const leaning = done || (final() && lean > 0.15);
      y.pose = n.pose = leaning ? 'lean' : walking ? 'walk' : 'idle';
      y.speed = n.speed = 0.5;
      y.lookAt = leaning ? null : n.root.localToWorld(V(0, 1.55, 0));
      n.lookAt = leaning ? null : y.root.localToWorld(V(0, 1.62, 0));
      y.love = n.love = done ? 1 : Math.min(0.85, hits / BEATS + lean * 0.4);
      y.expression = n.expression = 'shy';
      g.love = y.love * 0.8 + pulse * 0.4;
      camPos.z = damp(camPos.z, 4.9 - (hits / BEATS) * 1.65 - lean * 0.65, 2.2, dt);
      camPos.y = damp(camPos.y, 1.98 - (hits / BEATS) * 0.28, 2.2, dt);

      petalT -= dt;
      if (petalT <= 0) { petalT = 0.14; g.particles.emit('petal', V((Math.random() - 0.5) * 10, 4.2, (Math.random() - 0.6) * 4), 0xff9ec4); }
      for (const f of flies) {
        const t = g.time * 0.6 + f.seed;
        const goal = pointer
          ? pointer.clone().add(V(Math.cos(t * 3 + f.seed) * 0.6, Math.sin(t * 4) * 0.45, Math.sin(t * 2) * 0.4))
          : f.home.clone().add(V(Math.sin(t) * 0.5, Math.sin(t * 1.7) * 0.35, Math.cos(t * 0.8) * 0.4));
        f.v.addScaledVector(goal.sub(f.s.position), dt * 2.2).multiplyScalar(Math.exp(-2 * dt));
        f.s.position.addScaledVector(f.v, dt);
        f.s.material.opacity = 0.45 + Math.sin(t * 6) * 0.45;
      }
    },
    hud: () => ({
      progress: (hits / BEATS) * 100,
      gauge: final() ? Math.min(1, lean) : null, gaugeLabel: 'Lean in (release at 72–95%)',
      status: done ? '✨' : final() ? 'Hold… and let go when the halo turns green' : `Heartbeat ${hits}/${BEATS}${streak > 1 ? ` · streak ×${streak}` : ''}`,
      statusTone: 'good',
    }),
  };
}
