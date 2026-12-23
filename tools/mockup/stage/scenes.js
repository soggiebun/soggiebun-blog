// 장면 = 색 + 기기 + 소품 + 빛 + 카메라. three를 쓰지 않는 순수 함수다(단위 테스트가 읽는다).
// 좌표: 1 = 화면 100px(실제로는 약 1.7cm). 바닥은 z=0, 위쪽이 +z, 화면 위쪽(뒤)이 +y.
import { mix, worldOf } from './worlds.js';

export const TYPES = ['clay', 'material', 'shadow', 'macro', 'exploded', 'reflection', 'lineup', 'object'];
export const SURFACES = ['oak', 'workbench', 'stone', 'linen', 'teddy', 'hanji'];
export const GOBOS = ['window', 'bars', 'leaves', 'lattice'];
export const ARRANGES = ['row', 'steps', 'lean', 'table'];
export const PROPS = ['map', 'pebbles', 'notebook', 'notepad', 'pencil', 'cotton', 'steamer', 'bojagi', 'paperbox', 'book', 'mug'];
export const SCREEN = { web: [1440, 900], phone: [390, 844] };
export const kindOf = (name) => /^(web|phone)-/.exec(name)?.[1];

const FULL = { size: [1920, 1080], video: [1280, 720] };
const TALL = { size: [1280, 1600], video: [720, 900] };
const SQUARE = { size: [1280, 1280], video: [720, 720] };
const WIDE = { size: [1280, 960], video: [960, 720] };
/** 칸별 출력 크기(정지, 영상). 비율은 src/lib/projects.ts의 shotLayout과 같다. */
export const SLOTS = {
  web: {
    problem: FULL, goals: SQUARE, approach: FULL, choice1: TALL, choice2: WIDE,
    gallery: { size: [1920, 800], video: [1280, 534] }, result: FULL, objectImage: SQUARE,
  },
  mobile: {
    problem: TALL, goals: FULL, approach: TALL, choice1: WIDE, choice2: FULL, result: FULL, objectImage: SQUARE,
  },
};

/** 영상에서 차례로 보일 화면과 시간(초). 영상이 없는 칸은 빈 배열. */
export function playOf(p, slot) {
  const list = p.play?.[slot] ?? [];
  const [w, h] = SLOTS[p.kind][slot].size;
  const base = p.shots[slot].type === 'exploded' && list.length === 1 ? 6.4 : list.length > 2 ? 3.2 : w > h ? 3.6 : 3.2;
  return list.map((x) => (typeof x === 'string' ? { screen: x, t: base } : { screen: x.screen, t: x.seconds ?? base }));
}

/* ---------- 벡터와 카메라 ---------- */
const D = Math.PI / 180;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / Math.hypot(...a));
const rx = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const ry = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const rz = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

const HINGE = 0.34;
/** 기기 안의 점 → 장면 좌표. mock.js의 그룹 회전(ZXY)과 같다. */
function place(d, p) {
  const [a, b, c] = d.rot ?? [0, 0, d.a ?? 0];
  const q = rz(rx(ry(rz(p, (d.spin ?? 0) * D), b * D), a * D), c * D);
  return add(q, d.p.length === 2 ? [...d.p, 0] : d.p);
}
const lid = (d, p) => add(rx(p, (180 - (d.open ?? 112)) * D), [0, 0, HINGE]);
const rect = (w, h, z) => [[-w / 2, h / 2, z], [w / 2, h / 2, z], [w / 2, -h / 2, z], [-w / 2, -h / 2, z]];

/** 화면 네 귀퉁이(왼쪽 위부터 시계 방향)의 장면 좌표. */
export function screenCorners(d) {
  const [w, h] = d.t === 'phone' ? [3.9, 8.44] : [14.4, 9];
  if (d.t === 'laptop') return rect(w, h, 0.03).map((p) => place(d, lid(d, add(p, [0, 5.02, 0]))));
  return rect(w, h, d.t === 'phone' ? 0.45 : 0.35).map((p) => place(d, p));
}
/** 기기 겉 귀퉁이. */
function bodyCorners(d) {
  if (d.t === 'laptop')
    return [
      ...rect(15.1, 10, 0).map((p) => place(d, add(p, [0, -5.1, 0]))),
      ...rect(15.1, 9.8, 0).map((p) => place(d, lid(d, add(p, [0, 4.95, 0])))),
    ];
  const [w, h, t] = d.t === 'phone' ? [4.16, 8.7, 0.44] : [15, 9.6, 0.34];
  return [...rect(w, h, 0), ...rect(w, h, t)].map((p) => place(d, p));
}

function axes(cam) {
  const z = unit(sub(cam.pos, cam.at));
  const x0 = unit(cross(cam.up, z));
  const y0 = cross(z, x0);
  const r = (cam.roll ?? 0) * D;
  return {
    z,
    x: add(mul(x0, Math.cos(r)), mul(y0, Math.sin(r))),
    y: add(mul(y0, Math.cos(r)), mul(x0, -Math.sin(r))),
  };
}
/** 장면 좌표 → 사진 좌표(가운데 0, 끝 ±1). */
export function project2d(cam, p, aspect) {
  const { x, y, z } = axes(cam);
  const q = sub(p, cam.pos);
  const k = -dot(q, z) * Math.tan((cam.fov / 2) * D);
  return [dot(q, x) / (k * aspect), dot(q, y) / k];
}
/** 사진 좌표 → 바닥(z)의 점. */
function floorAt(cam, [u, v], aspect, z = 0) {
  const a = axes(cam);
  const t = Math.tan((cam.fov / 2) * D);
  const dir = add(add(mul(a.x, u * t * aspect), mul(a.y, v * t)), mul(a.z, -1));
  return add(cam.pos, mul(dir, (z - cam.pos[2]) / dir[2]));
}
/** points가 사진의 fill(가로, 세로 몫) 안에, center에 오도록 카메라 거리와 위치를 맞춘다. */
function fit(points, { dir, up = [0, 1, 0], roll = 0, fov = 24, fill = [0.8, 0.8], center = [0, 0], ...rest }, aspect) {
  let at = mul(points.reduce(add), 1 / points.length);
  let dist = 40;
  const d = unit(dir);
  for (let i = 0; i < 40; i++) {
    const cam = { pos: add(at, mul(d, dist)), at, up, roll, fov };
    const q = points.map((p) => project2d(cam, p, aspect));
    const [xs, ys] = [q.map((p) => p[0]), q.map((p) => p[1])];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const { x, y } = axes(cam);
    const t = Math.tan((fov / 2) * D) * dist;
    at = add(at, add(mul(x, ((x0 + x1) / 2 - center[0]) * t * aspect), mul(y, ((y0 + y1) / 2 - center[1]) * t)));
    dist *= Math.max((x1 - x0) / 2 / fill[0], (y1 - y0) / 2 / fill[1]);
  }
  return { pos: add(at, mul(d, dist)), at, up, roll, fov, ...rest };
}

/* ---------- 소품 놓기 ---------- */
/** 소품의 대략 크기: 가로, 세로, 높이. */
const EXTENT = {
  pebbles: [6, 4.6, 1.8], notebook: [7.6, 10.4, 0.9], notepad: [13.4, 9.6, 0.7], pencil: [11, 0.6, 0.4], steamer: [10, 10, 2.8],
  bojagi: [7.4, 6.4, 2], paperbox: [10.6, 9.6, 4.2], book: [7.4, 10.2, 1.9], mug: [5.8, 4.6, 4.6],
};
/** 두 볼록 다각형이 gap 이상 떨어져 있는지. */
function apart(a, b, gap = 0) {
  for (const poly of [a, b])
    for (let i = 0; i < poly.length; i++) {
      const [p, q] = [poly[i], poly[(i + 1) % poly.length]];
      const n = [q[1] - p[1], p[0] - q[0]];
      const len = Math.hypot(...n);
      if (len < 1e-6) continue;
      const on = (list) => list.map((v) => (v[0] * n[0] + v[1] * n[1]) / len);
      const [x, y] = [on(a), on(b)];
      if (Math.min(...x) - Math.max(...y) > gap || Math.min(...y) - Math.max(...x) > gap) return true;
    }
  return false;
}
/**
 * 소품을 사진 가장자리 후보 자리에 차례로 놓는다. 기기와 겹치거나, 화면을 가리거나, 다른 소품과 겹치는 자리는 건너뛴다.
 * 자리가 없으면 그 소품은 뺀다(찍을 때 알려 준다).
 */
function setProps(names, devices, cam, aspect, spots, size = 1) {
  const foot = devices.map((d) => bodyCorners(d).slice(0, 4));
  const screens = devices.map((d) => screenCorners(d).map((p) => project2d(cam, p, aspect)));
  const props = [];
  const dropped = [];
  const taken = [];
  const turns = { mug: [160, 200, 130, 230], pencil: [62, 38, 80, 20, -50], default: [12, -14, 28, -30, 70, 100] };
  for (const name of names) {
    const [w, h, z] = EXTENT[name].map((v) => v * size);
    let best;
    for (const uv of spots) {
      const at = floorAt(cam, uv, aspect);
      for (const a of turns[name] ?? turns.default) {
        const base = rect(w, h, 0).map((p) => add(rz(p, a * D), [at[0], at[1], 0]));
        const shown = [...base, ...base.map((p) => add(p, [0, 0, z]))].map((p) => project2d(cam, p, aspect));
        const [xs, ys] = [shown.map((p) => p[0]), shown.map((p) => p[1])];
        const box = [[Math.min(...xs), Math.max(...ys)], [Math.max(...xs), Math.max(...ys)], [Math.max(...xs), Math.min(...ys)], [Math.min(...xs), Math.min(...ys)]];
        if (!foot.every((f) => apart(f, base, 0.35)) || !taken.every((t) => apart(t, base, 0.3))) continue;
        if (!screens.every((q) => apart(q, shown.slice(0, 4), 0.01) && apart(q, shown.slice(4), 0.01))) continue;
        // 사진 안에 많이 들어오는 자리를 고른다
        const seen = Math.max(0, Math.min(1, box[1][0]) - Math.max(-1, box[0][0])) * Math.max(0, Math.min(1, box[0][1]) - Math.max(-1, box[2][1]));
        const share = seen / ((box[1][0] - box[0][0]) * (box[0][1] - box[2][1]));
        if (share > 0.3 && (!best || share > best.share + 0.12)) best = { share, a, at, base };
      }
      if (best?.share > 0.6) break;
    }
    if (!best) {
      dropped.push(name);
      continue;
    }
    taken.push(best.base);
    props.push({ t: name, p: [best.at[0], best.at[1]], a: best.a, k: size });
  }
  return { props, dropped, taken: taken.map((q) => q.map((p) => p.slice(0, 2))) };
}

/* ---------- 기기 ---------- */
const flat = (screen, x = {}) => ({ t: kindOf(screen) === 'web' ? 'laptop' : 'phone', screen, p: [0, 0], ...x });
/** 세워 둔 휴대폰. lean은 뒤로 기운 각도, yaw는 옆으로 돈 각도, z는 받침 높이. */
const upright = (screen, x, y, { lean = 4, yaw = 0, z = 0, ...o } = {}) => ({
  t: 'phone', screen, rot: [90 - lean, 0, yaw], p: [x, y, z + 4.35 * Math.cos(lean * D) + 0.02], ...o,
});

/** 접는 컴퓨터 옆에 나머지 휴대폰을 눕혀 놓는다. */
function onTable(screens, o = {}) {
  const main = flat(screens[0], { open: 122, ...o });
  const out = [main];
  const wide = main.t === 'laptop' ? 7.55 : 2.08;
  screens.slice(1).forEach((s, i) => {
    const web = kindOf(s) === 'web';
    const x = wide + (web ? 9.4 : 3.1) + i * 5.4;
    out.push(web ? { ...flat(s), p: [x, 0], open: 122, ...o } : { ...flat(s), p: [x, main.t === 'laptop' ? -4.4 : -0.6 - i * 0.6], a: -9, ...o });
  });
  return out;
}

/* ---------- 여덟 유형 ---------- */
const KEY = { from: [-16, 14, 28], size: 4.5, e: 3.2 };

/** 거의 검은 바닥: 어두운 색을 누르지 않는 톤으로 찍고, 점토에 옅은 윤기를 준다. */
const INK = { linear: true, sheen: 0.55, exposure: 0.84 };

/** 점토 세트: 대표색 한 가지로 된 바닥과 도형 소품. */
function clay({ W, screens, aspect, kind }) {
  const base = { world: W.brand, ...(W.dark && INK) };
  const web = kindOf(screens[0]) === 'web';
  if (screens.length === 1 && web && aspect > 1.5)
    return {
      ...base, key: { from: [-18, 12, 30], size: 4.5, e: 3.4 }, denoise: 8,
      cam: { pos: [4.4, -20, 30], at: [1.2, 1.9, 2.6], up: [0, 1, 0], fov: 26, roll: -11 },
      devices: [flat(screens[0], { open: 128, glow: 0.22 })],
      props: [
        { t: 'box', s: [9, 5, 5], p: [-15, 8], a: -8 }, { t: 'tube', s: [1.3, 1.3, 0.3], p: [12.5, -1.5] },
        { t: 'marker', p: [11.5, -7], a: 62 }, { t: 'plate', s: [4, 1.5, 0.35, 0.4], p: [14, 6], a: 35 },
        { t: 'cyl', s: [1.6, 2.4], p: [-11, -3] }, { t: 'box', s: [1.6, 1.6, 1.6], p: [-12.2, -8], a: 25 },
      ],
    };
  if (screens.length === 1 && !web && aspect > 1.5)
    return {
      ...base, key: KEY, cam: { pos: [0.7, -8.3, 26], at: [0.7, -0.9, 0], up: [0, 1, 0], fov: 24, roll: -24 },
      devices: [flat(screens[0], { p: [-1.6, 0.2], glow: 0.16 })],
      props: [
        { t: 'box', s: [7, 5, 3], p: [5, 7.6], a: 10 }, { t: 'tube', s: [1.1, 1, 0.25], p: [4.2, 0.4] },
        { t: 'plate', s: [3, 1.2, 0.3, 0.35], p: [8.6, -2], a: 30 }, { t: 'marker', p: [-7.6, 1.6], a: 70 },
        { t: 'box', s: [1, 1, 1], p: [4.6, -4], a: 18 }, { t: 'box', s: [0.55, 0.55, 0.55], p: [6.4, -4.8], a: 50 },
      ],
    };
  if (screens.length === 1 && !web && aspect < 0.9)
    return kind === 'web'
      ? {
          ...base, key: KEY, cam: { pos: [2.2, -9.5, 21], at: [0.15, 0.75, 0.4], up: [0, 1, 0], fov: 22, roll: -17 },
          devices: [flat(screens[0], { glow: 0.2 })],
          props: [
            { t: 'box', s: [4, 4, 2.6], p: [-6.4, 3.5], a: 14 }, { t: 'tube', s: [0.9, 0.9, 0.2], p: [4.4, -2.4] },
            { t: 'pencil', p: [5, 3.6], a: 58 },
          ],
        }
      : {
          ...base, key: { from: [-13, 12, 20], size: 3.6, e: 3.2 },
          cam: { pos: [-3.6, -9.6, 14.6], at: [-0.1, 1.6, 0.3], up: [0, 1, 0], fov: 22, roll: 14 },
          devices: [flat(screens[0], { glow: 0.16, lift: 1.5 })],
          props: [{ t: 'box', s: [4, 5, 2.4], p: [6, 5], a: -14 }, { t: 'marker', p: [-4.4, 2.4], a: 76 }],
        };
  const devices = onTable(screens, { open: 128, glow: 0.2 });
  const cam = fit(devices.flatMap(screenCorners), { dir: [3, -20, 28], roll: -9, fov: 25, fill: [0.8, 0.72], center: [0, 0.1] }, aspect);
  const at = (u, v) => floorAt(cam, [u, v], aspect).slice(0, 2);
  return {
    ...base, key: KEY, cam, devices,
    props: [
      { t: 'box', s: [6, 4, 3.4], p: at(-0.9, 1.02), a: 10 }, { t: 'tube', s: [1.2, 1.1, 0.28], p: at(0.84, -0.86) },
      { t: 'marker', p: at(-0.86, -0.92), a: 40 },
    ],
  };
}

/** 재질별 기본 소품과 빛. */
const MATERIAL = {
  oak: { props: ['notebook', 'mug', 'pencil'], key: { from: [-20, 13, 24], size: 5, e: 3.3, color: '#fff1de' }, sky: '#eef3ff', fill: 0.5 },
  workbench: { props: ['cotton', 'steamer', 'bojagi'], key: { from: [-18, 14, 26], size: 5, e: 4, color: '#fff0dc' }, sky: '#fff4e8', fill: 0.62 },
  stone: { props: ['map', 'pebbles'], key: { from: [-20, 13, 20], size: 3, e: 2.8, color: '#fff1dd' }, sky: '#eaf1ff', fill: 0.46 },
  linen: { props: ['book', 'mug'], key: { from: [-20, 12, 22], size: 6, e: 3, color: '#fff3e4' }, sky: '#fff6ee', fill: 0.55 },
  teddy: { props: ['book', 'mug'], key: { from: [-20, 11, 19], size: 5, e: 2.7, color: '#fff3e6' }, sky: '#f6f3ff', fill: 0.46 },
  hanji: { props: ['bojagi', 'steamer'], key: { from: [-21, 13, 19], size: 3.4, e: 3, color: '#fff1de' }, sky: '#fffaf4', fill: 0.56 },
};

/** 실물 재질: 나무, 돌, 천, 종이 위의 기기와 앱에 어울리는 물건. */
function material({ W, screens, aspect, shot }) {
  const surface = shot.surface ?? 'oak';
  const m = MATERIAL[surface];
  const names = shot.props ?? m.props;
  const web = kindOf(screens[0]) === 'web';
  const devices = onTable(screens, { glow: 0.32, open: 118, shell: '#d9d8d6', key: '#efeeec' });
  const cam = fit(
    devices.flatMap(screenCorners),
    web
      ? { dir: [3.5, -19, 23], roll: -7, fov: 24, fill: aspect > 1.2 ? [screens.length > 1 ? 0.68 : 0.56, 0.58] : [0.8, 0.6], center: aspect > 1.2 ? [-0.04, 0.24] : [0, 0.2] }
      : { dir: [1.6, -9, 21], roll: aspect > 1.2 ? -16 : -11, fov: 22, fill: aspect > 1.2 ? [0.7, 0.74] : [0.5, aspect < 0.9 ? 0.56 : 0.62], center: aspect > 1.2 ? [-0.1, 0] : [-0.16, aspect < 0.9 ? -0.14 : 0] },
    aspect,
  );
  const under = names.filter((n) => n === 'map' || n === 'cotton').map((t) => {
    const d = devices[0];
    return t === 'map'
      ? { t, p: web ? [-4.5, -3.2] : [-1.6, -0.6], a: 9, s: web ? [30, 20] : [18, 12.6] }
      : { t, p: web ? [7.4, -5.6] : [2, -2.6], a: -17, s: web ? [24, 21] : [15, 13] };
  });
  const ring = [[0.8, 0.5], [-0.82, 0.5], [0.8, -0.55], [-0.82, -0.55], [0.86, 0], [-0.88, 0], [0.92, 0.8], [-0.94, 0.8], [0.95, -0.9], [-0.95, -0.9], [0.4, 0.95], [-0.4, 0.95], [0.4, -0.95], [-0.4, -0.95], [1, 0.3], [-1.02, 0.25], [1.05, -0.3], [-1.05, -0.3]];
  const { props, dropped, taken } = setProps(names.filter((n) => EXTENT[n]), devices, cam, aspect, ring);
  // 천과 지도는 기기와 소품이 누르는 자리에서 평평하다
  const keep = [...foot(devices), ...taken];
  under.forEach((u) => (u.keep = keep));
  return {
    world: { ...W.light, sky: m.sky, fill: m.fill }, surface, key: m.key, cam, devices, dropped,
    props: [...under, ...props], cloth: surface === 'teddy' || surface === 'linen' ? keep : undefined,
  };
}
/** 기기 바닥 사각형. */
function foot(devices) {
  return devices.map((d) => bodyCorners(d).slice(0, 4).map((p) => p.slice(0, 2)));
}

/** 빛과 그림자: 단순한 벽이나 바닥에 창살, 나뭇잎 그림자. */
function shadow({ W, screens, aspect, shot }) {
  const gobo = shot.shadow ?? 'window';
  const wall = mix(W.deep, '#ffffff', W.dark ? 0.6 : 0.34);
  const denoise = 8; // 번지는 그림자는 영상에서 잡음이 잘 보인다
  const world = { ...W.light, floor: wall, wall, sky: '#eef3ff', fill: 0.4, device: '#e6e3e0', key: '#f6f4f2', plaster: true };
  if (aspect > 1.2) {
    const devices = [];
    const web = kindOf(screens[0]) === 'web';
    if (web) devices.push(flat(screens[0], { open: 107, glow: 0.16, p: [screens.length > 1 ? -2.6 : 0, 0.6] }));
    const rest = web ? screens.slice(1) : screens;
    const x0 = web ? 8.4 : -(rest.length - 1) * 3.1;
    rest.forEach((s, i) => devices.push(upright(s, x0 + i * 6.2, web ? -2.4 : 4.6, { lean: 9, yaw: web ? -9 : 0, glow: 0.16 })));
    const cam = fit(devices.flatMap(screenCorners), {
      dir: [web ? 3 : 2.4, -30, web ? 5.6 : 4], up: [0, 0, 1], fov: 24, fill: web ? [0.62, 0.6] : [0.74, 0.7], center: [web ? 0 : 0.12, 0.06],
    }, aspect);
    return {
      world, denoise, spp: 420, wall: 6.6, cam, devices,
      key: { from: [-44, -32, 29], to: [0, 3, 4.5], size: 0.5, e: 3.5, color: '#ffeccf' },
      gobo: { t: gobo, at: 0.55, s: web ? 1 : 0.6 },
      props: rest.map((s, i) => ({ t: 'box', s: [4.6, 2, 2.6], p: [x0 + i * 6.2 + (web ? 0.4 : 0), (web ? -2.4 : 4.6) + 1.95], a: web ? -9 : 0, color: W.deep })),
    };
  }
  const devices = onTable(screens, { glow: 0.18, open: 122, shell: '#d9d8d6', key: '#efeeec' });
  const web = kindOf(screens[0]) === 'web';
  const cam = fit(devices.flatMap(screenCorners), {
    dir: web ? [2, -19, 24] : [1, -7, 22], roll: 9, fov: 21, fill: web ? [0.8, 0.6] : [0.6, 0.7], center: [0.04, web ? 0.15 : 0],
  }, aspect);
  return {
    world, denoise, spp: 420, cam, devices, key: { from: [-44, 28, 37], size: 0.5, e: 3.4, color: '#ffeccf' }, gobo: { t: gobo, at: 0.55, s: web ? 0.9 : 0.5 }, props: [],
  };
}

/** 초근접: 화면 일부를 비스듬히 확대하고 앞뒤를 흐린다. focus는 초점을 맞출 화면 좌표. */
function macro({ W, screens, aspect, shot, lifts }) {
  const web = kindOf(screens[0]) === 'web';
  const [w, h] = SCREEN[web ? 'web' : 'phone'];
  const list = lifts[screens[0]] ?? [];
  const main = list.find((l) => l.tap) ?? list.toSorted((a, b) => b.w * b.h - a.w * a.h)[0];
  const [fx, fy] = shot.focus ?? (main ? [main.x + main.w / 2, main.y + main.h / 2] : [w / 2, h / 2]);
  const at = [(fx - w / 2) / 100, (h / 2 - fy) / 100, 0.5];
  const wide = web ? 7.2 : 4.7;
  const half = [[-wide / 2, 0, 0], [wide / 2, 0, 0]].map((p) => add(at, p));
  const cam = fit(half, {
    dir: web ? [3.4, -9, 11] : [3.6, -7.6, 6.6], roll: 8, fov: 27, fill: [aspect > 1.5 ? 0.62 : 0.86, 9], f: web ? 0.75 : 0.7, focus: at,
  }, aspect);
  return {
    world: W.light, cam, texture: 4096, key: { from: [-10, 14, 20], size: 3.2, e: 3.1 },
    devices: [{ t: web ? 'panel' : 'phone', screen: screens[0], p: [0, 0], glow: 0.1, lift: web ? 0.62 : 1.5 }],
    props: [],
  };
}

/** 화면 분해: 실제 화면의 카드와 단추가 층층이 떠오른다. */
function exploded({ W, screens, aspect, lifts }) {
  const web = kindOf(screens[0]) === 'web';
  const n = Math.max(1, ...screens.map((s) => depthOf(lifts[s] ?? [])));
  const gap = web ? (aspect > 2 ? 1.5 : 1.9) : 1.7;
  const d = { t: web ? 'panel' : 'phone', screen: screens[0], p: [0, 0], glow: 0.16, body: W.brand.floor, explode: { gap, body: web ? 1.5 : 1.1 } };
  const top = (n + 0.5) * gap + d.explode.body;
  // 떠오른 조각이 실제로 닿는 높이까지만 넣어 사진을 꽉 채운다
  const [w, h] = SCREEN[web ? 'web' : 'phone'];
  const list = lifts[screens[0]] ?? [];
  const lifted = list.flatMap((l, i) => {
    const z = depthOf(list.slice(0, i + 1), i) * gap * (1 + 0.16 * ((i * 2) % 3)) + d.explode.body + (l.z / 100) * 2.4;
    return [[l.x, l.y], [l.x + l.w, l.y], [l.x + l.w, l.y + l.h], [l.x, l.y + l.h]].map(([x, y]) => [(x - w / 2) / 100, (h / 2 - y) / 100, z]);
  });
  const points = [...bodyCorners(d), ...(lifted.length ? lifted : bodyCorners(d).map((p) => add(p, [0, 0, top])))];
  const cam = fit(points, {
    dir: aspect > 1.2 ? [-10, -21, 19] : [-15, -21, 23], up: [0, 0, 1], fov: 13, fill: aspect > 2 ? [0.9, 0.96] : [0.86, 0.88],
  }, aspect);
  return {
    world: { ...W.light, floor: '#f1e9e5', fill: 0.72 }, cam, denoise: 8, key: { from: [-8, 16, 34], size: 8, e: 2.9 }, devices: [d], props: [],
  };
}
/** 조각이 몇 겹인지. on이 없는 조각이 1층이다. i를 주면 그 조각의 층. */
export function depthOf(list, i) {
  const level = [];
  list.forEach((l, i) => (level[i] = l.on === undefined ? 1 : level[l.on] + 1));
  return i === undefined ? Math.max(0, ...level) : level[i];
}

/** 반사면: 어두운 유리판에 기기가 비친다. */
function reflection({ W, screens, aspect }) {
  const web = kindOf(screens[0]) === 'web';
  const world = {
    floor: '#07080a', wall: W.dark ? mix(W.deep, '#ffffff', 0.36) : mix(W.deep, '#000000', 0.06),
    device: W.dark ? '#b9bbc0' : '#24262b', key: W.dark ? '#d3d5d9' : '#33363d', sky: W.dark ? '#f4f2ef' : '#dfe6ff', fill: 0.2, accent: W.deep, gloss: true,
  };
  const devices = [];
  const props = [];
  if (web) devices.push(flat(screens[0], { open: 104, glow: 0.42, a: -7, p: [screens.length > 1 ? -2.6 : 0, 0] }));
  const rest = web ? screens.slice(1) : screens;
  const x0 = web ? 9.4 : -(rest.length - 1) * 3.2;
  rest.forEach((s, i) => {
    const [x, y] = [x0 + i * 6.4, web ? -2.6 : 0];
    devices.push(upright(s, x, y, { lean: 8, yaw: -10, glow: 0.42 }));
    props.push({ t: 'box', s: [3.2, 1.6, 3], p: [x + 0.35, y + 1.72], a: -10, color: W.deep, gloss: true });
  });
  const cam = fit(devices.flatMap(screenCorners), {
    dir: [2, -30, 4.2], up: [0, 0, 1], fov: 22, fill: web ? [0.62, 0.56] : [0.8, 0.84], center: [0, web ? 0.2 : 0.08],
  }, aspect);
  return {
    world, wall: 13, cam, devices, props, key: { from: [-18, -14, 24], to: [0, 0, 4], size: 6, e: 2.9 },
  };
}

/** 화면이 스스로 빛나는 몫을 늘리고 반사를 줄인다. 색 바닥이나 색 몸체에서 튄 빛이 흰 화면을 물들이지 않게 한다. */
const OWN = { glow: 0.66, reflect: 0.3 };

/** 나란히: 여러 대를 줄(row), 높낮이(steps), 서로 기댐(lean), 함께 보는 자리(table)로 놓는다. */
function lineup({ W, screens, aspect, shot }) {
  const phones = screens.filter((s) => kindOf(s) === 'phone');
  const webs = screens.filter((s) => kindOf(s) === 'web');
  const how = shot.arrange ?? (aspect > 2 ? 'row' : webs.length ? 'table' : phones.length === 3 ? 'lean' : 'steps');
  if (how === 'row' || (how === 'lean' && phones.length < 2)) {
    // 따로 순서를 적지 않으면 넓은 화면을 양 끝에 두고 조금 잘라 낸다
    const order = shot.screens ?? (webs.length > 1 ? [webs[0], ...phones, ...webs.slice(1)] : screens);
    let x = 0;
    const devices = order.map((s) => {
      const web = kindOf(s) === 'web';
      const w = web ? 15 : 4.16;
      const d = { t: web ? 'panel' : 'phone', screen: s, p: [x + w / 2, 0], glow: 0.22 };
      x += w + 1.84;
      return d;
    });
    const crop = !shot.screens && webs.length > 1 && phones.length > 1;
    const cam = fit((crop ? devices.slice(1, -1) : devices).flatMap(bodyCorners), {
      dir: [0, -3, 60], fov: 11.2, fill: crop ? [0.6, 0.72] : [0.94, 0.74],
    }, aspect);
    return { world: W.brand, cam, devices, props: [], key: { from: [-20, 16, 30], size: 5, e: 3.4 }, ...(W.dark && INK) };
  }
  if (how === 'lean') {
    const a = 16;
    const [s, c] = [Math.sin(a * D), Math.cos(a * D)];
    // 둥근 모서리(0.575)까지 셈해 바닥과 옆 기기에 꼭 닿게 한다
    const z = 3.775 * c + 1.505 * s + 0.575;
    const devices = phones.map((name, i) => {
      if (i === (phones.length === 2 ? -1 : 1)) return { t: 'phone', screen: name, rot: [88, 0, 0], p: [0, 0, 4.37], ...OWN };
      const side = i === 0 ? -1 : 1;
      const gap = phones.length === 2 ? 0 : 2.08;
      const far = (Math.max(0, i - 2) * 4.16) / c;
      return { t: 'phone', screen: name, rot: [88, 0, 0], spin: side * a, p: [side * (gap + 1.505 * c + 3.775 * s + 0.575 + far), -0.02, z], ...OWN };
    });
    const cam = fit(devices.flatMap(bodyCorners), {
      dir: [-3, -40, 5], up: [0, 0, 1], fov: 20, fill: [0.86, 0.74], center: [0, -0.02],
    }, aspect);
    return {
      world: { ...W.light, floor: W.brand.floor, wall: mix(W.pale, '#ffffff', 0.1), sky: '#f4f6ff', fill: 0.46 }, wall: 9, cam, devices,
      key: { from: [-20, -20, 24], to: [0, 0, 3], size: 4, e: 2.3 },
      props: [],
    };
  }
  if (how === 'table') {
    const half = Math.ceil(webs.length / 2);
    const wide = phones.length * 5.1;
    const devices = [
      ...webs.map((s, i) => {
        const left = i < half;
        const k = left ? half - 1 - i : i - half;
        const side = webs.length === 1 ? 0 : left ? -1 : 1;
        const x = webs.length === 1 ? -wide / 2 : side * (wide / 2 + 7.4 + k * 15.6);
        return { t: 'laptop', screen: s, open: 106, a: -side * 11, p: [x, 0.8 - k], glow: 0.18, shell: '#dcdad7', key: '#f0eeec' };
      }),
      ...phones.map((s, i) => upright(s, webs.length === 1 ? 7.4 - wide / 2 + 2.9 + i * 5.1 : (i - (phones.length - 1) / 2) * 5.1, -2.6, { lean: 6, z: i % 2 ? 0.8 : 1.9, glow: 0.18 })),
    ];
    const cam = fit(devices.flatMap(screenCorners), {
      dir: [0, -38, 9], up: [0, 0, 1], fov: 23, fill: [0.93, 0.7], center: [0, 0.06],
    }, aspect);
    return {
      world: { ...W.light, wall: W.pale }, wall: 9.5, cam, devices, key: { from: [-20, -16, 26], to: [0, 0, 3], size: 5, e: 3.1 },
      props: phones.map((s, i) => {
        const d = devices[webs.length + i];
        return { t: 'box', s: [4.9, 4.2, i % 2 ? 0.8 : 1.9], p: [d.p[0], -1.9], color: W.brand.floor };
      }),
    };
  }
  // steps: 높이가 다른 받침 위에 세운다
  const up = [1.6, 3, 1, 2.3, 0.7];
  const devices = screens.map((s, i) => {
    const x = (i - (screens.length - 1) / 2) * 6.4;
    return kindOf(s) === 'web'
      ? { t: 'laptop', screen: s, open: 106, p: [x * 2.6, 0], glow: 0.18 }
      : upright(s, x, -0.3, { lean: 2, yaw: -Math.sign(Math.round(x)) * 10, z: up[i % 5], glow: 0.18 });
  });
  const cam = fit(devices.flatMap(bodyCorners), {
    dir: [0, -42, 1.5], up: [0, 0, 1], fov: 20, fill: [0.72, 0.74], center: [0, 0.02], f: 1, focus: [0, -1.5, 6],
  }, aspect);
  const edge = (devices.length * 6.4) / 2;
  return {
    world: W.brand, ...(W.dark && INK), wall: 8, cam, devices, key: { from: [-20, -18, 24], to: [0, 0, 3], size: 4.5, e: 3.4 },
    props: [
      ...devices.flatMap((d, i) => (d.t === 'phone' ? [{ t: 'box', s: [5.2, 4, up[i % 5]], p: [d.p[0], 0] }] : [])),
      { t: 'arch', s: [6.4, 11, 1.6, 1.4], p: [-edge - 4.9, 5.5] }, { t: 'ball', s: [1.5], p: [-edge - 2, -3.4] },
      { t: 'stairs', s: [4, 5, 1], p: [edge + 4, -1] }, { t: 'cyl', s: [1.3, 3.4], p: [edge + 1.6, 3] },
    ],
  };
}

/** 단독 오브제: 미색 바탕에 기기 하나. */
function object({ W, screens, aspect }) {
  const web = kindOf(screens[0]) === 'web';
  const devices = [
    web
      ? { t: 'laptop', open: 118, a: 14, p: [0, 0], screen: screens[0], ...OWN, glow: 0.48 }
      : { t: 'phone', screen: screens[0], p: [0, 0], ...OWN, glow: 0.48 },
  ];
  const cam = fit(devices.flatMap(bodyCorners), web
    ? { dir: [8, -32, 31], fov: 30, fill: [0.78, 0.8] }
    : { dir: [0, -7.5, 34], roll: 16, fov: 21, fill: [0.7, 0.8] }, aspect);
  return { world: W.paper, exposure: 1.04, cut: true, cam, devices, props: [], key: { from: [-15, 13, 26], size: 4, e: 3.5 } };
}

const BUILD = { clay, material, shadow, macro, exploded, reflection, lineup, object };
const MANY = ['material', 'shadow', 'lineup', 'reflection', 'clay'];

/** 그 칸에 쓸 화면. 적지 않으면 유형과 틀에 맞는 기본값. */
export function screensOf(p, slot) {
  const { type, screens } = p.shots[slot];
  const first = playOf(p, slot)[0]?.screen;
  const base = screens ?? (type === 'lineup' ? (p.kind === 'web' ? ['web-1', 'web-2', 'phone-1', 'phone-2', 'phone-3'] : ['phone-1', 'phone-2', 'phone-3']) : [p.kind === 'web' && (first === undefined || type !== 'clay') && SLOTS[p.kind][slot] !== TALL ? 'web-1' : 'phone-1']);
  // 영상 화면은 첫 기기에 이어서 나온다. 나머지 화면은 다른 기기에 놓는다
  const played = playOf(p, slot).map((x) => x.screen);
  const list = first ? [first, ...base.filter((s) => screens && !played.includes(s))] : base;
  return MANY.includes(type) ? list : list.slice(0, 1);
}

/** 프로젝트의 한 칸 → mock.js가 그릴 장면 자료(JSON으로 옮길 수 있다). */
export function sceneOf(p, slot, { video = false } = {}) {
  const shot = p.shots[slot];
  if (!BUILD[shot?.type]) throw new Error(`${slot}: 모르는 유형이에요 → ${shot?.type}`);
  const size = SLOTS[p.kind][slot][video ? 'video' : 'size'];
  const play = playOf(p, slot);
  const lifts = { ...p.lifts };
  // 이 칸에서 고른 조각만 남긴다. 빈 배열이면 평평한 화면이다. 받침 번호(on)는 새 순서로 바꾼다
  for (const [name, picked] of Object.entries(shot.pieces ?? {})) {
    const order = [...picked].sort((a, b) => a - b);
    lifts[name] = order.map((i) => {
      const l = lifts[name][i];
      return l.on === undefined ? l : { ...l, on: order.indexOf(l.on) };
    });
  }
  const W = worldOf(p.color, p.floor);
  const s = BUILD[shot.type]({
    W, screens: screensOf(p, slot), aspect: SLOTS[p.kind][slot].size[0] / SLOTS[p.kind][slot].size[1], kind: p.kind, shot, lifts,
  });
  if (play.length) s.devices[0].play = play;
  s.world = { deep: W.deep, goods: W.goods, pale: W.pale, ...s.world };
  return { type: shot.type, size, dur: play.reduce((a, x) => a + x.t, 0), lifts, ...s };
}
