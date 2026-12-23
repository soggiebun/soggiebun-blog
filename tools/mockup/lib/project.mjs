// project.json 읽기, 검사, 출력 경로
import fs from 'node:fs';
import path from 'node:path';
import { ARRANGES, GOBOS, PROPS, SCREEN, SLOTS, SURFACES, TYPES, kindOf, playOf, screensOf } from '../stage/scenes.js';

export { playOf };
export const ROOT = path.resolve(import.meta.dirname, '..');
export const WORK = path.join(ROOT, '.work');
const PUBLIC = path.resolve(ROOT, '../../public/images/portfolio');
const isSample = (slug) => slug.startsWith('sample-');

/** PNG 머리말에서 크기를 읽는다. */
function pngSize(file) {
  const fd = fs.openSync(file, 'r');
  const b = Buffer.alloc(24);
  fs.readSync(fd, b, 0, 24, 0);
  fs.closeSync(fd);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** 프로젝트 설정과 캡처 목록. screens는 { 'web-1': { w, h } } 꼴이다. */
export function loadProject(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`slug는 영문 소문자, 숫자, 붙임표(-)로만 적어요: ${slug}`);
  const dir = path.join(ROOT, 'projects', slug);
  const file = path.join(dir, 'project.json');
  if (!fs.existsSync(file)) throw new Error(`설정이 없어요: ${file}`);
  const shots = path.join(dir, 'screens');
  const screens = {};
  for (const f of fs.existsSync(shots) ? fs.readdirSync(shots) : []) {
    const name = /^((?:web|phone)-[1-9]\d*)\.png$/.exec(f)?.[1];
    if (name) screens[name] = pngSize(path.join(shots, f));
  }
  return { project: { ...JSON.parse(fs.readFileSync(file, 'utf8')), slug }, screens };
}

/** 편집기가 저장하는 경로와 같은 출력 경로. 견본은 .work/out에 둔다. */
export function outputOf(slug, slot, kind = 'image') {
  const base = path.join(isSample(slug) ? path.join(WORK, 'out') : PUBLIC, slug);
  if (slot === 'objectImage') return path.join(base, 'objectImage.webp');
  return path.join(base, slot, 'media', kind === 'video' ? 'video.mp4' : 'image.webp');
}

/** "섞는 규칙"을 어긴 이유. */
export function mixProblems(kind, shots) {
  const order = Object.keys(SLOTS[kind] ?? {}).filter((s) => s !== 'objectImage' && shots[s]);
  const types = order.map((s) => shots[s].type);
  const out = [];
  types.forEach((t, i) => {
    if (i && t === types[i - 1]) out.push(`${order[i - 1]}와 ${order[i]}에 같은 유형(${t})이 이어져요`);
  });
  const clay = order.filter((s) => shots[s].type === 'clay');
  if (clay.length > 1) out.push(`점토 세트는 한 번만 써요: ${clay.join(', ')}`);
  const n = new Set(types).size;
  const least = Math.min(5, order.length);
  if (n < least) out.push(`유형이 ${n}가지예요. 목업이 ${order.length}장이면 ${least}가지 이상 써요`);
  return out;
}

const SHOT_KEYS = ['type', 'surface', 'props', 'shadow', 'screens', 'arrange', 'focus', 'pieces'];
/** 특정 유형에서만 쓰는 항목. */
const ONLY = { surface: 'material', props: 'material', shadow: 'shadow', arrange: 'lineup', focus: 'macro', pieces: 'exploded' };
const LIFT_KEYS = ['kind', 'x', 'y', 'w', 'h', 'r', 'z', 'on', 'tap', 'sample', 'bar'];

/** 설정의 잘못을 모두 모아 돌려준다. 비어 있으면 통과. */
export function checkProject(p, screens) {
  const out = [];
  const sample = isSample(p.slug ?? '');
  const slots = SLOTS[p.kind];
  if (!slots) return [`kind는 web이나 mobile이어야 해요: ${p.kind}`];
  if (!/^#[0-9a-f]{6}$/i.test(p.color ?? '')) out.push(`color는 #rrggbb로 적어요: ${p.color}`);
  const has = (name, where) => {
    if (!screens[name]) out.push(`${where}: 화면이 없어요 → screens/${name}.png`);
    return Boolean(screens[name]);
  };
  const known = (name, list, where, what) => {
    if (!list.includes(name)) out.push(`${where}: 모르는 ${what}이에요 → ${name} (${list.join(', ')})`);
  };

  for (const [name, { w, h }] of Object.entries(screens)) {
    const [W, H] = SCREEN[kindOf(name)];
    if (Math.abs(w / h / (W / H) - 1) > 0.01) out.push(`${name}: 비율이 달라요. ${W}×${H} 화면을 캡처해요 (${w}×${h})`);
    else if (!sample && w < W * 2) out.push(`${name}: 2배 이상으로 캡처해요 (${w}×${h})`);
  }

  for (const [name, list] of Object.entries(p.lifts ?? {})) {
    if (!has(name, 'lifts')) continue;
    const [W, H] = SCREEN[kindOf(name)];
    list.forEach((l, i) => {
      const at = `lifts.${name} ${i}번`;
      for (const k of Object.keys(l)) if (!LIFT_KEYS.includes(k)) out.push(`${at}: 모르는 항목이에요 → ${k}`);
      if (l.kind !== 'box' && l.kind !== 'dome') out.push(`${at}: kind는 box나 dome이에요 → ${l.kind}`);
      if (![l.x, l.y, l.w, l.h, l.z].every(Number.isFinite) || l.w <= 0 || l.h <= 0 || l.z <= 0)
        return out.push(`${at}: x, y, w, h, z를 숫자로 적어요`);
      if (l.x < 0 || l.y < 0 || l.x + l.w > W || l.y + l.h > H)
        out.push(`${at}: 화면(${W}×${H}) 밖이에요 (x ${l.x}, y ${l.y}, w ${l.w}, h ${l.h})`);
      if (l.on !== undefined && !(Number.isInteger(l.on) && l.on >= 0 && l.on < i))
        out.push(`${at}: on은 앞에 적은 조각의 번호예요 → ${l.on}`);
      if (l.sample && !(l.sample[0] >= 0 && l.sample[0] < W && l.sample[1] >= 0 && l.sample[1] < H))
        out.push(`${at}: sample이 화면 밖이에요 → ${l.sample}`);
    });
  }

  const shots = p.shots ?? {};
  if (!Object.keys(shots).length) out.push(`shots에 찍을 칸을 하나 이상 적어요 (${Object.keys(slots).join(', ')})`);
  for (const [slot, s] of Object.entries(shots)) {
    const at = `shots.${slot}`;
    if (!slots[slot]) {
      out.push(`${at}: ${p.kind}에 없는 칸이에요 (${Object.keys(slots).join(', ')})`);
      continue;
    }
    for (const k of Object.keys(s)) if (!SHOT_KEYS.includes(k)) out.push(`${at}: 모르는 항목이에요 → ${k}`);
    known(s.type, TYPES, at, '유형');
    if (s.surface) known(s.surface, SURFACES, at, '재질');
    if (s.shadow) known(s.shadow, GOBOS, at, '그림자');
    if (s.arrange) known(s.arrange, ARRANGES, at, '배열');
    for (const x of s.props ?? []) known(x, PROPS, at, '소품');
    // 적은 화면과, 적지 않아 기본값으로 쓰이는 화면을 함께 본다
    const used = TYPES.includes(s.type) && s.screens?.length !== 0 ? screensOf(p, slot) : [];
    for (const x of new Set([...(s.screens ?? []), ...used])) has(x, at);
    for (const [k, type] of Object.entries(ONLY))
      if (s[k] !== undefined && s.type !== type && TYPES.includes(s.type)) out.push(`${at}: ${k}는 ${type}에서만 써요 (지금 ${s.type})`);
    const isGroup = s.pieces !== null && typeof s.pieces === 'object' && !Array.isArray(s.pieces);
    if (s.pieces !== undefined && !isGroup) out.push(`${at}: pieces는 화면마다 조각 번호를 묶어 적어요 → { "web-1": [0, 1] }`);
    // 이 칸의 사진과 영상에 나오는 화면
    const shown = new Set([...used, ...(used.length ? playOf(p, slot).map((x) => x.screen) : [])]);
    for (const [name, picked] of Object.entries(isGroup ? s.pieces : {})) {
      if (shown.size && !shown.has(name)) {
        out.push(`${at}: pieces의 ${name}은 이 칸에 나오지 않는 화면이에요 (나오는 화면: ${[...shown].join(', ')})`);
        continue;
      }
      if (!Array.isArray(picked)) {
        out.push(`${at}: pieces의 ${name}은 조각 번호를 [0, 1]처럼 배열로 적어요 → ${JSON.stringify(picked)}`);
        continue;
      }
      const list = p.lifts?.[name] ?? [];
      for (const i of picked) {
        if (!list[i]) out.push(`${at}: pieces의 ${name} ${i}번 조각이 lifts에 없어요`);
        else if (list[i].on !== undefined && !picked.includes(list[i].on)) out.push(`${at}: ${name} ${i}번을 띄우려면 받침 ${list[i].on}번도 pieces에 적어요`);
      }
    }
    if (s.focus) {
      const [W, H] = SCREEN[kindOf(used[0])] ?? [0, 0];
      if (!(s.focus[0] >= 0 && s.focus[0] <= W && s.focus[1] >= 0 && s.focus[1] <= H)) out.push(`${at}: focus가 화면 밖이에요 → ${s.focus}`);
    }
    if (s.screens && !s.screens.length) out.push(`${at}: screens가 비어 있어요`);
  }

  for (const [slot, list] of Object.entries(p.play ?? {})) {
    const at = `play.${slot}`;
    if (!slots[slot] || slot === 'objectImage') {
      out.push(`${at}: 영상을 넣을 수 없는 칸이에요 (${Object.keys(slots).filter((x) => x !== 'objectImage').join(', ')})`);
      continue;
    }
    if (!shots[slot]) {
      out.push(`${at}: 영상을 넣으려면 shots에도 ${slot} 칸을 적어요`);
      continue;
    }
    const names = list.map((x) => (typeof x === 'string' ? x : x.screen));
    if (!names.length) out.push(`${at}: 화면을 적어요`);
    names.forEach((n) => has(n, at));
    if (new Set(names.map((n) => kindOf(n))).size > 1) out.push(`${at}: 같은 종류의 화면끼리만 이어져요 (${names.join(', ')})`);
    if (names.length === 1 && shots[slot].type !== 'exploded') out.push(`${at}: 화면이 두 장 이상이어야 해요. 한 장은 화면 분해만 돼요`);
    if (!TYPES.includes(shots[slot].type) || !names.length) continue;
    const total = playOf(p, slot).reduce((a, x) => a + x.t, 0);
    if (!(total >= 6 && total <= 10.2 + 1e-6)) out.push(`${at}: 영상은 6~10.2초예요 (지금 ${total.toFixed(1)}초)`);
  }
  if (!sample) out.push(...mixProblems(p.kind, shots));
  return out;
}
