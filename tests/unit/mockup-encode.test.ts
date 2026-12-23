import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { expect, test } from 'vitest';
import { ffmpegPath } from '../../tools/mockup/lib/deps.mjs';
import { encode } from '../../tools/mockup/lib/encode.mjs';
import { corners } from '../../tools/mockup/lib/flicker.mjs';

const ready = (() => {
  try {
    return existsSync(ffmpegPath());
  } catch {
    return false; // 블로그만 설치한 곳에는 목업 패키지가 없다
  }
})();

test.skipIf(!ready)('영상의 밝기가 프레임과 같다(정지 화면에서 영상으로 넘어갈 때 색이 튀지 않는다)', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mockup-'));
  try {
    for (const [i, c] of [[236, 236, 236], [34, 166, 170], [240, 96, 63]].entries()) {
      const at = path.join(dir, String(i));
      mkdirSync(at);
      for (let f = 0; f < 3; f++)
        await sharp({ create: { width: 640, height: 360, channels: 3, background: { r: c[0], g: c[1], b: c[2] } } }).png().toFile(path.join(at, `000${f}.png`));
      encode(at, path.join(dir, `${i}.mp4`));
      const mean = (c[0] + c[1] + c[2]) / 3;
      for (const v of corners(path.join(dir, `${i}.mp4`))[0]) expect(Math.abs(v - mean)).toBeLessThan(1.5);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30_000);
