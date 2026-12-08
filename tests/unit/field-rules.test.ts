import { test, expect } from 'vitest';
import { z } from 'astro/zod';
import { SLUG_RE, SOURCE_URL_RE } from '../../src/lib/field-rules';
import { isValidSlug } from '../../src/lib/posts';

// 편집기(keystatic.config.tsx)와 빌드(isValidSlug)가 같은 파일 이름 규칙을 쓴다.
test.each(['my-first-post', 'a1', '이펙트', 'My Post', 'a--b', '-a', 'a-', ''])(
  'SLUG_RE와 isValidSlug가 같은 판정: %s',
  (s) => expect(SLUG_RE.test(s)).toBe(isValidSlug(s)),
);

test('SOURCE_URL_RE: 빈 값은 통과(편집기는 빈 칸을 저장하지 않는다)', () => {
  expect(SOURCE_URL_RE.test('')).toBe(true);
});

test.each(['react.dev/x', 'http:/x', 'https://', 'https://a b', 'https://[', 'ftp://a.b', 'javascript:alert(1)', 'https://a.1', 'https://xn--.com'])(
  'SOURCE_URL_RE: 빌드가 거부할 수 있는 값은 편집기에서 막는다: %s',
  (s) => expect(SOURCE_URL_RE.test(s)).toBe(false),
);

// 편집기가 통과시킨 URL은 스키마(z.string().url())도 통과해야 한다.
test.each([
  'https://react.dev/learn/you-might-not-need-an-effect',
  'http://example.com',
  'https://example.com:8080/a?b=c#d',
  'https://ko.wikipedia.org/wiki/%ED%95%9C',
  'https://ab.cd/경로',
])('SOURCE_URL_RE를 통과한 URL은 스키마도 통과한다: %s', (s) => {
  expect(SOURCE_URL_RE.test(s)).toBe(true);
  expect(z.string().url().safeParse(s).success).toBe(true);
});
