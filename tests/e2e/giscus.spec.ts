import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('giscus 설정이 없으면 글 화면에 giscus 스크립트와 댓글 영역이 없다', async ({ page }) => {
  await page.goto('/posts/you-might-not-need-an-effect/');
  await expect(page.locator('script[src*="giscus.app"]')).toHaveCount(0);
  await expect(page.locator('section.comments')).toHaveCount(0);
});

test('빌드 결과 dist/client/_headers에 giscus 테마 CORS 규칙이 복사된다', () => {
  const headers = readFileSync('dist/client/_headers', 'utf8');
  expect(headers).toMatch(/\/giscus-theme\.css\s+Access-Control-Allow-Origin: https:\/\/giscus\.app/);
});
