import { test, expect } from 'vitest';
import { websiteJsonLd, blogPostingJsonLd, breadcrumbJsonLd, authorSameAs } from '../../src/lib/seo';
import { SITE } from '../../src/site.config';
import { make } from './helpers';

test('blogPostingJsonLd 기본 필드', () => {
  const p = make({ slug: 'hello', date: new Date('2026-12-01T00:00:00+09:00') });
  const j: any = blogPostingJsonLd(p);
  expect(j['@type']).toBe('BlogPosting');
  expect(j.url.endsWith('/posts/hello/')).toBe(true);
  expect(j.mainEntityOfPage).toBe(j.url);
  expect(j.image.endsWith('/og/posts/hello.png')).toBe(true);
  expect(j.author.name).toBe('soggiebun');
  expect(j.inLanguage).toBe('ko-KR');
  expect(j.datePublished).toBe('2026-12-01T00:00:00+09:00');
  expect(j.articleSection).toBe('공부 기록');
  expect(j).not.toHaveProperty('dateModified');
});

test('번역 글엔 isBasedOn, 아닌 글엔 없음', () => {
  const src = { title: 'T', url: 'https://react.dev/x', site: 'react.dev', translatedAt: new Date('2026-12-01') };
  const t: any = blogPostingJsonLd(make({ topic: 'translation', source: src as any }));
  expect(t.isBasedOn).toBe('https://react.dev/x');
  expect(blogPostingJsonLd(make())).not.toHaveProperty('isBasedOn');
});

test('시리즈 글엔 isPartOf.name = 시리즈 이름', () => {
  const series = { slug: 's', title: '시리즈 이름', description: '', status: 'ongoing' as const };
  const j: any = blogPostingJsonLd(make({ series: 's', seriesOrder: 1 }), { series });
  expect(j.isPartOf.name).toBe('시리즈 이름');
  expect(j.isPartOf['@type']).toBe('CreativeWorkSeries');
  expect(j.isPartOf.url.endsWith('/series/s/')).toBe(true);
  expect(blogPostingJsonLd(make())).not.toHaveProperty('isPartOf');
});

test('authorSameAs: github이 null이면 Threads만, 있으면 둘 다', () => {
  expect(authorSameAs('https://t/x', null)).toEqual(['https://t/x']);
  expect(authorSameAs('https://t/x', 'https://github.com/x')).toEqual(['https://t/x', 'https://github.com/x']);
});

test('글 JSON-LD의 sameAs는 SITE 값(threads, github)을 따른다', () => {
  const j: any = blogPostingJsonLd(make());
  expect(j.author.sameAs).toEqual([SITE.threads, SITE.github].filter(Boolean));
});

test('breadcrumbJsonLd: position 1..n, 절대 주소', () => {
  const j: any = breadcrumbJsonLd([
    { name: '홈', path: '/' },
    { name: '글', path: '/posts/' },
  ]);
  expect(j['@type']).toBe('BreadcrumbList');
  expect(j.itemListElement.map((e: any) => e.position)).toEqual([1, 2]);
  expect(j.itemListElement[1].item).toBe(new URL('/posts/', SITE.url).href);
  expect(j.itemListElement[0].name).toBe('홈');
});

test('websiteJsonLd url은 / 로 끝난다', () => {
  const j: any = websiteJsonLd();
  expect(j['@type']).toBe('WebSite');
  expect(j.url.endsWith('/')).toBe(true);
  expect(j.inLanguage).toBe('ko-KR');
});
