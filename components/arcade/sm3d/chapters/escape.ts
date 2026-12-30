import * as THREE from 'three';
import type { Chapter, Game } from '../engine';
import { Human } from '../characters';
import { building, bush, clamp, damp, glow, lampPost, lights, lit, mesh, sky, std, tree, V, box, stringLights } from '../kit';
import { surface, textTex } from '../textures';

const START = -11, GOAL = 13.2, RANGE = 3.7, HALF = 0.5;

export function makeEscape(g: Game): Chapter {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x141a33, 0.024);
  sky(scene, 0x060a1e, 0x34315e);
  const key = lights(scene, { sky: 0x8294d8, ground: 0x2c2036, hemi: 1.0, key: 0xa9c0ff, keyI: 1.25, from: [-4, 10, 7], area: 16 });

  const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const p = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, scene, false);
    p.rotation.x = -Math.PI / 2;
    return p;
  };
  flat(70, 40, surface('grass', '#1d3324', 26, 15), 0, -0.01, 0);
  const path = flat(30, 6.6, surface('paving', '#6a6272', 14, 3), 1, 0.006, 0);
  for (const z of [-3.4, 3.4]) mesh(box(30, 0.14, 0.18), std(0xa59d90, 0.85), 1, 0.07, z, scene);

  [['OPEN AUDI', -10, 4.6, 3.8], ['AB-1', -4.6, 4.8, 5.4], ['DR. MORPHIN', 0.8, 4.6, 3.9], ['GB-1', 6.2, 4.6, 4.9], ['GB-2 ❤️', 12, 5, 5.6]].forEach(([l, x, w, h]) =>
    scene.add(building(x as number, -6.2, w as number, h as number, l as string)));
  for (const x of [-13.5, -7.3, -1.9, 3.5, 9, 15.5]) scene.add(tree(x, -4.8, 3.2 + (x % 2) * 0.3));
  for (const [x, z] of [[-9, -3.7], [-2.5, 3.7], [4, -3.7], [10.5, 3.7]]) scene.add(lampPost(x, z));
  for (const x of [-13, -6, 2, 8, 15]) scene.add(tree(x, 5.6 + Math.abs(x % 3), 2.2, 0.34));
  scene.add(stringLights(V(11, 3.2, -3.2), V(14.6, 3.2, 3.2), 18, 0.5));

  // gate
  const iron = std(0x23252e, 0.35, 0.85);
  for (const z of [-2.4, 2.4]) {
    mesh(box(0.55, 2.9, 0.55), surface('brick', '#8a5148', 1, 3), GOAL + 0.6, 1.45, z, scene);
    mesh(new THREE.SphereGeometry(0.17, 18, 14), lit(0xffd59a, 3), GOAL + 0.6, 3.07, z, scene, false);
  }
  for (let z = -2; z <= 2; z += 0.33) mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 8), iron, GOAL + 0.6, 1.1, z, scene).visible = Math.abs(z) > 1;
  mesh(box(0.1, 0.55, 4.6), iron, GOAL + 0.6, 2.75, 0, scene);
  const gateSign = mesh(new THREE.PlaneGeometry(2.4, 0.48), new THREE.MeshBasicMaterial({ map: textTex(['GB-2 GATE'], { bg: '#23162b', fg: '#ff9bbb', size: 80 }) }), GOAL + 0.54, 2.75, 0, scene, false);
  gateSign.rotation.y = -Math.PI / 2;
  const portal = glow(0xff7096, 4, 0.5); portal.position.set(GOAL + 0.3, 1.1, 0); scene.add(portal);

  const bushes = [[-7.4, -2.3], [-3.6, 2.2], [0.6, -2.3], [4.4, 2.3], [8.4, -2.2]].map(([x, z]) => {
    const b = bush(x, z, 1.15); scene.add(b.group); return b;
  });

  // guards with torches; the drawn wedge is exactly the detection area
  const guards = [-5.4, -1.4, 2.6, 6.6, 10.2].map((x, i) => {
    const h = new Human('guard');
    const z = i % 2 ? 1.6 : -1.6;
    h.root.position.set(x, 0, z);
    scene.add(h.root);
    const torch = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 10), iron, 0, -0.34, 0.04, h.arms[1].low);
    torch.rotation.x = Math.PI / 2;
    const beam = new THREE.SpotLight(0xfff0b0, 30, 7, HALF + 0.08, 0.6, 1.3);
    scene.add(beam, beam.target);
    const wm = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const wedge = mesh(new THREE.CircleGeometry(RANGE, 30, -Math.PI / 2 - HALF, HALF * 2), wm, 0, 0.03, 0, scene, false);
    wedge.rotation.x = -Math.PI / 2;
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['!'], { w: 96, h: 96, bg: '#ff3b5c', fg: '#fff', size: 72 }), depthTest: false }));
    mark.scale.setScalar(0.34); mark.visible = false; scene.add(mark);
    return { h, beam, wedge, wm, mark, x, z, homeX: x, dir: i % 2 ? -1 : 1, speed: 1.0 + i * 0.11, face: 0, lure: null as THREE.Vector3 | null, lureT: 0, see: 0 };
  });

  const chais = [[-8.8, 1.8], [-3.4, -1.9], [1.2, 2.2], [5.2, -2.0], [9, 1.7]].map(([x, z]) => {
    const c = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.24, 18), std(0xb5653c, 0.6), 0, 0, 0, c);
    mesh(new THREE.CircleGeometry(0.115, 18), std(0x8a5a32, 0.2), 0, 0.122, 0, c, false).rotation.x = -Math.PI / 2;
    const gl = glow(0xffc27a, 1, 0.55); c.add(gl);
    c.position.set(x, 0.55, z); scene.add(c);
    return c;
  });

  const pebble = mesh(new THREE.DodecahedronGeometry(0.09), std(0xb9b3a8, 0.9), 0, -5, 0, scene);
  let touch: { x: number; y: number; moved: boolean } | null = null;
  let toss: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;

  let px = START, pz = 0, faceA = Math.PI / 2, stamina = 1, dashT = 0, alert = 0, pebbles = 3, pebbleCd = 0, clock = 0, stepT = 0, hidden = false;
  const trail: THREE.Vector3[] = [];
  const camPos = V(START + 2, 6.2, 8.6), camLook = V(START + 2, 0.7, -0.6);
  g.yajat.root.position.set(px, 0, pz); g.nush.root.position.set(px - 0.75, 0, pz + 0.2);
  g.yajat.root.rotation.y = g.nush.root.rotation.y = faceA;

  const throwAt = (to: THREE.Vector3) => {
    if (pebbles <= 0 || pebbleCd > 0) return;
    const from = V(px, 1.3, pz);
    const d = to.clone().sub(from).setY(0);
    if (d.length() > 5.5) d.setLength(5.5);
    const end = from.clone().add(d);
    end.x = clamp(end.x, START - 1, GOAL); end.y = 0.08; end.z = clamp(end.z, -3, 3);
    toss = { from, to: end, t: 0 };
    pebbles--; pebbleCd = 0.8;
    g.audio.dash();
  };

  return {
    scene, camPos, camLook,
    action(name) {
      if (name === 'primary' && dashT <= 0 && stamina >= 0.34) {
        stamina -= 0.34; dashT = 0.26; g.audio.dash(); g.burst(V(px, 0.9, pz), 0x9fd8ff, 1.3);
        g.particles.emit('dust', V(px, 0.15, pz), 0xbfb4c8, 10);
      }
      if (name === 'distract' || name === 'secondary') throwAt(V(px + Math.sin(faceA) * 4.5, 0, pz + Math.cos(faceA) * 4.5));
    },
    pointer(type, ray, ndc) {
      if (type === 'down') touch = { x: ndc.x, y: ndc.y, moved: false };
      else if (type === 'move' && touch) {
        const dx = (ndc.x - touch.x) * 6, dy = (touch.y - ndc.y) * 4, l = Math.hypot(dx, dy);
        if (l > 0.25) touch.moved = true;
        if (touch.moved) g.stick = { x: dx / Math.max(1, l), y: dy / Math.max(1, l) };
      } else if (type === 'up' && touch) {
        if (touch.moved) g.stick = { x: 0, y: 0 };
        else { const hit = ray.intersectObject(path)[0]; if (hit) throwAt(hit.point); }
        touch = null;
      }
    },
    release() { touch = null; },
    update(dt) {
      clock += dt; pebbleCd = Math.max(0, pebbleCd - dt); dashT = Math.max(0, dashT - dt);
      stamina = Math.min(1, stamina + dt * 0.16);
      const a = g.axis();
      const moving = Math.hypot(a.x, a.y) > 0.08;
      const near = bushes.find((b) => Math.hypot(px - b.x, pz - b.z) < b.r);
      hidden = !!near;
      bushes.forEach((b) => (b.mat.opacity = damp(b.mat.opacity, b === near ? 0.38 : 1, 8, dt)));
      const sp = dashT > 0 ? 8.2 : hidden ? 2.1 : 3.3;
      let mx = a.x, mz = a.y;
      if (dashT > 0 && !moving) { mx = Math.sin(faceA); mz = Math.cos(faceA); }
      px = clamp(px + mx * sp * dt, START - 1, GOAL); pz = clamp(pz + mz * sp * dt, -3.05, 3.05);
      if (moving) {
        const want = Math.atan2(a.x, a.y);
        faceA += Math.atan2(Math.sin(want - faceA), Math.cos(want - faceA)) * Math.min(1, dt * 12);
        stepT -= dt * sp;
        if (stepT <= 0) { stepT = 1.15; g.audio.step_(); }
      }
      const y = g.yajat, n = g.nush;
      y.root.position.set(px, 0, pz); y.root.rotation.y = faceA;
      y.pose = moving || dashT > 0 ? (hidden ? 'crouch' : 'walk') : hidden ? 'crouch' : 'idle';
      y.speed = dashT > 0 ? 1.7 : 1;
      // Nush follows along the same trail
      const last = trail[trail.length - 1];
      if (!last || last.distanceTo(y.root.position) > 0.08) trail.push(y.root.position.clone());
      while (trail.length > 9) trail.shift();
      const t = trail.length > 8 ? trail[0] : V(px - 0.75, 0, pz + 0.2);
      const before = n.root.position.clone();
      n.root.position.lerp(t, 1 - Math.exp(-9 * dt));
      const moved = n.root.position.clone().sub(before);
      if (moved.length() > dt * 0.4) { n.root.rotation.y = Math.atan2(moved.x, moved.z); n.pose = hidden ? 'crouch' : 'walk'; }
      else n.pose = hidden ? 'crouch' : 'idle';
      n.speed = y.speed;
      y.lookAt = !moving && hidden ? n.root.localToWorld(V(0, 1.2, 0)) : null;

      if (toss) {
        toss.t += dt * 1.9;
        const k = Math.min(1, toss.t);
        pebble.position.lerpVectors(toss.from, toss.to, k);
        pebble.position.y += Math.sin(k * Math.PI) * 1.4;
        if (toss.t >= 1) {
          const at = toss.to;
          g.audio.thud(); g.particles.emit('dust', at, 0xcfc6b5, 8); g.float('tak!', at.clone().setY(0.6));
          let best: (typeof guards)[number] | null = null, bd = 5.5;
          for (const q of guards) { const d = Math.hypot(q.x - at.x, q.z - at.z); if (d < bd) { bd = d; best = q; } }
          if (best) { best.lure = at.clone(); best.lureT = 3.6; g.float('huh?', V(best.x, 2.3, best.z), '#ffd166', 18); g.addScore(30); }
          toss = null;
        }
      }

      let seen = false;
      for (const q of guards) {
        let want: number, walking = true;
        if (q.lure) {
          q.lureT -= dt;
          const dx = q.lure.x - q.x, dz = q.lure.z - q.z, d = Math.hypot(dx, dz);
          want = Math.atan2(dx, dz);
          if (d > 0.5) { q.x += (dx / d) * 1.7 * dt; q.z += (dz / d) * 1.7 * dt; }
          else { walking = false; want += Math.sin(q.lureT * 3) * 0.8; }
          if (q.lureT <= 0) q.lure = null;
        } else {
          q.x += clamp(q.homeX - q.x, -dt, dt);
          q.z += q.speed * q.dir * dt;
          if (Math.abs(q.z) > 2.5) { q.z = Math.sign(q.z) * 2.5; q.dir *= -1; }
          want = (q.dir > 0 ? 0 : Math.PI) + Math.sin(clock * 1.1 + q.homeX) * 0.85;
        }
        q.face += Math.atan2(Math.sin(want - q.face), Math.cos(want - q.face)) * Math.min(1, dt * 5);
        q.h.root.position.set(q.x, 0, q.z); q.h.root.rotation.y = q.face;
        q.h.pose = walking ? 'walk' : 'idle'; q.h.speed = 0.6;
        q.h.update(dt, g.time);
        q.h.arms[1].up.rotation.x = -0.9; q.h.arms[1].low.rotation.x = -0.45;
        const dx = px - q.x, dz = pz - q.z, d = Math.hypot(dx, dz);
        const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - q.face), Math.cos(Math.atan2(dx, dz) - q.face));
        const sees = !hidden && ((d < RANGE && Math.abs(off) < HALF) || d < 0.75);
        q.see = damp(q.see, sees ? 1 : 0, 10, dt);
        if (sees) { seen = true; if (!q.mark.visible) g.audio.alert(); alert += dt * (0.75 + (1 - d / RANGE) * 1.3); }
        q.mark.visible = sees; q.mark.position.set(q.x, 2.3, q.z);
        q.wm.color.setHex(sees ? 0xff3b5c : q.lure ? 0x66ccff : 0xffe27a);
        q.wm.opacity = 0.14 + q.see * 0.2;
        q.wedge.position.set(q.x, 0.03, q.z); q.wedge.rotation.z = q.face;
        q.beam.position.set(q.x + Math.sin(q.face) * 0.35, 1.25, q.z + Math.cos(q.face) * 0.35);
        q.beam.target.position.set(q.x + Math.sin(q.face) * 3, 0, q.z + Math.cos(q.face) * 3);
        q.beam.color.setHex(sees ? 0xff6070 : 0xfff0b0);
      }
      if (!seen) alert = Math.max(0, alert - dt * 0.55);
      if (alert >= 1) {
        alert = 0;
        if (g.damage('🚨 Caught! Back a few steps', V(px, 2.2, pz))) {
          px = Math.max(START, px - 3.2); pz = 0; trail.length = 0;
          n.root.position.set(px - 0.6, 0, 0.2);
        }
      }

      chais.forEach((c, i) => {
        if (!c.visible) return;
        c.position.y = 0.55 + Math.sin(g.time * 3 + i) * 0.08; c.rotation.y += dt * 1.5;
        if (Math.hypot(px - c.position.x, pz - c.position.z) < 0.6) {
          c.visible = false; stamina = 1; pebbles++;
          g.addScore(120, V(px, 2, pz), '☕ Chai'); g.audio.collect(g.addCombo());
          g.particles.emit('spark', c.position, 0xffc27a, 18, 2.5);
        }
      });

      g.love = hidden ? 0.45 : 0;
      y.love = n.love = hidden ? 0.8 : 0.2;
      y.expression = n.expression = alert > 0.15 ? 'panicked' : hidden ? 'shy' : 'auto';
      portal.material.opacity = 0.4 + Math.sin(g.time * 3) * 0.12;
      camPos.set(px + 0.9, 4.15, 5.8); camLook.set(px + 0.9, 0.95, 0);
      key.position.set(px - 4, 10, 7); key.target.position.set(px, 0, 0); key.target.updateMatrixWorld();
      if (px >= GOAL - 0.15) {
        const bonus = Math.max(0, Math.round((60 - clock) * 10));
        if (bonus) g.addScore(bonus, V(px, 2.3, pz), '⏱ Time bonus');
        g.clear();
      }
    },
    hud: () => ({
      progress: clamp(((px - START) / (GOAL - START)) * 100, 0, 100),
      time: Math.floor(clock),
      gauge: alert, gaugeLabel: 'Alert',
      status: alert > 0.05 ? 'Spotted! Break the line of sight' : hidden ? 'Hidden together 🤫' : `Stamina ${Math.round(stamina * 100)}% · Pebbles ${pebbles}`,
      statusTone: alert > 0.05 ? 'bad' : hidden ? 'good' : 'warn',
      cooldowns: { primary: stamina >= 0.34 ? 0 : 1 - stamina / 0.34, distract: pebbles ? pebbleCd / 0.8 : 1 },
    }),
  };
}
