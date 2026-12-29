export const col = (c) => new THREE.Color(c).convertSRGBToLinear();

function makeCanvasPair(n, drawColor, drawBump) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  drawColor(cv.getContext('2d'), n);

  const map = new THREE.CanvasTexture(cv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.5, 0.5);
  map.encoding = THREE.sRGBEncoding;

  let bump = null;
  if (drawBump) {
    const bv = document.createElement('canvas');
    bv.width = bv.height = n;
    drawBump(bv.getContext('2d'), n);
    bump = new THREE.CanvasTexture(bv);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(0.5, 0.5);
  }
  return { map, bump };
}

const woodPair = makeCanvasPair(
  256,
  (k, n) => {
    k.fillStyle = '#fff';
    k.fillRect(0, 0, n, n);
    for (let i = 0; i < 8; i++) {
      k.fillStyle = `rgba(95,52,22,${((i * 5) % 8) * 0.025 + 0.02})`;
      k.fillRect(0, i * 32, n, 32);
      k.fillStyle = 'rgba(55,28,10,.38)';
      k.fillRect(0, i * 32, n, 2);
      k.fillRect((i * 97) % n, i * 32, 2, 32);
      for (let j = 0; j < 18; j++) {
        k.fillStyle = `rgba(80,40,12,${0.06 + (j % 3) * 0.03})`;
        k.fillRect((j * 71 + i * 31) % n, i * 32 + ((j * 13) % 28), 44 + (j % 4) * 12, 1.5);
      }
    }
  },
  (k, n) => {
    k.fillStyle = '#999';
    k.fillRect(0, 0, n, n);
    for (let i = 0; i < 8; i++) {
      k.fillStyle = '#404040';
      k.fillRect(0, i * 32, n, 2);
      k.fillRect((i * 97) % n, i * 32, 2, 32);
      for (let j = 0; j < 14; j++) {
        k.fillStyle = j % 2 ? '#b0b0b0' : '#808080';
        k.fillRect((j * 59 + i * 29) % n, i * 32 + ((j * 11) % 28), 52, 1.5);
      }
    }
  }
);

const tilePair = makeCanvasPair(
  256,
  (k, n) => {
    k.fillStyle = '#fff';
    k.fillRect(0, 0, n, n);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        if ((x + y) % 2) {
          k.fillStyle = 'rgba(130,150,170,0.08)';
          k.fillRect(x * 64, y * 64, 64, 64);
        }
      }
    }
    k.fillStyle = '#9ba6b2';
    for (let i = 0; i < n; i += 64) {
      k.fillRect(i, 0, 3, n);
      k.fillRect(0, i, n, 3);
    }
  },
  (k, n) => {
    k.fillStyle = '#ddd';
    k.fillRect(0, 0, n, n);
    k.fillStyle = '#333';
    for (let i = 0; i < n; i += 64) {
      k.fillRect(i, 0, 4, n);
      k.fillRect(0, i, n, 4);
    }
  }
);

let n0 = 1;
const noise = () => (n0 = (n0 * 16807) % 2147483647) / 2147483647;
const weave = (base, light, shade) => (k, n) => {
  k.fillStyle = base;
  k.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += 4) {
    k.fillStyle = i % 8 ? light : shade;
    k.fillRect(i, 0, 2, n);
    k.fillRect(0, i, n, 2);
  }
  for (let i = 0; i < 5000; i++) {
    k.fillStyle = i % 2 ? light : shade;
    k.fillRect(noise() * n, noise() * n, 2, 2);
  }
};
const fabricPair = makeCanvasPair(256, weave('#f4f4f4', 'rgba(255,255,255,.35)', 'rgba(0,0,0,.05)'), weave('#888', '#999', '#777'));

export const T = {
  wood: woodPair,
  tile: tilePair,
  fabric: fabricPair,
};

export const kinds = {};
for (const c of [0x9a6a48, 0xa97854, 0xb98a62, 0xc29a70, 0xa87c58, 0xd5ae86, 0x8f7a68, 0xd9c7a5, 0x6b4a38]) {
  kinds[c] = ['wood', 0.52, 0.035];
}
for (const c of [0x3f6f8f, 0x355e7a, 0x7b6bb0, 0xd9715f, 0xe8a0a0, 0x7d5a7a, 0xf2a65a, 0x9fd3c7, 0xc2185b]) {
  kinds[c] = ['fabric', 0.9, 0.025];
}
for (const c of [0xe8eef0, 0xbfe0ea]) {
  kinds[c] = ['tile', 0.18, 0.03];
}

const _matCache = new Map();
let _brassCache = null;

export const mat = (c, extra = {}) => {
  const hasExtra = Object.keys(extra).length > 0;
  if (!hasExtra && _matCache.has(c)) return _matCache.get(c);
  const k = kinds[c];
  const m = k
    ? new THREE.MeshLambertMaterial({
        color: col(c),
        map: T[k[0]].map,
        ...extra,
      })
    : new THREE.MeshLambertMaterial({
        color: col(c),
        ...extra,
      });
  if (!hasExtra) _matCache.set(c, m);
  return m;
};

export const glassMat = (c = 0xbfe6ff) =>
  new THREE.MeshLambertMaterial({
    color: col(c),
    transparent: true,
    opacity: 0.72,
    emissive: col(0x3f6780),
    emissiveIntensity: 0.45,
  });

export const brassMat = () => {
  if (!_brassCache) {
    _brassCache = new THREE.MeshStandardMaterial({
      color: col(0xf2c14e),
      roughness: 0.28,
      metalness: 0.8,
    });
  }
  return _brassCache;
};

export const blob = (() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const k = cv.getContext('2d');
  const g = k.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,.48)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  k.fillStyle = g;
  k.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
})();

export const wood = 0x9a6a48;
export const white = 0xf4f1ea;
export const dark = 0x4a4450;
export const gold = 0xf2c14e;
