import { test, expect } from '@playwright/test';
import { SITE } from '../../src/site.config';

const LABELS = ['공부 기록', '개발기', '번역', '생각'];

test('Topics 드롭다운엔 주제 4개만 있고 고르면 주제 목록으로 간다', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('button[aria-controls="topics-menu"]');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const links = page.locator('#topics-menu a');
  await expect(links).toHaveCount(4);
  const texts = await links.allInnerTexts();
  LABELS.forEach((label, i) => expect(texts[i].trim().startsWith(label)).toBe(true));
  expect(texts.join(' ')).not.toContain('전체');
  await page.locator('#topics-menu a', { hasText: '번역' }).click();
  await page.waitForURL('**/topics/translation/');
});

test('Topics 옆에 전체 글 수가 보인다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('total-count')).toHaveText('6');
});

test('Esc와 바깥 클릭으로 드롭다운이 닫힌다', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('button[aria-controls="topics-menu"]');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#topics-menu')).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const box = await page.locator('#topics-menu').boundingBox();
  expect(box).not.toBeNull();
  // 드롭다운 오른쪽 바깥, 헤더 아래 본문 영역을 클릭한다
  const x = box!.x + box!.width + 200;
  const y = box!.y + box!.height + 40;
  expect(await page.evaluate(([px, py]) => !document.getElementById('topics-menu')!.contains(document.elementFromPoint(px, py)), [x, y])).toBe(true);
  await page.mouse.click(x, y);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('키보드로 드롭다운을 열고 닫을 수 있다', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('button[aria-controls="topics-menu"]');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
});

test('아래로 스크롤하면 헤더가 숨고, 위로 올리면 나타난다. 드롭다운이 열려 있으면 숨지 않는다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.body.style.minHeight = '3000px';
  });
  const header = page.locator('header.site-header');
  const scrollY = () => page.evaluate(() => window.scrollY);
  await expect(header).not.toHaveClass(/is-collapsed/);
  await page.mouse.wheel(0, 600);
  await expect.poll(scrollY).toBeGreaterThan(140);
  await expect(header).toHaveClass(/is-collapsed/);
  const before = await scrollY();
  await page.mouse.wheel(0, -200);
  await expect.poll(scrollY).toBeLessThan(before);
  await expect(header).not.toHaveClass(/is-collapsed/);
  // 열린 상태에서는 숨지 않는다
  await page.locator('button[aria-controls="topics-menu"]').click();
  await expect(page.locator('#topics-menu')).toBeVisible();
  const open = await scrollY();
  await page.mouse.wheel(0, 600);
  await expect.poll(scrollY).toBeGreaterThan(open + 200);
  await expect(header).not.toHaveClass(/is-collapsed/);
});

test('햄버거 버튼이 없다', async ({ page }) => {
  await page.goto('/');
  const labels = await page
    .locator('header button')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
  labels.forEach((l) => expect(l).not.toContain('메뉴'));
  await expect(page.locator('.burger')).toHaveCount(0);
});

test('375px 폭에서 페이지 가로 스크롤이 없고 mono 줄만 가로 스크롤된다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(375);
  const scrolls = await page
    .locator('.site-header__links-scroll')
    .evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(scrolls).toBe(true);
});

test('Threads 링크가 새 탭으로 열린다', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('header a', { hasText: 'Threads' });
  await expect(link).toHaveAttribute('href', SITE.threads);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
});

test('메뉴 칸과 푸터 링크가 있다', async ({ page }) => {
  await page.goto('/');
  for (const t of ['글', '시리즈', '소개']) {
    await expect(page.locator('.site-header__menu a', { hasText: new RegExp(`^${t}$`) })).toHaveCount(1);
  }
  await expect(page.locator('button[data-search-open]')).toHaveText('⌕ 검색');
  await expect(page.locator('footer')).toContainText('© 2026 soggiebun');
  await expect(page.locator('footer a[href="/rss.xml"]')).toHaveCount(1);
});

test('로고는 첫 화면에서만 h1이다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('header h1')).toHaveCount(1);
  await expect(page.locator('header h1')).toHaveText(SITE.title);
  await expect(page.locator('header .site-header__tagline')).toHaveText(SITE.tagline);
  await page.goto('/posts/');
  await expect(page.locator('header h1')).toHaveCount(0);
});

test('태그라인은 로고 글자 아래에 겹치지 않게 놓인다', async ({ page }) => {
  await page.goto('/');
  const logo = await page.locator('header .site-header__logo').boundingBox();
  const tagline = await page.locator('header .site-header__tagline').boundingBox();
  expect(logo && tagline).toBeTruthy();
  expect(tagline!.y).toBeGreaterThanOrEqual(logo!.y + logo!.height);
});
