import { existsSync, readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { parse } from 'yaml';
import { projectSchema } from '../../src/lib/project-schema';

const load = () => parse(readFileSync('src/content/projects/kontrip.yaml', 'utf8')) as Record<string, any>;

test('Kontrip은 공개 조건을 모두 채운다', () => {
  const r = projectSchema.safeParse({ ...load(), status: 'published' });
  expect(r.success ? [] : r.error.issues.map((i) => i.path.join('.'))).toEqual([]);
});

test('틀, 대표색, 기간', () => {
  const raw = load();
  expect(raw).toMatchObject({ kind: 'web', color: '#22A6AA', platform: '웹', order: 1, links: [] });
  expect(raw.endDate ?? null).toBeNull();
});

test('영상 없이 정지 이미지만 쓴다', () => {
  expect(JSON.stringify(load())).not.toMatch(/"video"|\.mp4/);
});

test('YAML의 모든 이미지가 있다', () => {
  const paths = [...new Set(JSON.stringify(load()).match(/\/images\/portfolio\/kontrip\/[^"]+/g) ?? [])];
  expect(paths.length).toBeGreaterThanOrEqual(14);
  expect(paths.filter((p) => !existsSync(`public${p}`))).toEqual([]);
});

test('사진 출처를 결과 글에 적는다', () => {
  expect(load().result.body).toContain('화면 속 장소 사진 출처: 한국관광공사');
});
