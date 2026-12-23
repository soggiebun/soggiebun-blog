// 카메라 고정 영상: 변하지 않는 픽셀은 고품질 정지 렌더(판)로 바꾸고, 변하는 픽셀만 프레임에서 가져온다. 프레임 밝기는 판에 맞춘다.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ffmpegPath, sharp } from './deps.mjs';

export const ffmpeg = (...args) => execFileSync(ffmpegPath(), ['-y', '-loglevel', 'error', ...args]);
const raw = (x, blur) => {
  const s = sharp(x).removeAlpha();
  return (blur ? s.blur(blur) : s).raw().toBuffer({ resolveWithObject: true });
};
const isFrame = (f) => /^\d{4}\.png$/.test(f);

/** 밝은 곳을 사방으로 r만큼 넓힌다. sharp의 dilate는 거꾸로 좁혀서 쓰지 않는다. */
export function grow(m, w, h, r) {
  const pass = (src, n, lines, step, skip) => {
    const out = new Uint8Array(src.length);
    for (let l = 0; l < lines; l++)
      for (let i = 0; i < n; i++) {
        let v = 0;
        for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) v = Math.max(v, src[l * skip + k * step]);
        out[l * skip + i * step] = v;
      }
    return out;
  };
  return pass(pass(m, w, h, 1, w), h, w, w, 1);
}

/** 멈춘 구간과 맞닿은 움직이는 프레임 n장씩. held의 밝기에서 edge(바로 옆 프레임)의 밝기를 뺀 만큼을 weight로 더하면 이어진다. */
export function seams(quiet, total, n = 8) {
  const calm = new Set(quiet);
  const at = (i) => (i + total) % total;
  return quiet.flatMap((held) => [-1, 1].flatMap((dir) => {
    const out = [];
    for (let j = 0; j < n; j++) {
      const frame = at(held + dir * (j + 1));
      if (calm.has(frame)) break;
      out.push({ frame, held, edge: at(held + dir), weight: 1 - j / n });
    }
    return out;
  }));
}

/** dir의 프레임을 다듬어 out에 쓴다. quads: 화면 네 귀퉁이, quiet: 멈춘 구간의 프레임 번호, denoise: 잡음 제거 세기. */
export async function clean(dir, plate, out, { quads, quiet, denoise = 4.5 }) {
  for (const d of [out, `${out}-n`]) {
    fs.rmSync(d, { recursive: true, force: true });
    fs.mkdirSync(d, { recursive: true });
  }
  const P = await raw(plate);
  const PB = (await raw(plate, 4)).data;
  const { width: w, height: h } = P.info;
  const L = w * h * 3;
  const files = fs.readdirSync(dir).filter(isFrame).sort();
  const key = new Map(files.map((f) => [f, crypto.createHash('md5').update(fs.readFileSync(path.join(dir, f))).digest('hex')]));
  const first = new Map();
  for (const [f, k] of key) {
    if (!first.has(k)) first.set(k, f);
  }
  // 움직이는 프레임만 잡음을 줄인다(멈춘 구간은 높은 표본으로 찍어 이미 깨끗하다)
  ffmpeg('-i', path.join(dir, '%04d.png'), '-start_number', '0', '-vf', `nlmeans=s=${denoise}:p=5:r=11`, path.join(`${out}-n`, '%04d.png'));
  const calm = new Set(quiet.map((i) => key.get(files[i])));
  const source = (k, f) => path.join(calm.has(k) ? dir : `${out}-n`, f);

  // 밝기 배율(판과의 비율의 중앙값)과 픽셀별 변화량
  const gain = new Map();
  const sum = new Float32Array(L);
  const sq = new Float32Array(L);
  for (const [k, f] of first) {
    const b = (await raw(source(k, f), 4)).data;
    const r = [];
    for (let i = 0; i < L; i += 37) if (b[i] > 70 && b[i] < 235) r.push(PB[i] / b[i]);
    r.sort((a, z) => a - z);
    const g = r[r.length >> 1] || 1;
    gain.set(k, g);
    for (let i = 0; i < L; i++) {
      const v = b[i] * g;
      sum[i] += v;
      sq[i] += v * v;
    }
  }
  const N = first.size;
  const T = 0.9;
  const m = Buffer.alloc(w * h);
  for (let p = 0; p < w * h; p++) {
    let v = 0;
    for (let i = p * 3; i < p * 3 + 3; i++) v = Math.max(v, sq[i] / N - (sum[i] / N) ** 2);
    m[p] = Math.max(0, Math.min(255, ((Math.sqrt(Math.max(0, v)) - T) / T) * 255));
  }
  // 그림자 가장자리의 잡음은 점점이 흩어져 있으므로 뭉개서 지우고, 덩어리로 움직인 곳만 남긴다
  const soft = await sharp(m, { raw: { width: w, height: h, channels: 1 } }).blur(4).extractChannel(0).raw().toBuffer();
  for (let p = 0; p < w * h; p++) m[p] = soft[p] > 110 ? 255 : 0;
  // 화면 안은 늘 프레임 값을 쓴다
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/>${quads.map((q) => `<polygon fill="#fff" points="${q.join(' ')}"/>`).join('')}</svg>`;
  const scr = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer();
  for (let p = 0; p < w * h; p++) m[p] = Math.max(m[p], scr[p]);
  // 번지는 폭(흐림 5)보다 넉넉히 넓혀야 판에 있는 조각의 윤곽이 남지 않는다
  const mask = await sharp(grow(m, w, h, 14), { raw: { width: w, height: h, channels: 1 } }).blur(5).extractChannel(0).raw().toBuffer();

  for (const [k, f] of first) {
    const { data } = await raw(source(k, f));
    const g = gain.get(k);
    for (let i = 0; i < L; i++) {
      const a = mask[(i / 3) | 0] / 255;
      data[i] = Math.min(255, Math.round(data[i] * g * a + P.data[i] * (1 - a)));
    }
    await sharp(data, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 2 }).toFile(path.join(out, f));
  }
  for (const [f, k] of key) if (first.get(k) !== f) fs.copyFileSync(path.join(out, first.get(k)), path.join(out, f));
  fs.rmSync(`${out}-n`, { recursive: true, force: true });
  // 멈춘 구간은 표본이 많아 그림자 가장자리의 밝기가 조금 다르다. 넘어가는 순간이 튀지 않게 옆 프레임들의 옅은 밝기 차이만 서서히 맞춘다
  const name = (i) => path.join(out, files[i]);
  const gaps = new Map();
  const add = new Map();
  for (const { frame, held, edge, weight } of seams(quiet, files.length)) {
    const id = `${held}-${edge}`;
    if (!gaps.has(id)) {
      const [H, E] = [(await raw(name(held), 6)).data, (await raw(name(edge), 6)).data];
      gaps.set(id, Float32Array.from(H, (v, i) => Math.max(-8, Math.min(8, v - E[i]))));
    }
    add.set(frame, [...(add.get(frame) ?? []), [gaps.get(id), weight]]);
  }
  for (const [i, list] of add) {
    const { data } = await raw(name(i));
    for (let k = 0; k < L; k++) data[k] = Math.max(0, Math.min(255, Math.round(list.reduce((v, [d, w]) => v + d[k] * w, data[k]))));
    await sharp(data, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 2 }).toFile(name(i));
  }
}
