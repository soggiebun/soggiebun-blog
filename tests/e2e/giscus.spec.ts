import { test, expect } from '@playwright/test';

test('giscus 설정이 없으면 글 화면에 giscus 스크립트가 없다', async ({ page }) => {
  await page.goto('/posts/you-might-not-need-an-effect/');
  await expect(page.locator('script[src*="giscus.app"]')).toHaveCount(0);
  await expect(page.locator('.giscus')).toHaveCount(0);
});
