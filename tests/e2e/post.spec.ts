import { test, expect } from '@playwright/test';

const TRANS2 = '/posts/you-might-not-need-an-effect/';
const TRANS1 = '/posts/react-docs-describing-the-ui/';

function ldBlocks(blocks: string[]) {
  return blocks.map((b) => JSON.parse(b));
}

test('번역 글: 원문 상자에 링크와 기준 월이 있다', async ({ page }) => {
  await page.goto(TRANS2);
  const link = page.locator('a[href="https://react.dev/learn/you-might-not-need-an-effect"]');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('rel', /noopener/);
  await expect(link).not.toHaveAttribute('rel', /nofollow/);
  await expect(page.getByTestId('source-box')).toContainText('2026.11 기준');
});

test('번역이 아닌 글엔 원문 상자가 없다', async ({ page }) => {
  await page.goto('/posts/git-rebase-basics/');
  await expect(page.getByTestId('source-box')).toHaveCount(0);
});

test('cover 없는 글도 표지 문구가 비어 있지 않다', async ({ page }) => {
  await page.goto('/posts/why-i-write-in-public/');
  const text = await page.getByTestId('cover-text').first().innerText();
  expect(text.trim().length).toBeGreaterThan(0);
  await expect(page.locator('h1')).toHaveCount(1);
});

test('목차에 h2가 나오고 스크롤하면 현재 항목이 강조된다', async ({ page }) => {
  await page.goto(TRANS2);
  const items = page.locator('[data-testid="toc"] a');
  await expect(items).toHaveCount(3);
  await expect(items.first()).toHaveText('Effect는 탈출구다');
  await expect(items.first()).toHaveAttribute('aria-current', 'true');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(items.last()).toHaveAttribute('aria-current', 'true');
  await expect(items.first()).not.toHaveAttribute('aria-current', 'true');
});

test('시리즈 글: n/N 표시와 이전·다음 링크', async ({ page }) => {
  await page.goto(TRANS2);
  await expect(page.getByTestId('post-meta')).toContainText('시리즈: React 공식 문서 번역 2/2');
  const nav = page.getByTestId('series-nav');
  await expect(nav.locator(`a[href="${TRANS1}"]`)).toBeVisible();
  await expect(nav.getByText('다음')).toHaveCount(0);
  await expect(nav.locator('a')).toHaveCount(1);
});

test('역자 주와 코드 블록 파일 이름이 렌더링된다', async ({ page }) => {
  await page.goto(TRANS2);
  await expect(page.locator('.translator-note')).toBeVisible();
  await expect(page.locator('.translator-note')).toContainText('역자 주');
  await expect(page.locator('pre [data-filename]')).toHaveText('Form.jsx');
  const bg = await page.locator('pre').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(18, 18, 18)');
});

test('draft 글 주소는 빌드에 없다', async ({ page }) => {
  const res = await page.goto('/posts/draft-unfinished-note/');
  expect(res?.status()).toBe(404);
});

test('글 화면 head: canonical·og:type article·og:image·JSON-LD BlogPosting', async ({ page }) => {
  await page.goto(TRANS2);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe(TRANS2);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(og!.endsWith('/og/posts/you-might-not-need-an-effect.png')).toBe(true);
  const parsed = ldBlocks(await page.locator('script[type="application/ld+json"]').allTextContents());
  const posting = parsed.find((j) => j['@type'] === 'BlogPosting');
  expect(posting.headline).toBe('React 공식 문서: You Might Not Need an Effect');
  expect(posting.isPartOf.name).toBe('React 공식 문서 번역');
  const crumbs = parsed.find((j) => j['@type'] === 'BreadcrumbList');
  expect(crumbs.itemListElement).toHaveLength(3);
});

test('번역 글 JSON-LD에 isBasedOn = source.url', async ({ page }) => {
  await page.goto(TRANS2);
  const parsed = ldBlocks(await page.locator('script[type="application/ld+json"]').allTextContents());
  const posting = parsed.find((j) => j['@type'] === 'BlogPosting');
  expect(posting.isBasedOn).toBe('https://react.dev/learn/you-might-not-need-an-effect');
});

test('시리즈 아닌 글 JSON-LD에는 isPartOf가 없다', async ({ page }) => {
  await page.goto('/posts/why-i-write-in-public/');
  const parsed = ldBlocks(await page.locator('script[type="application/ld+json"]').allTextContents());
  const posting = parsed.find((j) => j['@type'] === 'BlogPosting');
  expect(posting.isPartOf).toBeUndefined();
});

test('날짜 time 요소의 datetime이 +09:00으로 끝난다', async ({ page }) => {
  await page.goto(TRANS2);
  const dt = await page.getByTestId('post-meta').locator('time').getAttribute('datetime');
  expect(dt!.endsWith('+09:00')).toBe(true);
});

test('pagefind 색인에서 제목과 주제 필터가 값으로 나온다', async ({ page }) => {
  await page.goto(TRANS2);
  await expect(page.locator('article[data-pagefind-body]')).toHaveCount(1);
  const result = await page.evaluate(async () => {
    const pf = await import(/* @vite-ignore */ '/pagefind/pagefind.js');
    const search = await pf.search('동기화탈출');
    if (search.results.length === 0) return { count: 0, title: null, topic: null };
    const data = await search.results[0].data();
    return { count: search.results.length, title: data.meta.title, topic: data.filters.topic };
  });
  expect(result.count).toBe(1);
  expect(result.title).toBe('React 공식 문서: You Might Not Need an Effect');
  expect(result.topic).toEqual(['번역']);
});
