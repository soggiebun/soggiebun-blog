import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { parse } from 'yaml';
import { projectSchema, type ProjectData } from '../../src/lib/project-schema';

const DIR = 'tests/fixtures/projects';
const NAMES = ['mobile-full', 'mobile-min', 'upcoming', 'web-full', 'web-min'];
const raw = (name: string) => parse(readFileSync(`${DIR}/${name}.yaml`, 'utf8')) as Record<string, any>;
const data = (name: string): ProjectData => projectSchema.parse(raw(name)) as ProjectData;

/** 값이 있는 칸의 경로. 배열과 날짜는 더 들어가지 않는다. */
const paths = (value: object, prefix = ''): string[] =>
  Object.entries(value).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) ? paths(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

test('예시는 다섯 개이고 모두 스키마를 통과한다', () => {
  expect(readdirSync(DIR).filter((f) => f.endsWith('.yaml')).sort()).toEqual(NAMES.map((n) => `${n}.yaml`));
  for (const name of NAMES) expect(() => data(name), name).not.toThrow();
});

test('공개 예정 예시는 제목만 있다', () => {
  expect(raw('upcoming')).toEqual({ title: expect.any(String), status: 'upcoming' });
});

const shot = (p: string) => [`${p}.image`, `${p}.alt`];
const required = [
  'title',
  'status',
  'color',
  'platform',
  'summary',
  'outcome',
  'role',
  'startDate',
  'tech',
  'problem.say',
  'problem.body',
  ...shot('problem.media'),
  'approach.say',
  'approach.body',
  'result.say',
  'result.body',
  'proof.body',
];

test.each([
  ['web-min', [...required, ...shot('screens.web1'), ...shot('approach.diagram')]],
  ['mobile-min', [...required, 'titleEn', 'deck', 'kind', ...shot('screens.phone1'), ...shot('approach.media')]],
])('%s는 필수 칸만 있다(mobile-min은 영문 이름과 요약문도)', (name, expected) => {
  expect(data(name).status).toBe('published');
  expect(paths(raw(name)).sort()).toEqual(expected.sort());
});

const media = (p: string, video = false) => [...shot(p), `${p}.caption`, ...(video ? [`${p}.video`] : [])];
const common = [
  ...required.filter((p) => !p.startsWith('problem.media')),
  'deck',
  'order',
  'kind',
  'titleEn',
  'headline',
  'endDate',
  'links',
  ...['web1', 'web2', 'phone1', 'phone2', 'phone3'].flatMap((k) => shot(`screens.${k}`)),
  'heroCaption',
  ...shot('cardImage'),
  'objectImage',
  'goals.body',
  ...media('approach.diagram'),
  'choice1.title',
  'choice1.body',
  ...media('choice1.diagram'),
  'choice2.title',
  'choice2.body',
  ...media('choice2.diagram'),
  'regrets.body',
];

// 영상 칸: 웹앱형은 과제·선택 1, 모바일앱형은 목표와 제약·접근.
test.each([
  [
    'web-full',
    [
      ...common,
      ...media('problem.media', true),
      ...media('goals.media'),
      ...media('approach.media'),
      ...media('choice1.media', true),
      ...media('choice2.media'),
      'gallery.body',
      ...media('gallery.media'),
      ...media('result.media'),
    ],
  ],
  [
    'mobile-full',
    [
      ...common,
      ...media('problem.media'),
      ...media('goals.media', true),
      ...media('approach.media', true),
      ...media('choice1.media'),
      ...media('choice2.media'),
      ...media('result.media'),
    ],
  ],
])('%s는 그 틀의 모든 칸이 차 있다', (name, expected) => {
  expect(data(name).status).toBe('published');
  expect(paths(raw(name)).sort()).toEqual(expected.sort());
  expect(data(name).links.length).toBeGreaterThan(0);
});

test('틀: web-*는 웹앱형, mobile-*는 모바일앱형', () => {
  for (const name of ['web-full', 'web-min']) expect(data(name).kind).toBe('web');
  for (const name of ['mobile-full', 'mobile-min']) expect(data(name).kind).toBe('mobile');
});

test('공개 예시 네 개가 앱 네 색을 하나씩 쓴다', () => {
  const colors = NAMES.map((n) => data(n))
    .filter((p) => p.status === 'published')
    .map((p) => p.color);
  expect(colors.sort()).toEqual(['#0066CC', '#22A6AA', '#3182F6', '#F0603F']);
});

test('예시 파일은 있는 이미지와 가로챌 영상 주소만 쓴다', () => {
  for (const name of NAMES) {
    for (const url of readFileSync(`${DIR}/${name}.yaml`, 'utf8').match(/\/\S+\.(png|webp|svg|mp4)/g) ?? []) {
      expect(['/apple-touch-icon.png', '/images/portfolio/fixture.mp4']).toContain(url);
    }
  }
});
