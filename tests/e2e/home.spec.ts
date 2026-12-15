import { test, expect } from '@playwright/test';
import { distPostCount } from './dist-counts';

test('대표 글은 featured 글이다', async ({ page }) => {
  await page.goto('/');
  const lead = page.locator('[data-section="lead"]');
  const first = lead.locator('[data-slide="0"]');
  await expect(first.locator('h2')).toHaveText('React 공식 문서: You Might Not Need an Effect');
  await expect(first.locator('a[href="/posts/you-might-not-need-an-effect/"]').first()).toBeVisible();
  await expect(first.locator('time')).toHaveAttribute('datetime', /\+09:00$/);
});

test('썸네일이 없는 대표 글은 글자 표지 없이 글 박스가 전체 폭을 쓴다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const lead = page.locator('[data-section="lead"]');
  await expect(lead.locator('.cover')).toHaveCount(0);
  await expect(lead.locator('img')).toHaveCount(0);
  const box = await lead.boundingBox();
  const body = await lead.locator('[data-slide="0"] .lead__body').boundingBox();
  expect(body!.width).toBeGreaterThan(box!.width - 1);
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

test('시리즈 띠 위에 "시리즈 글" 제목이 있고, 2편 이상이면 전체보기 화살표가 시리즈 페이지로 간다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2, name: '시리즈 글' })).toBeVisible();
  const more = page.getByRole('link', { name: 'React 공식 문서 번역 시리즈 전체 보기' });
  await expect(more).toHaveAttribute('href', '/series/react-docs/');
});

test('주제 칸이 시리즈 글 한 칸보다 넓다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const band = page.locator('[data-section="series"]');
  const head = await band.locator('.band__head').boundingBox();
  const item = await band.locator('li').first().boundingBox();
  expect(head!.width).toBeGreaterThan(item!.width);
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
    expect(await col.locator('.col__title').count()).toBeLessThanOrEqual(3);
  }
  await expect(page.locator('[data-topic="devlog"] .col__title')).toHaveCount(2);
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

test.describe('대표 글 캐러셀', () => {
  const pos = (page) => page.locator('.lead-carousel__pos');
  test('6초마다 다음 글로, 끝에서 처음으로 돈다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(pos(page)).toHaveText('01 / 03');
    await page.clock.runFor(6100);
    await expect(pos(page)).toHaveText('02 / 03');
    await expect(page.locator('[data-slide="1"]')).not.toHaveAttribute('inert', '');
    await expect(page.locator('[data-slide="0"]')).toHaveAttribute('inert', '');
    await page.clock.runFor(12200);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('다음·이전·점 버튼으로 이동하고 이전은 처음에서 마지막으로 돈다', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '이전 대표 글' }).click();
    await expect(pos(page)).toHaveText('03 / 03');
    await page.getByRole('button', { name: '2번째 대표 글로 이동' }).click();
    await expect(pos(page)).toHaveText('02 / 03');
    await expect(page.getByRole('button', { name: '2번째 대표 글로 이동' })).toHaveAttribute('aria-current', 'true');
    await page.getByRole('button', { name: '다음 대표 글' }).click();
    await expect(pos(page)).toHaveText('03 / 03');
  });
  test('일시정지 후 hover를 빼도 멈춰 있다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: '자동 넘김 일시정지' }).click();
    await expect(page.getByRole('button', { name: '자동 넘김 재생' })).toBeVisible();
    await page.mouse.move(0, 0);
    const blur = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await blur();
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
    await page.getByRole('button', { name: '자동 넘김 재생' }).click();
    await blur();
    await page.mouse.move(0, 0);
    await page.clock.runFor(6100);
    await expect(pos(page)).toHaveText('02 / 03');
  });
  test('마우스를 올리면 멈추고 빼면 다시 간다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.locator('[data-section="lead"]').hover();
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
    await page.mouse.move(0, 0);
    await page.clock.runFor(6100);
    await expect(pos(page)).toHaveText('02 / 03');
  });
  test('회전 중엔 aria-live가 off, 포커스가 들어가면 polite', async ({ page }) => {
    await page.goto('/');
    const track = page.locator('.lead-carousel__track');
    await expect(track).toHaveAttribute('aria-live', 'off');
    await page.getByRole('button', { name: '1번째 대표 글로 이동' }).focus();
    await expect(track).toHaveAttribute('aria-live', 'polite');
  });
  test('포커스가 칸 안에 있으면 멈춘다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: '1번째 대표 글로 이동' }).focus();
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('동작 줄이기면 멈춘 채 시작한다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await page.goto('/');
    await expect(page.getByRole('button', { name: '자동 넘김 재생' })).toBeVisible();
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('넘어가도 칸 높이가 같다', async ({ page }) => {
    await page.goto('/');
    const lead = page.locator('[data-section="lead"]');
    const h1 = (await lead.boundingBox())!.height;
    await page.getByRole('button', { name: '다음 대표 글' }).click();
    await page.waitForTimeout(700);
    expect((await lead.boundingBox())!.height).toBe(h1);
  });
});
