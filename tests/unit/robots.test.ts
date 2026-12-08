import { test, expect } from 'vitest';
import { robotsTxt } from '../../src/lib/seo';

test('robotsTxt', () => {
  expect(robotsTxt('https://blog.x.dev')).toBe(
    'User-agent: *\nAllow: /\nDisallow: /keystatic\nDisallow: /api/keystatic\n\nSitemap: https://blog.x.dev/sitemap-index.xml\n',
  );
});

test('robotsTxt: siteUrl 끝 슬래시는 한 번만', () => {
  expect(robotsTxt('https://blog.x.dev/')).toContain('Sitemap: https://blog.x.dev/sitemap-index.xml\n');
});
