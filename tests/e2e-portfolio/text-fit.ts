import { expect, type Page } from '@playwright/test';

// 끊을 곳이 없는 긴 주소. 하이픈에서는 줄이 나뉘므로 넣지 않는다.
const LONG = `https://example.com/${'verylongaddress'.repeat(10)}`;

/**
 * 글자 사각형이 모두 자기 자리와 화면 안에 있는지 잰다.
 * 상세는 넘친 글을 잘라(overflow-x: clip) 문서의 scrollWidth만으로는 넘침을 알 수 없다.
 * `long`이면 자리를 먼저 잰 뒤 글을 끊을 곳 없는 긴 주소로 바꾼다. 구조도 상자 안은 옆으로 밀 수 있어 뺀다.
 * `root`를 주면 그 안의 글만 본다.
 */
export async function expectTextFits(page: Page, { long = false, root = 'main' } = {}) {
  await page.evaluate(() => document.fonts.ready);
  const { checked, outside, scroll, client } = await page.evaluate(({ text, root }) => {
    const client = document.documentElement.clientWidth;
    const items = [...document.querySelectorAll<HTMLElement>(`${root} :is(p, dt, dd, h2, h3, figcaption, a)`)]
      .filter((el) => el.checkVisibility() && el.textContent!.trim() && !el.closest('[role="region"]'))
      .filter((el) => !el.querySelector('a, p'))
      .map((el) => {
        const slot = (el.tagName === 'A' ? el.parentElement! : el).getBoundingClientRect();
        return { el, left: slot.left, right: slot.right };
      });
    if (text) {
      // 코드에 정해진 글(항목 이름, 바로 가기, 목록 단추, 공개 예정)은 바꾸지 않는다.
      // 표제(h1 바로 아래)는 빌드 때 글 길이로 크기를 정해 여기서 바꾸면 뜻이 없다. 긴 표제는 web-full 예시로 본다.
      const fixed = 'h1 + p, .plate, dt, nav a, a[href="/portfolio/"], a[href="/about/"], [aria-hidden="true"]';
      for (const { el } of items) if (!el.closest(fixed)) el.textContent = text;
    }
    const outside = items.flatMap(({ el, left, right }) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = [...range.getClientRects()];
      const min = Math.min(...rects.map((r) => r.left));
      const max = Math.max(...rects.map((r) => r.right));
      // 자간이 음수라 1px까지는 봐준다
      const fits = min >= Math.max(0, left) - 1 && max <= Math.min(client, right) + 1;
      const name = `${el.tagName.toLowerCase()}.${el.className} "${el.textContent!.trim().slice(0, 12)}"`;
      return fits ? [] : [`${name}: ${Math.round(min)}~${Math.round(max)}, 자리 ${Math.round(left)}~${Math.round(right)}`];
    });
    return { checked: items.length, outside, scroll: document.documentElement.scrollWidth, client };
  }, { text: long ? LONG : '', root });
  expect(checked).toBeGreaterThan(0);
  expect(outside).toEqual([]);
  expect(scroll).toBeLessThanOrEqual(client);
}
