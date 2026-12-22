import { test, expect, type Page } from '@playwright/test';
import { renderOg } from '../../src/lib/og';
import { absoluteUrl } from '../../src/lib/urls';

const meta = (page: Page, selector: string) => page.locator(`head meta${selector}`);
const jsonLd = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));

test('상세: 제목, 설명, 공유 이미지', async ({ page, request }) => {
  await page.goto('/portfolio/web-full/');
  await expect(page).toHaveTitle('예시 웹앱 전체 | soggiebun');
  await expect(meta(page, '[name="description"]')).toHaveAttribute('content', '예시 한 줄 설명');
  await expect(meta(page, '[property="og:description"]')).toHaveAttribute('content', '예시 한 줄 설명');
  await expect(meta(page, '[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(meta(page, '[property="og:image"]')).toHaveAttribute('content', absoluteUrl('/og/portfolio/web-full.png'));

  const image = await request.get('/og/portfolio/web-full.png');
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/png');
});

test('공유 이미지: 이름이 제목과 같고 표제가 없으면 제목은 한 번만 나온다', async ({ request }) => {
  const served = await (await request.get('/og/portfolio/web-min.png')).body();
  const card = (sub: string | null) =>
    renderOg({ kind: 'project', color: '#1D1D1F', name: '예시 웹앱 최소', sub, label: '예시 웹' });
  expect(served.equals(await card(null))).toBe(true);
  expect(served.equals(await card('예시 웹앱 최소'))).toBe(false);
});

test('공개 예정은 공유 이미지가 없다', async ({ request }) => {
  expect((await request.get('/og/portfolio/upcoming.png')).status()).toBe(404);
});

test('목록과 상세의 canonical은 자기 주소다', async ({ page }) => {
  for (const path of ['/portfolio/', '/portfolio/web-full/', '/portfolio/mobile-min/']) {
    // 슬래시 없이 들어와도 같은 주소를 가리킨다
    for (const url of [path, path.slice(0, -1)]) {
      await page.goto(url);
      await expect(page.locator('link[rel="canonical"]'), url).toHaveAttribute('href', absoluteUrl(path));
    }
  }
});

test('상세: 빵 부스러기는 홈 → 포트폴리오 → 제목', async ({ page }) => {
  await page.goto('/portfolio/web-full/');
  const crumbs = (await jsonLd(page)).find((d) => d['@type'] === 'BreadcrumbList');
  expect(crumbs.itemListElement.map((i: { name: string; item: string }) => [i.name, i.item])).toEqual([
    ['홈', absoluteUrl('/')],
    ['포트폴리오', absoluteUrl('/portfolio/')],
    ['예시 웹앱 전체', absoluteUrl('/portfolio/web-full/')],
  ]);
});

test('상세는 사이트 검색 색인 대상이 아니다', async ({ page }) => {
  await page.goto('/portfolio/web-full/');
  await expect(page.locator('[data-pagefind-body]')).toHaveCount(0);
});

test('목록: 제목, 설명, 기본 공유 이미지', async ({ page }) => {
  await page.goto('/portfolio/');
  await expect(page).toHaveTitle('포트폴리오 | soggiebun');
  await expect(meta(page, '[name="description"]')).toHaveAttribute('content', '직접 기획하고 만든 웹앱과 모바일앱 모음.');
  await expect(meta(page, '[property="og:image"]')).toHaveAttribute('content', absoluteUrl('/og/default.png'));
});
