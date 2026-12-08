import { test, expect } from 'vitest';
import { toKstIso } from '../../src/lib/format';

test('toKstIso: 같은 순간을 +09:00으로', () => {
  expect(toKstIso(new Date('2026-12-05T00:00:00Z'))).toBe('2026-12-05T09:00:00+09:00');
  expect(toKstIso(new Date('2026-12-05T00:00:00+09:00'))).toBe('2026-12-05T00:00:00+09:00');
});
