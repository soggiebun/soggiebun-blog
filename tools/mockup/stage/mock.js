// 장면 자료(scenes.js의 sceneOf)를 three로 만들고 패스 트레이싱으로 찍는다. render.mjs가 window의 함수를 부른다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GradientEquirectTexture, PhysicalCamera, WebGLPathTracer } from 'three-gpu-pathtracer';
import { group, mat, mesh, rad, rr, slab } from './kit.js';
import { FLOORS, FRAMES, GOODS, SHAPES, ground, plaster } from './props.js';

const U = 0.01; // 화면 1px = 0.01
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
document.body.append(renderer.domElement);
renderer.toneMapping = THREE.NeutralToneMapping;
let lost = false;
renderer.domElement.addEventListener('webglcontextlost', () => (lost = true));
const pt = new WebGLPathTracer(renderer);
pt.renderScale = 1;
pt.bounces = 5;
pt.filterGlossyFactor = 0.6;
pt.stableNoise = true;
pt.dynamicLowRes = false;
pt.rasterizeScene = false;
pt.minSamples = 0;
pt.fadeDuration = 0;
pt.renderDelay = 0;

const images = new Map();
const image = async (url) => {
  if (!images.has(url)) {
    const i = new Image();
    i.src = url;
    await i.decode();
    images.set(url, i);
  }
  return images.get(url);
};

/* ---------- 화면과 도드라진 조각 ---------- */
class Screen {
  constructor(kind, d, S) {
    const web = kind === 'web';
    this.W = web ? 1440 : 390;
    this.H = web ? 900 : 844;
    this.d = d;
    this.S = S;
    const max = S.texture ?? 2048;
    const s = (this.s = Math.min((max - 2) / Math.max(this.W, this.H), web ? 2.84 : 4.8));
    this.cv = document.createElement('canvas');
    this.cv.width = Math.round(this.W * s);
    this.cv.height = Math.round(this.H * s);
    this.cx = this.cv.getContext('2d', { willReadFrequently: true });
    this.tex = this.texture(this.cv);
    this.glow = d.glow ?? 0.12;
    this.reflect = d.reflect ?? 1; // 바깥 빛을 되비추는 몫
    const g = new THREE.ShapeGeometry(rr(this.W * U, this.H * U, (web ? 10 : 44) * U), 24);
    const [p, uv] = [g.attributes.position, g.attributes.uv];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (this.W * U) + 0.5, p.getY(i) / (this.H * U) + 0.5);
    this.g = group(new THREE.Mesh(g, this.lit(this.tex, 0.55)));
    if (d.explode) this.g.add(mesh(slab(this.W * U, this.H * U, (web ? 10 : 44) * U, 0.12, 0.02), mat('#d9d6d3', { roughness: 0.5 }), [0, 0, -0.122]));
    this.pieces = {};
  }
  texture(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  lit(map, roughness) {
    return new THREE.MeshPhysicalMaterial({ map, color: new THREE.Color().setScalar(this.reflect), roughness, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: this.glow });
  }
  async prep(names) {
    this.img = {};
    for (const n of names) this.img[n] = await image(this.S.urls[n]);
    for (const n of names) this.pieces[n] = this.build(n);
    this.draw(names[0]);
    this.show(names[0]);
  }
  /** a 화면. b를 주면 t만큼 옆으로 넘어간 상태. */
  draw(a, b, t = 0) {
    const [W, H] = [this.cv.width, this.cv.height];
    this.cx.drawImage(this.img[a], b ? -W * t : 0, 0, W, H);
    if (b) this.cx.drawImage(this.img[b], W * (1 - t), 0, W, H);
    this.tex.needsUpdate = true;
  }
  color(x, y) {
    const at = (v, max) => Math.max(0, Math.min(max - 1, Math.round(v * this.s)));
    const d = this.cx.getImageData(at(x, this.cv.width), at(y, this.cv.height), 1, 1).data;
    return new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace);
  }
  build(name) {
    const list = this.S.lifts[name] ?? [];
    const { W, H } = this;
    const up = this.d.lift ?? 1;
    this.cx.drawImage(this.img[name], 0, 0, this.cv.width, this.cv.height);
    // 조각은 자기 원본 그림을 쓴다(화면이 넘어가는 동안에도 색이 바뀌지 않게)
    const copy = document.createElement('canvas');
    copy.width = this.cv.width;
    copy.height = this.cv.height;
    copy.getContext('2d').drawImage(this.cv, 0, 0);
    const m = this.lit(this.texture(copy), 0.42);
    const out = new THREE.Group();
    const level = [];
    list.forEach((l, i) => {
      const cx = (l.x + l.w / 2 - W / 2) * U;
      const cy = (H / 2 - l.y - l.h / 2) * U;
      const z = l.z * U * up;
      const u = { l, z, cx, cy };
      let o;
      if (l.kind === 'dome') {
        const c = this.color(...(l.sample ?? [l.x + l.w / 2, l.y + l.h / 2]));
        o = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), mat(c.clone().multiplyScalar(this.reflect), { roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: c, emissiveIntensity: this.glow }));
        u.sc = [(l.w / 2) * U, (l.h / 2) * U, z];
      } else {
        const b = Math.min(0.03, z * 0.3);
        const r = l.r ?? 0;
        const g = new THREE.ExtrudeGeometry(rr(l.w * U - 2 * b, l.h * U - 2 * b, Math.max(0.01, r * U - b)), {
          depth: 1 - 0.12, bevelEnabled: true, bevelThickness: 0.12, bevelSize: b, bevelSegments: 4, curveSegments: r > 40 ? 48 : 12,
        });
        g.translate(0, 0, 0.12);
        const [p, uv] = [g.attributes.position, g.attributes.uv];
        const inset = (a, L) => (a * (L * U - 0.05)) / (L * U);
        for (let k = 0; k < p.count; k++) uv.setXY(k, (cx + inset(p.getX(k), l.w)) / (W * U) + 0.5, (cy + inset(p.getY(k), l.h)) / (H * U) + 0.5);
        if (l.bar) g.translate(0, (l.h * U) / 2, 0);
        o = new THREE.Mesh(g, m);
        u.sc = [1, 1, z];
      }
      u.level = level[i] = l.on === undefined ? 1 : level[l.on] + 1;
      o.position.set(cx, l.bar ? cy - (l.h * U) / 2 : cy, 0);
      if (this.d.explode) {
        // 조각이 떠나간 자리는 바로 바깥의 색으로 비운다
        const c = this.color(l.x - 4, l.y + l.h / 2);
        const r = l.kind === 'dome' ? Math.min(l.w, l.h) / 2 : (l.r ?? 0);
        u.hole = mesh(new THREE.ShapeGeometry(rr(l.w * U + 0.07, l.h * U + 0.07, r * U + 0.035), 24), mat(c, { roughness: 0.55, emissive: c, emissiveIntensity: this.glow }), [cx, cy, 0]);
        out.add(u.hole);
      }
      o.userData = u;
      out.add(o);
      (out.userData.ps ??= []).push(o);
    });
    out.userData.ps ??= [];
    out.visible = false;
    this.g.add(out);
    return out;
  }
  /** name의 조각을 ks(0~1)만큼 솟게 한다. spread가 있으면 층층이 띄운다. */
  show(name, ks, spread) {
    for (const [k, g] of Object.entries(this.pieces)) {
      g.visible = k === name;
      if (!g.visible) continue;
      const ps = g.userData.ps;
      const K = [];
      ps.forEach((o, i) => {
        const { sc, l, z, level, hole } = o.userData;
        const v = Math.max((K[i] = ks ? ks[i] : 1), 0.0005);
        const under = l.on === undefined ? null : ps[l.on];
        const base = under ? K[l.on] * under.userData.z * 0.98 + under.position.z : 0;
        o.visible = K[i] > 0.004;
        const tall = Math.max(sc[2] * (l.bar ? Math.min(1, v * 2) : v), 0.0005);
        if (l.kind === 'dome') o.scale.set(sc[0], sc[1], tall);
        else o.scale.set(1, l.bar ? v : 1, tall);
        const e = this.d.explode;
        const s = e ? (Array.isArray(spread) ? spread[i] : (spread ?? 1)) : 0;
        // 같은 층에서도 차례로 조금씩 높이를 달리한다
        const float = e ? s * e.gap * (1 + 0.16 * ((i * 2) % 3)) : 0;
        o.position.z = base + 0.002 + float;
        if (l.kind === 'dome' && e) o.position.z += s * tall * 0.9;
        if (hole) hole.position.z = (under ? under.position.z + 1.12 * under.userData.z * K[l.on] + 0.004 : 0.003);
      });
    }
  }
}

/* ---------- 기기 ---------- */
/** 기기의 금속 테두리. 검은 바닥에서는 비칠 것이 없어 어두워지므로 제 색을 더 낸다. */
const steel = (S) => mat('#c9ccd1', { metalness: S.sheen ? 0.45 : 0.92, roughness: 0.3 });

/** 휴대폰: 금속 테두리 → 검은 유리(베젤) → 화면. 비율은 lib/phone.mjs의 평면 틀과 같다. 카메라 구멍은 화면 그림에 있다. */
function phone(d, S) {
  const metal = d.body ? mat(d.body, { roughness: 0.5 }) : steel(S);
  const glass = d.body ? metal : mat('#08090a', { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 });
  const dark = mat('#17181b', { roughness: 0.6 });
  const g = group(
    mesh(slab(4.16, 8.7, 0.575, 0.44, 0.075, 28), metal),
    mesh(slab(4.07, 8.61, 0.53, 0.06, 0.02, 28), glass, [0, 0, 0.396]),
  );
  // 오른쪽 옆 버튼: 위가 음량, 아래가 전원
  for (const [y, h] of [[1.98, 1.09], [0.8, 0.65]]) g.add(mesh(new RoundedBoxGeometry(0.1, h, 0.17, 4, 0.045), metal, [2.075, y, 0.22]));
  if (!d.body) {
    // 안테나 띠와 아래쪽 충전 단자, 스피커 구멍
    for (const [x, y] of [[1, 3.45], [-1, 3.45], [1, -3.45], [-1, -3.45]]) g.add(mesh(new THREE.BoxGeometry(0.012, 0.045, 0.3), dark, [x * 2.077, y, 0.22]));
    g.add(mesh(new RoundedBoxGeometry(0.46, 0.02, 0.13, 4, 0.0099), dark, [0, -4.345, 0.21]));
    for (let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), dark, [0.62 + i * 0.13, -4.348, 0.21]));
  }
  const s = new Screen('phone', d, S);
  s.home = 0.4575;
  g.add(s.g);
  return { g, s };
}
function laptop(d, S) {
  const W = S.world;
  const shell = mat(d.shell ?? W.device, { roughness: 0.6 });
  const deck = mat(d.shell ?? W.device, { roughness: 0.7 });
  const key = mat(d.key ?? W.key ?? W.device, { roughness: 0.75 });
  const g = group(mesh(slab(15.1, 10, 0.42, 0.42, 0.06), shell, [0, -5.1, 0]));
  const [kw, gap] = [0.86, 0.13];
  for (let r = 0; r < 5; r++) {
    const row = r === 4 ? [1.2, 0.86, 0.86, 5.2, 0.86, 0.86, 0.86, 0.86, 0.86] : Array(13).fill(kw);
    const k = 13.4 / row.reduce((a, b) => a + b + gap, -gap);
    let x = -6.7;
    for (const w of row) {
      g.add(mesh(new RoundedBoxGeometry(w * k, 0.86, 0.1, 3, 0.045), key, [x + (w * k) / 2, -1.35 - r * 0.99, 0.45]));
      x += (w + gap) * k;
    }
  }
  g.add(mesh(slab(5, 2.9, 0.18, 0.03, 0.01), deck, [0, -8.1, 0.41]));
  const lid = group(
    mesh(slab(15.1, 9.8, 0.42, 0.2, 0.05), shell, [0, 4.95, -0.2]),
    mesh(slab(14.96, 9.66, 0.36, 0.02, 0.008), mat('#0b0b0d', { roughness: 0.45 }), [0, 4.95, 0]),
    mesh(new THREE.CylinderGeometry(0.17, 0.17, 14.2, 32), shell, [0, 0, -0.1], [0, 0, 90]),
  );
  lid.position.set(0, 0, 0.34);
  lid.rotation.x = rad(180 - (d.open ?? 112));
  const s = new Screen('web', d, S);
  s.g.position.set(0, 5.02, 0.026);
  s.home = 0.026;
  lid.add(s.g);
  g.add(lid);
  return { g, s };
}
/** 얇은 화면. 휴대폰처럼 금속 테두리 안에 검은 유리가 있다. */
function panel(d, S) {
  const metal = d.body ? mat(d.body, { roughness: 0.5 }) : steel(S);
  const g = group(mesh(slab(15.06, 9.66, 0.38, 0.34, 0.06), metal));
  if (!d.body) g.add(mesh(slab(14.94, 9.54, 0.33, 0.06, 0.02), mat('#08090a', { roughness: 0.2, clearcoat: 0.8 }), [0, 0, 0.288]));
  const s = new Screen('web', d, S);
  s.home = 0.35;
  g.add(s.g);
  return { g, s };
}

/* ---------- 장면 ---------- */
let cur;
const setPlace = (g, d) => {
  g.position.set(d.p[0], d.p[1], d.p[2] ?? 0);
  g.rotation.order = 'ZXY';
  g.rotation.set(...(d.rot ?? [0, 0, d.a ?? 0]).map(rad));
};

window.setup = async (S, w, h) => {
  const W = S.world;
  const scene = new THREE.Scene();
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  renderer.toneMappingExposure = S.exposure ?? 1;
  // Neutral은 아주 어두운 색을 더 검게 누른다. 검은 바닥은 그대로 찍는다
  renderer.toneMapping = S.linear ? THREE.LinearToneMapping : THREE.NeutralToneMapping;
  pt.textureSize.set(S.texture ?? 2048, S.texture ?? 2048);
  pt.tiles.setScalar(w * h > 5e5 ? 2 : 1);
  pt.bounces = W.gloss ? 6 : 5;

  const env = new GradientEquirectTexture(64);
  env.topColor.set(W.sky ?? '#ffffff');
  env.bottomColor.set(W.low ?? W.sky ?? '#ffffff');
  env.update();
  scene.environment = env;
  scene.environmentIntensity = W.fill ?? 0.5;
  scene.background = new THREE.Color(W.wall ?? W.floor);

  const clay = mat(W.floor, S.sheen ? { roughness: S.sheen } : {});
  if (S.surface) {
    if (S.cloth) scene.add(ground(mat('#d9cdbd'), 1)); // 천 가장자리 밖
    scene.add(await FLOORS[S.surface](S));
  } else if (W.gloss) scene.add(ground(mat(W.floor, { roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03 }), 1));
  else scene.add(ground(W.plaster ? await plaster(W.floor) : mat(W.floor, { roughness: 0.9, specularIntensity: S.sheen ? 0.3 : 1 }), 16)); // 검은 바닥은 반사광에 뿌예지지 않게
  if (S.wall !== undefined) {
    const wall = ground(W.plaster ? await plaster(W.wall) : mat(W.wall ?? W.floor, { roughness: 0.9 }), 16);
    wall.position.y = S.wall;
    wall.rotation.x = Math.PI / 2;
    scene.add(wall);
  }

  for (const p of S.props ?? []) {
    const m = p.color ? mat(p.color, p.gloss ? { roughness: 0.3, clearcoat: 0.4 } : {}) : clay;
    const o = group(p.t in GOODS && S.type !== 'clay' ? await GOODS[p.t](p, W) : SHAPES[p.t](p, m, W));
    setPlace(o, p);
    if (p.k) o.scale.setScalar(p.k);
    scene.add(o);
  }
  const screens = [];
  for (const d of S.devices) {
    const { g, s } = { laptop, panel, phone }[d.t](d, S);
    s.g.position.z = s.home;
    await s.prep([...new Set(d.play ? d.play.map((x) => x.screen) : [d.screen])]);
    s.play = d.play;
    screens.push(s);
    g.rotation.z = rad(d.spin ?? 0);
    const o = group(g);
    setPlace(o, d);
    scene.add(o);
    if (d.explode) spread(s, 1);
  }
  const V = (p) => new THREE.Vector3(...p);
  const k = S.key;
  const [from, to] = [V(k.from), V(k.to ?? [0, 0, 0])];
  const light = new THREE.RectAreaLight(k.color ?? '#fff', (k.e * from.distanceTo(to) ** 2) / k.size ** 2, k.size, k.size);
  light.position.copy(from);
  light.lookAt(to);
  scene.add(light);
  if (S.gobo) {
    const o = group(FRAMES[S.gobo.t]());
    o.position.copy(to).lerp(from, S.gobo.at);
    o.up.set(0, S.wall === undefined ? 1 : 0, S.wall === undefined ? 0 : 1);
    o.lookAt(from);
    o.children[0].scale.set(S.gobo.s ?? 1, S.gobo.s ?? 1, 1);
    if (S.gobo.turn) o.rotateZ(rad(S.gobo.turn));
    scene.add(o);
  }

  const c = S.cam;
  const cam = new PhysicalCamera(c.fov, w / h, 0.1, 500);
  cam.up.set(...c.up);
  cam.position.set(...c.pos);
  cam.lookAt(V(c.at));
  if (c.roll) cam.rotateZ(rad(c.roll));
  cam.fStop = c.f ?? 1e6;
  cam.focusDistance = V(c.focus ?? c.at).distanceTo(cam.position);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cur = { S, scene, cam, screens, w, h };
  scene.updateMatrixWorld(true);
  return covered();
};

/** 화면마다 다른 물건에 가려진 몫(0~1). 사진 밖은 세지 않는다. */
function covered() {
  const { scene, cam, screens } = cur;
  const ray = new THREE.Raycaster();
  return screens.map((s) => {
    const own = new Set();
    let top = s.g;
    while (top.parent && top.parent !== scene) top = top.parent;
    top.traverse((o) => own.add(o));
    const others = [];
    scene.traverse((o) => o.isMesh && !own.has(o) && others.push(o));
    let [seen, hit] = [0, 0];
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const v = new THREE.Vector3(((i + 0.5) / 12 - 0.5) * s.W * U, ((j + 0.5) / 12 - 0.5) * s.H * U, 0.05);
        s.g.localToWorld(v);
        const q = v.clone().project(cam);
        if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue;
        seen++;
        ray.set(cam.position, v.clone().sub(cam.position).normalize());
        ray.far = v.distanceTo(cam.position) - 0.1;
        if (ray.intersectObjects(others, false).length) hit++;
      }
    return seen ? hit / seen : 0;
  });
}

/* ---------- 영상 ---------- */
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const back = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2);
const PRESS = 0.42;
const SINK = 0.34;
const SLIDE = 0.46;
const RISE = 0.5;
const GAP = 0.045;

/** 화면 분해: 층을 k(0~1, 조각마다 달라도 된다)만큼 벌린다. */
function spread(s, k) {
  const ps = s.pieces[s.name ?? s.d.screen].userData.ps;
  const ks = ps.map((_, i) => (typeof k === 'function' ? k(i, ps.length) : k));
  const base = typeof k === 'function' ? k(-1, ps.length) : k;
  s.g.position.z = s.home + 0.125 + s.d.explode.body * base;
  s.show(s.name ?? s.d.screen, undefined, ks);
}
/** 층이 벌어진 채로 시작해 모였다가 다시 벌어진다. 멈춰 있으면 참. */
function seekExploded(s, t) {
  const P = s.play;
  const total = P.reduce((a, p) => a + p.t, 0);
  let u = ((t % total) + total) % total;
  let i = 0;
  while (u >= P[i].t) u -= P[i++].t;
  const T = P[i].t;
  const [close, shut, open] = [1.05, 0.75, 1.35];
  const at = T - close - shut - open; // 벌어진 채 머무는 시간
  const n = s.pieces[P[i].screen].userData.ps.length;
  const late = Math.min(0.03, 0.3 / Math.max(1, n));
  const folded = u >= at + close;
  const name = folded && u >= at + close + shut / 2 ? P[(i + 1) % P.length].screen : P[i].screen;
  if (s.name !== name) {
    s.name = name;
    s.draw(name);
  }
  spread(s, (j) => {
    if (u < at) return 1;
    // 위층이 먼저 내려오고, 아래층이 먼저 올라간다
    if (u < at + close + 0.02) return 1 - ease((u - at - (n - 1 - Math.max(j, 0)) * late) / (close - 0.3));
    if (u < at + close + shut) return 0;
    return ease((u - at - close - shut - (Math.max(j, -1) + 1) * late) / (open - 0.35));
  });
  return u < at || (u >= at + close && u < at + close + shut && P.length === 1);
}
/** 눌림 → 가라앉음 → 옆으로 넘어감 → 새 조각이 솟음. 멈춰 있으면 참. */
function seekPlay(s, t) {
  const P = s.play;
  const total = P.reduce((a, p) => a + p.t, 0);
  let u = ((t % total) + total) % total;
  let i = 0;
  while (u >= P[i].t) u -= P[i++].t;
  const [a, b] = [P[i], P[(i + 1) % P.length]];
  const end = a.t - (PRESS + SINK + SLIDE);
  const ps = s.pieces[a.screen].userData.ps;
  if (u < end) {
    s.draw(a.screen);
    s.show(a.screen, ps.map((_, j) => back((u - j * GAP) / RISE)));
    return u >= RISE + ps.length * GAP;
  }
  if (u < end + PRESS + SINK) {
    const v = u - end;
    s.draw(a.screen);
    s.show(a.screen, ps.map((o) => (o.userData.l.tap ? 1 - 0.72 * Math.sin(Math.PI * Math.min(1, v / PRESS)) : 1) * (1 - ease((v - PRESS) / SINK))));
    return false;
  }
  s.draw(a.screen, b.screen, ease((u - end - PRESS - SINK) / SLIDE));
  s.show('none');
  return false;
}
window.seek = (t) => {
  const still = cur.screens.filter((s) => s.play).map((s) => (s.d.explode ? seekExploded(s, t) : seekPlay(s, t)));
  cur.scene.updateMatrixWorld(true);
  return still.every(Boolean);
};

/* ---------- 찍기 ---------- */
const tick = () => new Promise((r) => {
  const c = new MessageChannel();
  c.port1.onmessage = r;
  c.port2.postMessage(0);
});
window.trace = async (spp) => {
  // 보이지 않는 조각은 광선에서도 빼야 하므로 장면에서 잠시 뗀다
  const off = [];
  cur.scene.traverse((o) => o.visible || off.push([o, o.parent]));
  off.forEach(([o, p]) => p.remove(o));
  pt.setScene(cur.scene, cur.cam);
  off.forEach(([o, p]) => p.add(o));
  // 라이브러리는 다시 찍을 때 표본을 섞지 않은 순서로 되돌려 한쪽으로 치우친다(두 번째 렌더링부터 밝기가 달라진다).
  // 표본을 새로 만들게 해서 늘 첫 렌더링과 똑같이 찍는다
  const noise = pt._pathTracer.material.stratifiedTexture;
  noise.init(1, 1);
  noise.generator.seed = 0;
  pt.renderSample();
  while (pt.samples > 1.5) {
    await tick();
    pt.renderSample();
  }
  const gl = renderer.getContext();
  const pixel = new Uint8Array(4);
  while (pt.samples < spp - 0.01) {
    if (lost) throw new Error('그래픽 장치가 끊겼어요. 같은 명령을 다시 실행해 주세요');
    pt.renderSample();
    if (pt.isCompiling) await new Promise((r) => setTimeout(r, 60));
    else {
      // 일을 조금씩 끝내며 간다. 2초 넘게 몰아 주면 윈도우가 그래픽 장치를 끊는다
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      await tick();
    }
  }
};
/** 화면마다 사진 속 네 귀퉁이(px). 분해 장면은 떠오른 층까지 넣는다. */
window.quads = () =>
  cur.screens.map((s) =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const v = new THREE.Vector3((a * s.W * U) / 2, (b * s.H * U) / 2, 0);
      s.g.localToWorld(v);
      v.project(cur.cam);
      return [((v.x + 1) / 2) * cur.w, ((1 - v.y) / 2) * cur.h];
    }),
  );
/** 소품과 그림자가 없는 바닥의 사진 좌표(px) 목록. 바닥색을 잴 때 쓴다. */
window.openFloor = () => {
  const { scene, cam, S, w, h } = cur;
  const all = [];
  scene.traverse((o) => o.isMesh && all.push(o));
  const [first, things] = [all.find((o) => o.geometry.type === 'PlaneGeometry'), all.filter((o) => o.geometry.type !== 'PlaneGeometry')];
  const ray = new THREE.Raycaster();
  const from = new THREE.Vector3(...S.key.from);
  const out = [];
  for (let x = 6; x < w; x += 12)
    for (let y = 6; y < h; y += 12) {
      ray.far = Infinity;
      ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
      const hit = ray.intersectObject(first)[0];
      if (!hit || ray.intersectObjects(things)[0]?.distance < hit.distance) continue;
      const dirs = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => new THREE.Vector3(from.x + a, from.y + b, from.z).sub(hit.point).normalize());
      dirs.push(...[0, 1, 2, 3].map((k) => new THREE.Vector3(Math.cos(k * 1.57), Math.sin(k * 1.57), 0.5).normalize()));
      const free = dirs.every((d, i) => {
        ray.set(hit.point.clone().add(new THREE.Vector3(0, 0, 0.02)), d);
        ray.far = i < 5 ? 100 : 1.5;
        return !ray.intersectObjects(things).length;
      });
      if (free) out.push([x, y]);
    }
  return out;
};
window.grab = () => renderer.domElement.toDataURL('image/png');
window.gpu = () => {
  const g = renderer.getContext();
  return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
};
window.ready = true;
