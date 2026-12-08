import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SITE } from '../../src/site.config';
import { isPlaceholderUrl } from '../../src/lib/seo';
import { distPagePaths } from './dist-counts';

const NO_PAGE_TITLE = '페이지를 찾을 수 없어요';

interface Info {
  path: string;
  status: number;
  title: string;
  h1: number;
  canonical: string | null;
  ogTitle: string | null;
  ogImage: string | null;
  description: string | null;
  robots: string[];
}

/** '/'에서 시작해 같은 출처의 확장자 없는 a[href]를 BFS로 따라간다. */
async function crawl(page: Page): Promise<{ infos: Info[]; badLinks: string[] }> {
  const queue = ['/'];
  const seen = new Set<string>();
  const infos: Info[] = [];
  const badLinks = new Set<string>();
  while (queue.length) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const res = await page.goto(path);
    const origin = new URL(page.url()).origin;
    const info = await page.evaluate(() => {
      const meta = (sel: string) => document.querySelector(sel)?.getAttribute('content') ?? null;
      return {
        title: document.title,
        h1: document.querySelectorAll('h1').length,
        canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href') ?? null,
        ogTitle: meta('meta[property="og:title"]'),
        ogImage: meta('meta[property="og:image"]'),
        description: meta('meta[name=description]'),
        robots: [...document.querySelectorAll('meta[name=robots]')].map(
          (m) => m.getAttribute('content') ?? '',
        ),
        hrefs: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href') ?? ''),
      };
    });
    const { hrefs, ...rest } = info;
    infos.push({ path, status: res?.status() ?? 0, ...rest });
    for (const href of hrefs) {
      if (/^(mailto:|tel:|javascript:|#)/.test(href)) continue;
      const url = new URL(href, origin + path);
      if (url.origin !== origin) continue;
      const p = url.pathname;
      const last = p.split('/').pop() ?? '';
      if (last.includes('.')) continue; // 파일
      if (!p.endsWith('/')) badLinks.add(`${path} -> ${href}`);
      else if (!seen.has(p)) queue.push(p);
    }
  }
  return { infos, badLinks: [...badLinks] };
}

let cache: { infos: Info[]; badLinks: string[] } | undefined;
test.describe.configure({ mode: 'serial' });
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage({ baseURL: test.info().project.use.baseURL });
  cache = await crawl(page);
  await page.close();
});

test('크롤이 기대한 페이지 수를 찾는다', () => {
  // dist의 index.html 페이지(404 제외) 전부를 크롤이 찾아야 한다: 빠진 페이지도 고아 페이지도 없음.
  const crawled = cache!.infos.map((i) => i.path).sort();
  expect(crawled).toEqual(distPagePaths().sort());
  expect(crawled.length).toBeGreaterThan(3);
});

test('모든 페이지: 200, h1 1개, canonical = SITE.url + 현재 경로, og:title·og:image·description 있음', () => {
  for (const i of cache!.infos) {
    expect(i.status, i.path).toBe(200);
    expect(i.h1, `${i.path} h1`).toBe(1);
    expect(i.canonical, `${i.path} canonical`).toBe(new URL(i.path, SITE.url).href);
    expect(i.ogTitle, `${i.path} og:title`).toBeTruthy();
    expect(i.ogImage, `${i.path} og:image`).toBeTruthy();
    expect(i.description, `${i.path} description`).toBeTruthy();
  }
});

test('모든 페이지의 <title>이 서로 다르다', () => {
  const titles = cache!.infos.map((i) => i.title);
  expect(new Set(titles).size).toBe(titles.length);
});

test('내부 링크는 모두 /로 끝난다(파일 제외)', () => {
  expect(cache!.badLinks).toEqual([]);
});

async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const index = await (await request.get('/sitemap-index.xml')).text();
  const out: string[] = [];
  for (const m of index.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const xml = await (await request.get(new URL(m[1]).pathname)).text();
    for (const l of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) out.push(new URL(l[1]).pathname);
  }
  return out;
}

test('사이트맵의 글·주제·시리즈 주소 = 크롤로 찾은 주소 (빠진 페이지·고아 페이지 없음)', async ({ request }) => {
  const pick = (ps: string[]) => ps.filter((p) => /^\/(posts|topics|series)\/./.test(p)).sort();
  const sitemap = pick(await sitemapPaths(request));
  const crawled = pick(cache!.infos.map((i) => i.path));
  expect(sitemap).toEqual(crawled);
  expect(crawled.length).toBeGreaterThan(0);
});

test('robots meta는 자리표시자 상태에서 모든 페이지에 noindex, follow', () => {
  for (const i of cache!.infos) {
    if (isPlaceholderUrl(SITE.url)) expect(i.robots, i.path).toEqual(['noindex, follow']);
    else expect(i.robots, i.path).toHaveLength(0);
  }
});

test('없는 주소는 404 상태와 noindex 페이지', async ({ page }) => {
  const res = await page.goto('/no-such-page/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText(NO_PAGE_TITLE);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
  // 404 페이지는 존재하지 않는 주소를 canonical로 내보내지 않는다.
  await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
});

test('/robots.txt에 Sitemap 줄이 있다', async ({ request }) => {
  const res = await request.get('/robots.txt');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('User-agent: *');
  expect(body).toMatch(/^Sitemap: .+\/sitemap-index\.xml$/m);
});

test('/robots.txt가 편집기 경로를 막는다', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text();
  expect(body).toMatch(/^Disallow: \/keystatic$/m);
  expect(body).toMatch(/^Disallow: \/api\/keystatic$/m);
});

test('사이트맵에 편집기 주소가 없다', async ({ request }) => {
  const paths = await sitemapPaths(request);
  expect(paths.length).toBeGreaterThan(0);
  expect(paths.filter((p) => p.includes('keystatic'))).toEqual([]);
});

test('편집기 응답에 X-Robots-Tag: noindex 헤더가 붙는다', async ({ request }) => {
  const res = await request.get('/keystatic');
  expect(res.status()).toBe(200);
  expect(res.headers()['x-robots-tag']).toBe('noindex, nofollow');
});

test('dist/client/_headers에 workers.dev noindex 규칙이 있다', () => {
  const h = readFileSync('dist/client/_headers', 'utf8');
  expect(h).toMatch(/https:\/\/:worker\.:account\.workers\.dev\/\*\s+X-Robots-Tag: noindex/);
  expect(h).not.toContain('pages.dev');
});
