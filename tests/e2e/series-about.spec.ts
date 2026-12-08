import { test, expect } from '@playwright/test';

test('/series/ 에 두 시리즈와 상태 라벨, 편 링크가 글로 이동한다', async ({ page }) => {
  await page.goto('/series/');
  await expect(page).toHaveTitle('시리즈 | soggiebun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('시리즈');
  const bands = page.locator('[data-section="series"]');
  await expect(bands).toHaveCount(2);
  await expect(bands.first()).toContainText('진행 중');
  await expect(bands.nth(1)).toContainText('진행 중');
  const link = bands.filter({ hasText: 'React 공식 문서 번역' }).locator('li a').first();
  await expect(link).toHaveAttribute('href', '/posts/react-docs-describing-the-ui/');
  await link.click();
  await expect(page).toHaveURL(/\/posts\/react-docs-describing-the-ui\/$/);
});

test('/series/react-docs/ 에 2편이 순서대로 있다', async ({ page }) => {
  await page.goto('/series/react-docs/');
  await expect(page).toHaveTitle('React 공식 문서 번역 시리즈 | soggiebun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('React 공식 문서 번역');
  const items = page.locator('[data-section="series"] li');
  await expect(items).toHaveCount(2);
  await expect(items.first().locator('a')).toHaveAttribute('href', '/posts/react-docs-describing-the-ui/');
  await expect(items.nth(1).locator('a')).toHaveAttribute('href', '/posts/you-might-not-need-an-effect/');
});

test('/about/ 에 소개와 Threads 링크가 있다', async ({ page }) => {
  await page.goto('/about/');
  await expect(page).toHaveTitle('소개 | soggiebun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('소개');
  await expect(page.locator('main a[href="https://www.threads.com/@capt.soggiebun"]')).toBeVisible();
  await expect(page.locator('header [aria-current="page"]')).toContainText('소개');
});
