import { test, expect } from '@playwright/test';
import { distPostCount } from './dist-counts';

test('대표 글은 featured 글이다', async ({ page }) => {
  await page.goto('/');
  const lead = page.locator('[data-section="lead"]');
  await expect(lead.locator('h2')).toHaveText('React 공식 문서: You Might Not Need an Effect');
  await expect(lead.locator('a[href="/posts/you-might-not-need-an-effect/"]').first()).toBeVisible();
  await expect(lead.locator('time')).toHaveAttribute('datetime', /\+09:00$/);
});

test('시리즈 띠는 가장 최근 글이 붙은 진행 중 시리즈다', async ({ page }) => {
  await page.goto('/');
  const band = page.locator('[data-section="series"]');
  // react-docs(최신 12.05)가 building-this-blog(최신 12.01)보다 최근
  await expect(band.locator('h2')).toHaveText('React 공식 문서 번역');
  await expect(band).toContainText('Series · 2편');
  await expect(band.locator('li')).toHaveCount(2);
  await expect(band.locator('li').first()).toContainText('01');
  await expect(band.locator('li').first().locator('a')).toHaveAttribute('href', '/posts/react-docs-describing-the-ui/');
  await expect(band.locator('time').first()).toHaveAttribute('datetime', /\+09:00$/);
});

test('주제 4칸이 순서대로 있고 각 칸 최대 3편', async ({ page }) => {
  await page.goto('/');
  const cols = page.locator('[data-section="topics"] [data-topic]');
  expect(await cols.evaluateAll((els) => els.map((e) => e.getAttribute('data-topic')))).toEqual([
    'study',
    'devlog',
    'translation',
    'essay',
  ]);
  for (const col of await cols.all()) {
    expect(await col.locator('li').count()).toBeLessThanOrEqual(3);
  }
  await expect(page.locator('[data-topic="devlog"] li')).toHaveCount(2);
  await expect(page.locator('[data-topic="devlog"] a[href="/topics/devlog/"]')).toBeVisible();
});

test('전체 N편 보기 링크가 /posts/로 간다', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('link', { name: new RegExp(`전체 ${distPostCount()}편 보기`) });
  await expect(link).toHaveAttribute('href', '/posts/');
});

test('첫 화면 h1은 하나(로고)이고 head에 WebSite JSON-LD가 있다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks.map((b) => JSON.parse(b)).some((j) => j['@type'] === 'WebSite')).toBe(true);
});
