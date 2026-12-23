import { test, expect, type Locator, type Page } from '@playwright/test';
import { expectTextFits } from './text-fit';

// 예시 앱 5개 중 공개 예정 하나는 나오지 않는다. 앞의 둘은 카드 그림이 있고, 뒤의 둘은 대표 화면을 쓴다.
const SLUGS = ['web-full', 'mobile-full', 'mobile-min', 'web-min'];
const APPS = '[data-about="apps"]';
const DEVICES = { 'mobile-min': 'phone', 'web-min': 'web' };

const card = (page: Page, slug: string) => page.locator(`[data-app="${slug}"]`);
const boxOf = async (l: Locator) => (await l.boundingBox())!;
/** 앞에서부터 n장만 남긴다. 배치는 CSS만으로 정해지므로 서버가 n장을 그린 것과 같다. */
const keep = (page: Page, n: number) =>
  page.locator('[data-app]').evaluateAll((els, n) => els.slice(n).forEach((el) => el.remove()), n);

test.beforeEach(async ({ page }) => {
  await page.goto('/about/');
});

test('공개 예정을 뺀 앱이 순서대로 나오고 이름(영문, 없으면 제목), 설명, 플랫폼이 데이터와 같다', async ({ page }) => {
  const cards = page.locator('[data-about="apps"] [data-app]');
  expect(await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.app))).toEqual(SLUGS);
  await expect(cards.locator('h3')).toHaveText(['ExampleLongWebAppName', 'Example', 'Example Mobile App', '예시 웹앱 최소']);
  await expect(cards.first()).toContainText('예시 한 줄 설명');
  await expect(cards.nth(1)).toContainText('예시 iOS · Android');
});

test('카드 그림이 있으면 그것만, 없으면 대표 화면이 대표색 면 위에 나온다', async ({ page }) => {
  for (const slug of SLUGS) await expect(card(page, slug).locator('img')).toHaveCount(1);
  for (const slug of ['web-full', 'mobile-full']) {
    await expect(card(page, slug).locator('img')).toHaveAttribute('alt', '예시 카드 그림');
    await expect(card(page, slug).locator('[data-device]')).toHaveCount(0);
  }
  for (const [slug, device] of Object.entries(DEVICES)) {
    await expect(card(page, slug).locator('[data-device]')).toHaveAttribute('data-device', device);
  }
  await expect(card(page, 'mobile-min').locator('[data-art]')).toHaveCSS('background-color', 'rgb(49, 130, 246)');
});

for (const width of [1280, 768, 375]) {
  test(`${width}px에서 1·2·3·4장이 빈칸 없이 놓인다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const n of [4, 3, 2, 1]) {
      await keep(page, n);
      const grid = await boxOf(page.locator('[data-about="apps"] h2 + *'));
      const right = grid.x + grid.width;
      const cards = await Promise.all(SLUGS.slice(0, n).map((slug) => boxOf(card(page, slug))));
      for (const [i, box] of cards.entries()) {
        const name = `${n}장 중 ${i + 1}번째`;
        const alone = width === 375 || (n % 2 === 1 && i === n - 1);
        const [art, text] = [
          await boxOf(card(page, SLUGS[i]).locator('[data-art]')),
          await boxOf(card(page, SLUGS[i]).locator('h3')),
        ];
        expect(Math.abs(box.x - (alone || i % 2 === 0 ? grid.x : right - box.width)), name).toBeLessThan(1);
        if (alone) expect(Math.abs(box.width - grid.width), name).toBeLessThan(1);
        else {
          const pair = cards[i % 2 === 0 ? i + 1 : i - 1];
          expect(Math.abs(box.width + pair.width + 24 - grid.width), name).toBeLessThan(1);
          expect(Math.abs(box.height - pair.height), name).toBeLessThan(1);
        }
        // 혼자 한 줄을 쓰는 카드는 그림 왼쪽, 글 오른쪽. 나머지와 휴대폰은 그림이 위다.
        if (alone && width !== 375) {
          expect(text.x, name).toBeGreaterThan(art.x + art.width);
          expect(Math.abs(art.height - box.height), name).toBeLessThan(1);
        } else {
          expect(text.y, name).toBeGreaterThan(art.y + art.height);
          expect(art.width / art.height, name).toBeCloseTo(600 / 380, 1);
        }
      }
      await expectTextFits(page, { root: APPS });
    }
  });

  test(`${width}px에서 기기 전체가 면 가운데에 보인다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const check = async (slug: string) => {
      const [art, device] = [await boxOf(card(page, slug).locator('[data-art]')), await boxOf(card(page, slug).locator('[data-device]'))];
      const gaps = [device.x - art.x, art.x + art.width - device.x - device.width, device.y - art.y, art.y + art.height - device.y - device.height];
      for (const gap of gaps) expect(gap, `${slug} ${gaps}`).toBeGreaterThan(8);
      expect(Math.abs(gaps[0] - gaps[1])).toBeLessThan(1);
      expect(Math.abs(gaps[2] - gaps[3])).toBeLessThan(1);
    };
    for (const slug of Object.keys(DEVICES)) await check(slug);
    // 세 장이면 mobile-min이 가로 카드가 된다
    await keep(page, 3);
    await check('mobile-min');
  });

  test(`${width}px에서 끊을 곳 없는 긴 글도 넘치지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const n of [4, 3]) {
      await keep(page, n);
      await expectTextFits(page, { root: APPS, long: true });
      // 글이 길어 카드가 높아져도 가로 카드의 그림 면은 카드 높이를 채운다
      if (n === 3 && width !== 375) {
        const last = card(page, 'mobile-min');
        expect(Math.abs((await boxOf(last.locator('[data-art]'))).height - (await boxOf(last)).height)).toBeLessThan(1);
      }
    }
  });
}

test('마우스를 올리면 이름에 밑줄만 생기고, 키보드 초점은 카드 전체에 보인다', async ({ page }) => {
  const app = card(page, 'web-min');
  const link = app.locator('a');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAccessibleName('예시 웹앱 최소');
  await expect(link).toHaveCSS('text-decoration-line', 'none');
  const background = await link.evaluate((el) => getComputedStyle(el).backgroundColor);
  await app.hover({ position: { x: 20, y: 20 } });
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  await expect(link).toHaveCSS('background-color', background);

  await card(page, 'mobile-min').locator('a').focus();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  const ring = await link.evaluate((a) => {
    const s = getComputedStyle(a, '::after');
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), box: parseFloat(s.width) };
  });
  expect(ring.style).toBe('solid');
  expect(ring.width).toBe(2);
  expect(Math.abs(ring.box - (await boxOf(app)).width)).toBeLessThan(1);
});
