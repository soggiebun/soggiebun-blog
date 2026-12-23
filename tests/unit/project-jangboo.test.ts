import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { projectSchema } from '../../src/lib/project-schema';

const FILE = 'src/content/projects/jangboo.yaml';
const IMAGES = '/images/portfolio/jangboo/';
const TOOLS = 'tools/mockup/projects/jangboo';
const PLAN = 'docs/superpowers/plans/2026-12-23-portfolio-jangboo.md';
const PHONE = /01[016789][-. ]?\d{3,4}[-. ]?\d{4}/;
const raw = () => readFileSync(FILE, 'utf8');
const data = () => parse(raw());

/** 값이 글인 칸을 모두 [칸 경로, 값]으로 편다. */
function leaves(value: unknown, path: string[] = []): [string, string][] {
  if (typeof value === 'string') return [[path.join('/'), value]];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => leaves(child, [...path, key]));
}

describe('떡집 대목 장부', () => {
  it('규칙을 통과하고 기본 값이 맞다', () => {
    const result = projectSchema.safeParse(data());
    expect(result.error?.issues).toBeUndefined();
    expect(data()).toMatchObject({ kind: 'web', color: '#3182F6', order: 3 });
  });

  it('공개해도 통과한다', () => {
    const result = projectSchema.safeParse({ ...data(), status: 'published' });
    expect(result.error?.issues).toBeUndefined();
  });

  it('정한 네 칸에만 목업이 있다', () => {
    const d = data();
    expect(Object.keys(d).filter((key) => d[key]?.media)).toEqual(['goals', 'approach', 'choice1', 'gallery']);
  });

  it('글이 모두 있다', () => {
    const d = data();
    for (const key of ['problem', 'goals', 'approach', 'choice1', 'choice2', 'gallery', 'result', 'proof', 'regrets']) {
      expect(d[key]?.body, key).toMatch(/\S/);
    }
    for (const key of ['problem', 'approach', 'result']) expect(d[key].say, key).toMatch(/\S/);
    for (const key of ['choice1', 'choice2']) expect(d[key].title, key).toMatch(/\S/);
  });

  it('연결한 파일이 모두 있고 이름이 칸 경로와 같다', () => {
    const files = leaves(data()).filter(([, value]) => /\.(webp|png|svg|mp4|jpe?g)$/.test(value));
    expect(files.map(([path]) => path).sort()).toEqual([
      'approach/diagram/image',
      'approach/media/image',
      'choice1/diagram/image',
      'choice1/media/image',
      'choice2/diagram/image',
      'gallery/media/image',
      'goals/media/image',
      'screens/phone1/image',
      'screens/phone2/image',
      'screens/phone3/image',
      'screens/web1/image',
      'screens/web2/image',
    ]);
    for (const [path, value] of files) {
      expect(value.replace(/\.\w+$/, '')).toBe(IMAGES + path);
      expect(existsSync(`public${value}`), value).toBe(true);
    }
  });

  it('전화번호와 확인 표시가 없다', () => {
    expect(raw()).not.toMatch(PHONE);
    expect(raw()).not.toContain('사용자에게 확인');
  });

  it('함께 공개되는 제작 파일에 실제 번호, 주소, 키가 없다', () => {
    const files = readdirSync(TOOLS, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(html|svg|mjs|json|css|patch)$/.test(f));
    expect(files.length).toBeGreaterThan(5);
    expect(files.filter((f) => f.endsWith('.patch'))).toEqual([]);
    for (const text of [PLAN, ...files.map((f) => `${TOOLS}/${f}`)].map((f) => readFileSync(f, 'utf8'))) {
      // 010-0000-01xx는 지어낸 예시 번호다
      const phones = (text.match(new RegExp(PHONE, 'g')) ?? []).filter((n) => !/^010-0000-01\d\d$/.test(n));
      expect(phones).toEqual([]);
      expect(text).not.toMatch(/docs\.google\.com|\.supabase\.co|eyJ[\w-]{10}|sb_(secret|publishable)_/);
    }
  });
});
