// Shared scene-building pieces: materials, props, skies, particles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sway } from './fx';
import { glowTex, rand, shapeTex, surface, textTex } from './textures';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const damp = (a: number, b: number, k: number, dt: number) => THREE.MathUtils.damp(a, b, k, dt);

export const std = (color: number, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const lit = (color: number, intensity = 2) =>
  new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity });

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  parent?.add(m);
  return m;
}
export const box = (w: number, h: number, d: number, r = 0.03) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

export function glow(color: number, size: number, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

export function sky(scene: THREE.Scene, top: number, horizon: number, stars = true) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(horizon) } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 p; void main(){ float h = clamp(normalize(p).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.7)), 1.0); }',
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), mat));
  if (!stars) return;
  const pos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2, y = 0.04 + rand() * 0.9, r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 60, y * 60, Math.sin(a) * r * 60], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false })));
  const moon = mesh(new THREE.SphereGeometry(1.6, 24, 18), lit(0xfff2d6, 1.5), -17, 17, -48, scene, false);
  (moon.material as THREE.MeshStandardMaterial).fog = false;
  const halo = glow(0xbfd0ff, 11, 0.45); halo.position.copy(moon.position); scene.add(halo);
}

export function lights(scene: THREE.Scene, o: { sky: number; ground: number; hemi: number; key: number; keyI: number; from: [number, number, number]; area?: number }) {
  scene.add(new THREE.HemisphereLight(o.sky, o.ground, o.hemi));
  const k = new THREE.DirectionalLight(o.key, o.keyI);
  k.position.set(...o.from);
  k.castShadow = true;
  k.shadow.mapSize.set(2048, 2048);
  const a = o.area ?? 12;
  Object.assign(k.shadow.camera, { left: -a, right: a, top: a, bottom: -a, near: 1, far: 45 });
  k.shadow.bias = -0.0004; k.shadow.normalBias = 0.025; k.shadow.radius = 4;
  scene.add(k);
  return k;
}

// Leaves are one instanced mesh per tree, so dozens of trees stay cheap.
export function tree(x: number, z: number, h = 3.4, tint = 0.3) {
  const g = new THREE.Group();
  const bark = std(0x3b2a20, 0.95);
  mesh(new THREE.CylinderGeometry(0.11, 0.22, h * 0.62, 9), bark, 0, h * 0.31, 0, g);
  for (let i = 0; i < 3; i++) {
    const b = mesh(new THREE.CylinderGeometry(0.035, 0.08, h * 0.34, 6), bark, 0, h * 0.62, 0, g);
    b.rotation.set(0.6, i * 2.1, 0.3); b.translateY(h * 0.12);
  }
  const n = 1100;
  const leaves = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8 }), n);
  const d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, u = rand() * 2 - 1, r = Math.cbrt(rand()), s = Math.sqrt(1 - u * u);
    d.position.set(Math.cos(a) * s * r * h * 0.36, h * 0.82 + u * r * h * 0.26, Math.sin(a) * s * r * h * 0.36);
    d.rotation.set(rand() * 6, rand() * 6, rand() * 6);
    d.scale.setScalar(0.7 + rand() * 0.7);
    d.updateMatrix(); leaves.setMatrixAt(i, d.matrix);
    leaves.setColorAt(i, col.setHSL(tint + rand() * 0.07, 0.42, 0.08 + rand() * 0.15));
  }
  leaves.castShadow = true;
  sway(leaves.material as THREE.Material);
  g.add(leaves);
  g.position.set(x, 0, z);
  return g;
}

export function bush(x: number, z: number, r = 1.1) {
  const g = new THREE.Group();
  const n = 850;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8, transparent: true });
  const leaves = new THREE.InstancedMesh(new THREE.CircleGeometry(0.095, 6), mat, n);
  const d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, q = 0.45 + rand() * 0.55, u = rand();
    const s = Math.sqrt(1 - u * u);
    d.position.set(Math.cos(a) * s * q * r, u * q * r * 0.85, Math.sin(a) * s * q * r);
    d.rotation.set(rand() * 6, rand() * 6, rand() * 6);
    d.updateMatrix(); leaves.setMatrixAt(i, d.matrix);
    leaves.setColorAt(i, col.setHSL(0.31 + rand() * 0.08, 0.5, 0.09 + rand() * 0.15));
  }
  sway(mat);
  g.add(leaves);
  g.position.set(x, 0, z);
  return { group: g, mat, x, z, r };
}

export function lampPost(x: number, z: number, light = true) {
  const g = new THREE.Group();
  const metal = std(0x1c1f27, 0.45, 0.8);
  mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.3, 10), metal, 0, 1.65, 0, g);
  mesh(new THREE.ConeGeometry(0.3, 0.22, 12), metal, 0, 3.55, 0, g);
  mesh(new THREE.SphereGeometry(0.15, 16, 12), lit(0xffd9a0, 3.5), 0, 3.35, 0, g, false);
  const h = glow(0xffc87a, 2.2, 0.55); h.position.y = 3.35; g.add(h);
  if (light) { const p = new THREE.PointLight(0xffc27a, 14, 8, 1.8); p.position.y = 3.2; g.add(p); }
  g.position.set(x, 0, z);
  return g;
}

export function building(x: number, z: number, w: number, h: number, label: string) {
  const g = new THREE.Group();
  mesh(box(w, h, 1.6), surface('brick', '#7d4a42', w / 2.5, h / 2.5), 0, h / 2, 0, g);
  mesh(box(w + 0.25, 0.22, 1.85), std(0xb9ab98, 0.8), 0, h + 0.08, 0, g);
  const frame = std(0x2a2430, 0.6), on = lit(0xffcf86, 1.3), dim = lit(0x8fb4ff, 0.55), off = std(0x141a2a, 0.15, 0.6);
  const cols = Math.floor((w - 0.5) / 0.85);
  for (let r = 0; r < Math.floor((h - 1.4) / 1.05); r++) for (let c = 0; c < cols; c++) {
    const wx = (c - (cols - 1) / 2) * 0.85, wy = 1.3 + r * 1.05, q = rand();
    mesh(box(0.58, 0.72, 0.06), frame, wx, wy, 0.8, g, false);
    mesh(new THREE.PlaneGeometry(0.48, 0.62), q < 0.4 ? on : q < 0.5 ? dim : off, wx, wy, 0.84, g, false);
    mesh(box(0.03, 0.62, 0.02), frame, wx, wy, 0.85, g, false);
  }
  const sign = mesh(new THREE.PlaneGeometry(Math.min(w - 0.3, 2.8), 0.6), new THREE.MeshBasicMaterial({ map: textTex([label], { bg: '#171028', fg: '#ffe5b4', border: '#ff85a2', size: 66 }) }), 0, 0.62, 0.86, g, false);
  sign.name = 'sign';
  g.position.set(x, 0, z);
  return g;
}

export function stringLights(a: THREE.Vector3, b: THREE.Vector3, n: number, sag: number, colors = [0xffd98a, 0xff9ec0]) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag * 2;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.012, 4), std(0x15121a)));
  const mats = colors.map((c) => lit(c, 4));
  const geo = new THREE.SphereGeometry(0.055, 8, 8);
  for (let i = 1; i < n; i++) {
    const p = curve.getPoint(i / n);
    mesh(geo, mats[i % mats.length], p.x, p.y - 0.07, p.z, g, false);
    const h = glow(colors[i % colors.length], 0.45, 0.45); h.position.set(p.x, p.y - 0.07, p.z); g.add(h);
  }
  return g;
}

type Kind = 'spark' | 'heart' | 'petal' | 'steam' | 'dust';
interface P { s: THREE.Sprite; v: THREE.Vector3; life: number; max: number; g: number; size: number; grow: number; }

export class Particles {
  root = new THREE.Group();
  private live: P[] = [];
  private pool: THREE.Sprite[] = [];
  private tex = { heart: shapeTex('heart'), petal: shapeTex('petal') };

  emit(kind: Kind, at: THREE.Vector3, color: number, n = 1, speed = 1.5) {
    for (let i = 0; i < n && this.live.length < 600; i++) {
      const soft = kind === 'steam' || kind === 'dust';
      const map = kind === 'heart' ? this.tex.heart : kind === 'petal' ? this.tex.petal : glowTex();
      const s = this.pool.pop() ?? new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
      s.material.map = map; s.material.color.setHex(color); s.material.rotation = 0; s.material.opacity = 1;
      s.material.blending = kind === 'spark' ? THREE.AdditiveBlending : THREE.NormalBlending;
      s.position.copy(at);
      const v = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.35 + Math.random() * 0.65));
      let life = 0.7 + Math.random() * 0.6, g = 3, size = 0.16, grow = 0;
      if (kind === 'heart') { v.y = Math.abs(v.y) + 0.8; g = -0.3; size = 0.26; life = 1.4; }
      if (kind === 'petal') { v.set((Math.random() - 0.3) * 0.5, -0.45 - Math.random() * 0.3, (Math.random() - 0.5) * 0.4); g = 0; size = 0.13; life = 9; }
      if (soft) { v.set((Math.random() - 0.5) * 0.15, kind === 'steam' ? 0.45 : 0.25, 0); g = 0; size = 0.18; grow = 0.35; life = 1.8; }
      s.scale.setScalar(size);
      this.root.add(s);
      this.live.push({ s, v, life, max: life, g, size, grow });
    }
  }

  update(dt: number) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      p.life -= dt;
      if (p.life <= 0) { this.root.remove(p.s); this.pool.push(p.s); this.live.splice(i, 1); continue; }
      p.v.y -= p.g * dt;
      p.s.position.addScaledVector(p.v, dt);
      const k = p.life / p.max;
      p.s.material.opacity = Math.min(1, k * 2.5) * (p.grow ? 0.22 * k : 1);
      p.s.scale.setScalar(p.size + (1 - k) * p.grow);
      p.s.material.rotation += p.g ? 0 : dt * Math.sin(p.life * 3);
    }
  }
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!(o as THREE.Sprite).isSprite) m.geometry?.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    mats.forEach((mt) => {
      const s = mt as THREE.MeshStandardMaterial;
      if (s.map && s.map !== glowTex()) s.map.dispose();
      s.normalMap?.dispose();
      mt.dispose();
    });
  });
}
export { mergeGeometries };
