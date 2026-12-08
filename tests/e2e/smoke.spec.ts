import { test, expect } from '@playwright/test';

test('첫 화면이 미색 배경과 한국어 문서로 뜬다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(255, 247, 244)');
});
