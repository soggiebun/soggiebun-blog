// 소품, 재질 바닥, 그림자 틀. 모두 원점 바닥(z=0)에 놓이게 만든다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bumps, cloth, drawn, group, mat, mesh, noise2, photo, rad, random, rr, scaleUV, slab, wrapUV } from './kit.js';
import { mix } from './worlds.js';

const lathe = (points, seg = 96) => new THREE.LatheGeometry(points.map((a) => new THREE.Vector2(...a)), seg);
const holed = (w, h, d, hr) => {
  const s = rr(w, h, 0.12);
  const p = new THREE.Path();
  p.absarc(w * 0.22, 0, hr, 0, Math.PI * 2);
  s.holes.push(p);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 40 });
};
const wood = async (tint = '#ffffff', o = {}) => mat(tint, { map: await photo('bamboo_veneer-diff'), roughness: 0.62, ...o });
const linen = async (color, k = 1) =>
  mat(color, { map: await photo('rough_linen-diff'), normalMap: await photo('rough_linen-nor', false), normalScale: new THREE.Vector2(k, k), roughness: 0.95, side: THREE.DoubleSide });

/* ---------- 점토 도형 ---------- */
export const SHAPES = {
  box: (p, m) => mesh(new RoundedBoxGeometry(...p.s, 4, p.r ?? Math.min(0.06, ...p.s.map((v) => v / 2.1))), m, [0, 0, p.s[2] / 2]),
  cyl: (p, m) => mesh(lathe([[0, 0], [p.s[0] - 0.05, 0], [p.s[0], 0.05], [p.s[0], p.s[1] - 0.05], [p.s[0] - 0.05, p.s[1]], [0, p.s[1]]]), m, [0, 0, 0], [90, 0, 0]),
  tube: (p, m) => {
    const [R, h, t] = p.s;
    return mesh(lathe([[R - t, 0], [R, 0], [R, h - 0.05], [R - 0.05, h], [R - t + 0.05, h], [R - t, h - 0.05], [R - t, 0]]), m, [0, 0, 0], [90, 0, 0]);
  },
  ball: (p, m) => mesh(new THREE.SphereGeometry(p.s[0], 72, 48), m, [0, 0, p.s[0]]),
  plate: (p, m) => mesh(holed(p.s[0], p.s[1], p.s[2], p.s[3] ?? 0.4), m),
  marker: (p, m, W) => {
    const [L, R] = p.s ?? [4.4, 0.36];
    const cap = mat(p.cap ?? W.accent, { roughness: 0.6 });
    return group(
      mesh(new THREE.CylinderGeometry(R, R, L, 48), m, [0, 0, R], [0, 0, 90]),
      mesh(new THREE.CylinderGeometry(R * 1.03, R * 1.03, 0.34, 48), cap, [L / 2 - 0.9, 0, R], [0, 0, 90]),
      mesh(new THREE.CylinderGeometry(R * 0.99, R * 0.99, 0.12, 48), cap, [-L / 2 - 0.05, 0, R], [0, 0, 90]),
    );
  },
  pencil: (p, m, W) =>
    group(
      mesh(new THREE.CylinderGeometry(0.2, 0.2, 5, 6), m, [0, 0, 0.18], [0, 0, 90]),
      mesh(new THREE.ConeGeometry(0.2, 0.7, 24), mat(p.cap ?? W.accent), [2.85, 0, 0.18], [0, 0, -90]),
    ),
  stairs: (p, m) => {
    const [w, n, s] = p.s;
    return group(...Array.from({ length: n }, (_, i) => mesh(new RoundedBoxGeometry(w, s, s * (i + 1), 3, 0.04), m, [0, i * s, (s * (i + 1)) / 2])));
  },
  arch: (p, m) => {
    const [w, h, d, t] = p.s;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-w / 2, h - w / 2);
    s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2 - t, 0);
    s.lineTo(w / 2 - t, h - w / 2);
    s.absarc(0, h - w / 2, w / 2 - t, 0, Math.PI, false);
    s.lineTo(-w / 2 + t, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 });
    return mesh(g, m, [0, d / 2, 0], [90, 0, 0]);
  },
};

/* ---------- 실물 소품 ---------- */
/** 접힌 종이 지도. 글자는 없다. 기기 밑은 눌려서 평평하다. */
function mapTexture(W) {
  const R = random(11);
  return drawn(2048, 1366, (c, w, h) => {
    c.fillStyle = '#f3ecdf';
    c.fillRect(0, 0, w, h);
    c.fillStyle = mix('#f3ecdf', '#8fae7c', 0.45);
    for (const [x, y, a, b, r] of [[300, 260, 210, 130, 0.3], [1500, 950, 260, 170, -0.4], [1750, 240, 150, 110, 0.2], [700, 1120, 190, 100, 0.1]]) {
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * Math.PI * 2;
        const k = 1 + 0.16 * Math.sin(3 * t + x) + 0.08 * Math.sin(5 * t);
        c.lineTo(x + Math.cos(t + r) * a * k, y + Math.sin(t) * b * k);
      }
      c.fill();
    }
    const curve = (points, width, color) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(...points[0]);
      for (let i = 1; i < points.length - 1; i++) {
        const [a, b] = [points[i], points[i + 1]];
        c.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      c.lineTo(...points.at(-1));
      c.stroke();
    };
    curve([[-50, 720], [300, 640], [620, 800], [1000, 640], [1350, 700], [1650, 520], [2100, 560]], 92, mix('#f3ecdf', W.deep, 0.32));
    const roads = [];
    for (let i = 0; i < 13; i++) roads.push([[i * 170 + R() * 60, -20], [i * 170 + R() * 120 - 40, 450], [i * 168 + R() * 120, 900], [i * 172 + R() * 90, 1400]]);
    for (let i = 0; i < 9; i++) roads.push([[-20, i * 165 + R() * 60], [500, i * 160 + R() * 110], [1300, i * 162 + R() * 110], [2080, i * 165 + R() * 80]]);
    roads.forEach((r, i) => curve(r, i % 4 ? 9 : 22, '#d9cfbd'));
    roads.forEach((r, i) => curve(r, i % 4 ? 6 : 16, '#fffdf8'));
    const route = [[170, 760], [330, 470], [520, 330], [900, 420], [1400, 560], [1760, 760], [1900, 1010]];
    curve(route, 17, W.deep);
    for (const [x, y] of route.filter((_, i) => i !== 1 && i !== 5)) {
      c.fillStyle = W.deep;
      c.beginPath();
      c.arc(x, y, 34, 0, 7);
      c.fill();
      c.fillStyle = '#fffdf8';
      c.beginPath();
      c.arc(x, y, 14, 0, 7);
      c.fill();
    }
    // 접힌 자국
    for (let i = 1; i < 6; i++) {
      c.fillStyle = 'rgba(90,70,40,.10)';
      c.fillRect((i * w) / 6 - 2, 0, 4, h);
    }
    c.fillRect(0, h / 2 - 2, w, 4);
  });
}
/** 소품 좌표계의 점에서 "눌리는 자리"까지의 거리(안쪽은 0). */
function away(p, x, y) {
  const [c, s] = [Math.cos(rad(p.a ?? 0)), Math.sin(rad(p.a ?? 0))];
  const [X, Y] = [p.p[0] + x * c - y * s, p.p[1] + x * s + y * c];
  const gap = (poly) => {
    let [near, signs] = [Infinity, 0];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy)));
      near = Math.min(near, Math.hypot(X - a[0] - t * dx, Y - a[1] - t * dy));
      signs += Math.sign(dx * (Y - a[1]) - dy * (X - a[0]));
    });
    return Math.abs(signs) === poly.length ? 0 : near;
  };
  return Math.min(99, ...(p.keep ?? []).map(gap));
}

export const GOODS = {
  map(p, W) {
    const [w, h] = p.s;
    const g = new THREE.PlaneGeometry(w, h, 240, 160);
    const v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const [x, y] = [v.getX(i), v.getY(i)];
      const u = ((x / w + 0.5) * 6) % 2;
      const fold = u < 1 ? u : 2 - u; // 6칸으로 접었다 편 산과 골
      const row = Math.abs(y / h) * 2;
      const lift = Math.min(1, Math.max(0, (away(p, x, y) - 0.2) / 3.2));
      v.setZ(i, 0.03 + (fold * 0.85 + (1 - row) * 0.3) * lift * lift * (3 - 2 * lift));
    }
    g.computeVertexNormals();
    return mesh(g, mat('#ffffff', { map: mapTexture(W), roughness: 0.78, side: THREE.DoubleSide }));
  },
  pebbles() {
    const n = noise2(5);
    const speck = (base, seed) =>
      drawn(512, 512, (c, w, h) => {
        const R = random(seed);
        c.fillStyle = base;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          c.fillStyle = `rgba(${R() < 0.5 ? '30,28,26' : '255,252,246'},${R() * 0.28})`;
          c.fillRect(R() * w, R() * h, 1 + R() * 2.4, 1 + R() * 2.4);
        }
      });
    const stone = (r, flat, color, seed, at, turn) => {
      const g = new THREE.SphereGeometry(r, 96, 64);
      const v = g.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const [x, y, z] = [v.getX(i) / r, v.getY(i) / r, v.getZ(i) / r];
        const k = 1 + 0.13 * n(x * 1.3 + seed, y * 1.3 + z) + 0.05 * n(x * 2.6 + z, y * 2.6 + seed);
        v.setXYZ(i, x * r * k * 1.22, y * r * k, z * r * flat * k);
      }
      g.computeVertexNormals();
      return mesh(g, mat('#ffffff', { map: speck(color, seed), roughness: 0.72 }), [at[0], at[1], r * flat * 0.94], [0, 0, turn]);
    };
    return group(
      stone(1.75, 0.5, '#a9a49b', 3, [-0.7, 0.5], 20),
      stone(1.15, 0.56, '#5d5f61', 8, [1.75, -0.5], -30),
      stone(0.72, 0.62, '#d8d1c4', 15, [0.45, -1.75], 60),
    );
  },
  async notebook(p, W) {
    const cover = await linen(W.deep, 0.6);
    const [w, h] = [7.4, 10.2];
    return group(
      mesh(wrapUV(slab(w, h, 0.28, 0.09, 0.03), 3), cover),
      mesh(slab(w - 0.3, h - 0.3, 0.2, 0.56, 0.02), mat('#f5f0e6', { roughness: 0.9 }), [0.02, 0, 0.09]),
      mesh(wrapUV(slab(w, h, 0.28, 0.1, 0.04), 3), cover, [0, 0, 0.64]),
      mesh(wrapUV(new RoundedBoxGeometry(0.2, h - 0.06, 0.72, 4, 0.09), 3), cover, [-w / 2 + 0.06, 0, 0.37]),
      mesh(new RoundedBoxGeometry(0.26, h + 0.05, 0.8, 3, 0.03), mat(mix(W.deep, '#000000', 0.45), { roughness: 0.8 }), [w / 2 - 0.9, 0, 0.37]),
    );
  },
  notepad() {
    // 펼친 공책. 줄만 있고 글자는 없다
    const [w, h] = [6.6, 9.4];
    const page = drawn(512, 730, (c, W0, H0) => {
      c.fillStyle = '#fbf8f0';
      c.fillRect(0, 0, W0, H0);
      c.fillStyle = 'rgba(70,90,120,.28)';
      for (let y = 90; y < H0 - 30; y += 34) c.fillRect(34, y, W0 - 68, 2);
    });
    const leaf = (side) => {
      const g = new THREE.PlaneGeometry(w, h, 60, 1);
      const v = g.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const t = (v.getX(i) * side) / w + 0.5; // 0 = 가운데 제본
        v.setZ(i, 0.12 + 0.5 * Math.min(1, t * 7) ** 0.6 * (1 - 0.55 * t));
      }
      g.computeVertexNormals();
      return mesh(g, mat('#ffffff', { map: page, roughness: 0.9, side: THREE.DoubleSide }), [(side * w) / 2, 0, 0]);
    };
    const block = (side) => mesh(slab(w, h - 0.06, 0.04, 0.3, 0.02), mat('#efe9db', { roughness: 0.95 }), [(side * w) / 2, 0, 0.02]);
    return group(leaf(1), leaf(-1), block(1), block(-1));
  },
  pencil(p, W) {
    const L = 9.4;
    const lay = (r1, r2, len, x, color, seg = 6, o = {}) => mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat(color, { roughness: 0.5, ...o }), [x, 0, 0.21], [0, 0, 90]);
    return group(
      lay(0.22, 0.22, L, 0, W.deep, 6, { clearcoat: 0.4 }),
      mesh(new THREE.ConeGeometry(0.215, 0.9, 24), mat('#dcb98a'), [L / 2 + 0.45, 0, 0.21], [0, 0, -90]),
      mesh(new THREE.ConeGeometry(0.075, 0.3, 16), mat('#2b2b2d'), [L / 2 + 0.79, 0, 0.21], [0, 0, -90]),
      lay(0.225, 0.225, 0.5, -L / 2 - 0.2, '#c9c6c0', 32, { metalness: 0.9, roughness: 0.3 }),
      lay(0.21, 0.21, 0.5, -L / 2 - 0.65, '#e9e2d8', 32),
    );
  },
  async cotton(p) {
    // 작업대에 깔아 둔 면포
    const [w, h] = p.s;
    const [c, s] = [Math.cos(rad(-p.a)), Math.sin(rad(-p.a))];
    // 눌리는 자리를 돌려 놓은 천의 좌표로 옮긴다
    const keep = (p.keep ?? []).map((poly) => poly.map(([x, y]) => [(x - p.p[0]) * c - (y - p.p[1]) * s, (x - p.p[0]) * s + (y - p.p[1]) * c]));
    const g = scaleUV(cloth(w, h, { keep, squeeze: 0.86, wave: 0.6, seed: 21, stiff: 0.35 }), 5);
    return mesh(g, await linen('#f4eee2', 0.9));
  },
  async steamer() {
    // 뚜껑을 연 나무 찜기. 둥근 테, 겹친 띠, 바닥 살
    const [R, h] = [4.9, 2.7];
    const body = await wood('#e9c795');
    const dark = await wood('#c79a62');
    const ring = (r, t, z, len) => {
      const s = new THREE.Shape();
      s.absarc(0, 0, r, 0, Math.PI * 2, false);
      const o = new THREE.Path();
      o.absarc(0, 0, r - t, 0, Math.PI * 2, true);
      s.holes.push(o);
      const g = new THREE.ExtrudeGeometry(s, { depth: len - 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 96 });
      return [wrapUV(g, 9), [0, 0, z + 0.03]];
    };
    const [g1, p1] = ring(R - 0.18, 0.2, 0, h);
    const [g2, p2] = ring(R, 0.17, 0, 1.05);
    const [g3, p3] = ring(R, 0.17, h - 0.92, 0.5);
    const [g4, p4] = ring(R - 0.38, 0.3, 0.7, 0.3);
    const slats = [];
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.82;
      const len = 2 * Math.sqrt(Math.max(0, (R - 0.42) ** 2 - x * x));
      slats.push(mesh(wrapUV(new RoundedBoxGeometry(0.56, len, 0.16, 3, 0.05), 9, true), body, [x, 0, 1.08]));
    }
    return group(
      mesh(g1, body, p1), mesh(g2, dark, p2), mesh(g3, dark, p3), mesh(g4, dark, p4), ...slats,
      mesh(wrapUV(new RoundedBoxGeometry(2 * (R - 0.5), 0.5, 0.22, 3, 0.05), 9), dark, [0, 0, 0.9]),
    );
  },
  async bojagi(p, W) {
    // 여러 겹으로 접은 보자기 두 장
    const fold = async (color, w, h, z, seed, turn) => {
      const m = await linen(color, 0.7);
      const n = noise2(seed);
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const s = slab(w - i * 0.1, h - i * 0.13, 0.22, 0.27, 0.12, 8);
        const v = s.attributes.position;
        for (let k = 0; k < v.count; k++) {
          const [x, y] = [v.getX(k), v.getY(k)];
          v.setZ(k, v.getZ(k) + 0.05 * n(x * 0.5 + i * 3, y * 0.5) * (i ? 1 : 0));
          v.setXY(k, x + 0.09 * n(y * 0.6, i * 7 + seed), y + 0.09 * n(x * 0.6 + 20, i * 7));
        }
        s.computeVertexNormals();
        g.add(mesh(wrapUV(s, 4.4), m, [0.06 * n(i * 2.3, 1), 0.06 * n(1, i * 2.3), i * 0.24]));
      }
      g.position.z = z;
      g.rotation.z = rad(turn);
      return g;
    };
    return group(await fold(W.deep, 7.2, 5.6, 0, 4, 0), await fold('#f1e6d6', 5.6, 4.2, 0.98, 9, -13));
  },
  paperbox() {
    // 뚜껑을 연 빈 종이 상자
    const R = random(31);
    const kraft = drawn(1024, 1024, (c, w, h) => {
      c.fillStyle = '#c49a6a';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        c.strokeStyle = `rgba(${R() < 0.5 ? '86,58,30' : '236,206,164'},${R() * 0.16})`;
        const [x, y, a] = [R() * w, R() * h, R() * 6.3];
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
        c.stroke();
      }
    });
    const m = mat('#ffffff', { map: kraft, roughness: 0.9 });
    const [w, d, h, t] = [7, 5.6, 3.1, 0.11];
    const wall = (a, b, c) => wrapUV(new RoundedBoxGeometry(a, b, c, 2, 0.04), 7);
    const flap = (len, wide, at, turn, open) => {
      const g = group(mesh(wall(len, wide, t), m, [0, -wide / 2, 0], [0, 0, 0]));
      g.rotation.x = rad(open);
      const o = group(g);
      o.position.set(...at);
      o.rotation.z = rad(turn);
      return o;
    };
    return group(
      mesh(wall(w, d, t), m, [0, 0, t / 2]),
      mesh(wall(w, t, h), m, [0, d / 2, h / 2]), mesh(wall(w, t, h), m, [0, -d / 2, h / 2]),
      mesh(wall(t, d, h), m, [w / 2, 0, h / 2]), mesh(wall(t, d, h), m, [-w / 2, 0, h / 2]),
      flap(w - 0.1, 2.5, [0, -d / 2, h], 0, 38), flap(w - 0.1, 2.5, [0, d / 2, h], 180, 24),
      flap(d - 0.1, 2.2, [w / 2, 0, h], 90, 30), flap(d - 0.1, 2.2, [-w / 2, 0, h], -90, 44),
    );
  },
  async book(p, W) {
    // 책 두 권. 표지와 책등에 글자가 없다
    const one = async (w, h, t, color, z, turn) => {
      const cover = await linen(color, 0.5);
      const pages = drawn(64, 256, (c, a, b) => {
        c.fillStyle = '#f3ecdd';
        c.fillRect(0, 0, a, b);
        const R = random(7);
        for (let y = 0; y < b; y += 2) {
          c.fillStyle = `rgba(120,96,60,${0.06 + R() * 0.2})`;
          c.fillRect(0, y, a, 1);
        }
      });
      const g = group(
        mesh(wrapUV(slab(w, h, 0.08, 0.13, 0.04), 3), cover),
        mesh(wrapUV(new THREE.BoxGeometry(w - 0.32, h - 0.42, t), t * 1.01), mat('#ffffff', { map: pages, roughness: 0.95 }), [0.06, 0, 0.13 + t / 2]),
        mesh(wrapUV(slab(w, h, 0.08, 0.13, 0.04), 3), cover, [0, 0, 0.12 + t]),
        mesh(wrapUV(new RoundedBoxGeometry(0.3, h, t + 0.25, 5, 0.12), 3), cover, [-w / 2 + 0.05, 0, (t + 0.25) / 2]),
      );
      g.position.z = z;
      g.rotation.z = rad(turn);
      return g;
    };
    return group(await one(7, 9.8, 0.72, W.deep, 0, 0), await one(6, 8.4, 0.55, '#efe5d6', 0.98, 11));
  },
  mug() {
    const glaze = mat('#f4efe7', { roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.18 });
    const inner = mat('#efe8de', { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    const [R, h, t] = [2.25, 4.5, 0.2];
    const out = [[0, 0], [R - 0.35, 0], [R - 0.08, 0.12], [R, 0.45], [R, h - 0.08], [R - 0.06, h], [R - t / 2, h + 0.02]];
    const hole = [[R - t / 2, h + 0.02], [R - t, h - 0.05], [R - t, 0.7], [R - 0.7, 0.3], [0, 0.26]];
    const path = new THREE.CatmullRomCurve3([[R - 0.06, 3.7], [R + 0.95, 3.72], [R + 1.45, 2.9], [R + 1.3, 1.75], [R + 0.6, 1.05], [R - 0.08, 0.95]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const handle = new THREE.TubeGeometry(path, 60, 0.27, 20);
    handle.scale(1, 1.35, 1);
    return group(mesh(lathe(out), glaze, [0, 0, 0], [90, 0, 0]), mesh(lathe(hole), inner, [0, 0, 0], [90, 0, 0]), mesh(handle, glaze));
  },
};

/* ---------- 재질 바닥 ---------- */
const stoneTexture = () =>
  drawn(2048, 2048, (c, w, h) => {
    const R = random(17);
    const n = noise2(17);
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const f = (s) => n((x / w) * s, (y / h) * s);
        const v = 186 + 7 * f(8) + 5 * f(16) + 4 * f(32) + 5 * (R() - 0.5);
        img.data.set([v, v - 3, v - 9, 255], (y * w + x) * 4);
      }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 15000; i++) {
      const k = R();
      c.fillStyle = k < 0.45 ? `rgba(96,90,84,${R() * 0.3})` : k < 0.8 ? `rgba(255,253,248,${R() * 0.5})` : `rgba(168,140,112,${R() * 0.3})`;
      c.beginPath();
      c.ellipse(R() * w, R() * h, 0.6 + R() * 3.2, 0.6 + R() * 2.2, R() * 3, 0, 7);
      c.fill();
    }
  });
const hanjiHeight = () =>
  drawn(2048, 2048, (c, w, h) => {
    // 닥나무 섬유가 보이는 종이. 밝기를 색과 요철에 함께 쓴다
    const R = random(23);
    const n = noise2(23);
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const f = (s) => n((x / w) * s, (y / h) * s);
        img.data.set([...Array(3).fill(238 + 3 * f(16) + 4 * f(64) + 4 * (R() - 0.5)), 255], (y * w + x) * 4);
      }
    c.putImageData(img, 0, 0);
    c.lineCap = 'round';
    for (let i = 0; i < 3600; i++) {
      const light = R() < 0.5;
      c.strokeStyle = light ? `rgba(255,255,255,${0.15 + R() * 0.5})` : `rgba(150,116,70,${0.12 + R() * 0.4})`;
      c.lineWidth = 0.7 + R() * (light ? 2.6 : 1.5);
      let [x, y, a] = [R() * w, R() * h, R() * 6.3];
      c.beginPath();
      c.moveTo(x, y);
      const bend = (R() - 0.5) * 0.24;
      for (let k = 0, len = 6 + R() * 22; k < len; k++) {
        a += bend + (R() - 0.5) * 0.3;
        x += Math.cos(a) * 8;
        y += Math.sin(a) * 8;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });

/** 넓은 바닥(또는 벽). turn은 결 방향(도). */
function ground(m, size, turn = 0) {
  const g = new THREE.PlaneGeometry(240, 240);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  const [c, s] = [Math.cos(rad(turn)), Math.sin(rad(turn))];
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) * c - p.getY(i) * s) / size, (p.getX(i) * s + p.getY(i) * c) / size);
  return mesh(g, m);
}
const n2 = (k) => new THREE.Vector2(k, k);
export const FLOORS = {
  oak: async () => ground(mat('#ffffff', { map: await photo('oak_veneer_01-diff'), normalMap: await photo('oak_veneer_01-nor', false), normalScale: n2(0.6), roughness: 0.55 }), 48, 84),
  workbench: async () =>
    ground(mat('#ffffff', { map: await photo('wood_table_worn-diff'), normalMap: await photo('wood_table_worn-nor', false), roughnessMap: await photo('wood_table_worn-rough', false), roughness: 1 }), 34, 6),
  stone: async () => {
    const t = stoneTexture();
    return ground(mat('#ffffff', { map: t, normalMap: bumps(t, 0.5), roughness: 0.8 }), 30);
  },
  hanji: async () => {
    // 결이 보이는 한지 여러 장을 겹쳐 깐다. 가장자리는 손으로 뜬 종이처럼 고르지 않다
    const t = hanjiHeight();
    const m = (tint) => mat(tint, { map: t, normalMap: bumps(t, 1.2), roughness: 0.95, side: THREE.DoubleSide });
    const n = noise2(77);
    const sheet = (w, h, x, y, z, turn, tint) => {
      const s = new THREE.Shape();
      const edge = [];
      const k = 220;
      for (let i = 0; i < k * 4; i++) {
        const [side, u] = [Math.floor(i / k), (i % k) / k - 0.5];
        const r = 0.07 * n(i * 0.3, side * 9) + 0.035 * n(i * 1.1, side * 5 + 30);
        edge.push([[u * w, h / 2 + r], [w / 2 + r, -u * h], [-u * w, -h / 2 + r], [-w / 2 + r, u * h]][side]);
      }
      edge.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
      const g = wrapUV(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), 26);
      return mesh(g, m(tint), [x, y, z], [0, 0, turn]);
    };
    return group(await FLOORS.oak(), sheet(40, 27, -5, 1.5, 0.03, 7, '#fffaf0'), sheet(25, 17, 11, -9, 0.1, -13, '#fff6e6'));
  },
  linen: async (S) => {
    const g = scaleUV(cloth(66, 48, { cell: 0.3, squeeze: 0.88, keep: S.cloth, seed: 6, wave: 0.9 }), 6);
    return group(mesh(g, await linen('#efe6d8', 0.9)));
  },
  teddy: async (S) => {
    const g = scaleUV(cloth(54, 46, { cell: 0.27, squeeze: 0.86, keep: S.cloth, seed: 13, wave: 1.1, stiff: 0.95 }), 9);
    return group(mesh(g, mat('#f3f1f4', { map: await photo('curly_teddy_natural-diff'), normalMap: await photo('curly_teddy_natural-nor', false), normalScale: n2(1.5), roughness: 1, side: THREE.DoubleSide })));
  },
};
/** 색을 입힌 회벽. */
export const plaster = async (color, k = 0.8) => mat(color, { normalMap: await photo('beige_wall_001-nor', false), normalScale: n2(k), roughness: 0.92 });
export { ground };

/* ---------- 그림자를 만드는 틀 ---------- */
/** 네모 구멍이 난 검은 판. holes = [가운데 x, y, 너비, 높이][] */
function frame(holes, size = 34) {
  const s = rr(size, size, 0.01);
  for (const [x, y, w, h] of holes) {
    const p = new THREE.Path();
    p.moveTo(x - w / 2, y - h / 2);
    p.lineTo(x - w / 2, y + h / 2);
    p.lineTo(x + w / 2, y + h / 2);
    p.lineTo(x + w / 2, y - h / 2);
    p.closePath();
    s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false });
}
const grid = (xs, ys, bar) => {
  const out = [];
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++)
      out.push([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, xs[i + 1] - xs[i] - bar, ys[j + 1] - ys[j] - bar]);
  return out;
};
const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const BLACK = () => mat('#000000', { side: THREE.DoubleSide, roughness: 1 });
/** 빛 쪽을 바라보는 틀(가운데 0,0). 크기 단위는 장면과 같다. */
export const FRAMES = {
  /** 격자 창 */
  window: () => mesh(frame(grid(line(-5.4, 5.4, 3), line(-6.4, 6.4, 3), 0.55)), BLACK()),
  /** 세로 창살 */
  bars: () => mesh(frame(grid(line(-7.5, 7.5, 9), [-7, 7], 0.6)), BLACK()),
  /** 창호의 띠살: 촘촘한 세로살과 세 곳에 모인 가로살 */
  lattice: () => mesh(frame(grid(line(-6.6, 6.6, 12), [-7.6, -6.7, -5.8, -4.9, -0.9, 0, 0.9, 4.9, 5.8, 6.7, 7.6], 0.27)), BLACK()),
  leaves: () => {
    const g = new THREE.Group();
    const m = BLACK();
    const R = random(40);
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    leaf.bezierCurveTo(0.42, 0.5, 0.46, 1.3, 0, 2.1);
    leaf.bezierCurveTo(-0.46, 1.3, -0.42, 0.5, 0, 0);
    const shape = new THREE.ShapeGeometry(leaf, 14);
    const branch = (x, y, a, len, size) => {
      const n = Math.round(len / (size * 0.62));
      let [px, py, t] = [x, y, a];
      const bend = (R() - 0.5) * 0.05;
      for (let i = 0; i < n; i++) {
        t += bend + (R() - 0.5) * 0.08;
        const [qx, qy] = [px + Math.cos(t) * (len / n), py + Math.sin(t) * (len / n)];
        g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, len / n + 0.04, 6), m, [(px + qx) / 2, (py + qy) / 2, 0], [0, 0, (t * 180) / Math.PI - 90]));
        const side = i % 2 ? 1 : -1;
        const o = mesh(shape, m, [qx, qy, R() * 0.6]);
        o.rotation.set((R() - 0.5) * 0.9, (R() - 0.5) * 0.9, t - Math.PI / 2 + side * (0.75 + R() * 0.35));
        o.scale.setScalar(size * (0.75 + R() * 0.45) * (1 - (i / n) * 0.35));
        g.add(o);
        [px, py] = [qx, qy];
      }
    };
    branch(-9, 7.5, -0.45, 11, 1.25);
    branch(-10, 3, -0.12, 8.5, 1.15);
    branch(-6, 9, -1.05, 9, 1.2);
    branch(1, 9.5, -0.85, 8, 1.15);
    branch(7.5, 9, -1.9, 7, 1.05);
    branch(-10, -2.5, 0.12, 6, 1.1);
    return g;
  },
};
