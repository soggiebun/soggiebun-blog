import { test, expect } from 'vitest';
import { z } from 'astro/zod';
import { postSchemaFor } from '../../src/lib/schema';

const schema = postSchemaFor(z.string());
const base = {
  title: '제목',
  description: '설명',
  topic: 'essay',
  date: new Date('2026-12-05'),
};
const source = { title: 'T', url: 'https://react.dev/x', site: 'react.dev', translatedAt: '2026-11' };

test('번역 글에 source가 없으면 실패한다', () => {
  const r = schema.safeParse({ ...base, topic: 'translation' });
  expect(r.success).toBe(false);
  if (!r.success) {
    expect(JSON.stringify(r.error.issues)).toContain('source');
    expect(r.error.issues.map((i) => i.message)).toContain('번역 글에는 source가 필요해요');
  }
});

test('번역 글에 source가 있으면 성공한다', () => {
  expect(schema.safeParse({ ...base, topic: 'translation', source }).success).toBe(true);
});

test('생각 글은 source 없이도 성공한다', () => {
  const r = schema.safeParse(base);
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.featured).toBe(false);
});

test('description 161자는 실패하고 160자 안내가 나온다', () => {
  const r = schema.safeParse({ ...base, description: '가'.repeat(161) });
  expect(r.success).toBe(false);
  if (!r.success) expect(r.error.issues.map((i) => i.message).join()).toContain('160자');
  expect(schema.safeParse({ ...base, description: '가'.repeat(160) }).success).toBe(true);
});

test('번역 아닌 글의 빈 source({})는 없는 것으로 본다', () => {
  const r = schema.safeParse({ ...base, source: {} });
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.source).toBeUndefined();
});

test('번역 글의 빈 source({})는 source 없음 오류', () => {
  const r = schema.safeParse({ ...base, topic: 'translation', source: {} });
  expect(r.success).toBe(false);
  if (!r.success) expect(r.error.issues.map((i) => i.message)).toContain('번역 글에는 source가 필요해요');
});

test('source를 일부만 채우면 실패한다', () => {
  expect(schema.safeParse({ ...base, topic: 'translation', source: { title: 'T' } }).success).toBe(false);
});
