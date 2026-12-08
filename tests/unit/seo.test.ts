import { test, expect } from 'vitest';
import {
  HOME_TITLE,
  pageTitle,
  canonicalUrl,
  isPlaceholderUrl,
  robotsContent,
  jsonLdString,
} from '../../src/lib/seo';

const S = 'https://blog.soggiebun.dev';

test('pageTitle', () => {
  expect(pageTitle()).toBe(HOME_TITLE);
  expect(pageTitle('소개')).toBe('소개 | soggiebun');
});

test('canonicalUrl: 슬래시 보정, 쿼리·해시 제거, 파일은 그대로', () => {
  expect(canonicalUrl('/posts/a', S)).toBe(S + '/posts/a/');
  expect(canonicalUrl('/posts/a/?x=1#h', S)).toBe(S + '/posts/a/');
  expect(canonicalUrl('/', S)).toBe(S + '/');
  expect(canonicalUrl('/rss.xml', S)).toBe(S + '/rss.xml');
});

test('isPlaceholderUrl', () => {
  expect(isPlaceholderUrl('https://blog.example.com')).toBe(true);
  expect(isPlaceholderUrl('https://example.com')).toBe(true);
  expect(isPlaceholderUrl('https://blog.soggiebun.dev')).toBe(false);
});

test('robotsContent: 자리표시자거나 noindex면 noindex, follow', () => {
  expect(robotsContent({ siteUrl: 'https://blog.example.com' })).toBe('noindex, follow');
  expect(robotsContent({ siteUrl: S })).toBeNull();
  expect(robotsContent({ noindex: true, siteUrl: S })).toBe('noindex, follow');
});

test('jsonLdString은 </script>를 깨지 않게 바꾼다', () => {
  const s = jsonLdString({ headline: 'a</script><b>' });
  expect(s).not.toContain('</script>');
  expect(JSON.parse(s).headline).toBe('a</script><b>');
});
