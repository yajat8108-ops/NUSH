// Every surface is generated at runtime, so the game ships without image assets.
import * as THREE from 'three';

let seed = 7;
export const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

export function colorTex(c: HTMLCanvasElement, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

function normalFrom(height: HTMLCanvasElement, strength: number, rx: number, ry: number) {
  const w = height.width, h = height.height;
  const src = height.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [c, ctx] = canvas(w, h);
  const out = ctx.createImageData(w, h);
  const at = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
    const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * w + x) * 4;
    out.data[i] = (dx / l) * 127 + 128;
    out.data[i + 1] = (dy / l) * 127 + 128;
    out.data[i + 2] = (1 / l) * 127 + 128;
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, alpha: number, size = 2) {
  for (let i = 0; i < n; i++) {
    const v = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${rand() * alpha})`;
    ctx.fillRect(rand() * w, rand() * h, rand() * size + 0.5, rand() * size + 0.5);
  }
}

export type Surface = 'wood' | 'asphalt' | 'paving' | 'brick' | 'grass' | 'plaster' | 'fabric' | 'quilt';

export function surface(kind: Surface, tint: string, rx = 1, ry = 1, extra: THREE.MeshStandardMaterialParameters = {}) {
  seed = 7 + kind.length * 131;
  const S = 256;
  const [c, ctx] = canvas(S, S);
  const [hc, hx] = canvas(S, S);
  ctx.fillStyle = tint; ctx.fillRect(0, 0, S, S);
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S);
  let strength = 2, rough = 0.85;

  if (kind === 'wood') {
    rough = 0.42;
    for (let p = 0; p < 6; p++) {
      const y = (p * S) / 6;
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,220,180' : '0,0,0'},${rand() * 0.12})`;
      ctx.fillRect(0, y, S, S / 6);
      for (let g = 0; g < 26; g++) {
        const gy = y + rand() * (S / 6);
        ctx.strokeStyle = `rgba(30,10,0,${rand() * 0.28})`;
        ctx.lineWidth = rand() * 1.6;
        ctx.beginPath(); ctx.moveTo(0, gy);
        ctx.bezierCurveTo(S * 0.3, gy + rand() * 6 - 3, S * 0.6, gy + rand() * 6 - 3, S, gy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, y, S, 2);
      hx.fillStyle = '#202020'; hx.fillRect(0, y, S, 2);
      const jx = rand() * S;
      ctx.fillRect(jx, y, 2, S / 6); hx.fillRect(jx, y, 2, S / 6);
    }
  } else if (kind === 'brick' || kind === 'paving') {
    const bw = kind === 'brick' ? 64 : 85, bh = kind === 'brick' ? 32 : 64;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, S, S);
    hx.fillStyle = '#202020'; hx.fillRect(0, 0, S, S);
    for (let r = 0; r * bh < S; r++) for (let i = -1; i * bw < S; i++) {
      const x = i * bw + (r % 2 ? bw / 2 : 0);
      ctx.fillStyle = tint; ctx.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'},${rand() * 0.16})`;
      ctx.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
      hx.fillStyle = '#b0b0b0'; hx.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
    }
    speckle(ctx, S, S, 2500, 0.2); speckle(hx, S, S, 1500, 0.35, 3);
  } else if (kind === 'asphalt') {
    speckle(ctx, S, S, 9000, 0.28); speckle(hx, S, S, 7000, 0.7, 3);
  } else if (kind === 'grass') {
    strength = 3;
    for (let i = 0; i < 5200; i++) {
      const x = rand() * S, y = rand() * S, l = 3 + rand() * 7;
      ctx.strokeStyle = `hsla(${95 + rand() * 45},45%,${12 + rand() * 24}%,0.85)`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rand() * 3 - 1.5, y - l); ctx.stroke();
      hx.fillStyle = `rgba(255,255,255,${rand() * 0.5})`; hx.fillRect(x, y - l, 1.5, l);
    }
  } else if (kind === 'fabric') {
    strength = 1.4; rough = 0.9;
    for (let i = 0; i < S; i += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.09)'; ctx.fillRect(i, 0, 2, S); ctx.fillRect(0, i, S, 2);
      hx.fillStyle = '#c0c0c0'; hx.fillRect(i, 0, 2, S);
      hx.fillStyle = '#404040'; hx.fillRect(0, i, S, 2);
    }
    speckle(ctx, S, S, 1600, 0.1);
  } else if (kind === 'quilt') {
    strength = 6; rough = 0.55;
    for (let i = 0; i < 6; i++) {
      const y = (i * S) / 6;
      const g = hx.createLinearGradient(0, y, 0, y + S / 6);
      g.addColorStop(0, '#101010'); g.addColorStop(0.5, '#f0f0f0'); g.addColorStop(1, '#101010');
      hx.fillStyle = g; hx.fillRect(0, y, S, S / 6);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, y, S, 2);
    }
    speckle(ctx, S, S, 900, 0.07);
  } else {
    strength = 1; speckle(ctx, S, S, 3500, 0.07, 3); speckle(hx, S, S, 2500, 0.4, 4);
  }

  return new THREE.MeshStandardMaterial({
    map: colorTex(c, rx, ry), normalMap: normalFrom(hc, strength, rx, ry), roughness: rough, ...extra,
  });
}

export function kurtaTexture() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#f4ead8'; ctx.fillRect(0, 0, 256, 256);
  const cols = ['#d96b6b', '#6ab09b', '#d9a441', '#c77f99'];
  for (let r = 0; r < 10; r++) for (let i = 0; i < 16; i++) {
    ctx.fillStyle = cols[(r + i) % 4];
    ctx.fillRect(i * 16 + 5 + (r % 2) * 8, r * 25.6 + 6, 4, 13);
  }
  return colorTex(c, 2, 1);
}

export function textTex(lines: string[], o: { w?: number; h?: number; bg?: string; fg?: string; border?: string; size?: number; font?: string } = {}) {
  const { w = 512, h = 160, bg = '#101826', fg = '#ffd166', border, size = 60, font = 'ui-monospace, monospace' } = o;
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg;
  lines.forEach((l, i) => {
    ctx.font = `bold ${i ? size * 0.46 : size}px ${font}`;
    ctx.fillText(l, w / 2, lines.length === 1 ? h / 2 : h * (0.4 + i * 0.36), w - 30);
  });
  return colorTex(c);
}

export function codeScreen() {
  seed = 99;
  const [c, ctx] = canvas(256, 160);
  ctx.fillStyle = '#0b1420'; ctx.fillRect(0, 0, 256, 160);
  const cols = ['#4cd9a9', '#7aa2ff', '#ff85a2', '#ffd166', '#8892a6'];
  for (let y = 8; y < 156; y += 9) {
    let x = 8 + Math.floor(rand() * 3) * 14;
    while (x < 200 && rand() > 0.18) {
      const l = 10 + rand() * 34;
      ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
      ctx.fillRect(x, y, l, 4); x += l + 6;
    }
  }
  return colorTex(c);
}

let glowCache: THREE.Texture | null = null;
export function glowTex() {
  if (glowCache) return glowCache;
  const [c, ctx] = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return (glowCache = colorTex(c));
}

const shapes: Record<string, THREE.Texture> = {};
export function shapeTex(shape: 'heart' | 'petal') {
  if (shapes[shape]) return shapes[shape];
  const [c, ctx] = canvas(64, 64);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  if (shape === 'heart') {
    ctx.moveTo(32, 56);
    ctx.bezierCurveTo(-8, 30, 10, 2, 32, 20);
    ctx.bezierCurveTo(54, 2, 72, 30, 32, 56);
  } else ctx.ellipse(32, 32, 26, 14, 0.6, 0, Math.PI * 2);
  ctx.fill();
  return (shapes[shape] = colorTex(c));
}
