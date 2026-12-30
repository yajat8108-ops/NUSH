import * as THREE from 'three';
import type { Chapter, Game } from '../engine';
import { box, building, clamp, damp, glow, lampPost, lights, lit, mesh, sky, std, stringLights, tree, V } from '../kit';
import { codeScreen, rand, surface, textTex } from '../textures';

type Kind = 'code' | 'maggi' | 'cheese' | 'chai' | 'bug' | 'lantern' | 'hibiscus' | 'ticket';
interface Item { m: THREE.Group; kind: Kind; vy: number; spin: number; shadow: THREE.Mesh; }

function bowl() {
  const g = new THREE.Group();
  const prof = [[0.001, -0.14], [0.13, -0.14], [0.23, -0.04], [0.28, 0.1], [0.3, 0.11], [0.26, 0.1], [0.2, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  mesh(new THREE.LatheGeometry(prof, 32), std(0xd62f3c, 0.18, 0.05, { side: THREE.DoubleSide }), 0, 0, 0, g);
  const noodle = std(0xf5c64a, 0.45, 0, { emissive: 0x3a2500 });
  for (let i = 0; i < 14; i++) {
    const n = mesh(new THREE.TorusGeometry(0.05 + rand() * 0.12, 0.014, 6, 24, 2 + rand() * 4), noodle, (rand() - 0.5) * 0.12, 0.05 + rand() * 0.05, (rand() - 0.5) * 0.12, g);
    n.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.5, 0, rand() * 6);
  }
  return g;
}

function makeItem(kind: Kind) {
  let g = new THREE.Group();
  if (kind === 'maggi') g = bowl();
  else if (kind === 'code') {
    const t = textTex(['</>'], { w: 128, h: 128, bg: '#0f6e55', fg: '#d9fff2', size: 58 });
    mesh(box(0.42, 0.42, 0.42, 0.08), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.25 }), 0, 0, 0, g);
  } else if (kind === 'cheese') {
    const s = new THREE.Shape(); s.moveTo(-0.26, -0.15); s.lineTo(0.27, -0.15); s.lineTo(-0.26, 0.19); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
    geo.translate(0, 0, -0.11);
    mesh(geo, std(0xffcb3d, 0.45, 0, { emissive: 0x4a3000 }), 0, 0, 0, g);
    for (const [x, y] of [[-0.14, -0.04], [0.04, -0.09], [-0.17, 0.07]]) mesh(new THREE.CircleGeometry(0.035, 12), std(0xc99412), x, y, 0.133, g, false);
  } else if (kind === 'chai') {
    mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.34, 24), new THREE.MeshPhysicalMaterial({ color: 0xdfefff, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1 }), 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.15, 0.115, 0.26, 24), std(0xb06a36, 0.2, 0, { emissive: 0x331400 }), 0, -0.035, 0, g);
  } else if (kind === 'bug') {
    const body = std(0x7a3fd0, 0.2, 0.55, { emissive: 0x2a0a55 }), dark = std(0x170d24, 0.4, 0.5);
    mesh(new THREE.SphereGeometry(0.22, 24, 18), body, 0, -0.04, 0, g).scale.set(1, 1.15, 0.75);
    mesh(new THREE.SphereGeometry(0.11, 18, 14), dark, 0, 0.24, 0.03, g);
    mesh(box(0.012, 0.44, 0.012), dark, 0, -0.04, 0.17, g);
    for (const s of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.035, 10, 8), lit(0xff3355, 4), s * 0.055, 0.27, 0.12, g, false);
      for (let i = 0; i < 3; i++) mesh(new THREE.CapsuleGeometry(0.018, 0.2, 3, 6), dark, s * 0.27, 0.1 - i * 0.14, 0, g).rotation.z = s * (1.1 + i * 0.35);
    }
  } else if (kind === 'lantern') {
    mesh(new THREE.SphereGeometry(0.25, 24, 16), new THREE.MeshStandardMaterial({ color: 0xff8a3c, emissive: 0xff7a20, emissiveIntensity: 1.4, roughness: 0.6 }), 0, 0, 0, g).scale.y = 0.85;
    for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.252, 0.006, 6, 40), std(0x9a3412), 0, 0, 0, g).rotation.y = (i * Math.PI) / 6;
    for (const y of [-0.23, 0.23]) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 18), std(0xd9a640, 0.3, 0.9), 0, y, 0, g);
    g.add(glow(0xffa040, 1.3, 0.55));
  } else if (kind === 'hibiscus') {
    const petal = std(0xff3d6e, 0.5, 0, { emissive: 0x5a0a22, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Group(); p.rotation.z = (i / 5) * Math.PI * 2;
      const m = mesh(new THREE.SphereGeometry(0.17, 18, 12), petal, 0, 0.18, 0, p);
      m.scale.set(0.95, 1.15, 0.2); m.rotation.x = 0.35; g.add(p);
    }
    mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.3, 8), std(0xffc040), 0, 0, 0.13, g).rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.045, 10, 8), lit(0xffd166, 2), 0, 0, 0.29, g, false);
  } else {
    const t = textTex(['DOOMSDAY', 'DEC 25 · ADMIT TWO'], { w: 384, h: 200, bg: '#f7d774', fg: '#3b1d0e', border: '#8a4b16', size: 58 });
    mesh(box(0.66, 0.36, 0.035, 0.012), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.4 }), 0, 0, 0, g);
  }
  g.scale.setScalar(1.05);
  return g;
}

export function makeCatcher(g: Game, finale: boolean): Chapter {
  const scene = new THREE.Scene();
  const steamAt: THREE.Vector3[] = [];
  let spin: ((dt: number) => void) | null = null;
  const floor = (m: THREE.Material) => (mesh(new THREE.PlaneGeometry(60, 40), m, 0, 0, 0, scene, false).rotation.x = -Math.PI / 2);

  if (!finale) {
    scene.background = new THREE.Color(0x070d16);
    scene.fog = new THREE.FogExp2(0x0a1420, 0.028);
    lights(scene, { sky: 0x7fb2d8, ground: 0x241a20, hemi: 0.85, key: 0xd8e8ff, keyI: 1.2, from: [3, 9, 6], area: 10 });
    floor(surface('wood', '#2c323c', 14, 9, { roughness: 0.35 }));
    mesh(box(20, 8, 0.3), surface('plaster', '#1d2c3a', 6, 2.5), 0, 4, -5, scene);
    // night skyline windows
    for (const wx of [-6, 6]) {
      mesh(new THREE.PlaneGeometry(3.8, 2.8), lit(0x14264a, 0.8), wx, 3.6, -4.83, scene, false);
      for (let i = 0; i < 9; i++) {
        const h = 0.5 + rand() * 1.5, x = wx - 1.65 + i * 0.41;
        mesh(box(0.36, h, 0.04), std(0x0b111f), x, 2.2 + h / 2, -4.8, scene, false);
        for (let k = 0; k < h * 5; k++) if (rand() < 0.45) mesh(new THREE.PlaneGeometry(0.05, 0.06), lit(rand() < 0.7 ? 0xffd28a : 0x8fc0ff, 2), x + (rand() - 0.5) * 0.24, 2.3 + rand() * (h - 0.2), -4.775, scene, false);
      }
      for (const dx of [-1.95, 0, 1.95]) mesh(box(0.09, 2.9, 0.08), std(0x39424f, 0.4, 0.7), wx + dx, 3.6, -4.75, scene);
    }
    const clock = textTex(['02:00 AM', 'INDORE · MAGGI TIME'], { bg: '#0e1722', fg: '#ffcf70', border: '#ff9f1c', size: 84 });
    mesh(box(3.6, 1.15, 0.12), std(0x141a22, 0.4, 0.6), 0, 3.5, -4.8, scene);
    mesh(new THREE.PlaneGeometry(3.45, 1.05), new THREE.MeshBasicMaterial({ map: clock }), 0, 3.5, -4.73, scene, false);
    const desk = surface('wood', '#5a4034', 1, 1);
    const screen = codeScreen();
    for (const x of [-5.2, -2.4, 2.4, 5.2]) {
      mesh(box(2.1, 0.1, 1.0), desk, x, 0.95, -3.3, scene);
      for (const dx of [-0.9, 0.9]) mesh(box(0.08, 0.92, 0.8), std(0x22262e, 0.4, 0.7), x + dx, 0.46, -3.3, scene);
      const alu = std(0x9aa0ab, 0.3, 0.9);
      mesh(box(0.8, 0.035, 0.52, 0.015), alu, x - 0.3, 1.02, -3.15, scene);
      mesh(box(0.8, 0.52, 0.03, 0.012), alu, x - 0.3, 1.3, -3.42, scene).rotation.x = -0.12;
      mesh(new THREE.PlaneGeometry(0.74, 0.46), new THREE.MeshBasicMaterial({ map: screen }), x - 0.3, 1.3, -3.4, scene, false).rotation.x = -0.12;
      const gl = glow(0x6fe0c0, 1.6, 0.22); gl.position.set(x - 0.3, 1.35, -3.2); scene.add(gl);
      const b = bowl(); b.position.set(x + 0.62, 1.14, -3.15); scene.add(b); steamAt.push(V(x + 0.62, 1.3, -3.15));
    }
    for (const x of [-4, 0, 4]) {
      mesh(box(2.2, 0.06, 0.18), lit(0xbfe4ff, 2.6), x, 5.6, -1.5, scene, false);
      const p = new THREE.PointLight(x ? 0x4cd9a9 : 0xbfdcff, 7, 10, 1.7); p.position.set(x, 4.8, -1.8); scene.add(p);
    }
  } else {
    scene.fog = new THREE.FogExp2(0x251539, 0.022);
    sky(scene, 0x090620, 0x4c2760);
    lights(scene, { sky: 0xa58ada, ground: 0x2c1a2c, hemi: 1.0, key: 0xffdcc0, keyI: 1.3, from: [-4, 9, 7], area: 10 });
    floor(surface('paving', '#4a3850', 22, 14, { roughness: 0.55 }));
    scene.add(building(-10, -12, 6, 5, 'SAMVITYA 2026'), building(11, -13, 5, 6, 'VIT BHOPAL'));
    for (const [x, z] of [[-7.6, -4], [-9.5, -1], [8.8, -2], [-4.5, -8], [9.6, -6]]) scene.add(tree(x, z, 3.6, 0.3));
    scene.add(lampPost(-6.4, -1.8), lampPost(6.4, -1.8));
    for (const z of [-2.4, -4.2]) {
      scene.add(stringLights(V(-7, 4.6, z), V(0, 5.1, z), 18, 0.6), stringLights(V(0, 5.1, z), V(7, 4.6, z), 18, 0.6));
    }
    // Ferris wheel
    const wheel = new THREE.Group(); wheel.position.set(3.6, 4.6, -8);
    const steel = std(0xaab0c4, 0.3, 0.85);
    for (const z of [-0.35, 0.35]) {
      mesh(new THREE.TorusGeometry(3.6, 0.06, 10, 96), steel, 0, 0, z, wheel, false);
      mesh(new THREE.TorusGeometry(2.4, 0.035, 8, 72), steel, 0, 0, z, wheel, false);
      for (let i = 0; i < 12; i++) mesh(new THREE.CylinderGeometry(0.025, 0.025, 7.2, 6), steel, 0, 0, z, wheel, false).rotation.z = (i / 12) * Math.PI;
    }
    const bulbs = [lit(0xffd98a, 4), lit(0xff7fb0, 4), lit(0x8fc8ff, 4)];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      mesh(new THREE.SphereGeometry(0.07, 8, 8), bulbs[i % 3], Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0.45, wheel, false);
    }
    const cars: THREE.Group[] = [];
    const paint = [0xff5c8a, 0xffc04a, 0x4cc9d9, 0x9d7bff];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, car = new THREE.Group();
      car.position.set(Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0);
      mesh(box(0.55, 0.32, 0.5, 0.1), std(paint[i % 4], 0.25, 0.3, { emissive: paint[i % 4], emissiveIntensity: 0.15 }), 0, -0.4, 0, car, false);
      mesh(new THREE.ConeGeometry(0.4, 0.16, 16), std(paint[i % 4], 0.3), 0, -0.08, 0, car, false);
      wheel.add(car); cars.push(car);
    }
    scene.add(wheel);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.3, 10), steel, 3.6 + s * 1.3, 2.3, -8, scene).rotation.z = s * 0.52;
    spin = (dt) => { wheel.rotation.z += dt * 0.16; cars.forEach((c) => (c.rotation.z = -wheel.rotation.z)); };
    // stall
    for (const x of [-5.6, -3.4]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), steel, x, 1.15, -3.6, scene);
    for (let i = 0; i < 8; i++) mesh(box(0.31, 0.06, 1.1), std(i % 2 ? 0xf6efe2 : 0xd83a5e, 0.7), -5.6 + i * 0.31 + 0.02, 2.4, -3.5, scene).rotation.x = 0.28;
    mesh(box(2.4, 0.95, 0.7), surface('wood', '#6b3f2a', 1, 1), -4.5, 0.48, -3.6, scene);
    const sl = new THREE.PointLight(0xffb060, 8, 6, 1.6); sl.position.set(-4.5, 2, -3); scene.add(sl);
  }

  const items: Item[] = [];
  const shadowGeo = new THREE.RingGeometry(0.22, 0.3, 32);
  const remove = (i: number) => {
    const it = items[i];
    scene.remove(it.m, it.shadow);
    (it.shadow.material as THREE.Material).dispose();
    items.splice(i, 1);
  };
  const XMAX = finale ? 4.6 : 4.4;
  let x = 0, vx = 0, meter = 0, spawnT = 0.6, doubleUntil = 0, shield = false, magnetUntil = 0, streak = 0, dashT = 0, dashCd = 0, drag: number | null = null, dir = 1, steamT = 0, fwCd = 0, age = 0;
  const bubble = mesh(new THREE.SphereGeometry(1.15, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.14, roughness: 0.05, clearcoat: 1, depthWrite: false, emissive: 0x1a6a80 }), 0, 1.05, 0.2, scene, false);
  bubble.visible = false;
  const rockets: { s: THREE.Sprite; to: THREE.Vector3; color: number }[] = [];
  const camPos = V(0, 3.1, 8.2), camLook = V(0, 2.1, -1);
  const y = g.yajat, n = g.nush;

  const spawn = () => {
    const r = Math.random();
    const kind: Kind = finale
      ? r < 0.42 ? 'lantern' : r < 0.62 ? 'hibiscus' : r < 0.76 ? 'ticket' : r < 0.84 ? 'chai' : 'bug'
      : r < 0.38 ? 'code' : r < 0.5 ? 'maggi' : r < 0.6 ? 'cheese' : r < 0.68 ? 'chai' : 'bug';
    const m = makeItem(kind);
    m.position.set((Math.random() - 0.5) * XMAX * 2, 5.4, 0.25);
    const shadow = mesh(shadowGeo, new THREE.MeshBasicMaterial({ color: kind === 'bug' ? 0xff4466 : 0x9dffd8, transparent: true, depthWrite: false }), m.position.x, 0.02, 0.25, scene, false);
    shadow.rotation.x = -Math.PI / 2;
    m.scale.setScalar(0.01);
    scene.add(m);
    items.push({ m, kind, vy: 1.7 + Math.random() * 0.8 + Math.min(1.2, age * 0.025), spin: (Math.random() - 0.5) * 2, shadow });
  };

  const collect = (it: Item) => {
    const at = it.m.position.clone().add(V(0, 0.5, 0));
    if (it.kind === 'bug') {
      if (shield) { shield = false; g.float('☕ Shield blocked it', at, '#9fefff'); g.audio.thud(); g.particles.emit('spark', it.m.position, 0x8fe8ff, 24, 3); }
      else if (g.damage(finale ? '🐛 Glitch in the night!' : '🐛 Runtime bug!', at)) streak = 0;
      return;
    }
    streak++; g.combo = streak;
    const mult = (g.time < doubleUntil ? 2 : 1) * (1 + Math.min(2, Math.floor(streak / 4) * 0.5));
    const info: Record<Exclude<Kind, 'bug'>, [number, number, string, number]> = {
      code: [5, 90, 'Commit', 0x4cd9a9], maggi: [8, 150, '🍜 Maggi break', 0xffc64a], cheese: [6, 110, '🧀 Extra cheese', 0xffd84a],
      chai: [4, 80, '☕ Chai shield', 0x8fe8ff], lantern: [5, 90, '🏮', 0xffa040], hibiscus: [6, 120, '🌺 ×2', 0xff5c8a], ticket: [8, 160, '🎟 Dec 25', 0xffd166],
    };
    const [m, pts, label, color] = info[it.kind];
    g.burst(it.m.position, color, streak % 8 === 0 ? 3 : 1.3);
    meter += m; g.addScore(pts * mult, at, label); g.audio.collect(streak);
    g.particles.emit('spark', it.m.position, color, 20, 2.8);
    if (it.kind === 'maggi') { doubleUntil = g.time + 6; if (g.hearts < 3) g.hearts++; g.audio.sparkle(); g.particles.emit('heart', at, 0xff6f9c, 8, 1.2); }
    if (it.kind === 'hibiscus') { doubleUntil = g.time + 6; g.audio.sparkle(); }
    if (it.kind === 'chai') shield = true;
    if (streak % 8 === 0) { magnetUntil = g.time + 5; g.float(finale ? '✨ Everything comes to you!' : '🚀 SHIP IT! Magnet on', V(x, 2.9, 0.3), '#fff3a8', 22); g.audio.clear(); g.kick(0.05); }
  };

  const boom = (at: THREE.Vector3, color: number) => {
    g.particles.emit('spark', at, color, 110, 5);
    g.particles.emit('heart', at, color, 6, 2);
    g.kick(0.04);
  };

  return {
    scene, camPos, camLook,
    action(name) {
      if (name === 'primary' && dashCd <= 0) {
        dashT = 0.18; dashCd = 0.9; g.audio.dash();
        g.particles.emit('dust', V(x, 0.15, 0.3), 0xb8c4d8, 12);
      }
    },
    release() { drag = null; },
    pointer(type, ray) {
      const p = V();
      if (!ray.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -0.25), p)) return;
      if (type === 'down') {
        if (finale && p.y > 2.9) {
          if (fwCd > 0) return;
          fwCd = 1.1;
          const s = glow(0xfff0c0, 0.5, 1); s.position.set(p.x, 0.3, -3); scene.add(s);
          rockets.push({ s, to: V(p.x * 1.4, p.y + 0.6, -3), color: [0xff6f9c, 0xffd166, 0x8fc8ff, 0xb78cff][Math.floor(Math.random() * 4)] });
          g.audio.firework(); g.addScore(25);
        } else drag = p.x;
      } else if (type === 'move' && drag !== null) drag = p.x;
      else if (type === 'up') drag = null;
    },
    update(dt) {
      if (g.phase === 'title') {
        y.root.position.set(-0.42, 0, 0.25); n.root.position.set(0.42, 0, 0.25);
        y.root.rotation.y = 0.2; n.root.rotation.y = -0.2;
        spin?.(dt);
        return;
      }
      age += dt; dashCd = Math.max(0, dashCd - dt); dashT = Math.max(0, dashT - dt); fwCd = Math.max(0, fwCd - dt);
      let ax = g.axis().x;
      if (drag !== null) ax = clamp((drag - x) * 2.2, -1, 1);
      if (Math.abs(ax) > 0.05) dir = Math.sign(ax);
      vx = damp(vx, ax * 6.2, 14, dt);
      x = clamp(x + (dashT > 0 ? dir * 15 : vx) * dt, -XMAX, XMAX);
      const moving = Math.abs(vx) > 0.7 || dashT > 0;
      y.root.position.set(x - 0.42, 0, 0.25); n.root.position.set(x + 0.42, 0, 0.25);
      const face = moving ? dir * 1.25 : 0;
      y.root.rotation.y = damp(y.root.rotation.y, face + (moving ? 0 : 0.18), 12, dt);
      n.root.rotation.y = damp(n.root.rotation.y, face - (moving ? 0 : 0.18), 12, dt);
      y.pose = n.pose = moving ? 'walk' : 'idle';
      y.speed = n.speed = 1.25;
      // both watch the lowest incoming item
      let low: Item | null = null;
      for (const it of items) if (!low || it.m.position.y < low.m.position.y) low = it;
      y.lookAt = n.lookAt = low && !moving ? low.m.position : null;
      y.love = n.love = Math.min(1, 0.2 + streak / 10);
      g.love = g.time < doubleUntil ? 0.7 : 0;
      bubble.visible = shield; bubble.position.x = x;

      spawnT -= dt;
      if (spawnT <= 0) { spawnT = Math.max(0.42, 0.78 - age * 0.006); spawn(); }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i], p = it.m.position;
        p.y -= it.vy * dt;
        it.m.scale.setScalar(damp(it.m.scale.x, 1.05, 11, dt));
        if (g.time < magnetUntil && it.kind !== 'bug' && p.y < 4.2) { p.x = damp(p.x, x, 4, dt); }
        it.m.rotation.y = it.kind === 'ticket' || it.kind === 'hibiscus' || it.kind === 'bug' || it.kind === 'cheese' ? Math.sin(age * 2 + i) * 0.5 : it.m.rotation.y + it.spin * dt;
        it.m.rotation.z = it.kind === 'bug' ? Math.sin(age * 9 + i) * 0.18 : it.kind === 'hibiscus' ? it.m.rotation.z + dt : 0;
        it.shadow.position.x = p.x;
        (it.shadow.material as THREE.MeshBasicMaterial).opacity = clamp(1 - p.y / 5.4, 0.1, 0.8);
        it.shadow.scale.setScalar(1 + p.y * 0.12);
        if (Math.abs(p.x - x) < 0.85 && p.y < 2.0 && p.y > 0.5) { collect(it); remove(i); continue; }
        if (p.y < 0.15) {
          g.particles.emit('dust', p, 0x9aa4b8, 4);
          if (it.kind !== 'bug') { streak = 0; g.combo = 0; }
          remove(i);
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.s.position.y += dt * 9;
        r.s.position.x = damp(r.s.position.x, r.to.x, 3, dt);
        g.particles.emit('spark', r.s.position, 0xffd9a0, 1, 0.3);
        if (r.s.position.y >= r.to.y) { boom(r.s.position, r.color); scene.remove(r.s); r.s.material.dispose(); rockets.splice(i, 1); }
      }
      steamT -= dt;
      if (steamT <= 0) { steamT = 0.2; steamAt.forEach((s) => g.particles.emit('steam', s, 0xffffff)); }
      spin?.(dt);
      camPos.x = x * 0.16; camLook.x = x * 0.1;
      meter = Math.min(100, meter);
      if (meter >= 100) {
        for (let i = items.length - 1; i >= 0; i--) remove(i);
        if (finale) for (let i = -2; i <= 2; i++) boom(V(i * 1.8, 3.8 + Math.abs(i) * 0.2, -3), [0xff6f9c, 0xffd166, 0x8fc8ff][Math.abs(i) % 3]);
        g.clear();
      }
    },
    hud: () => ({
      progress: meter,
      status: g.time < magnetUntil ? '🧲 Magnet!' : g.time < doubleUntil ? '×2 points' : shield ? '☕ Bug shield ready' : finale ? 'Tap the sky for fireworks' : `${8 - (streak % 8)} in a row to magnet`,
      statusTone: g.time < magnetUntil || g.time < doubleUntil ? 'warn' : 'good',
      cooldowns: { primary: dashCd / 0.9 },
    }),
  };
}
