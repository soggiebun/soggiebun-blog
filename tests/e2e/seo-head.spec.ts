import { test, expect } from '@playwright/test';
import { SITE } from '../../src/site.config';
import { HOME_TITLE } from '../../src/lib/seo';

test('첫 화면 head에 SEO 메타가 나온다', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', SITE.description);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe('/');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ko_KR');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  // SITE.url이 자리표시자이므로 noindex
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  // verification 값이 null이므로 메타가 없다
  await expect(page.locator('meta[name="naver-site-verification"]')).toHaveCount(0);
  await expect(page.locator('meta[name="google-site-verification"]')).toHaveCount(0);
  await expect(page.locator('title')).toHaveCount(1);
});
