import { test, expect, type APIRequestContext } from '@playwright/test';
import { SITE } from '../../src/site.config';
import { distPostCount } from './dist-counts';

// 공개 글 수는 빌드 산출물에서 센다(테스트 실행 시점에 dist가 있다).

async function sitemapLocs(request: APIRequestContext): Promise<string[]> {
  const index = await request.get('/sitemap-index.xml');
  expect(index.status()).toBe(200);
  const indexXml = await index.text();
  const sitemapUrls = [...indexXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(sitemapUrls.length).toBeGreaterThan(0);
  const locs: string[] = [];
  for (const u of sitemapUrls) {
    const res = await request.get(new URL(u).pathname);
    expect(res.status()).toBe(200);
    const xml = await res.text();
    locs.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  }
  return locs;
}

test('/rss.xml: 200, 항목 수 = 공개 글 수, 한국어 채널', async ({ request }) => {
  const res = await request.get('/rss.xml');
  expect(res.status()).toBe(200);
  const xml = await res.text();
  expect((xml.match(/<item>/g) ?? []).length).toBe(distPostCount());
  expect(xml).toContain('<language>ko</language>');
  expect(xml).toContain(`<title>${SITE.title}</title>`);
  expect(xml).toContain('/posts/you-might-not-need-an-effect/</link>');
  expect(xml).not.toContain('draft-unfinished-note');
});

test('사이트맵: 모든 loc이 SITE.url로 시작하고 /로 끝난다', async ({ request }) => {
  const locs = await sitemapLocs(request);
  expect(locs.length).toBeGreaterThan(0);
  for (const loc of locs) {
    expect(loc.startsWith(SITE.url)).toBe(true);
    expect(loc.endsWith('/')).toBe(true);
  }
});

test('사이트맵: 글 주소가 공개 글 수만큼, 404는 없다', async ({ request }) => {
  const locs = await sitemapLocs(request);
  const posts = locs.filter((l) => /\/posts\/[^/]+\/$/.test(l));
  expect(posts).toHaveLength(distPostCount());
  expect(locs.some((l) => new URL(l).pathname === '/404/')).toBe(false);
});

test('첫 화면 head에 RSS 링크가 있다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', '/rss.xml');
});
