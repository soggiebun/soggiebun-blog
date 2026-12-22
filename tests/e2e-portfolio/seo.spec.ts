import { test, expect, type Page } from '@playwright/test';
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
