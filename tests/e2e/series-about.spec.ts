import { test, expect, type Page } from '@playwright/test';

test('/series/ 에 두 시리즈와 상태 라벨, 편 링크가 글로 이동한다', async ({ page }) => {
  await page.goto('/series/');
  await expect(page).toHaveTitle('시리즈 | soggiebun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('시리즈');
  const bands = page.locator('[data-section="series"]');
  await expect(bands).toHaveCount(2);
  await expect(bands.first()).toContainText('진행 중');
  await expect(bands.nth(1)).toContainText('진행 중');
  const link = bands.filter({ hasText: 'React 공식 문서 번역' }).locator('li a').first();
  await expect(link).toHaveAttribute('href', '/posts/react-docs-describing-the-ui/');
  await link.click();
  await expect(page).toHaveURL(/\/posts\/react-docs-describing-the-ui\/$/);
});

test('/series/react-docs/ 에 2편이 순서대로 있다', async ({ page }) => {
  await page.goto('/series/react-docs/');
  await expect(page).toHaveTitle('React 공식 문서 번역 시리즈 | soggiebun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('React 공식 문서 번역');
  const items = page.locator('[data-section="series"] li');
  await expect(items).toHaveCount(2);
  await expect(items.first().locator('a')).toHaveAttribute('href', '/posts/react-docs-describing-the-ui/');
  await expect(items.nth(1).locator('a')).toHaveAttribute('href', '/posts/you-might-not-need-an-effect/');
});

test('/about/ 제목과 메뉴의 현재 위치가 맞고 푸터에 Threads 링크가 있다', async ({ page }) => {
  await page.goto('/about/');
  await expect(page).toHaveTitle('소개 | soggiebun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('이하정');
  await expect(page.locator('footer a[href="https://www.threads.com/@capt.soggiebun"]')).toBeVisible();
  await expect(page.locator('header [aria-current="page"]')).toContainText('소개');
});

test.describe('/about/ 소개 내용', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/about/');
  });

  test('이름, 한 줄 소개, 강점 3개, 경력이 보인다', async ({ page }) => {
    const profile = page.locator('[data-about="profile"]');
    await expect(profile).toContainText('이하정');
    await expect(profile).toContainText('필요한 서비스를 먼저 찾아내고, 기획부터 개발까지 완성하는 백엔드 개발자');
    await expect(page.locator('[data-about="strengths"] h3')).toHaveText([
      /주체적인 문제 해결$/,
      /아이디어 기획과 구현$/,
      /개발부터 배포까지$/,
    ]);
    await expect(page.locator('[data-about="intro"] p')).toHaveCount(4);
    // 프로젝트는 회사(경력) 구역 안에 있어야 어디서 한 일인지 보인다.
    const career = page.locator('[data-about="career"]');
    await expect(career.locator('h3')).toHaveText(['현대오토에버']);
    await expect(career.locator('h4')).toHaveText(['담당 업무', '주요 프로젝트']);
    await expect(career.locator('[data-about="duties"] h5')).toHaveText([
      '주요 운영 서비스',
      '현대차 검색 서비스 백엔드 API 개발·운영',
    ]);
    await expect(career.locator('[data-about="projects"] h5')).toHaveText([
      '자사 어플리케이션 Modernization',
      'Kafka connector를 이용한 CDC 데이터 파이프라인 구현',
      '맛집 추천 서비스 개발',
    ]);
    await expect(page.locator('main')).not.toContainText('자리표시');
  });

  test('연락 링크 주소가 맞다', async ({ page }) => {
    const contact = page.locator('[data-about="contact"]');
    await expect(contact.locator('a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:961210eee@gmail.com');
    await expect(contact.locator('a[href="https://github.com/healtheefart"]')).toBeVisible();
    for (const a of await contact.locator('a[target="_blank"]').all()) {
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
  });

  test('전화번호가 없다', async ({ page }) => {
    expect(await page.content()).not.toMatch(/01[016789][-. ]?\d{3,4}[-. ]?\d{4}/);
  });

  test('제목 단계를 건너뛰지 않는다', async ({ page }) => {
    const levels = await page.locator('main :is(h1,h2,h3,h4,h5)').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((l, i) => expect(l - levels[i]).toBeLessThanOrEqual(1));
  });

  test('PC 첫 화면에 강점 3개가 들어온다', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const box = await page.locator('[data-about="strengths"]').boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(800);
  });

  test('375px에서 넘치지 않고 강점이 세로로 쌓인다', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    const xs = await page.locator('[data-about="strengths"] h3').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().x));
    expect(new Set(xs).size).toBe(1);
  });

  const strength = (page: Page, i: number) => {
    const li = page.locator('[data-about="strengths"] li').nth(i);
    return { li, button: li.locator('button'), body: li.locator('p') };
  };

  test('강점은 마우스를 올리면 열리고 나가면 닫히며 아래가 밀리지 않는다', async ({ page }) => {
    const [first, second] = [strength(page, 0), strength(page, 1)];
    const introY = async () => (await page.locator('[data-about="intro"]').boundingBox())!.y;
    const before = await introY();
    await expect(first.body).toBeHidden();
    await first.li.hover();
    await expect(first.body).toBeVisible();
    await expect(first.button).toHaveAttribute('aria-expanded', 'true');
    expect(await introY()).toBe(before);
    await second.li.hover();
    await expect(second.body).toBeVisible();
    await expect(first.body).toBeHidden();
    await page.mouse.move(0, 0);
    await expect(second.body).toBeHidden();
  });

  test('강점은 키보드로 열고 Esc와 Enter로 닫고 연다', async ({ page }) => {
    const [first, second] = [strength(page, 0), strength(page, 1)];
    await page.locator('header a, header button').last().focus();
    for (let i = 0; i < 10 && !(await first.button.evaluate((b) => b === document.activeElement)); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(first.button).toBeFocused();
    await expect(first.body).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(first.body).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(first.body).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(second.body).toBeVisible();
    await expect(first.body).toBeHidden();
  });

  test.describe('터치', () => {
    test.use({ hasTouch: true, viewport: { width: 375, height: 800 } });
    test('하나를 연 채 다른 강점을 눌러도 바로 열리고, 다시 누르면 닫힌다', async ({ page }) => {
      const [first, second] = [strength(page, 0), strength(page, 1)];
      await first.button.tap();
      await expect(first.body).toBeVisible();
      await second.button.tap();
      await expect(second.body).toBeVisible();
      await expect(first.body).toBeHidden();
      await second.button.tap();
      await expect(second.body).toBeHidden();
    });
  });

  test.describe('스크립트가 꺼진 상태', () => {
    test.use({ javaScriptEnabled: false });
    for (const width of [1280, 375]) {
      test(`${width}px에서 강점 설명이 모두 보인다`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        for (const i of [0, 1, 2]) await expect(strength(page, i).body).toBeVisible();
      });
    }
  });
});
