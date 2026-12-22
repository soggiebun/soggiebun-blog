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

/** dir의 프레임을 다듬어 out에 쓴다. quads: 화면 네 귀퉁이, denoise: 잡음 제거 세기. */
export async function clean(dir, plate, out, { quads, denoise = 4.5 }) {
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
  const count = {};
  for (const [f, k] of key) {
    if (!first.has(k)) first.set(k, f);
    count[k] = (count[k] ?? 0) + 1;
  }
  // 움직이는 프레임만 잡음을 줄인다(같은 프레임이 이어지는 멈춤 구간은 이미 고품질)
  ffmpeg('-i', path.join(dir, '%04d.png'), '-start_number', '0', '-vf', `nlmeans=s=${denoise}:p=5:r=11`, path.join(`${out}-n`, '%04d.png'));
  const source = (k, f) => path.join(count[k] > 1 ? dir : `${out}-n`, f);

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
  // 화면 안은 늘 프레임 값을 쓴다
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/>${quads.map((q) => `<polygon fill="#fff" points="${q.join(' ')}"/>`).join('')}</svg>`;
  const scr = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer();
  for (let p = 0; p < w * h; p++) m[p] = Math.max(m[p], scr[p]);
  const mask = await sharp(m, { raw: { width: w, height: h, channels: 1 } }).dilate(3).blur(5).extractChannel(0).raw().toBuffer();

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
}
