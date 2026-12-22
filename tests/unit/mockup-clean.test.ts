import { expect, test } from 'vitest';
import { grow } from '../../tools/mockup/lib/clean.mjs';

test('움직인 자리를 사방으로 넓힌다(좁히면 판에 있던 조각의 윤곽이 영상에 남는다)', () => {
  const [w, h] = [9, 7];
  const m = new Uint8Array(w * h);
  m[3 * w + 4] = 200;
  const out = grow(m, w, h, 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) expect(out[y * w + x], `${x},${y}`).toBe(Math.abs(x - 4) <= 2 && Math.abs(y - 3) <= 2 ? 200 : 0);
});
