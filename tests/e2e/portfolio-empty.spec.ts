import { test, expect } from '@playwright/test';
import { distPagePaths } from './dist-counts';

// 공개된 프로젝트가 없으면 메뉴·주소·사이트맵 어디에도 없고, 하나라도 있으면 셋 다 있다.
test('포트폴리오는 공개된 프로젝트가 있을 때만 메뉴, 주소, 사이트맵에 나온다', async ({ page, request }) => {
  const built = distPagePaths().includes('/portfolio/');

  await page.goto('/');
  await expect(page.locator('.site-header__menu a[href="/portfolio/"]')).toHaveCount(built ? 1 : 0);
  await expect(page.locator('.site-header__menu a', { hasText: '포트폴리오' })).toHaveCount(built ? 1 : 0);

  expect((await request.get('/portfolio/')).status()).toBe(built ? 200 : 404);

  const sitemap = await request.get('/sitemap-0.xml');
  expect(sitemap.status()).toBe(200);
  expect((await sitemap.text()).includes('/portfolio/')).toBe(built);
});

test('포트폴리오가 없으면 휴대폰 폭 소개 페이지의 메뉴는 밀리지 않은 채다', async ({ page }) => {
  test.skip(distPagePaths().includes('/portfolio/'), '공개된 프로젝트가 있다');
  for (const width of [375, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.locator('.site-header__links-scroll').evaluate((el) => el.scrollLeft), `${width}`).toBe(0);
  }
});
