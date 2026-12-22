import { test, expect } from 'vitest';
import { projectSchema, type ProjectData } from '../../src/lib/project-schema';
import {
  displayName,
  fitText,
  headlineLines,
  nameBesideTitleEn,
  nextProjects,
  paragraphs,
  ogSubtitle,
  projectYear,
  sectionsOf,
  shotLayout,
  visibleProjects,
  type Project,
  type SectionKey,
  widestEms,
} from '../../src/lib/projects';

const project = (slug: string, over: Record<string, unknown> = {}): Project => ({
  ...(projectSchema.parse({ title: slug }) as ProjectData),
  slug,
  ...over,
});
const slugs = (list: Project[]) => list.map((p) => p.slug);

test('visibleProjects: 초안은 빼고, includeDrafts면 넣는다', () => {
  const all = [project('a', { status: 'published' }), project('b'), project('c', { status: 'upcoming' })];
  expect(slugs(visibleProjects(all, false))).toEqual(['a', 'c']);
  expect(slugs(visibleProjects(all, true))).toEqual(['a', 'b', 'c']);
  expect(slugs(visibleProjects([project('b')], true))).toEqual(['b']);
});

test('visibleProjects: 공개가 없으면 빈 목록', () => {
  const upcoming = [project('a', { status: 'upcoming' }), project('b')];
  expect(visibleProjects(upcoming, false)).toEqual([]);
  expect(visibleProjects([project('a', { status: 'upcoming' })], true)).toEqual([]);
});

test('visibleProjects: 순서, 같으면 slug순, 순서가 없으면 맨 뒤', () => {
  const published = (slug: string, order?: number) => project(slug, { status: 'published', order });
  const all = [published('a'), published('d', 2), published('c', 1), published('b', 2)];
  expect(slugs(visibleProjects(all, false))).toEqual(['c', 'b', 'd', 'a']);
  expect(slugs(all)).toEqual(['a', 'd', 'c', 'b']);
});

test('nextProjects: 뒤의 2개, 끝이면 처음으로, 자기는 뺀다', () => {
  const list = ['a', 'b', 'c', 'd'].map((s) => project(s));
  expect(slugs(nextProjects(list, 'c'))).toEqual(['d', 'a']);
  expect(slugs(nextProjects(list.slice(0, 2), 'a'))).toEqual(['b']);
  expect(nextProjects(list.slice(0, 1), 'a')).toEqual([]);
  expect(nextProjects(list, '없음')).toEqual([]);
});

test('sectionsOf: 글이 있는 구간만 화면 순서대로', () => {
  const p = project('a', {
    regrets: { body: '글' },
    gallery: { body: '글' },
    problem: { say: '문장' },
    choice1: { title: '제목' },
    goals: {},
    approach: { media: { image: '/a.webp', alt: '화면' } },
  });
  expect(sectionsOf(p)).toEqual(['problem', 'choice1', 'gallery', 'regrets']);
  expect(sectionsOf({ ...p, kind: 'mobile' })).toEqual(['problem', 'choice1', 'regrets']);
});

test('shotLayout: 칸별 폭과 비율', () => {
  const keys: SectionKey[] = [
    'problem',
    'goals',
    'approach',
    'choice1',
    'choice2',
    'gallery',
    'result',
    'proof',
    'regrets',
  ];
  const table = (kind: Project['kind']) => Object.fromEntries(keys.map((k) => [k, shotLayout(kind, k)]));
  expect(table('web')).toStrictEqual({
    problem: { width: 'full', ratio: '16 / 9', mobileRatio: '1 / 1' },
    goals: { width: 'mid', ratio: '1 / 1' },
    approach: { width: 'full', ratio: '16 / 9', mobileRatio: '16 / 10' },
    choice1: { width: 'mid', ratio: '4 / 5' },
    choice2: { width: 'wide', ratio: '4 / 3' },
    gallery: { width: 'full', ratio: '12 / 5', mobileRatio: '6 / 5' },
    result: { width: 'full', ratio: '16 / 9', mobileRatio: '5 / 4' },
    proof: null,
    regrets: null,
  });
  expect(table('mobile')).toStrictEqual({
    problem: { width: 'mid', ratio: '4 / 5' },
    goals: { width: 'full', ratio: '16 / 9', mobileRatio: '1 / 1' },
    approach: { width: 'mid', ratio: '4 / 5' },
    choice1: { width: 'wide', ratio: '4 / 3' },
    choice2: { width: 'full', ratio: '16 / 9', mobileRatio: '5 / 4' },
    gallery: null,
    result: { width: 'full', ratio: '16 / 9', mobileRatio: '5 / 4' },
    proof: null,
    regrets: null,
  });
});

test('paragraphs: 빈 줄로 나눈다', () => {
  expect(paragraphs('가\n나\n\n다')).toEqual(['가\n나', '다']);
  expect(paragraphs('\r\n가\r\n \r\n\r\n나\r\n')).toEqual(['가', '나']);
});

test('displayName: 영문 이름, 비면 제목', () => {
  expect(displayName({ title: '부팅', titleEn: 'Booting' })).toBe('Booting');
  expect(displayName({ title: '부팅' })).toBe('부팅');
});

test('headlineLines: 줄바꿈대로 나누고, 비면 빈 목록', () => {
  expect(headlineLines({ headline: '첫 줄\r\n둘째 줄\n' })).toEqual(['첫 줄', '둘째 줄']);
  expect(headlineLines({})).toEqual([]);
});

test('fitText: 여러 줄은 줄마다, 한 줄은 단어마다 나누고 가장 넓은 폭을 잰다', () => {
  expect(fitText(['3초씩 나누고', '하루 종일 같이'])).toEqual({
    parts: ['3초씩 나누고', '하루 종일 같이'],
    multiline: true,
    ems: widestEms(['3초씩 나누고', '하루 종일 같이']),
    wideEms: widestEms(['3초씩 나누고', '하루 종일 같이']),
    twoEms: widestEms(['3초씩 나누고', '하루 종일 같이']),
  });
  expect(fitText([' 한 줄로  쓴 표제 '])).toEqual({
    parts: ['한', '줄로', '쓴', '표제'],
    multiline: false,
    ems: widestEms(['줄로', '표제']),
    wideEms: widestEms(['한 줄로 쓴 표제']),
    twoEms: widestEms(['한 줄로', '쓴 표제']),
  });
  expect(fitText(['Booting']).twoEms).toBe(widestEms(['Booting']));
});

test('projectYear', () => {
  const year = (startDate?: string, endDate?: string) =>
    projectYear(
      project('a', {
        startDate: startDate && new Date(startDate),
        endDate: endDate && new Date(endDate),
      }),
    );
  expect(year('2026-01-01', '2026-12-31')).toBe('2026');
  expect(year('2025-12-01', '2026-02-01')).toBe('2025–2026');
  expect(year('2026-03-01')).toBe('2026–');
  expect(year()).toBe('');
});

test('projectYear: 연도는 Asia/Seoul 기준', () => {
  const at = new Date('2025-12-31T16:00:00Z'); // 서울은 2026.01.01 01시
  expect(projectYear(project('a', { startDate: at, endDate: at }))).toBe('2026');
});

test('widestEms: 가장 넓은 글의 폭(em)을 어림한다', () => {
  expect(widestEms(['두 번째', '프로젝트'])).toBeCloseTo(3.34, 2); // 실제 글꼴로 잰 폭 3.34em
  expect(widestEms(['예시로만든아주긴표제열네글자'])).toBeCloseTo(14 * 0.835, 2);
  // 실제 폭 3.26em보다 작게 어림하면 화면을 넘친다
  expect(widestEms(['Kontrip'])).toBeGreaterThanOrEqual(3.26);
});

test('nameBesideTitleEn: 영문 이름이 제목과 다를 때만 제목을 돌려준다', () => {
  expect(nameBesideTitleEn({ title: '부팅', titleEn: 'Booting' })).toBe('부팅');
  expect(nameBesideTitleEn({ title: 'Kontrip', titleEn: 'KON trip ' })).toBeNull();
  expect(nameBesideTitleEn({ title: '부팅' })).toBeNull();
});

test('ogSubtitle: 표제를 한 줄로, 비면 제목, 큰 글자와 같으면 없음', () => {
  expect(ogSubtitle({ title: '부팅', titleEn: 'Booting', headline: '3초씩 나누고\n하루 종일 같이' })).toBe('3초씩 나누고 하루 종일 같이');
  expect(ogSubtitle({ title: '부팅', headline: '3초씩 나누고' })).toBe('3초씩 나누고');
  expect(ogSubtitle({ title: '부팅', titleEn: 'Booting' })).toBe('부팅');
  expect(ogSubtitle({ title: 'Kontrip', titleEn: 'kontrip' })).toBeNull();
  expect(ogSubtitle({ title: '부팅' })).toBeNull();
});
