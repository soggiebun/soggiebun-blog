import { test, expect } from 'vitest';
import {
  visiblePosts,
  sortByDateDesc,
  pickLeads,
  latestByTopic,
  countByTopic,
  numberPosts,
  readingMinutes,
  coverText,
  pickActiveSeries,
  seriesForList,
  seriesNeighbors,
  isValidSlug,
  type PostMeta,
  type SeriesMeta,
} from '../../src/lib/posts';
import { make } from './helpers';

const d = (md: string) => new Date(`2026-${md.replace('.', '-')}T00:00:00+09:00`);

test('pickLeads: featured 최신순 최대 5편, 없으면 최신 1편, 글이 없으면 빈 배열', () => {
  const fs = ['11.01', '11.05', '11.10', '11.15', '11.20', '11.25'].map((md, i) =>
    make({ slug: `f${i}`, featured: true, date: d(md) }),
  );
  const c = make({ slug: 'c', date: d('12.05') });
  expect(pickLeads([...fs, c]).map((p) => p.slug)).toEqual(['f5', 'f4', 'f3', 'f2', 'f1']);
  expect(pickLeads([fs[0], fs[1], c], 5).map((p) => p.slug)).toEqual(['f1', 'f0']);
  expect(pickLeads([fs[0], c].map((p) => ({ ...p, featured: false }))).map((p) => p.slug)).toEqual(['c']);
  expect(pickLeads([])).toEqual([]);
});

test('sortByDateDesc: 같은 날짜면 slug 오름차순', () => {
  const x = make({ slug: 'b', date: d('12.01') });
  const y = make({ slug: 'a', date: d('12.01') });
  const z = make({ slug: 'c', date: d('12.02') });
  expect(sortByDateDesc([x, y, z]).map((p) => p.slug)).toEqual(['c', 'a', 'b']);
});

test('latestByTopic: 주제마다 최신 3편, 글 없는 주제는 빈 배열', () => {
  const posts = ['11.01', '11.02', '11.03', '11.04', '11.05'].map((m) =>
    make({ topic: 'study', date: d(m) }),
  );
  const r = latestByTopic(posts);
  expect(r.essay).toEqual([]);
  expect(r.study).toHaveLength(3);
  expect(r.study[0].date).toEqual(d('11.05'));
});

test('countByTopic: 네 주제 키가 항상 있다', () => {
  const posts = [make({ topic: 'study' }), make({ topic: 'study' }), make({ topic: 'translation' })];
  expect(countByTopic(posts)).toEqual({ study: 2, devlog: 0, translation: 1, essay: 0 });
});

test('numberPosts: 가장 오래된 글이 1번, 결과는 최신순', () => {
  const posts = [make({ date: d('11.01') }), make({ date: d('11.03') }), make({ date: d('11.02') })];
  expect(numberPosts(posts).map((p) => p.no)).toEqual([3, 2, 1]);
});

test('visiblePosts: draft는 includeDrafts=false면 빠진다', () => {
  const posts = [make(), make({ draft: true })];
  expect(visiblePosts(posts, false)).toHaveLength(1);
  expect(visiblePosts(posts, true)).toHaveLength(2);
});

test('readingMinutes: 한글 500자=1분, 영어 200단어=1분, 코드블록 제외, 최소 1', () => {
  expect(readingMinutes('가'.repeat(1500))).toBe(3);
  expect(readingMinutes('word '.repeat(400))).toBe(2);
  expect(readingMinutes('')).toBe(1);
  expect(readingMinutes('```\n' + 'x '.repeat(5000) + '\n```')).toBe(1);
});

test('coverText: cover가 있으면 그대로, 없으면 제목의 콜론 앞부분, 16자 넘으면 15자+…', () => {
  expect(coverText({ title: 'React 공식 문서: You Might Not Need an Effect' })).toBe('React 공식 문서');
  expect(coverText({ title: '가'.repeat(20) })).toBe('가'.repeat(15) + '…');
  expect(coverText({ title: 'x', cover: 'Effect\n없이.' })).toBe('Effect\n없이.');
  // 콜론 앞부분이 비면 제목 전체
  expect(coverText({ title: ': 제목' })).toBe(': 제목');
  expect(coverText({ title: '：짧은 글' })).toBe('：짧은 글');
});

test('pickActiveSeries: 진행 중 시리즈 중 최근 글이 가장 최신인 것, 없으면 null', () => {
  const sA: SeriesMeta = { slug: 'a', title: 'A', description: '', status: 'ongoing' };
  const sB: SeriesMeta = { slug: 'b', title: 'B', description: '', status: 'ongoing' };
  const sC: SeriesMeta = { slug: 'c', title: 'C', description: '', status: 'complete' };
  const posts = [
    make({ series: 'a', seriesOrder: 1, date: d('11.10') }),
    make({ series: 'a', seriesOrder: 2, date: d('11.16') }),
    make({ series: 'b', seriesOrder: 1, date: d('12.01') }),
    make({ series: 'c', seriesOrder: 1, date: d('12.05') }),
  ];
  const r = pickActiveSeries([sA, sB, sC], posts);
  expect(r?.series.slug).toBe('b');
  expect(r?.posts).toHaveLength(1);
  expect(pickActiveSeries([sC], posts)).toBeNull();
  expect(pickActiveSeries([{ ...sA, slug: 'empty' }], posts)).toBeNull();
});

test('seriesNeighbors: 순서와 이전·다음, 시리즈 밖 글이면 null', () => {
  const p1 = make({ slug: 's1', series: 'x', seriesOrder: 1 });
  const p2 = make({ slug: 's2', series: 'x', seriesOrder: 2 });
  const p3 = make({ slug: 's3', series: 'x', seriesOrder: 3 });
  const out = make({ slug: 'out' });
  const all = [p3, out, p1, p2];
  expect(seriesNeighbors(all, 's2')).toEqual({ index: 2, total: 3, prev: p1, next: p3 });
  expect(seriesNeighbors(all, 's1')?.prev).toBeNull();
  expect(seriesNeighbors(all, 'out')).toBeNull();
});

test('isValidSlug: 영어 소문자·숫자·하이픈만', () => {
  expect(isValidSlug('you-might-not-need-an-effect')).toBe(true);
  expect(isValidSlug('이펙트')).toBe(false);
  expect(isValidSlug('My Post')).toBe(false);
  expect(isValidSlug('a--b')).toBe(false);
  expect(isValidSlug('-a')).toBe(false);
});

test('seriesForList: 진행 중 먼저, 그다음 완결, 글 0편 시리즈는 뺀다', () => {
  const mk = (slug: string, status: 'ongoing' | 'complete'): SeriesMeta => ({
    slug,
    title: slug,
    description: '',
    status,
  });
  const series = [mk('done', 'complete'), mk('empty', 'ongoing'), mk('live', 'ongoing'), mk('live2', 'ongoing')];
  const posts = [
    make({ series: 'done', seriesOrder: 1 }),
    make({ series: 'live', seriesOrder: 2 }),
    make({ series: 'live', seriesOrder: 1 }),
    make({ series: 'live2', seriesOrder: 1 }),
  ];
  const out = seriesForList(series, posts);
  expect(out.map((o) => o.series.slug)).toEqual(['live', 'live2', 'done']);
  expect(out[0].posts.map((p) => p.seriesOrder)).toEqual([1, 2]);
});
