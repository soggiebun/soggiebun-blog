import { test, expect } from '@playwright/test';

// 예시 화면은 모두 정사각형(/apple-touch-icon.png)이라 390×844가 아닌 이미지가 들어온 경우를 함께 본다.
for (const width of [1280, 768, 375]) {
  test(`휴대폰 틀: ${width}px에서 화면은 390×844 비율이고 옆 버튼이 잘리지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['', 'web-full/', 'mobile-full/', 'mobile-min/']) {
      await page.goto(`/portfolio/${path}`);
      const phones = await page.locator('[data-device="phone"]:visible').evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect();
          const screen = el.querySelector('img')!.getBoundingClientRect();
          // 버튼은 틀 오른쪽 밖에 있다. 틀을 담은 칸(넘침을 자르는 가장 가까운 상자)과 화면 안에 있어야 한다.
          let clip = el as Element | null;
          while (clip && getComputedStyle(clip).overflowX === 'visible') clip = clip.parentElement;
          const button = getComputedStyle(el, '::before');
          return {
            ratio: screen.height / screen.width,
            sides: [screen.left - box.left, box.right - screen.right, screen.top - box.top, box.bottom - screen.bottom],
            button: parseFloat(button.width),
            buttonRight: box.left + parseFloat(button.left) + parseFloat(button.width),
            limit: Math.min(clip?.getBoundingClientRect().right ?? Infinity, document.documentElement.clientWidth),
          };
        }),
      );
      expect(phones.length, path).toBeGreaterThan(0);
      for (const phone of phones) {
        expect(phone.ratio, path).toBeCloseTo(844 / 390, 2);
        // 네 면의 테두리 두께가 같다
        for (const side of phone.sides) expect(Math.abs(side - phone.sides[0]), `${path} ${phone.sides}`).toBeLessThan(0.5);
        expect(phone.button, path).toBeGreaterThan(0);
        expect(phone.buttonRight, path).toBeLessThanOrEqual(phone.limit);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    }
  });
}

// 웹 화면 이미지 둘레에는 어느 대표색에서도 선을 두르지 않는다. 먹색(web-min)은 빌드 때 색을 보고 선을 넣던 경우다.
const COLORS = ['#22a6aa', '#1d1d1f', '#3182f6', '#f0603f'];

for (const width of [1440, 768, 375]) {
  test(`웹 화면: ${width}px 목록과 상세에서 대표색이 무엇이든 둘레에 선이 없다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, scope] of [
      ['', '[data-project^="web-"]'],
      ['web-full/', '[data-hero]'],
      ['web-min/', '[data-hero]'],
    ]) {
      await page.goto(`/portfolio/${path}`);
      const screens = page.locator(`${scope} [data-device="web"]`);
      for (const color of [null, ...COLORS]) {
        if (color)
          await screens.evaluateAll(
            (els, color) => els.forEach((el) => (el as HTMLElement).style.setProperty('--deep', color)),
            color,
          );
        const lines = await screens.evaluateAll((els) =>
          els.map((el) =>
            [el, el.querySelector('img')!].map((box) => {
              const s = getComputedStyle(box);
              return [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth, s.outlineStyle, s.boxShadow].join(' ');
            }),
          ),
        );
        expect(lines.length, path).toBeGreaterThan(0);
        for (const line of lines) expect(line, `${path} ${color}`).toEqual(['0px 0px 0px 0px none none', '0px 0px 0px 0px none none']);
      }
    }
  });
}

// 웹 화면은 창까지 그려진 1440×900 이미지라 잘리면 창이 끊겨 보인다. 겹친 휴대폰은 창의 오른쪽 아래만 덮는다.
for (const width of [320, 375, 760]) {
  test(`웹 화면: ${width}px 상세 첫 화면에서 1440:900 그대로 보이고 휴대폰은 오른쪽 아래만 덮는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['web-full', 'web-min']) {
      await page.goto(`/portfolio/${slug}/`);
      await page.evaluate(() => document.fonts.ready);
      const screen = (await page.locator('[data-hero] [data-device="web"] img').boundingBox())!;
      expect(screen.width / screen.height, slug).toBeCloseTo(1440 / 900, 2);
      expect(screen.x, slug).toBeGreaterThanOrEqual(0);
      expect(screen.x + screen.width, slug).toBeLessThanOrEqual(width + 0.5);
      if (slug === 'web-min') continue;
      const phone = (await page.locator('[data-hero] [data-device="phone"]').boundingBox())!;
      expect((phone.x - screen.x) / screen.width, slug).toBeGreaterThanOrEqual(0.7);
      expect((phone.y - screen.y) / screen.height, slug).toBeGreaterThanOrEqual(0.4);
      // 캡션은 휴대폰에 가리지 않는다
      const caption = (await page.locator('[data-hero] figcaption').boundingBox())!;
      expect(caption.x + caption.width, slug).toBeLessThanOrEqual(phone.x);
    }
  });
}
