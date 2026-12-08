import { test, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const POSTS_DIR = join(process.cwd(), 'src/content/posts');

/** 모든 글의 [파일 이름, 내용] 목록. */
function posts(): [string, string][] {
  return readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => [f, readFileSync(join(POSTS_DIR, f), 'utf-8')]);
}

test('글 파일을 읽는다', () => {
  expect(posts().length).toBeGreaterThan(0);
});

// Keystatic 편집기는 한 줄 <TranslatorNote>…</TranslatorNote>가 있는 글을 열지 못한다.
test('TranslatorNote는 여닫는 태그가 각자 한 줄에 있다', () => {
  const bad = posts().filter(([, src]) => /<TranslatorNote>[^\r\n]/.test(src)).map(([f]) => f);
  expect(bad).toEqual([]);
});
