import { test, expect } from '@playwright/test';

const COUNTS: Record<string, number> = { study: 1, devlog: 2, translation: 2, essay: 1 };

test('/posts/: 모든 글이 최신순, 첫 행 번호 = 전체 글 수', async ({ page }) => {
  await page.goto('/posts/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('글');
  const rows = page.locator('[data-testid="post-row"]');
  await expect(rows).toHaveCount(6);
  await expect(rows.first().locator('.no')).toHaveText('6');
  await expect(rows.last().locator('.no')).toHaveText('1');
  const dates = await rows.locator('time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')!));
  expect(dates).toEqual([...dates].sort().reverse());
  dates.forEach((d) => expect(d).toMatch(/\+09:00$/));
  await expect(rows.first().locator('a')).toHaveAttribute('href', '/posts/you-might-not-need-an-effect/');
  await expect(page).toHaveTitle('글 목록 | soggiebun');
});

test('/topics/translation/: 번역 글만, 번호는 전체 기준 유지', async ({ page }) => {
  await page.goto('/topics/translation/');
  await expect(page.locator('h1')).toHaveText('번역');
  const rows = page.locator('[data-testid="post-row"]');
  await expect(rows).toHaveCount(2);
  expect(await rows.locator('.no').allInnerTexts()).toEqual(['6', '1']);
});

for (const [id, n] of Object.entries(COUNTS)) {
  test(`/topics/${id}/ 가 열리고 행 수가 ${n}이다`, async ({ page }) => {
    const res = await page.goto(`/topics/${id}/`);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('[data-testid="post-row"]')).toHaveCount(n);
  });
}

test('헤더의 글 칸이 /posts/와 주제 페이지에서 현재 페이지로 표시된다', async ({ page }) => {
  for (const url of ['/posts/', '/topics/devlog/']) {
    await page.goto(url);
    await expect(page.locator('.site-header__menu a[aria-current="page"]')).toHaveText('글');
  }
});
