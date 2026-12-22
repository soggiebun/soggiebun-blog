import { test, expect } from '@playwright/test';
import { contrast } from '../../src/lib/project-colors';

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

// web-min은 거의 검정(#1D1D1F)이라 웹 화면이 대표색 면에 붙는다. 그 면 위의 화면만 옅은 테두리를 두른다.
const hex = (rgb: string) => '#' + rgb.match(/\d+/g)!.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('');

for (const width of [1440, 768, 375]) {
  test(`먹색 웹 화면: ${width}px 목록과 상세에서 테두리가 바탕과 구분되고 잘리지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, scope] of [
      ['', '[data-project="web-min"]'],
      ['web-min/', '[data-hero]'],
    ]) {
      await page.goto(`/portfolio/${path}`);
      const screens = await page.locator(`${scope} [data-device="web"]`).evaluateAll((els) =>
        els.map((el) => {
          const s = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          let clip = el.parentElement!;
          while (getComputedStyle(clip).overflowX === 'visible') clip = clip.parentElement!;
          const inside = clip.getBoundingClientRect();
          return {
            style: s.outlineStyle,
            width: s.outlineWidth,
            offset: s.outlineOffset,
            color: s.outlineColor,
            deep: s.getPropertyValue('--deep').trim(),
            // 왼쪽과 위는 화면 끝에서 잘리지 않는 면이다.
            room: [box.left - inside.left, box.top - inside.top],
          };
        }),
      );
      expect(screens.length, path).toBeGreaterThan(0);
      for (const screen of screens) {
        expect([screen.style, screen.width, screen.offset], path).toEqual(['solid', '1px', '0px']);
        expect(contrast(hex(screen.color), screen.deep), path).toBeGreaterThanOrEqual(3);
        for (const room of screen.room) expect(room, `${path} ${screen.room}`).toBeGreaterThanOrEqual(1);
      }
    }
  });
}

test('다른 대표색의 웹 화면에는 옅은 테두리가 없다', async ({ page }) => {
  await page.goto('/portfolio/');
  const list = await page.locator('[data-project="web-full"] [data-device="web"]').evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, color: s.outlineColor, deep: s.getPropertyValue('--deep').trim() };
    }),
  );
  expect(list.length).toBeGreaterThan(0);
  // 큰 화면에는 선이 없고, 작은 화면에는 원래 대표색 선만 있다.
  for (const { style, color, deep } of list) if (style !== 'none') expect(hex(color)).toBe(deep);
  await page.goto('/portfolio/web-full/');
  await expect(page.locator('[data-hero] [data-device="web"]')).toHaveCSS('outline-style', 'none');
});
