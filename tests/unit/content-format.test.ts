import { test, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const POSTS_DIR = join(process.cwd(), 'src/content/posts');

/** 모든 글의 [파일 이름, 내용] 목록. */
function posts(): [string, string][] {
  return readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => [f, readFileSync(join(POSTS_DIR, f), 'utf-8')]);
}

/** frontmatter(YAML 객체)와 본문으로 나눈다. */
function split(src: string): { data: Record<string, unknown>; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error('frontmatter가 없어요');
  return { data: parse(m[1]) ?? {}, body: m[2] };
}

/** 코드 블록 밖에서 처음 나오는 마크다운 제목 줄. */
function firstHeading(body: string): string | undefined {
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    else if (!inFence && /^#{1,6}\s/.test(line)) return line;
  }
  return undefined;
}

test('글 파일을 읽는다', () => {
  expect(posts().length).toBeGreaterThan(0);
});

/** TranslatorNote 여는/닫는 태그가 (앞뒤 공백 말고) 다른 내용과 같은 줄에 있는 줄들. */
function badTranslatorNoteLines(src: string): string[] {
  return src
    .split(/\r?\n/)
    .filter((line) => /<\/?TranslatorNote>/.test(line))
    .filter((line) => !/^\s*<\/?TranslatorNote>\s*$/.test(line));
}

test.each([
  ['<TranslatorNote>\n역자 주\n</TranslatorNote>', 0],
  ['  <TranslatorNote>  \n역자 주\n  </TranslatorNote>\t', 0],
  ['<TranslatorNote>역자 주</TranslatorNote>', 1],
  ['<TranslatorNote>역자 주\n</TranslatorNote>', 1],
  ['<TranslatorNote>\n역자 주</TranslatorNote>', 1],
  ['앞 문장 <TranslatorNote>\n역자 주\n</TranslatorNote> 뒤 문장', 2],
])('badTranslatorNoteLines(%j) = %i줄', (src, n) => expect(badTranslatorNoteLines(src)).toHaveLength(n));

// Keystatic 편집기는 한 줄 <TranslatorNote>…</TranslatorNote>가 있는 글을 열지 못한다.
test('TranslatorNote는 여닫는 태그가 각자 한 줄에 있다', () => {
  const bad = posts().filter(([, src]) => badTranslatorNoteLines(src).length > 0).map(([f]) => f);
  expect(bad).toEqual([]);
});

// 편집기는 비어 있는 source를 `source: {}`로 저장한다. 번역 아닌 글에 원문 정보가 섞여 들어오지 않게 한다.
test('번역 아닌 글에는 source가 없거나 {}이다', () => {
  const bad = posts()
    .map(([f, src]) => [f, split(src).data] as const)
    .filter(([, d]) => d.topic !== 'translation' && d.source !== undefined)
    .filter(([, d]) => !(d.source && typeof d.source === 'object' && Object.keys(d.source).length === 0))
    .map(([f]) => f);
  expect(bad).toEqual([]);
});

// 글 제목이 이미 h1이라 본문은 ##(h2)부터 시작한다(README 규칙).
test('본문의 첫 제목은 ## 로 시작한다', () => {
  const bad = posts()
    .filter(([, src]) => {
      const h = firstHeading(split(src).body);
      return h !== undefined && !h.startsWith('## ');
    })
    .map(([f]) => f);
  expect(bad).toEqual([]);
});
