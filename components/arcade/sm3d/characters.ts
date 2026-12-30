// Jointed, proportioned character rigs with sculpted faces and strand hair.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kurtaTexture, rand, surface } from './textures';
import { ResolvedFit } from './types';
import { damp, mesh, std, V } from './kit';
import { blob, rimLight } from './fx';

export type Pose = 'idle' | 'walk' | 'sit' | 'wave' | 'cheer' | 'lean' | 'read' | 'crouch';
export type Expression = 'auto' | 'happy' | 'shy' | 'panicked';
export type Who = 'yajat' | 'nush' | 'guard' | 'librarian';

function taper(profile: [number, number][], seg = 24) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}
// A limb segment hanging down from its joint, rounded at both ends.
function limb(r1: number, r2: number, len: number) {
  return taper([[0.001, -len - r2 * 0.6], [r2 * 0.8, -len - r2 * 0.3], [r2, -len + 0.03], [(r1 + r2) * 0.52, -len * 0.5], [r1, -0.03], [r1 * 0.75, r1 * 0.5], [0.001, r1 * 0.75]], 18);
}

function headGeometry() {
  const g = new THREE.SphereGeometry(0.2, 40, 32);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ny = v.y / 0.2;
    if (ny < 0) {
      const k = -ny;
      v.x *= 1 - 0.3 * k * k;
      v.z *= v.z > 0 ? 1 - 0.08 * k * k : 1 - 0.3 * k;
    }
    v.y *= 1.14;
    v.x *= 0.93;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function strands(count: number, make: (i: number) => THREE.Vector3[], radius: number) {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(make(i)), 10, radius * (0.7 + rand() * 0.6), 4, false));
  const out = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  return out;
}

export class Human {
  root = new THREE.Group();
  hips = new THREE.Group();
  chest = new THREE.Group();
  neck = new THREE.Group();
  head = new THREE.Group();
  arms: { up: THREE.Group; low: THREE.Group }[] = [];
  legs: { up: THREE.Group; low: THREE.Group }[] = [];
  private eyes: THREE.Group[] = [];
  private lids: THREE.Mesh[] = [];
  private brows: THREE.Mesh[] = [];
  private mouth!: THREE.Mesh;
  private blush: THREE.MeshBasicMaterial;
  expression: Expression = 'auto';
  private top: THREE.MeshStandardMaterial;
  private sleeve: THREE.MeshStandardMaterial;
  private pants: THREE.MeshStandardMaterial;
  private puff: THREE.MeshStandardMaterial;
  private kurta = kurtaTexture();
  private plain: THREE.Texture | null;
  private parts: Record<'puffer' | 'hoodie' | 'kurta' | 'squid' | 'dupatta' | 'longHair', THREE.Group>;
  pose: Pose = 'idle';
  phase = rand() * 10;
  speed = 1;
  lookAt: THREE.Vector3 | null = null;
  love = 0;
  private lastX = 0;
  private lastZ = 0;
  private vel = 0;
  private swing = 0;
  private swingV = 0;
  private hairSway = 0;
  private hairSwayV = 0;
  private dupSway = 0;
  private dupSwayV = 0;
  private hopY = 0;
  private breathPhase = rand() * Math.PI * 2;
  private blinkTimer = 1.6 + rand() * 2.8;
  private blinkAmt = 0;
  private baseScale = 1;
  private _lookLocal = V();
  private shadow = blob();

  constructor(public who: Who) {
    const male = who === 'yajat' || who === 'guard';
    const skinColor = who === 'yajat' ? 0xc98e6c : who === 'nush' ? 0xdca383 : who === 'guard' ? 0xb57d5b : 0xc9997c;
    const skin = new THREE.MeshPhysicalMaterial({ color: skinColor, roughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color(0xff9c80), sheenRoughness: 0.6 });
    const hair = new THREE.MeshPhysicalMaterial({ color: who === 'librarian' ? 0x77727a : 0x140d0c, roughness: 0.68, specularIntensity: 0.35 });
    this.top = surface('fabric', '#ffffff', 3, 3);
    this.sleeve = surface('fabric', '#ffffff', 2, 2);
    this.pants = surface('fabric', '#ffffff', 2, 3);
    this.puff = surface('quilt', '#ffffff', 2, 1);
    this.plain = this.top.map;
    this.blush = new THREE.MeshBasicMaterial({ color: 0xd9556a, transparent: true, opacity: 0.12, depthWrite: false });

    this.root.add(this.hips);
    this.hips.position.y = 0.98;
    mesh(taper([[0.001, -0.13], [male ? 0.17 : 0.19, -0.07], [male ? 0.19 : 0.2, 0.03], [male ? 0.175 : 0.15, 0.14]]), this.pants, 0, 0, 0, this.hips).scale.z = 0.72;

    for (const side of [-1, 1]) {
      const up = new THREE.Group(), low = new THREE.Group();
      up.position.set(side * 0.1, -0.02, 0);
      low.position.y = -0.45;
      mesh(limb(0.11, 0.075, 0.45), this.pants, 0, 0, 0, up);
      mesh(limb(0.077, 0.055, 0.42), this.pants, 0, 0, 0, low);
      const shoe = std(who === 'nush' ? 0xf1ede6 : 0x191820, 0.4);
      mesh(new RoundedBoxGeometry(0.13, 0.085, 0.27, 3, 0.04), shoe, 0, -0.45, 0.055, low);
      mesh(new RoundedBoxGeometry(0.14, 0.035, 0.29, 2, 0.015), std(0xded8ce, 0.8), 0, -0.492, 0.055, low);
      up.add(low); this.hips.add(up);
      this.legs.push({ up, low });
    }

    this.hips.add(this.chest);
    this.chest.position.y = 0.11;
    const sw = male ? 0.25 : 0.21;
    mesh(taper([[male ? 0.17 : 0.145, 0], [male ? 0.185 : 0.16, 0.14], [male ? 0.235 : 0.205, 0.33], [sw, 0.45], [sw * 0.75, 0.52], [0.075, 0.555], [0.001, 0.56]], 30), this.top, 0, 0, 0, this.chest).scale.z = 0.68;

    for (const side of [-1, 1]) {
      const up = new THREE.Group(), low = new THREE.Group();
      up.position.set(side * (sw + 0.025), 0.44, 0);
      low.position.y = -0.3;
      mesh(limb(0.082, 0.062, 0.3), this.sleeve, 0, 0, 0, up);
      mesh(limb(0.063, 0.043, 0.27), this.sleeve, 0, 0, 0, low);
      mesh(new THREE.SphereGeometry(0.083, 20, 16), this.sleeve, -side * 0.02, -0.01, 0, up).scale.z = 0.85;
      mesh(new THREE.CylinderGeometry(0.047, 0.045, 0.05, 14), std(0x2e2b31, 0.9), 0, -0.27, 0, low);
      const hand = new THREE.Group(); hand.position.y = -0.335; low.add(hand);
      mesh(new RoundedBoxGeometry(0.066, 0.085, 0.036, 2, 0.017), skin, 0, 0, 0, hand);
      for (let f = 0; f < 4; f++) mesh(new THREE.CapsuleGeometry(0.0085, 0.038, 3, 6), skin, -0.024 + f * 0.016, -0.065, 0.004, hand).rotation.x = -0.2;
      mesh(new THREE.CapsuleGeometry(0.011, 0.03, 3, 6), skin, -side * 0.042, -0.012, 0.012, hand).rotation.z = -side * 0.6;
      up.add(low); this.chest.add(up);
      this.arms.push({ up, low });
    }

    this.chest.add(this.neck);
    this.neck.position.y = 0.53;
    mesh(new THREE.CylinderGeometry(male ? 0.066 : 0.055, male ? 0.078 : 0.064, 0.14, 18), skin, 0, 0.05, 0, this.neck);
    this.neck.add(this.head);
    this.head.position.y = 0.25;
    this.head.scale.setScalar(0.92);
    mesh(headGeometry(), skin, 0, 0, 0, this.head);

    for (const side of [-1, 1]) {
      const ear = mesh(new THREE.SphereGeometry(0.038, 14, 12), skin, side * 0.182, -0.005, -0.01, this.head);
      ear.scale.set(0.45, 1, 0.75);
      const eye = new THREE.Group(); eye.position.set(side * 0.068, 0.014, 0.168);
      mesh(new THREE.SphereGeometry(0.036, 18, 14), std(0xf7f2ef, 0.16), 0, 0, 0, eye, false).scale.set(1.12, 0.86, 0.7);
      mesh(new THREE.CircleGeometry(0.0195, 20), std(0x3a2015, 0.08), 0, 0, 0.0265, eye, false);
      mesh(new THREE.CircleGeometry(0.009, 14), std(0x050303, 0.05), 0, 0, 0.0272, eye, false);
      mesh(new THREE.CircleGeometry(0.0046, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.007, 0.007, 0.0278, eye, false);
      mesh(new THREE.CircleGeometry(0.0024, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), -0.006, -0.005, 0.0278, eye, false);
      this.head.add(eye); this.eyes.push(eye);
      // upper lid with lash line
      const lid = mesh(new THREE.TorusGeometry(0.039, male ? 0.0045 : 0.0062, 6, 18, Math.PI * 0.8), std(0x1d100e, 0.6), side * 0.068, 0.015, 0.194, this.head, false);
      lid.rotation.z = Math.PI * 0.1; lid.scale.y = 0.72; this.lids.push(lid);
      const brow = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.038, -0.004, -0.004), V(0, 0.008, 0.004), V(0.038, 0, -0.006)]), 10, male ? 0.0082 : 0.0056, 6), hair, side * 0.07, 0.072, 0.186, this.head, false);
      brow.rotation.y = side * 0.3; brow.scale.x = side; this.brows.push(brow);
      const cheek = mesh(new THREE.CircleGeometry(0.044, 20), this.blush, side * 0.102, -0.052, 0.165, this.head, false);
      cheek.rotation.y = side * 0.55; cheek.scale.y = 0.62;
    }
    const nose = mesh(new THREE.ConeGeometry(0.024, 0.078, 12), skin, 0, -0.026, 0.19, this.head, false);
    nose.rotation.x = -0.32;
    mesh(new THREE.SphereGeometry(0.0195, 14, 10), skin, 0, -0.058, 0.194, this.head, false).scale.set(1.25, 0.85, 0.9);
    this.mouth = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.056, 0.012, -0.012), V(-0.022, -0.008, 0.002), V(0, -0.006, 0.004), V(0.022, -0.008, 0.002), V(0.056, 0.012, -0.012)]), 20, 0.0115, 8),
      std(who === 'nush' ? 0xc44b5e : 0x9b544c, 0.32), 0, -0.108, 0.179, this.head, false);

    // hair cap, tilted back to clear the forehead
    const cap = mesh(new THREE.SphereGeometry(0.207, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.022, -0.012, this.head);
    cap.scale.set(0.97, 1.15, 1.04); cap.rotation.x = -0.34;
    const longHair = new THREE.Group();
    if (male) {
      mesh(strands(240, (i) => {
        const a = (i / 240) * Math.PI * 2 + rand(), r = Math.sqrt(rand()) * 0.175;
        const x = Math.cos(a) * r, z = Math.sin(a) * r * 1.05 - 0.02;
        const y = Math.sqrt(Math.max(0, 1 - (x * x) / 0.037 - (z * z) / 0.046)) * 0.23 + 0.028;
        const sx = x >= 0 ? 1 : -1;
        return [V(x * 0.8, y, z), V(x + sx * 0.02, y + 0.035, z + 0.04), V(x + sx * 0.045, y - 0.01 - Math.max(0, z) * 0.3, z + 0.065)];
      }, 0.0085), hair, 0, 0, 0, this.head);
    } else {
      mesh(strands(who === 'nush' ? 230 : 60, (i) => {
        const side = i % 2 ? 1 : -1, t = rand();
        const a = 0.75 + t * 2.39;
        const bx = side * Math.sin(a) * 0.19, bz = Math.cos(a) * 0.18 - 0.015;
        const len = who === 'nush' ? 0.42 + rand() * 0.14 : 0.1;
        const w = Math.sin(rand() * 6) * 0.018;
        return [V(side * 0.012, 0.25, bz * 0.6), V(bx * 0.98, 0.14, bz), V(bx * 1.08 + w, -0.06, bz * 1.02 - 0.01), V(bx * 1.12 - w, -len * 0.7, bz * 0.85 - 0.03), V(bx * 0.95 + w, -len, bz * 0.7 - 0.02)];
      }, 0.0105), hair, 0, 0, 0, longHair);
      this.head.add(longHair);
      // parted fringe sweeping from the crown to the temples
      mesh(strands(90, (i) => {
        const side = i % 2 ? 1 : -1, t = rand();
        return [V(side * 0.008, 0.252, 0.03 + t * 0.07), V(side * (0.085 + t * 0.03), 0.19 - t * 0.012, 0.145 + t * 0.012), V(side * (0.165 + t * 0.012), 0.085 - t * 0.03, 0.115), V(side * 0.19, -0.04 - t * 0.04, 0.05)];
      }, 0.0085), hair, 0, 0, 0, longHair);
      if (who === 'librarian') mesh(new THREE.SphereGeometry(0.09, 18, 14), hair, 0, 0.1, -0.2, this.head);
      for (const s of [-1, 1]) {
        const er = mesh(new THREE.TorusGeometry(0.018, 0.0045, 8, 18), std(0xffd27a, 0.2, 1), s * 0.19, -0.062, -0.005, this.head, false);
        er.rotation.y = Math.PI / 2;
      }
    }
    if (who === 'yajat' || who === 'librarian') {
      const frame = std(0x14121a, 0.25, 0.8);
      const lens = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.09, roughness: 0.02, clearcoat: 1, depthWrite: false });
      for (const s of [-1, 1]) {
        const f = mesh(new THREE.TorusGeometry(0.047, 0.0048, 8, 4), frame, s * 0.069, 0.01, 0.207, this.head, false);
        f.rotation.z = Math.PI / 4; f.scale.set(1.05, 0.82, 1);
        mesh(new THREE.PlaneGeometry(0.066, 0.052), lens, s * 0.069, 0.01, 0.206, this.head, false);
        mesh(new THREE.BoxGeometry(0.006, 0.006, 0.2), frame, s * 0.183, 0.018, 0.11, this.head, false).rotation.y = -s * 0.36;
      }
      mesh(new THREE.BoxGeometry(0.04, 0.0065, 0.006), frame, 0, 0.018, 0.21, this.head, false);
    }
    if (who === 'yajat') {
      // short stubble as many tiny instanced dots along the jaw
      const n = 420, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0028, 4, 4), std(0x21140f, 0.9), n);
      const d = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const a = (rand() - 0.5) * 2.2, moustache = i < 70;
        const y = moustache ? -0.084 - rand() * 0.012 : -0.128 - rand() * 0.08;
        const aa = moustache ? (rand() - 0.5) * 0.55 : a;
        const k = -y / 0.228, rr = Math.sqrt(Math.max(0, 1 - k * k)) * 0.2;
        d.position.set(Math.sin(aa) * rr * 0.93 * (1 - 0.3 * k * k), y, Math.cos(aa) * rr * (1 - 0.08 * k * k) + 0.001);
        d.updateMatrix(); dots.setMatrixAt(i, d.matrix);
      }
      this.head.add(dots);
    }

    const puffer = new THREE.Group(), hoodie = new THREE.Group(), kurta = new THREE.Group(), squid = new THREE.Group(), dupatta = new THREE.Group();
    // puffer: open jacket shell over the top
    const shell = mesh(new THREE.LatheGeometry([[male ? 0.205 : 0.18, -0.03], [male ? 0.22 : 0.19, 0.14], [male ? 0.265 : 0.235, 0.33], [sw + 0.035, 0.45], [sw * 0.8, 0.54], [0.1, 0.575]].map(([r, y]) => new THREE.Vector2(r, y)), 36, 0.3, Math.PI * 2 - 0.6), this.puff, 0, 0, 0, puffer);
    shell.scale.z = 0.76;
    const col = mesh(new THREE.TorusGeometry(0.11, 0.045, 12, 30, Math.PI * 1.55), this.puff, 0, 0.55, -0.005, puffer);
    col.rotation.set(Math.PI / 2, 0, Math.PI * 0.72);
    const hc = std(0xe9e3d4, 0.92);
    mesh(new THREE.TorusGeometry(0.093, 0.032, 10, 28), hc, 0, 0.555, 0.005, hoodie).rotation.x = Math.PI / 2 + 0.12;
    if (male) for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.19, 6), hc, s * 0.028, 0.41, 0.162, hoodie, false);
    // kurta / kurti: flared skirt panel and embroidered details
    const gold = std(0xd9a640, 0.3, 0.85);
    const hemTop = male ? this.top : this.top;
    const skirt = mesh(new THREE.LatheGeometry([[male ? 0.215 : 0.29, male ? -0.3 : -0.42], [male ? 0.2 : 0.215, -0.08], [male ? 0.174 : 0.15, 0.05]].map(([r, y]) => new THREE.Vector2(r, y)), 36), hemTop, 0, 0, 0, kurta);
    skirt.scale.z = 0.76; (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    mesh(new THREE.TorusGeometry(male ? 0.215 : 0.29, 0.009, 8, 48), gold, 0, male ? -0.3 : -0.42, 0, kurta).rotation.x = Math.PI / 2;
    kurta.children[1].scale.y = 0.76;
    mesh(new RoundedBoxGeometry(male ? 0.045 : 0.12, 0.26, 0.012, 2, 0.005), male ? std(0xe6d6bc, 0.7) : surface('fabric', '#c93f6c', 1, 2), 0, 0.34, male ? 0.158 : 0.14, kurta).rotation.x = male ? 0 : -0.06;
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.009, 8, 8), gold, 0, 0.43 - i * 0.058, male ? 0.167 : 0.152, kurta, false);
    // dupatta: draped ribbons
    const dm = new THREE.MeshPhysicalMaterial({ color: 0xf29eb0, transparent: true, opacity: 0.82, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0xffd0da), side: THREE.DoubleSide });
    const ribbon = (pts: THREE.Vector3[], w: number) => {
      const c = new THREE.CatmullRomCurve3(pts), g = new THREE.PlaneGeometry(1, 1, 6, 40), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const u = uv.getX(i), t = 1 - uv.getY(i), q = c.getPoint(t);
        p.setXYZ(i, q.x + (u - 0.5) * w, q.y, q.z + Math.sin(u * 14 + t * 5) * 0.012);
      }
      g.computeVertexNormals();
      mesh(g, dm, 0, 0, 0, dupatta);
    };
    ribbon([V(-0.14, -0.4, 0.22), V(-0.15, 0.1, 0.17), V(-0.15, 0.42, 0.16), V(-0.14, 0.56, 0), V(-0.1, 0.35, -0.17), V(-0.02, -0.15, -0.21)], 0.13);
    ribbon([V(0.19, 0.0, 0.17), V(0.15, 0.3, 0.165), V(0.14, 0.55, 0.02), V(0.11, 0.3, -0.17), V(0.1, -0.3, -0.22)], 0.11);
    // squid set: zipper, belt, hood
    const dark = std(0x17131a, 0.45, 0.3), red = surface('fabric', '#d9281f', 2, 2);
    mesh(new THREE.BoxGeometry(0.022, 0.46, 0.008), dark, 0, 0.27, 0.152, squid);
    mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.065, 32, 1, true), dark, 0, 0.04, 0, squid).scale.z = 0.72;
    const hood = mesh(new THREE.SphereGeometry(0.265, 32, 24, 0, Math.PI * 2, 0, Math.PI), red, 0, 0.82, -0.03, squid);
    hood.geometry.dispose();
    hood.geometry = new THREE.SphereGeometry(0.255, 36, 28, Math.PI * 0.82, Math.PI * 1.36);
    (red as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    hood.scale.set(1.02, 1.16, 1.02);

    this.chest.add(puffer, hoodie, kurta, squid, dupatta);
    this.parts = { puffer, hoodie, kurta, squid, dupatta, longHair };

    if (who === 'guard') this.paint(0x2e3f63, 0x2e3f63, 0x1a2033);
    else if (who === 'librarian') this.paint(0x5a4a72, 0x5a4a72, 0x2c2632);
    else this.wear('samvitya');
    if (who === 'guard' || who === 'librarian') Object.values(this.parts).forEach((p) => (p.visible = p === longHair && who === 'librarian'));
    if (who === 'guard') {
      const capM = std(0x1b2440, 0.6);
      mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.09, 24), capM, 0, 0.195, -0.015, this.head);
      mesh(new RoundedBoxGeometry(0.22, 0.02, 0.13, 2, 0.008), capM, 0, 0.165, 0.2, this.head);
    }
    const s = who === 'nush' ? 0.95 : 1;
    this.baseScale = s;
    this.root.scale.setScalar(s);
    rimLight(this.root);
    this.root.add(this.shadow);
  }

  private paint(top: number, sleeve: number, pants: number) {
    this.top.color.setHex(top); this.sleeve.color.setHex(sleeve); this.pants.color.setHex(pants);
  }

  wear(fit: ResolvedFit) {
    const y = this.who === 'yajat';
    const p = this.parts;
    p.puffer.visible = fit === 'samvitya';
    p.hoodie.visible = fit === 'samvitya' && y;
    p.kurta.visible = fit === 'traditional';
    p.squid.visible = fit === 'squid';
    p.dupatta.visible = fit === 'traditional' && !y;
    p.longHair.visible = fit !== 'squid';
    this.top.map = this.plain;
    if (fit === 'squid') this.paint(0xd9281f, 0xd9281f, 0xb91d17);
    else if (fit === 'traditional') {
      if (y) { this.top.map = this.kurta; this.paint(0xffffff, 0xf4ead8, 0xe8dfd0); }
      else this.paint(0xe5ac2c, 0xd2487a, 0xc94773);
    } else {
      this.paint(y ? 0xebe5d8 : 0x26222a, y ? 0xc28d2e : 0x55505a, y ? 0x25242c : 0x6f7887);
      this.puff.color.setHex(y ? 0xc28d2e : 0x55505a);
    }
    this.top.needsUpdate = true;
  }

  update(dt: number, t: number) {
    const safeDt = Math.min(dt, 0.05);
    const p = this.pose;
    const isMoving = p === 'walk' || p === 'crouch';
    this.phase += safeDt * (isMoving ? 8.5 * this.speed : 0.9);
    const rp = this.root.position;
    const dx = rp.x - this.lastX, dz = rp.z - this.lastZ;
    const sp = Math.min(8, Math.hypot(dx, dz) / Math.max(safeDt, 0.001));
    this.lastX = rp.x; this.lastZ = rp.z;
    this.vel = damp(this.vel, sp, 10, safeDt);

    // Independent damped springs for hair & dupatta follow-through
    const speedFactor = Math.min(1, this.vel / 3.8);
    const breeze = Math.sin(t * 1.45 + this.breathPhase) * 0.028;
    const targetHair = speedFactor * 0.38 + breeze;
    this.hairSwayV += ((targetHair - this.hairSway) * 78 - this.hairSwayV * 9.5) * safeDt;
    this.hairSway += this.hairSwayV * safeDt;

    const targetDup = speedFactor * 0.44 + breeze * 1.4;
    this.dupSwayV += ((targetDup - this.dupSway) * 62 - this.dupSwayV * 7.8) * safeDt;
    this.dupSway += this.dupSwayV * safeDt;

    this.swingV += ((speedFactor * 0.34 - this.swing) * 90 - this.swingV * 9) * safeDt;
    this.swing += this.swingV * safeDt;

    this.parts.longHair.rotation.x = this.hairSway * 0.58;
    this.parts.longHair.rotation.z = Math.sin(t * 1.15 + this.breathPhase) * 0.018 + (isMoving ? Math.cos(this.phase) * 0.04 : 0);
    this.parts.dupatta.rotation.x = this.dupSway * 0.48 + Math.sin(t * 2.1 + this.breathPhase) * 0.016;
    this.parts.dupatta.rotation.z = Math.cos(t * 1.6 + this.breathPhase) * 0.022;

    // Smooth cheer hop with subtle squash & stretch
    const targetHop = p === 'cheer' ? Math.pow(Math.max(0, Math.sin(t * 6.5)), 0.85) * 0.22 : 0;
    this.hopY = damp(this.hopY, targetHop, 16, safeDt);
    this.root.position.y = this.hopY;
    const squash = p === 'cheer' ? Math.sin(t * 13) * 0.035 : isMoving ? Math.cos(this.phase * 2) * 0.015 : 0;
    const bs = this.baseScale;
    this.root.scale.set(bs * (1 - squash * 0.6), bs * (1 + squash), bs * (1 - squash * 0.6));
    this.shadow.position.y = 0.02 - this.hopY / Math.max(0.1, this.root.scale.y);
    this.shadow.scale.setScalar(Math.max(0.55, 1 - this.hopY * 1.35));

    const ph = this.phase;
    const br = Math.sin(t * 1.85 + this.breathPhase);
    const weightShift = Math.sin(t * 0.68 + this.breathPhase);

    // [armX, armZ(out), elbow] per side, then legs [hip, knee]
    let a = [
      [0.02 + br * 0.018, 0.1 + br * 0.008, -0.16 - br * 0.02],
      [0.02 - br * 0.012, 0.1 + br * 0.008, -0.16 - br * 0.02],
    ];
    let l = [[0, 0], [0, 0]];
    let hipY = 0.98 + br * 0.006, lean = 0.012 * br, nod = br * 0.012;
    let tilt = Math.sin(t * 0.62 + this.breathPhase) * 0.04;
    let hipX = weightShift * 0.022;

    if (isMoving) {
      const s = Math.sin(ph), c = Math.cos(ph), low = p === 'crouch';
      a = [[-s * 0.56, 0.11, -0.34 - Math.max(0, s) * 0.18], [s * 0.56, 0.11, -0.34 - Math.max(0, -s) * 0.18]];
      l = [[s * 0.62, Math.max(0, -c) * 0.92], [-s * 0.62, Math.max(0, c) * 0.92]];
      hipY = 0.965 + Math.abs(c) * 0.04;
      hipX = s * 0.018;
      lean = 0.075;
      if (low) { hipY = 0.74; lean = 0.42; nod = -0.3; l = l.map(([h, k]) => [h - 0.75, k + 1.25]); }
    } else if (p === 'sit' || p === 'read') {
      hipY = 0.64; hipX = 0; l = [[-1.5, 1.5], [-1.5, 1.5]];
      a = [[-0.62, 0.05, -1.15], [-0.62, 0.05, -1.15]];
      lean = 0.1 + br * 0.01; if (p === 'read') nod = 0.34 + Math.sin(t * 0.9) * 0.02;
    } else if (p === 'wave') {
      const wv = Math.sin(t * 9.5);
      a[1] = [-0.1 + wv * 0.06, 2.38, -0.48 - wv * 0.42];
      tilt = 0.13 + wv * 0.03;
      hipX = -0.02;
    } else if (p === 'cheer') {
      const ch = Math.sin(t * 6.5);
      a = [[-0.15 + ch * 0.08, 2.6 + ch * 0.08, -0.32], [-0.15 - ch * 0.08, 2.6 + ch * 0.08, -0.32]];
      hipY += Math.abs(ch) * 0.08;
      hipX = 0;
    } else if (p === 'lean') {
      a = [[-0.85, -0.02, -0.55], [-0.85, -0.02, -0.55]];
      lean = 0.13 + br * 0.01; nod = 0.06; tilt = 0.2; hipX = 0;
    } else if (p === 'idle') {
      lean += 0.008;
    }

    const kArm = isMoving ? 16 : 11;
    const kLeg = isMoving ? 16 : 12;
    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      arm.up.rotation.x = damp(arm.up.rotation.x, a[i][0], kArm, safeDt);
      arm.up.rotation.z = damp(arm.up.rotation.z, side * a[i][1], kArm, safeDt);
      arm.low.rotation.x = damp(arm.low.rotation.x, a[i][2], kArm, safeDt);
    });
    this.legs.forEach((leg, i) => {
      leg.up.rotation.x = damp(leg.up.rotation.x, l[i][0], kLeg, safeDt);
      leg.low.rotation.x = damp(leg.low.rotation.x, l[i][1], kLeg, safeDt);
    });
    this.hips.position.y = damp(this.hips.position.y, hipY, 13, safeDt);
    this.hips.position.x = damp(this.hips.position.x, hipX, 6, safeDt);
    this.chest.rotation.x = damp(this.chest.rotation.x, lean + Math.min(0.16, this.vel * 0.025), 9, safeDt);
    this.chest.rotation.y = damp(this.chest.rotation.y, isMoving ? Math.sin(ph) * 0.15 : weightShift * 0.045, 11, safeDt);
    this.hips.rotation.z = damp(this.hips.rotation.z, isMoving ? Math.cos(ph) * 0.055 : weightShift * 0.022, 9, safeDt);
    this.chest.scale.z = 1 + br * 0.015;
    this.chest.scale.y = 1 + br * 0.008;

    // Zero-GC lookAt tracking with smooth damping
    let yaw = Math.sin(t * 0.43 + this.breathPhase) * 0.11, pitch = nod;
    if (this.lookAt) {
      this._lookLocal.copy(this.lookAt);
      this.neck.worldToLocal(this._lookLocal).sub(this.head.position);
      yaw = THREE.MathUtils.clamp(Math.atan2(this._lookLocal.x, this._lookLocal.z), -0.95, 0.95);
      pitch = THREE.MathUtils.clamp(-Math.atan2(this._lookLocal.y, Math.hypot(this._lookLocal.x, this._lookLocal.z)), -0.4, 0.4);
    }
    this.head.rotation.y = damp(this.head.rotation.y, yaw, 7.5, safeDt);
    this.head.rotation.x = damp(this.head.rotation.x, pitch, 7.5, safeDt);
    this.head.rotation.z = damp(this.head.rotation.z, tilt + yaw * 0.06, 4.5, safeDt);

    // Resolve clear facial expression: happy, shy, or panicked
    const expr: Exclude<Expression, 'auto'> =
      this.expression !== 'auto'
        ? this.expression
        : p === 'crouch'
          ? 'panicked'
          : p === 'cheer' || p === 'wave'
            ? 'happy'
            : p === 'lean' || this.love > 0.65
              ? 'shy'
              : 'happy';

    // Natural randomized blinking with smooth ease
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = Math.random() < 0.16 ? 0.22 : 2.6 + Math.random() * 2.8;
      this.blinkAmt = 1;
    }
    const loveShut = this.love > 0.85 && p === 'lean';
    this.blinkAmt = damp(this.blinkAmt, 0, 14, safeDt);
    const shutTarget = loveShut || this.blinkAmt > 0.42;
    const eyeScaleY = expr === 'panicked' ? 1.24 : expr === 'shy' ? 0.88 : 1.04;
    this.eyes.forEach((e) => (e.scale.y = damp(e.scale.y, shutTarget ? 0.08 : eyeScaleY, 34, safeDt)));
    this.lids.forEach((lid) => (lid.position.y = damp(lid.position.y, shutTarget ? 0 : expr === 'panicked' ? 0.026 : 0.014, 34, safeDt)));

    // Eyebrows express happy / shy / panicked clearly from afar
    this.brows.forEach((brw, i) => {
      const side = i === 0 ? -1 : 1;
      const targetY = expr === 'panicked' ? 0.092 : expr === 'shy' ? 0.078 : 0.074;
      const targetRot = expr === 'panicked' ? side * 0.28 : expr === 'shy' ? side * 0.14 : -side * 0.06;
      brw.position.y = damp(brw.position.y, targetY, 12, safeDt);
      brw.rotation.z = damp(brw.rotation.z, targetRot, 12, safeDt);
    });

    // Smooth expression blending (mouth curve & stronger rosy blush)
    const mSX = expr === 'panicked' ? 0.65 : expr === 'shy' ? 0.86 : 1.18 + this.love * 0.22;
    const mSY = expr === 'panicked' ? -1.45 : expr === 'shy' ? 0.9 : 1.25 + this.love * 0.55;
    const targetBlush = expr === 'shy' ? 0.58 : expr === 'panicked' ? 0.1 : 0.3 + this.love * 0.3;
    this.mouth.scale.x = damp(this.mouth.scale.x, mSX, 10, safeDt);
    this.mouth.scale.y = damp(this.mouth.scale.y, mSY, 10, safeDt);
    this.blush.opacity = damp(this.blush.opacity, targetBlush, 9, safeDt);
  }
}
