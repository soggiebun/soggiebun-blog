import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SITE } from '../../src/site.config';

test('글 화면에 site.config의 giscus 설정으로 댓글 스크립트가 들어간다', async ({ page }) => {
  const giscus = SITE.giscus;
  test.skip(!giscus, 'SITE.giscus가 비어 있으면 댓글 영역이 없다(단위 테스트에서 검사)');
  await page.goto('/posts/you-might-not-need-an-effect/');
  await expect(page.locator('section.comments')).toHaveCount(1);
  const script = page.locator('section.comments script[src="https://giscus.app/client.js"]');
  await expect(script).toHaveCount(1);
  await expect(script).toHaveAttribute('data-repo', giscus!.repo);
  await expect(script).toHaveAttribute('data-repo-id', giscus!.repoId);
  await expect(script).toHaveAttribute('data-category', giscus!.category);
  await expect(script).toHaveAttribute('data-category-id', giscus!.categoryId);
  await expect(script).toHaveAttribute('data-mapping', 'pathname');
});

test('빌드 결과 dist/client/_headers에 giscus 테마 CORS 규칙이 복사된다', () => {
  const headers = readFileSync('dist/client/_headers', 'utf8');
  expect(headers).toMatch(/\/giscus-theme\.css\s+Access-Control-Allow-Origin: https:\/\/giscus\.app/);
});
