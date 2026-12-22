import { test, expect } from 'vitest';
import { contrast, paletteOf } from '../../src/lib/project-colors';

test('앱 네 색의 지면 색', () => {
  const rows = [
    // [deep, onDeep, pale, title]
    ['#22A6AA', '#121212', '#DCEAE8', '#121212'],
    ['#0066CC', '#FFFFFF', '#D6E0EE', '#0066CC'],
    ['#3182F6', '#121212', '#DEE4F4', '#3182F6'],
    ['#F0603F', '#121212', '#FDDFD7', '#F0603F'],
  ];
  for (const [deep, onDeep, pale, title] of rows) {
    expect(paletteOf(deep)).toEqual({
      deep: deep.toLowerCase(),
      onDeep: onDeep.toLowerCase(),
      pale: pale.toLowerCase(),
      title: title.toLowerCase(),
    });
  }
});

test('WCAG 대비', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
  expect(contrast('#ffffff', '#000000')).toBeCloseTo(21);
  expect(contrast('#22a6aa', '#121212')).toBeCloseTo(6.34, 2);
});

test.each(['#000000', '#ffffff', '#777777', '#ffd400'])('어떤 색이어도 읽힌다: %s', (deep) => {
  const p = paletteOf(deep);
  expect(contrast(p.onDeep, p.deep)).toBeGreaterThanOrEqual(4.5);
  expect(contrast('#121212', p.pale)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(p.title, '#fff7f4')).toBeGreaterThanOrEqual(3);
});
