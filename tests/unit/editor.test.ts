import { test, expect } from 'vitest';
import { isEditorPath } from '../../src/lib/editor';

test.each([
  ['/keystatic', true],
  ['/keystatic/collection/posts', true],
  ['/api/keystatic/tree', true],
  ['/api/keystatic', true],
  ['/posts/keystatic-tips/', false],
  ['/keystatic-tips/', false],
  ['/', false],
])('isEditorPath(%s) = %s', (p, want) => expect(isEditorPath(p)).toBe(want));
