import { test, expect } from '@playwright/test';

test('검색 버튼과 Ctrl+K로 검색창이 열리고 입력창에 포커스가 간다', async ({ page }) => {
  await page.goto('/');
  const dialog = page.locator('#search-dialog');
  await expect(dialog).not.toBeVisible();

  await page.locator('button[data-search-open]').click();
  await expect(dialog).toBeVisible();
  const input = dialog.locator('input').first();
  await expect(input).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();

  await page.keyboard.press('Control+k');
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
});

test('번역 글 본문 단어로 검색하면 그 글이 결과에 나온다', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  await page.locator('#search-dialog input').first().fill('동기화탈출');
  const link = page.locator('#search-dialog .pagefind-ui__result-link').first();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', /\/posts\/you-might-not-need-an-effect\/$/);
});

test('Esc로 닫히고 열었던 버튼으로 포커스가 돌아온다', async ({ page }) => {
  await page.goto('/');
  const btn = page.locator('button[data-search-open]');
  await btn.click();
  await expect(page.locator('#search-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-dialog')).not.toBeVisible();
  await expect(btn).toBeFocused();
});

test('바깥(배경) 클릭으로 닫힌다', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  await expect(page.locator('#search-dialog')).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.locator('#search-dialog')).not.toBeVisible();
});
