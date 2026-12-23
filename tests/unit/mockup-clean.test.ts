import { expect, test } from 'vitest';
import { grow, seams } from '../../tools/mockup/lib/clean.mjs';

test('움직인 자리를 사방으로 넓힌다(좁히면 판에 있던 조각의 윤곽이 영상에 남는다)', () => {
  const [w, h] = [9, 7];
  const m = new Uint8Array(w * h);
  m[3 * w + 4] = 200;
  const out = grow(m, w, h, 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) expect(out[y * w + x], `${x},${y}`).toBe(Math.abs(x - 4) <= 2 && Math.abs(y - 3) <= 2 ? 200 : 0);
});

test('멈춘 구간과 맞닿은 움직이는 프레임만 멈춘 쪽 밝기에 맞추고, 멀어질수록 덜 맞춘다', () => {
  expect(seams([0, 1, 2, 3], 10, 2)).toEqual([
    { frame: 9, held: 0, edge: 9, weight: 1 }, // 끝에서 처음으로 이어지는 곳
    { frame: 8, held: 0, edge: 9, weight: 0.5 },
    { frame: 4, held: 3, edge: 4, weight: 1 },
    { frame: 5, held: 3, edge: 4, weight: 0.5 },
  ]);
  expect(seams([], 10, 2)).toEqual([]);
  expect(seams([0, 1, 2], 3, 2)).toEqual([]);
});
