// 정지 이미지 마감: 단독 오브제는 바탕을 종이색으로 바꾸고, 점토처럼 매끈한 장면에는 옅은 입자를 얹어 색 띠를 막는다
import fs from 'node:fs';
import path from 'node:path';
import { sharp } from './deps.mjs';

const PAPER = [255, 247, 244];

export async function finish(png, file, { cut = false, surface } = {}) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  if (cut) {
    // 네 귀퉁이 바탕 밝기를 흰색으로 맞추고 가장자리는 완전한 종이색으로 잇는다
    const n = Math.round(w / 50);
    const at = (x, y) => {
      let a = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a += data[((y + j) * w + x + i) * 3 + 1];
      return a / n / n;
    };
    const c = [at(4, 4), at(w - n - 4, 4), at(4, h - n - 4), at(w - n - 4, h - n - 4)];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [u, v] = [x / w, y / h];
        const b = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v;
        const e = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / (w * 0.09));
        for (let k = 0; k < 3; k++) {
          const i = (y * w + x) * 3 + k;
          data[i] = Math.round((1 - (1 - Math.min(1, data[i] / (b - 1.5))) * e) * PAPER[k]);
        }
      }
  } else if (!surface)
    for (let i = 0; i < data.length; i += 3) {
      const g = (Math.random() + Math.random() - 1) * 5;
      for (let k = 0; k < 3; k++) data[i + k] = Math.max(0, Math.min(255, data[i + k] + g));
    }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: cut ? 90 : 89, smartSubsample: true }).toFile(file);
  return { w, h, kb: Math.round(fs.statSync(file).size / 1024) };
}
