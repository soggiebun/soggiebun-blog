import { test, expect } from 'vitest';
import { toKstIso, formatDate } from '../../src/lib/format';

test('formatDate: 늘 yyyy.mm.dd', () => {
  expect(formatDate(new Date('2026-12-05T00:00:00+09:00'))).toBe('2026.12.05');
  expect(formatDate(new Date('2027-01-09T12:00:00+09:00'))).toBe('2027.01.09');
});

test('formatDate: UTC로는 전날이어도 서울 날짜로 쓴다', () => {
  expect(formatDate(new Date('2026-12-04T16:00:00Z'))).toBe('2026.12.05');
});

test('toKstIso: 같은 순간을 +09:00으로', () => {
  expect(toKstIso(new Date('2026-12-05T00:00:00Z'))).toBe('2026-12-05T09:00:00+09:00');
  expect(toKstIso(new Date('2026-12-05T00:00:00+09:00'))).toBe('2026-12-05T00:00:00+09:00');
});
