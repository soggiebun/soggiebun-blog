import { test, expect } from 'vitest';
import { toKstIso, formatDate } from '../../src/lib/format';

test('formatDate: Asia/Seoul 기준 long·short·md', () => {
  const d = new Date('2026-12-05T00:00:00+09:00');
  expect(formatDate(d, 'long')).toBe('2026.12.05');
  expect(formatDate(d, 'short')).toBe('26.12.05');
  expect(formatDate(d, 'md')).toBe('12.05');
});

test('formatDate: UTC로는 전날이어도 서울 날짜로 쓴다', () => {
  expect(formatDate(new Date('2026-12-04T16:00:00Z'), 'long')).toBe('2026.12.05');
});

test('toKstIso: 같은 순간을 +09:00으로', () => {
  expect(toKstIso(new Date('2026-12-05T00:00:00Z'))).toBe('2026-12-05T09:00:00+09:00');
  expect(toKstIso(new Date('2026-12-05T00:00:00+09:00'))).toBe('2026-12-05T00:00:00+09:00');
});
