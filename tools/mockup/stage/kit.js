// 여러 곳에서 쓰는 도형과 재질
import * as THREE from 'three';

export const rad = (a) => (a * Math.PI) / 180;
export const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.82, metalness: 0, ...o });
export const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(...p);
  o.rotation.set(...r.map(rad));
  return o;
};
export const group = (...children) => {
  const g = new THREE.Group();
  g.add(...children);
  return g;
};

/** 모서리가 둥근 사각형(가운데 0,0). */
export function rr(w, h, r) {
  const s = new THREE.Shape();
  const [x, y] = [-w / 2, -h / 2];
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
/** 모서리를 살짝 깎은 판. b는 깎는 크기. */
export function slab(w, h, r, d, b = 0.04, seg = 20) {
  const g = new THREE.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, Math.max(0.001, r - b)), {
    depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: seg,
  });
  g.translate(0, 0, b);
  return g;
}

/** 늘 같은 순서의 난수(같은 장면은 같은 그림이 되게). */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 부드러운 2차원 잡음(-1~1). */
export function noise2(seed) {
  const R = random(seed);
  const v = Array.from({ length: 4096 }, () => R() * 2 - 1);
  const at = (x, y) => v[((x & 63) * 64 + (y & 63)) & 4095];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, w] = [s(x - i), s(y - j)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
  };
}

/** 가장 넓게 보이는 축으로 펼친 UV. size는 무늬 한 장이 덮는 길이. 결은 turn이 참이면 90도 돌린다. */
export function wrapUV(geometry, size, turn = false) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const [p, n] = [g.attributes.position, g.attributes.normal];
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const a = [0, 1, 2].map((k) => Math.abs(n.getComponent(i, k) + n.getComponent(i + 1, k) + n.getComponent(i + 2, k)));
    const axis = a.indexOf(Math.max(...a));
    for (let j = i; j < i + 3; j++) {
      const c = [p.getX(j), p.getY(j), p.getZ(j)];
      let [u, v] = axis === 2 ? [c[0], c[1]] : axis === 1 ? [c[0], c[2]] : [c[1], c[2]];
      if (turn) [u, v] = [v, -u];
      uv[j * 2] = u / size;
      uv[j * 2 + 1] = v / size;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const loader = new THREE.TextureLoader();
const files = new Map();
/** assets/의 재질 사진. */
export async function photo(name, srgb = true) {
  if (!files.has(name)) {
    const t = await loader.loadAsync(`/assets/${name}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    files.set(name, t);
  }
  return files.get(name);
}
export function drawn(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}
/** 밝기 그림(높이)에서 요철 그림을 만든다. */
export function bumps(tex, k = 1) {
  const src = tex.image;
  const { width: w, height: h } = src;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const at = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4];
  return drawn(w, h, (c) => {
    const o = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = ((at(x - 1, y) - at(x + 1, y)) / 255) * k;
        const dy = ((at(x, y + 1) - at(x, y - 1)) / 255) * k;
        const l = Math.hypot(dx, dy, 1);
        o.data.set([(dx / l + 1) * 127.5, (dy / l + 1) * 127.5, (1 / l + 1) * 127.5, 255], (y * w + x) * 4);
      }
    c.putImageData(o, 0, 0);
  }, false);
}

/** 점이 볼록 다각형 안(또는 grow만큼 바깥까지)에 있는지. */
function within(poly, x, y, grow = 0) {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i], poly[(i + 1) % poly.length]];
    const d = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    [lo, hi] = [Math.min(lo, d), Math.max(hi, d)];
  }
  return lo > -grow || hi < grow;
}

/**
 * 구겨진 천. 격자를 조금 오므려 바닥에 떨어뜨리고 줄이 잡히게 한다.
 * keep: 물건이 누르는 자리. 볼록 다각형 [[x, y], …](천의 좌표)의 목록. squeeze: 오므리는 정도.
 */
export function cloth(w, h, { cell = 0.16, squeeze = 0.9, keep = [], seed = 3, steps = 260, stiff = 0.5, wave = 0.5, edge = false } = {}) {
  const [nx, ny] = [Math.round(w / cell), Math.round(h / cell)];
  const N = (nx + 1) * (ny + 1);
  const p = new Float32Array(N * 3);
  const R = noise2(seed);
  const id = (i, j) => j * (nx + 1) + i;
  const held = new Uint8Array(N);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y] = [(i / nx - 0.5) * w, (j / ny - 0.5) * h];
      const k = id(i, j) * 3;
      const inKeep = keep.some((poly) => within(poly, x, y, 0.12));
      held[k / 3] = inKeep || (edge && (i === 0 || j === 0 || i === nx || j === ny)) ? 1 : 0;
      p[k] = held[k / 3] ? x : x * squeeze + R(x * 0.35 + 9, y * 0.35) * 0.3;
      p[k + 1] = held[k / 3] ? y : y * (squeeze + (1 - squeeze) * 0.4) + R(x * 0.35, y * 0.35 + 40) * 0.3;
      p[k + 2] = held[k / 3] ? 0.02 : 0.05 + (R(x * 0.28 + y * 0.12, y * 0.16) + 1) * wave;
    }
  const q = p.slice();
  const links = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++)
      for (const [a, b, s] of [[1, 0, 1], [0, 1, 1], [1, 1, 0.6], [-1, 1, 0.6], [2, 0, stiff], [0, 2, stiff], [4, 0, stiff * 0.6], [0, 4, stiff * 0.6]])
        if (i + a >= 0 && i + a <= nx && j + b <= ny) links.push([id(i, j) * 3, id(i + a, j + b) * 3, Math.hypot((a * w) / nx, (b * h) / ny), s]);
  const A = Int32Array.from(links, (l) => l[0]);
  const B = Int32Array.from(links, (l) => l[1]);
  const L = Float32Array.from(links, (l) => l[2]);
  const S = Float32Array.from(links, (l) => l[3] * 0.5);
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < p.length; k++) {
      const v = (p[k] - q[k]) * 0.93;
      q[k] = p[k];
      if (!held[(k / 3) | 0]) p[k] += v - (k % 3 === 2 ? 0.004 : 0);
    }
    for (let it = 0; it < 3; it++)
      for (let c = 0; c < A.length; c++) {
        const [a, b] = [A[c], B[c]];
        const [dx, dy, dz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const f = ((d - L[c]) / d) * S[c];
        const [ha, hb] = [held[a / 3], held[b / 3]];
        const [wa, wb] = [ha ? 0 : hb ? 2 : 1, hb ? 0 : ha ? 2 : 1];
        p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa;
        p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb;
      }
    for (let k = 2; k < p.length; k += 3) if (p[k] < 0.02) { p[k] = 0.02; q[k - 2] = p[k - 2]; q[k - 1] = p[k - 1]; }
  }
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const v = (ny - j) * (nx + 1) + i;
      const k = id(i, j) * 3;
      pos.setXYZ(v, p[k], p[k + 1], p[k + 2]);
      uv.setXY(v, (i / nx) * w, (j / ny) * h);
    }
  g.computeVertexNormals();
  return g;
}
/** cloth()가 만든 UV(길이 단위)를 무늬 크기로 나눈다. */
export const scaleUV = (g, size) => {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / size, uv.getY(i) / size);
  return g;
};
