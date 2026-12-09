import { test, expect } from '@playwright/test';
import { SITE } from '../../src/site.config';
import { HOME_TITLE, isPlaceholderUrl } from '../../src/lib/seo';

test('첫 화면 head에 SEO 메타가 나온다', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', SITE.description);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe('/');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ko_KR');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('title')).toHaveCount(1);
});

test('슬래시 없는 글 주소로 들어와도 canonical은 /로 끝난다 (trailingSlash: ignore)', async ({ page }) => {
  const res = await page.goto('/posts/git-rebase-basics');
  expect(res?.ok()).toBe(true);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe('/posts/git-rebase-basics/');
});

test('robots 메타: SITE.url이 자리표시자면 noindex, follow, 실제 주소면 없다', async ({ page }) => {
  await page.goto('/');
  const robots = page.locator('meta[name="robots"]');
  if (isPlaceholderUrl(SITE.url)) await expect(robots).toHaveAttribute('content', 'noindex, follow');
  else await expect(robots).toHaveCount(0);
});

test('검색엔진 확인 메타: SITE.verification 값이 있을 때만 나온다', async ({ page }) => {
  await page.goto('/');
  const cases = [
    ['google-site-verification', SITE.verification.google],
    ['naver-site-verification', SITE.verification.naver],
  ] as const;
  for (const [name, value] of cases) {
    const meta = page.locator(`meta[name="${name}"]`);
    if (value) await expect(meta).toHaveAttribute('content', value);
    else await expect(meta).toHaveCount(0);
  }
});

test('파비콘 link들이 캐릭터 이미지 파일을 가리키고 받아진다', async ({ page, request }) => {
  await page.goto('/');
  const cases = [
    ['link[rel="icon"][sizes="48x48"]', '/favicon.ico'],
    ['link[rel="icon"][type="image/png"]', '/favicon.png'],
    ['link[rel="apple-touch-icon"]', '/apple-touch-icon.png'],
  ] as const;
  for (const [selector, href] of cases) {
    await expect(page.locator(selector)).toHaveAttribute('href', href);
    const res = await request.get(href);
    expect(res.status()).toBe(200);
    expect((await res.body()).length).toBeGreaterThan(0);
  }
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveCount(0);
});
