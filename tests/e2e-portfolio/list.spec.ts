import { fileURLToPath } from 'node:url';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { expectTextFits } from './text-fit';

// 순서 칸(1, 2) 다음에 순서가 없는 것들이 slug순으로 온다.
const SLUGS = ['web-full', 'mobile-full', 'mobile-min', 'upcoming', 'web-min'];
// 상세 맨 위와 같은 이름: 영문 이름, 없으면 제목
const TITLES = ['ExampleLongWebAppName', 'Example', 'Example Mobile App', '예시 공개 예정', '예시 웹앱 최소'];

/** 이미지가 나오는 지면과 그 기기 */
const DEVICES = { 'web-full': 'web', 'mobile-full': 'phone', 'mobile-min': 'phone', 'web-min': 'web' };

const spread = (page: Page, slug: string) => page.locator(`[data-project="${slug}"]`);
const boxOf = async (l: Locator) => (await l.boundingBox())!;

/** 지면이 빈틈없이 채워졌는지: 칸 넓이의 합이 지면(테두리 제외)과 같고, 서로 겹치지 않는다. */
async function expectFilled(article: Locator) {
  const { inner, cells } = await article.evaluate((el) => {
    return {
      inner: { width: el.clientWidth, height: el.clientHeight },
      cells: [...el.querySelectorAll('[data-cell]')].map((c) => {
        const b = c.getBoundingClientRect();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      }),
    };
  });
  const area = cells.reduce((sum, c) => sum + c.width * c.height, 0);
  expect(Math.abs(area / (inner.width * inner.height) - 1)).toBeLessThan(0.005);
  cells.forEach((a, i) =>
    cells.slice(i + 1).forEach((b) => {
      const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      expect(Math.min(w, h)).toBeLessThan(1);
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto('/portfolio/');
});

test('메뉴는 글, 시리즈, 포트폴리오, 소개 순서이고 포트폴리오가 현재 위치다', async ({ page }) => {
  const links = page.locator('.site-header__menu a:not(.site-header__cta)');
  await expect(links).toHaveText(['글', '시리즈', '포트폴리오', '소개']);
  await expect(page.locator('header [aria-current="page"]')).toHaveText('포트폴리오');
  await expect(page.locator('header [aria-current="page"]')).toHaveAttribute('href', '/portfolio/');
});

for (const width of [375, 360]) test(`${width}px에서 현재 메뉴 항목이 처음부터 다 보인다`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  const menu = page.locator('.site-header__links-scroll');
  for (const path of ['/portfolio/', '/about/']) {
    await page.goto(path);
    const current = page.locator('header [aria-current="page"]');
    await expect(current).toHaveAttribute('href', path);
    await expect
      .poll(async () => {
        const [item, view] = [await boxOf(current), await boxOf(menu)];
        return item.x >= view.x - 0.5 && item.x + item.width <= view.x + view.width + 0.5;
      }, path)
      .toBe(true);
  }
  // 이미 다 보이는 항목이면 밀지 않는다
  await page.goto('/posts/');
  await page.evaluate(() => document.fonts.ready);
  expect(await menu.evaluate((el) => el.scrollLeft)).toBe(0);
});

test('제목은 포트폴리오 하나이고 옛 문구가 없다', async ({ page }) => {
  await expect(page).toHaveTitle('포트폴리오 | soggiebun');
  expect(await page.evaluate(() => [...document.querySelectorAll('h1')].map((h) => h.textContent))).toEqual(['포트폴리오']);
  await expect(page.locator('main')).not.toContainText('백엔드 개발자');
});

test('지면이 순서대로 놓이고 번호가 No.1부터 이어진다', async ({ page }) => {
  const articles = page.locator('[data-project]');
  expect(await articles.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.project))).toEqual(SLUGS);
  await expect(articles.locator('h2')).toHaveText(TITLES);
  await expect(articles.locator('[data-fact="kind"]')).toHaveText([
    'No.1, 예시 웹',
    'No.2, 예시 iOS · Android',
    'No.3, 예시 iOS · Android',
    'No.4',
    'No.5, 예시 웹',
  ]);
});

test('역할, 연도, 결과가 보이고 공개 예정에는 빈 줄이 없다', async ({ page }) => {
  const facts = spread(page, 'web-full').locator('dl > div');
  await expect(facts.locator('dt')).toHaveText(['역할', '연도', '결과']);
  await expect(facts.locator('dd')).toHaveText(['예시 역할', '2025–2026', '예시 결과 한 줄']);
  await expect(spread(page, 'web-min').locator('dd').nth(1)).toHaveText('2026–');
  await expect(spread(page, 'upcoming').locator('dl')).toHaveCount(0);
});

test('지면마다 링크는 제목 하나이고, 지면 어디를 눌러도 상세로 간다', async ({ page }) => {
  for (const slug of SLUGS.filter((s) => s !== 'upcoming')) {
    const link = spread(page, slug).locator('a');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', `/portfolio/${slug}/`);
  }
  // 왼쪽 위의 이미지 면을 누른다
  await spread(page, 'web-full').click({ position: { x: 60, y: 60 } });
  await expect(page).toHaveURL(/\/portfolio\/web-full\/$/);
  await expect(page).toHaveTitle('예시 웹앱 전체 | soggiebun');
  await page.locator('main a[href="/portfolio/"]').first().click();
  await expect(page).toHaveURL(/\/portfolio\/$/);
});

test('목록의 앱 이름이 상세 맨 위의 이름과 같다', async ({ page }) => {
  for (const slug of SLUGS.filter((s) => s !== 'upcoming')) {
    await page.goto('/portfolio/');
    const name = (await spread(page, slug).locator('h2').innerText()).trim();
    await page.goto(`/portfolio/${slug}/`);
    await expect(page.locator('main h1')).toHaveText(name);
  }
});

for (const width of [1280, 768, 375]) {
  test(`${width}px에서 지면 네 변에 테두리가 있고 글이 테두리에 붙지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of SLUGS) {
      const { borders, paddings } = await spread(page, slug).evaluate((el) => {
        const [s, e] = [getComputedStyle(el), getComputedStyle(el.querySelector('.entry')!)];
        return {
          borders: [s.borderTop, s.borderRight, s.borderBottom, s.borderLeft],
          paddings: [e.paddingLeft, e.paddingRight].map(parseFloat),
        };
      });
      expect(borders).toEqual(Array(4).fill('1px solid rgb(18, 18, 18)'));
      for (const p of paddings) expect(p).toBeGreaterThanOrEqual(16);
    }
  });
}

test('공개 예정은 링크 없이 "공개 예정"이 보이고 상세 주소가 없다', async ({ page, request }) => {
  const upcoming = spread(page, 'upcoming');
  await expect(upcoming.getByText('공개 예정', { exact: true })).toBeVisible();
  await expect(upcoming.locator('a')).toHaveCount(0);
  await expect(upcoming.locator('[data-device]')).toHaveCount(0);
  expect((await request.get('/portfolio/upcoming/')).status()).toBe(404);
});

test('지면에 대표색 변수가 들어 있고 공개 예정에는 대표색이 없다', async ({ page }) => {
  const vars = (slug: string) =>
    spread(page, slug).evaluate((el) =>
      ['--deep', '--pale', '--on-deep', '--title'].map((v) => (el as HTMLElement).style.getPropertyValue(v)),
    );
  expect(await vars('web-full')).toEqual(['#22a6aa', '#dceae8', '#121212', '#121212']);
  for (const v of await vars('upcoming')) expect(v).toMatch(/var\(--(ink|paper)\)/);
});

test('소개와 연락 보기가 소개 페이지로 간다', async ({ page }) => {
  const link = page.getByRole('link', { name: '소개와 연락 보기' });
  await expect(link).toHaveAttribute('href', '/about/');
  await link.click();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('화면이 몇 장이든 지면마다 이미지는 하나이고, 정보와 함께 지면 폭을 채운다', async ({ page }) => {
  for (const [slug, device] of Object.entries(DEVICES)) {
    const article = spread(page, slug);
    await expect(article.locator('img, video')).toHaveCount(1);
    await expect(article.locator('[data-device]')).toHaveCount(1);
    await expect(article.locator('[data-device]')).toHaveAttribute('data-device', device);
    const cells = article.locator('[data-cell]');
    await expect(cells).toHaveCount(2);
    const [plate, entry] = [await boxOf(cells.nth(0)), await boxOf(cells.nth(1))];
    const inner = await article.evaluate((el) => el.clientWidth);
    expect(Math.abs(plate.width - (inner * 8) / 12)).toBeLessThan(1);
    expect(Math.abs(plate.width + entry.width - inner)).toBeLessThan(1);
  }
  await expect(spread(page, 'upcoming').locator('img, video')).toHaveCount(0);
});

for (const width of [1280, 768, 375]) {
  test(`${width}px에서 이미지 전체가 면 가운데에 보이고, 면 높이가 모두 같다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    const heights: number[] = [];
    for (const slug of Object.keys(DEVICES)) {
      const plate = await boxOf(spread(page, slug).locator('[data-cell]').first());
      const device = await boxOf(spread(page, slug).locator('[data-device]'));
      const left = device.x - plate.x;
      const top = device.y - plate.y;
      const right = plate.width - left - device.width;
      const bottom = plate.height - top - device.height;
      for (const gap of [left, top, right, bottom]) expect(gap).toBeGreaterThan(8);
      expect(Math.abs(left - right)).toBeLessThan(1);
      expect(Math.abs(top - bottom)).toBeLessThan(1);
      heights.push(plate.height);
      if (width <= 900) {
        const entry = await boxOf(spread(page, slug).locator('[data-cell]').nth(1));
        expect(entry.y).toBeGreaterThanOrEqual(plate.y + plate.height - 1);
      }
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
  });
}

test('키보드 초점이 지면 전체에 보인다', async ({ page }) => {
  const link = spread(page, 'web-full').locator('a');
  await page.locator('.site-header__cta').focus();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  const outline = await link.evaluate((a) => {
    const s = getComputedStyle(a, '::after');
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), box: parseFloat(s.width) };
  });
  expect(outline.style).toBe('solid');
  expect(outline.width).toBeGreaterThanOrEqual(2);
  expect(Math.abs(outline.box - (await boxOf(spread(page, 'web-full'))).width)).toBeLessThan(1);
});

test('움직임 줄이기에서는 hover로 화면이 커지지 않는다', async ({ page }) => {
  const scale = async () => {
    await spread(page, 'web-full').hover({ position: { x: 60, y: 60 } });
    return spread(page, 'web-full')
      .locator('[data-shot]')
      .evaluate((el) => {
        el.getAnimations().forEach((a) => a.finish());
        return new DOMMatrix(getComputedStyle(el).transform).a;
      });
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await scale()).toBe(1);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(scale).toBeGreaterThan(1);
  // 커져도 면 밖으로 잘리지 않는다
  const plate = await boxOf(spread(page, 'web-full').locator('[data-cell]').first());
  const device = await boxOf(spread(page, 'web-full').locator('[data-device]'));
  expect(device.x).toBeGreaterThan(plate.x);
  expect(device.y).toBeGreaterThan(plate.y);
});

for (const width of [1280, 1000, 768, 375]) {
  test(`${width}px에서 옆으로 넘치지 않고 지면에 빈칸이 없다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await expectTextFits(page);
    for (const slug of SLUGS) await expectFilled(spread(page, slug));
    // 끊을 곳 없는 긴 글이 들어와도 같다
    await expectTextFits(page, { long: true });
    for (const slug of SLUGS) await expectFilled(spread(page, slug));
  });
}

test.describe('대표 화면 영상', () => {
  const CLIP = fileURLToPath(new URL('../fixtures/clip.webm', import.meta.url));
  const state = (page: Page) =>
    spread(page, 'mobile-full').locator('video').evaluate((v: HTMLVideoElement) => ({ paused: v.paused, time: v.currentTime }));
  const playing = async (page: Page) => {
    const { paused, time } = await state(page);
    return !paused && time > 0;
  };
  const still = { paused: true, time: 0 };

  test.beforeEach(async ({ page }) => {
    await page.route('**/images/portfolio/fixture.mp4', (r) => r.fulfill({ path: CLIP, contentType: 'video/webm' }));
  });

  test('지면에 마우스를 올린 동안만 반복하고 벗어나면 정지 화면으로 돌아간다', async ({ page }) => {
    await page.goto('/portfolio/');
    await spread(page, 'mobile-full').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(await state(page)).toEqual(still);
    await expect(spread(page, 'mobile-full').locator('video')).not.toHaveAttribute('src');
    await expect(spread(page, 'mobile-full').getByRole('button')).toHaveCount(0);

    // 그림이 아닌 글 쪽에 올려도 재생한다
    await spread(page, 'mobile-full').locator('h2').hover();
    await expect.poll(() => playing(page)).toBe(true);
    await expect(spread(page, 'mobile-full').locator('video')).toHaveJSProperty('loop', true);
    await page.mouse.move(0, 0);
    await expect.poll(() => state(page)).toEqual(still);
  });

  test('키보드 초점이 가면 재생하고 떠나면 멈춘다', async ({ page }) => {
    await page.goto('/portfolio/');
    const link = spread(page, 'mobile-full').getByRole('link');
    await page.keyboard.press('Tab');
    await link.focus();
    await expect.poll(() => playing(page)).toBe(true);
    await link.blur();
    await expect.poll(() => state(page)).toEqual(still);
  });

  test('"움직임 줄이기"에서는 마우스를 올려도 정지 화면이다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/portfolio/');
    await spread(page, 'mobile-full').locator('h2').hover();
    await page.waitForTimeout(500);
    expect(await state(page)).toEqual(still);
  });
});
