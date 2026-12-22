import { test, expect } from 'vitest';
import { postPath, topicPath, seriesPath, postsPath, aboutPath, seriesIndexPath, ogImagePath, portfolioPath, absoluteUrl } from '../../src/lib/urls';

test('경로 함수는 끝에 /를 붙이고 파일은 붙이지 않는다', () => {
  expect(postPath('a-b')).toBe('/posts/a-b/');
  expect(topicPath('essay')).toBe('/topics/essay/');
  expect(seriesPath()).toBe('/series/');
  expect(seriesPath('s1')).toBe('/series/s1/');
  expect(ogImagePath('a-b')).toBe('/og/posts/a-b.png');
  expect(ogImagePath()).toBe('/og/default.png');
});

test('정적 페이지 경로 함수', () => {
  expect(postsPath()).toBe('/posts/');
  expect(aboutPath()).toBe('/about/');
  expect(seriesIndexPath()).toBe('/series/');
  expect(seriesIndexPath()).toBe(seriesPath());
});

test('absoluteUrl', () => {
  expect(absoluteUrl('/posts/a/', 'https://blog.x.dev')).toBe('https://blog.x.dev/posts/a/');
});

test('portfolioPath', () => {
  expect(portfolioPath()).toBe('/portfolio/');
  expect(portfolioPath('kontrip')).toBe('/portfolio/kontrip/');
});
