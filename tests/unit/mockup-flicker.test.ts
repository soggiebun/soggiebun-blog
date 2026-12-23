import { expect, test } from 'vitest';
import { bare, flicker } from '../../tools/mockup/lib/flicker.mjs';

test('바탕 밝기가 이웃 프레임보다 튀면 그 프레임 번호와 폭을 알려 준다', () => {
  const calm = [100, 90, 80, 70];
  const dark = [100, 87, 80, 70];
  expect(flicker([calm, calm, dark, dark])).toEqual([
    { frame: 0, by: 3 }, // 마지막에서 처음으로 돌아올 때
    { frame: 2, by: 3 },
  ]);
});

test('천천히 변하거나 거의 같으면 알리지 않는다', () => {
  expect(flicker([[100], [100.3], [100.6], [100.3]])).toEqual([]);
  expect(flicker([])).toEqual([]);
});

test('그림자가 지나가며 여러 프레임에 걸쳐 변하는 것은 튐이 아니고, 한 장만 튀는 것은 잡는다', () => {
  expect(flicker([[100], [100.3], [101], [101.8], [102.4], [102.7], [102.4], [101.7], [100.9], [100.3]])).toEqual([]);
  expect(flicker([[100], [100], [102], [100], [100]]).map((x: { frame: number }) => x.frame)).toEqual([2, 3]);
});

test('기기 화면이 걸친 귀퉁이는 재지 않는다(화면이 바뀌는 것은 튐이 아니다)', () => {
  const phone = [[150, 130], [400, 60], [720, 880], [300, 900]];
  expect(bare([phone], 720, 900)).toEqual([0, 1, 2]);
  expect(bare([], 720, 900)).toEqual([0, 1, 2, 3]);
});
