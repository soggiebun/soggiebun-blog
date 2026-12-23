import { fileURLToPath } from 'node:url';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { expectTextFits } from './text-fit';

const CLIP = fileURLToPath(new URL('../fixtures/clip.webm', import.meta.url));
const VIDEO = '**/images/portfolio/fixture.mp4';

const open = (page: Page, slug: string) => page.goto(`/portfolio/${slug}/`);
const section = (page: Page, key: string) => page.locator(`[data-section="${key}"]`);
const boxOf = async (l: Locator) => (await l.boundingBox())!;

test('순서: 구간 제목이 정해진 순서로 나온다', async ({ page }) => {
  await open(page, 'web-full');
  await expect(page.locator('main :is(h2, h3)')).toHaveText([
    '과제',
    '목표와 제약',
    '접근',
    '예시 선택 1 제목',
    '예시 선택 2 제목',
    '화면 모음',
    '결과',
    '확인한 방법',
    '아쉬운 점과 다음에 바꿀 점',
    '다음 프로젝트',
  ]);
  await expect(section(page, 'problem').locator('p:not(.say)')).toHaveText([
    '예시 과제 첫 문단입니다.',
    '예시 과제 둘째 문단입니다.',
  ]);
});

test('순서: 비운 구간은 제목도 없고, 모바일앱형에는 화면 모음이 없다', async ({ page }) => {
  await open(page, 'web-min');
  await expect(page.locator('main :is(h2, h3)')).toHaveText(['과제', '접근', '결과', '확인한 방법', '다음 프로젝트']);
  await open(page, 'mobile-full');
  await expect(page.getByRole('heading', { name: '화면 모음' })).toHaveCount(0);
});

test('정보: 이름(영문 이름이 제목과 다를 때만), 역할, 기간, 기술, 링크', async ({ page }) => {
  await open(page, 'web-full');
  const spec = page.locator('main dl');
  await expect(spec.locator('dt')).toHaveText(['이름', '역할', '기간', '기술', '링크']);
  await expect(spec.locator('dd').nth(0)).toHaveText('예시 웹앱 전체');
  await expect(spec.locator('dd').nth(1)).toHaveText('예시 역할');
  await expect(spec.locator('dd').nth(2)).toHaveText('2025.03.01 ~ 2026.01.02');
  await expect(spec.locator('dd').nth(3)).toHaveText('예시 기술 1, 예시 기술 2, 예시 기술 3');
  const links = spec.locator('dd').nth(4).locator('a');
  await expect(links).toHaveText(['예시 링크 ↗', '예시 저장소 ↗']);
  await expect(links.first()).toHaveAttribute('href', 'https://example.com/');
  await expect(links.first()).toHaveAttribute('target', '_blank');
  await expect(links.first()).toHaveAttribute('rel', 'noopener noreferrer');

  await open(page, 'web-min');
  await expect(spec.locator('dt')).toHaveText(['역할', '기간', '기술']);
  await expect(spec.locator('dd').nth(1)).toHaveText('2026.01.02 ~ 진행 중');

  await open(page, 'mobile-min');
  await expect(spec.locator('dd').nth(0)).toHaveText('예시 모바일앱 최소');
});

test('이미지 캡션은 자료에 있어도 보이지 않는다', async ({ page }) => {
  for (const slug of ['web-full', 'mobile-full']) {
    await page.goto(`/portfolio/${slug}/`);
    await expect(page.locator('main :is(img, video)').first()).toBeVisible();
    await expect(page.locator('main figcaption')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('캡션');
  }
});

test('위쪽: 틀에 맞는 기기가 보인다', async ({ page }) => {
  await open(page, 'web-full');
  const hero = page.locator('[data-hero]');
  await expect(hero.locator('[data-device="web"]')).toHaveCount(1);
  await expect(hero.locator('[data-device="phone"]')).toHaveCount(1);
  await open(page, 'web-min');
  await expect(hero.locator('[data-device]')).toHaveCount(1);

  await open(page, 'mobile-full');
  await expect(hero.locator('[data-device="web"]')).toHaveCount(0);
  const phones = hero.locator('[data-device="phone"]');
  await expect(phones.nth(0)).toBeVisible();
  await expect(phones.nth(1)).toBeHidden();
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(phones.nth(1)).toBeVisible();
  await open(page, 'mobile-min');
  await expect(phones).toHaveCount(1);
});

test('본문 목차 상자가 없고, 구간 주소로 열면 제목이 헤더에 가리지 않는다', async ({ page }) => {
  await open(page, 'web-full');
  await expect(page.locator('main').getByRole('navigation')).toHaveCount(0);
  await expect(page.locator('main a[href^="#"]')).toHaveCount(0);
  for (const id of ['problem', 'approach', 'result']) {
    await page.goto(`/portfolio/web-full/#${id}`);
    await expect
      .poll(async () => {
        const top = (await boxOf(page.locator(`#${id}`))).y;
        return top >= 118 && top < 300;
      })
      .toBe(true);
  }
});

test('폭과 비율: 1280px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const sizes = async (slug: string, expected: Record<string, [number, number]>) => {
    await open(page, slug);
    for (const [key, [width, ratio]] of Object.entries(expected)) {
      const box = await boxOf(section(page, key).locator('[data-shot]'));
      expect(box.width, key).toBeCloseTo(width, 0);
      expect(box.width / box.height, key).toBeCloseTo(ratio, 2);
    }
  };
  await sizes('web-full', {
    problem: [1280, 16 / 9],
    goals: [640, 1],
    approach: [1280, 16 / 9],
    choice1: [640, 4 / 5],
    choice2: [880, 4 / 3],
    gallery: [1280, 12 / 5],
    result: [1280, 16 / 9],
  });
  await sizes('mobile-full', {
    problem: [640, 4 / 5],
    goals: [1280, 16 / 9],
    approach: [640, 4 / 5],
    choice1: [880, 4 / 3],
    choice2: [1280, 16 / 9],
    result: [1280, 16 / 9],
  });
});

test('폭과 비율: 375px에서는 좁은 화면 비율을 쓴다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, 'web-full');
  for (const [key, width, ratio] of [
    ['problem', 375, 4 / 3],
    ['goals', 343, 1],
    ['approach', 375, 16 / 9],
    ['choice1', 343, 4 / 5],
    ['choice2', 343, 4 / 3],
    ['gallery', 375, 12 / 5],
    ['result', 375, 16 / 10],
  ] as const) {
    const box = await boxOf(section(page, key).locator('[data-shot]'));
    expect(box.width, key).toBeCloseTo(width, 0);
    expect(box.width / box.height, key).toBeCloseTo(ratio, 2);
  }
});

test('구조도: 목업보다 먼저 나오고, 좁은 화면에서는 상자 안에서만 밀린다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, 'web-full');
  const approach = section(page, 'approach');
  const box = approach.getByRole('region', { name: /구조도/ });
  expect((await boxOf(box)).width).toBeCloseTo(880, 0);
  // 밀 것이 없으면 상자는 탭 순서에 들지 않는다. 안의 링크만 든다.
  await expect(box).not.toHaveAttribute('tabindex');
  expect((await boxOf(box)).y).toBeLessThan((await boxOf(approach.locator('[data-shot]'))).y);

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(box.locator('img')).toHaveCSS('width', '640px');
  await expectTextFits(page);
  await expect(box.locator('img')).toHaveAttribute('loading', 'lazy');
  const link = box.getByRole('link');
  await expect(link).toHaveAttribute('href', '/apple-touch-icon.png');

  await expect(box).toHaveAttribute('tabindex', '0');
  await box.focus();
  await expect(box).toBeFocused();
  // 초점이 옮겨진 바로 그 순간의 키는 브라우저가 흘릴 수 있어 밀릴 때까지 누른다
  await expect
    .poll(async () => {
      await page.keyboard.press('ArrowRight');
      return box.evaluate((el) => el.scrollLeft);
    })
    .toBeGreaterThan(0);
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/apple-touch-icon\.png$/);
});

test('맨 위: 영문 이름(없으면 제목)이 유일한 h1이고 표제는 바로 아래, 비면 줄이 없다', async ({ page }) => {
  for (const [slug, name, headline] of [
    ['web-full', 'ExampleLongWebAppName', '예시 큰 표제 예시로만든아주긴표제열네글자 셋째 줄 넷째 줄'],
    ['web-min', '예시 웹앱 최소', null],
    ['mobile-full', 'Example', '예시 표제를 한 줄로 아주 길게 써서 넓은 화면에서도 두 줄로 나뉘는지 보는 글'],
    ['mobile-min', 'Example Mobile App', null],
  ] as const) {
    await open(page, slug);
    await expect(page.locator('main h1')).toHaveText(name);
    // locator는 개발 서버 도구 막대(shadow DOM)의 h1까지 센다
    expect(await page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1);
    const below = page.locator('main h1 + p');
    if (headline) {
      await expect(below).toHaveText(headline);
      const color = await page.locator('main h1').evaluate((el) => getComputedStyle(el).color);
      await expect(below).toHaveCSS('color', color);
    } else await expect(below).toHaveCount(0);
  }
});

test('heroFill이면 위쪽 전체가 대표색이고 이름과 표제는 흰색, 아니면 미색 바탕이다', async ({ page }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, 'mobile-full');
    const top = page.locator('[data-hero] > header');
    await expect(top).toHaveCSS('background-color', 'rgb(240, 96, 63)');
    await expect(top).toHaveCSS('color', 'rgb(18, 18, 18)');
    expect((await top.boundingBox())!.width).toBe(await page.evaluate(() => document.documentElement.clientWidth));
    for (const text of ['h1', 'h1 + p']) await expect(page.locator(`main ${text}`)).toHaveCSS('color', 'rgb(255, 255, 255)');
    await open(page, 'mobile-min');
    await expect(top).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
});

for (const width of [1280, 768, 375]) {
  test(`글자 크기: ${width}px에서 앱 이름 > 표제`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['web-full', 'web-min', 'mobile-full', 'mobile-min']) {
      await open(page, slug);
      const sizes = await page
        .locator('main :is(h1, h1 + p)')
        .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
      // 최소 예시에는 표제가 없다
      expect(sizes, slug).toHaveLength(slug.endsWith('full') ? 2 : 1);
      // 눈에 띄게 차이 나야 한다
      for (let i = 1; i < sizes.length; i++) expect(sizes[i - 1] / sizes[i], `${slug} ${sizes}`).toBeGreaterThan(1.1);
    }
  });

  test(`이름과 표제: ${width}px에서 화면 안에 들어오고 페이지가 넘치지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // 줄바꿈을 넣은 표제는 줄마다, 한 줄인 이름은 단어마다 한 조각이다.
    const words = width > 760 ? 1 : 3;
    for (const [slug, selector, count, rows] of [
      ['web-full', 'h1', 1, 1],
      ['web-full', 'h1 + p', 4, 4],
      ['web-min', 'h1', 3, words],
      ['mobile-full', 'h1', 1, 1],
      ['mobile-full', 'h1 + p', 14, width > 760 ? 2 : 4],
      ['mobile-min', 'h1', 3, words],
    ] as const) {
      const at = `${slug} ${selector}`;
      await open(page, slug);
      await page.evaluate(() => document.fonts.ready);
      await expectTextFits(page);
      const lines = page.locator(`main :is(${selector}) span`);
      await expect(lines, at).toHaveCount(count);
      const tops = await lines.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
      expect(new Set(tops).size, at).toBe(rows);
      // 글자 자체의 자리를 잰다. 줄이나 단어가 중간에서 꺾이면 사각형이 둘이 된다.
      const rects = await lines.evaluateAll((els) =>
        els.map((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return [...range.getClientRects()].map((r) => ({ left: r.left, right: r.right }));
        }),
      );
      // 넓은 화면의 모바일앱형은 오른쪽 대표색 면과 기기를 침범하지 않는다.
      const limit =
        slug.startsWith('mobile') && width > 760
          ? (await boxOf(page.locator('[data-hero] [data-device="phone"]').first())).x
          : width;
      for (const line of rects) {
        expect(line, at).toHaveLength(1);
        expect(line[0].left, at).toBeGreaterThanOrEqual(0);
        expect(line[0].right, at).toBeLessThanOrEqual(limit);
      }
    }
  });
}

for (const slug of ['web-full', 'mobile-full']) {
  for (const width of [1280, 768, 375]) {
    test(`긴 글: ${slug} ${width}px에서 끊을 곳 없는 글도 자기 자리 안에 있다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, slug);
      await expectTextFits(page, { long: true });
    });
  }
}

test.describe('영상', () => {
  /** 영상 요청을 가로채고 요청 수를 센다. */
  async function serve(page: Page, ok = true) {
    const seen = { count: 0, ok };
    await page.route(VIDEO, (route) => {
      seen.count++;
      return seen.ok ? route.fulfill({ path: CLIP, contentType: 'video/webm' }) : route.fulfill({ status: 404 });
    });
    return seen;
  }
  const video = (page: Page) => section(page, 'problem').locator('video');
  const button = (page: Page) => section(page, 'problem').getByRole('button');
  const playing = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0);
  const paused = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.paused);
  const toTop = (page: Page) => page.evaluate(() => window.scrollTo(0, 0));

  test('화면에 들어오면 받아서 재생하고 벗어나면 멈춘다', async ({ page }) => {
    const seen = await serve(page);
    await open(page, 'web-full');
    await page.waitForLoadState('networkidle');
    expect(seen.count).toBe(0);
    await expect(video(page)).not.toHaveAttribute('src');
    await expect(video(page)).toHaveAttribute('poster', '/apple-touch-icon.png');

    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page)).toBe(true);
    expect(seen.count).toBeGreaterThan(0);
    await expect(button(page)).toHaveAccessibleName('영상 멈춤');

    await toTop(page);
    await expect.poll(() => paused(page)).toBe(true);
    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page)).toBe(true);
  });

  test('첫 화면의 휴대폰 영상은 열자마자 반복 재생하고 멈출 수 있다', async ({ page }) => {
    await serve(page);
    await open(page, 'mobile-full');
    const hero = page.locator('[data-hero]');
    const first = hero.locator('video');
    await expect(first).toHaveJSProperty('loop', true);
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
    // 끝까지 가도 처음부터 이어진다
    await first.evaluate((v: HTMLVideoElement) => (v.currentTime = v.duration - 0.05));
    await page.waitForTimeout(600);
    expect(await first.evaluate((v: HTMLVideoElement) => !v.paused && !v.ended)).toBe(true);
    await expect(hero.getByRole('img', { name: '예시 휴대폰 화면 1' })).toHaveCount(1);
    await page.setViewportSize({ width: 375, height: 800 });
    await hero.getByRole('button', { name: '영상 멈춤' }).click();
    expect(await first.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  });

  test('직접 멈춘 영상은 다시 들어와도 멈춘 채다', async ({ page }) => {
    await serve(page);
    await open(page, 'web-full');
    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page)).toBe(true);
    const size = await boxOf(button(page));
    expect([size.width, size.height]).toEqual([44, 44]);

    await button(page).focus();
    await page.keyboard.press('Enter');
    await expect(button(page)).toHaveAccessibleName('영상 재생');
    expect(await paused(page)).toBe(true);

    await toTop(page);
    await expect(video(page)).not.toBeInViewport();
    await video(page).scrollIntoViewIfNeeded();
    await expect(video(page)).toBeInViewport();
    await page.waitForTimeout(400);
    expect(await paused(page)).toBe(true);

    await button(page).click();
    await expect.poll(() => playing(page)).toBe(true);
    await expect(button(page)).toHaveAccessibleName('영상 멈춤');
  });

  test('받지 못하면 정지 화면과 "영상 재생"이 남고, 누르면 다시 받는다', async ({ page }) => {
    const seen = await serve(page, false);
    await open(page, 'web-full');
    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => seen.count).toBeGreaterThan(0);
    await expect(button(page)).toHaveAccessibleName('영상 재생');
    await expect.poll(() => paused(page)).toBe(true);
    // src가 비어 있어야 브라우저가 정지 화면을 다시 그린다
    await expect(video(page)).not.toHaveAttribute('src');
    await expect(video(page)).toHaveAttribute('poster', '/apple-touch-icon.png');
    await expect(video(page)).toBeVisible();

    seen.ok = true;
    await button(page).click();
    await expect.poll(() => playing(page)).toBe(true);
    await expect(button(page)).toHaveAccessibleName('영상 멈춤');
  });

  test('대체 글은 한 번만 읽히고 단추와 이어진다', async ({ page }) => {
    await serve(page);
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ reducedMotion });
      await open(page, 'web-full');
      await expect(section(page, 'problem').getByRole('img', { name: '예시 과제 화면', exact: true })).toHaveCount(1);
      await expect(video(page)).toHaveAttribute('aria-hidden', 'true');
      await expect(video(page)).not.toHaveAttribute('aria-label');
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(button(page)).toHaveAccessibleDescription('예시 과제 화면');
    await expect(section(page, 'choice1').getByRole('button')).toHaveAccessibleDescription('예시 선택 1 화면');
  });

  test('브라우저가 재생을 거절하면 "영상 재생"이 남고, 누르면 재생한다', async ({ page }) => {
    await serve(page);
    const errors: Error[] = [];
    page.on('pageerror', (e) => errors.push(e));
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      const w = window as unknown as { refused: number; allowed: boolean };
      w.refused = 0;
      HTMLMediaElement.prototype.play = function () {
        if (w.allowed) return play.call(this);
        w.refused++;
        return Promise.reject(new DOMException('막힘', 'NotAllowedError'));
      };
    });
    await open(page, 'web-full');
    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => (window as unknown as { refused: number }).refused)).toBeGreaterThan(0);
    await expect(button(page)).toHaveAccessibleName('영상 재생');
    expect(await paused(page)).toBe(true);

    await page.evaluate(() => Object.assign(window, { allowed: true }));
    await button(page).click();
    await expect.poll(() => playing(page)).toBe(true);
    await expect(button(page)).toHaveAccessibleName('영상 멈춤');
    expect(errors).toEqual([]);
  });

  test('영상 두 개는 따로 움직인다', async ({ page }) => {
    await serve(page);
    // 두 영상이 함께 보이게 화면을 아주 길게 한다
    await page.setViewportSize({ width: 375, height: 6000 });
    await open(page, 'web-full');
    const other = section(page, 'choice1');
    const otherPlaying = () => other.locator('video').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0);
    await expect.poll(() => playing(page)).toBe(true);
    await expect.poll(otherPlaying).toBe(true);

    await button(page).click();
    await expect(button(page)).toHaveAccessibleName('영상 재생');
    expect(await paused(page)).toBe(true);
    expect(await otherPlaying()).toBe(true);
    await expect(other.getByRole('button')).toHaveAccessibleName('영상 멈춤');
  });

  test('직접 멈춘 영상은 움직임 줄이기를 켰다 꺼도 멈춘 채다', async ({ page }) => {
    await serve(page);
    await open(page, 'web-full');
    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page)).toBe(true);
    await button(page).click();
    await expect(button(page)).toHaveAccessibleName('영상 재생');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(section(page, 'problem').locator('button')).toBeHidden();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(button(page)).toHaveAccessibleName('영상 재생');
    await page.waitForTimeout(400);
    expect(await paused(page)).toBe(true);

    await button(page).click();
    await expect.poll(() => playing(page)).toBe(true);
  });

  test('움직임 줄이기에서는 받지 않고 단추도 없다', async ({ page }) => {
    const seen = await serve(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'web-full');
    await video(page).scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    expect(seen.count).toBe(0);
    await expect(section(page, 'problem').locator('button')).toBeHidden();
  });

  test('보는 중에 움직임 줄이기를 켜면 멈춘다', async ({ page }) => {
    await serve(page);
    await open(page, 'web-full');
    await video(page).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page)).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => paused(page)).toBe(true);
    await expect(section(page, 'problem').locator('button')).toBeHidden();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect.poll(() => playing(page)).toBe(true);
  });
});

test('자바스크립트가 없으면 정지 화면만 보인다', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await open(page, 'web-full');
  await expect(section(page, 'problem').locator('video')).toHaveAttribute('poster', '/apple-touch-icon.png');
  await expect(section(page, 'problem').locator('button')).toBeHidden();
  // 밀 수 있는지 잴 수 없으므로 구조도 상자는 늘 탭 순서에 든다
  await expect(section(page, 'approach').getByRole('region', { name: /구조도/ })).toHaveAttribute('tabindex', '0');
  await context.close();
});

test('다음 프로젝트: 뒤의 두 개, 공개 예정은 링크 없이', async ({ page }) => {
  await open(page, 'mobile-full'); // 다음은 mobile-min, upcoming
  const items = page.locator('[data-next] li');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0).getByRole('link', { name: '예시 모바일앱 최소' })).toHaveAttribute(
    'href',
    '/portfolio/mobile-min/',
  );
  // 물체 이미지가 없으면 대표색 면
  await expect(items.nth(0).locator('img')).toHaveCount(0);
  await expect(items.nth(0).locator('[data-object]')).toHaveCSS('background-color', 'rgb(49, 130, 246)');
  await expect(items.nth(1)).toContainText('예시 공개 예정');
  await expect(items.nth(1).locator('a')).toHaveCount(0);

  await open(page, 'web-min'); // 끝이면 처음으로: web-full, mobile-full
  await expect(items.locator('a')).toHaveText(['예시 웹앱 전체', '예시 모바일앱 전체']);
  await expect(items.locator('img')).toHaveCount(2);
  await expect(page.locator('main').getByRole('link', { name: '포트폴리오 목록' }).last()).toHaveAttribute(
    'href',
    '/portfolio/',
  );
});

// 아래 구간은 가운데 640px 기둥이다. 첫 화면 글과 조금만 어긋나는 중간 폭에서는 같은 왼쪽 선에 맞춘다.
for (const width of [375, 761, 768, 900, 1024, 1440]) {
  test(`왼쪽 선: ${width}px에서 첫 화면 글과 아래 구간의 자리`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['web-full', 'mobile-full']) {
      await open(page, slug);
      const gut = (await boxOf(page.locator('[data-hero] .back'))).x;
      const content = await page.evaluate(() => document.querySelector('main')!.clientWidth);
      const expected = width > 900 ? (content - 640) / 2 : gut;
      const columns = page.locator('main :is([data-section] h2, [data-section] h3, [data-section] p, [data-shot="mid"])');
      const lefts = await columns.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().left));
      expect(lefts.length, slug).toBeGreaterThan(5);
      for (const left of lefts) expect(left, slug).toBeCloseTo(expected, 0);
    }
  });
}

// 과제 목업은 선택이다. 그림이 없으면 글과 다음 구간 사이는 구간 여백만 남는다.
for (const [width, major] of [[1280, 128], [768, 128], [375, 88]] as const) {
  test(`과제에 그림이 없을 때: ${width}px에서 다음 구간까지의 간격`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const gap = async (next: string) => {
      const text = await boxOf(section(page, 'problem').locator('p').last());
      return (await boxOf(section(page, next).locator(':is(h2, h3)'))).y - (text.y + text.height);
    };
    for (const slug of ['web-min', 'mobile-min']) {
      await open(page, slug);
      await expect(section(page, 'problem').locator('[data-shot]')).toHaveCount(0);
      expect(await gap('approach'), slug).toBeCloseTo(major, 0);
    }
    // 목표와 제약까지 있는 예시는 과제 그림도 있으므로, 그림을 빼고 잰다
    for (const slug of ['web-full', 'mobile-full']) {
      await open(page, slug);
      await section(page, 'problem').locator('figure').evaluate((el) => el.remove());
      expect(await gap('goals'), slug).toBeCloseTo(48, 0);
    }
  });
}
