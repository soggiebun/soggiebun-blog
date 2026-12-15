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

// 초안은 공개 빌드에서 빠지므로, 쓰다 만 원문 정보 때문에 빌드가 깨지지 않게 한다.
// 편집기는 빈 칸을 저장하지 않는다(키 생략). 그래서 "일부만"은 키가 빠진 객체다.
const badSources: [string, unknown][] = [
  ['없음', undefined],
  ['{}', {}],
  ['일부', { title: 'T' }],
  ['잘못된 URL', { ...source, url: 'react.dev/x' }],
];

test.each(badSources)('초안 번역 글은 source가 %s이어도 성공하고 source는 없는 것으로 본다', (_, s) => {
  const r = schema.safeParse({ ...base, topic: 'translation', draft: true, source: s });
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.source).toBeUndefined();
});

test.each(badSources)('발행 번역 글은 source가 %s이면 실패한다', (_, s) => {
  const r = schema.safeParse({ ...base, topic: 'translation', draft: false, source: s });
  expect(r.success).toBe(false);
  if (!r.success) expect(r.error.issues.some((i) => i.path[0] === 'source')).toBe(true);
});

test('발행 번역 글의 source 없음·{}은 기존 안내 문구로 실패한다', () => {
  for (const s of [undefined, {}]) {
    const r = schema.safeParse({ ...base, topic: 'translation', draft: false, source: s });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.message)).toContain('번역 글에는 source가 필요해요');
  }
});

test('초안 번역 글의 완전한 source는 그대로 둔다', () => {
  const r = schema.safeParse({ ...base, topic: 'translation', draft: true, source });
  expect(r.success && r.data.source).toEqual(source);
});

// 편집기는 번역 아닌 글에도 원문 정보 칸을 보여 준다. 일부만 채워도 빌드는 깨지지 않게 한다.
test('번역 아닌 발행 글의 불완전한 source는 없는 것으로 본다', () => {
  const r = schema.safeParse({ ...base, source: { title: 'T' } });
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.source).toBeUndefined();
});

test('번역 아닌 글의 완전한 source는 그대로 둔다', () => {
  const r = schema.safeParse({ ...base, source });
  expect(r.success && r.data.source).toEqual(source);
});

test('빈 series(\'\')는 없는 것으로 본다 (편집기에서 "없음"을 고르면 series: \'\'로 저장된다)', () => {
  // reference('series')처럼 빈 id를 받지 않는 참조 스키마로 확인한다.
  const strict = postSchemaFor(z.string().min(1));
  const r = strict.safeParse({ ...base, series: '' });
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.series).toBeUndefined();
});

test('series 값이 있으면 그대로 둔다', () => {
  const r = schema.safeParse({ ...base, series: 'react-docs' });
  expect(r.success && r.data.series).toBe('react-docs');
});

test('thumbnail은 선택이고, 편집기가 남기는 빈 값(null, 빈 문자열)은 "없음"으로 본다', () => {
  const ok = schema.safeParse({ ...base, thumbnail: '/images/posts/a/thumbnail.png' });
  expect(ok.success && ok.data.thumbnail).toBe('/images/posts/a/thumbnail.png');
  for (const empty of [null, '']) {
    const r = schema.safeParse({ ...base, thumbnail: empty });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.thumbnail).toBeUndefined();
  }
});
