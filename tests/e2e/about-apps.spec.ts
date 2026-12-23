import { test, expect } from '@playwright/test';
import { distProjectCount } from './dist-counts';

const count = distProjectCount();

test('소개의 앱 카드는 공개한 앱과 수와 순서가 같고, 없으면 구역이 없다', async ({ page }) => {
  await page.goto('/about/');
  const apps = page.locator('[data-about="apps"]');
  await expect(apps).toHaveCount(count > 0 ? 1 : 0);
  await expect(apps.locator('[data-app]')).toHaveCount(count);
  test.skip(count === 0, '공개된 앱이 없다');

  // 이름은 화면마다 한글·영문이 다를 수 있어 상세 주소로 비교한다.
  const hrefs = (links: Element[]) => links.map((a) => a.getAttribute('href'));
  const inAbout = await apps.locator('h3 a').evaluateAll(hrefs);
  expect(inAbout).toHaveLength(count);
  await page.goto('/portfolio/');
  expect(await page.locator('[data-project] h2 a').evaluateAll(hrefs)).toEqual(inAbout);
});

test.describe('공개된 앱이 있을 때', () => {
  test.skip(count === 0, '공개된 앱이 없다');
  test.beforeEach(async ({ page }) => {
    await page.goto('/about/');
  });

  test('경력과 도구 사이에 있고 구역 제목은 h2, 앱 이름은 h3다', async ({ page }) => {
    const order = await page.locator('main [data-about]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.about));
    expect(order.filter((n) => ['career', 'apps', 'tools'].includes(n!))).toEqual(['career', 'apps', 'tools']);
    const heads = await page.locator('[data-about="apps"] :is(h1,h2,h3,h4,h5)').evaluateAll((els) => els.map((e) => e.tagName));
    expect(heads).toEqual(['H2', ...Array(count).fill('H3')]);
    await expect(page.locator('[data-about="apps"] h2')).toHaveText('직접 만든 앱');
  });

  test('카드의 링크는 앱 이름 하나이고, 그림을 눌러도 상세로 간다', async ({ page }) => {
    const card = page.locator('[data-app]').first();
    const name = await card.locator('h3').innerText();
    await expect(card.locator('a')).toHaveCount(1);
    await expect(card.getByRole('link', { name, exact: true })).toBeVisible();
    const href = await card.locator('a').getAttribute('href');
    await card.click({ position: { x: 20, y: 20 } });
    await expect(page).toHaveURL((url) => url.pathname === href);
    await expect(page).toHaveTitle(`${name} | soggiebun`);
  });

  for (const width of [1280, 768, 375]) {
    test(`${width}px에서 옆으로 넘치지 않고 그림이 뜬다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for (const img of await page.locator('[data-app] img').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      }
    });
  }
});
