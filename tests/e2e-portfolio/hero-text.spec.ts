import { test, expect, type Page } from '@playwright/test';
import { fitText, headlineLines } from '../../src/lib/projects';
import { expectTextFits } from './text-fit';

/**
 * 예시의 이름과 표제를 다른 글로 바꾼다. 크기는 빌드 때 글 길이로 정하므로
 * ProjectHero처럼 fitText로 잰 값을 함께 넣는다. 표제 자리가 없는 예시에는 이름만 넣는다.
 */
async function setHero(page: Page, name: string, headline?: string) {
  const fits = [
    { key: 'name', selector: 'main h1', fit: fitText([name]) },
    ...(headline ? [{ key: 'head', selector: 'main h1 + p', fit: fitText(headlineLines({ headline })) }] : []),
  ];
  await page.evaluate((fits) => {
    const hero = document.querySelector<HTMLElement>('[data-hero]')!;
    for (const { key, selector, fit } of fits) {
      const el = hero.querySelector(selector)!;
      const span = el.querySelector('span')!;
      el.replaceChildren(
        ...fit.parts.flatMap((part, i) => {
          const next = span.cloneNode() as HTMLElement;
          next.textContent = part;
          return i > 0 ? [' ', next] : [next];
        }),
      );
      el.classList.toggle('is-multiline', fit.multiline);
      hero.style.setProperty(`--${key}-ems`, fit.ems.toFixed(2));
      hero.style.setProperty(`--${key}-wide-ems`, fit.wideEms.toFixed(2));
      hero.style.setProperty(`--${key}-two-ems`, fit.twoEms.toFixed(2));
    }
  }, fits);
  await page.evaluate(() => document.fonts.ready);
}

const sizesOf = (page: Page) =>
  page.locator('main :is(h1, h1 + p)').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
/** 글자가 놓인 줄 수 */
const rowsOf = (page: Page, selector: string) =>
  page.locator(`${selector} span`).evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size);

const LONG_NAME = 'Example Application Name That Goes On And On Forever';
const LONG_LINE = '예시 표제를 한 줄로 아주 길게 써서 넓은 화면에서도 두 줄로 나뉘는지 보는 글';

for (const width of [1280, 768, 375, 320]) {
  test(`맨 위 글자: ${width}px에서 이름과 표제가 아무리 길어도 이름 21px, 표제 19px 이상이고 이름 > 표제`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['web-full', 'mobile-full']) {
      await page.goto(`/portfolio/${slug}/`);
      for (const [name, headline] of [
        ['Booting', '짧은 표제'],
        ['ExampleVeryLongApplicationNameHere', '짧은 표제'],
        [LONG_NAME, LONG_LINE],
        ['Booting', `${LONG_LINE} ${LONG_LINE}`],
        ['Booting', `${LONG_LINE} ${LONG_LINE}\n둘째 줄`],
        ['Booting', '띄어쓰기없이아주길게이어서쓴예시표제스물네글자입니다'],
      ]) {
        await setHero(page, name, headline);
        const at = `${slug} ${name} / ${headline}`;
        const sizes = await sizesOf(page);
        expect(sizes, at).toHaveLength(2);
        expect(sizes[0], at).toBeGreaterThanOrEqual(21);
        expect(sizes[1], at).toBeGreaterThanOrEqual(19);
        expect(sizes[0] / sizes[1], `${at} ${sizes}`).toBeGreaterThan(1.1);
        await expectTextFits(page);
        // 넓은 화면의 모바일앱형은 오른쪽 기기를 침범하지 않는다
        if (slug === 'mobile-full' && width > 760) {
          const phone = (await page.locator('[data-hero] [data-device="phone"]').first().boundingBox())!;
          const rights = await page.locator('main :is(h1, h1 + p) span').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
          expect(Math.max(...rights), at).toBeLessThanOrEqual(phone.x);
        }
      }
    }
  });

  test(`이름의 꼬리: ${width}px에서 p·g 꼬리와 정보 표 윗선 사이가 8px 이상`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [slug, name] of [
      ['web-full', 'ExampleLongWebAppName'],
      ['web-full', 'Shopping'],
      ['web-min', 'Shopping'],
      ['mobile-full', 'Shopping'],
      ['mobile-min', 'Shopping'],
    ]) {
      await page.goto(`/portfolio/${slug}/`);
      await setHero(page, name);
      const gap = await page.evaluate(() => {
        const h1 = document.querySelector<HTMLElement>('main h1')!;
        // 높이 0인 상자의 아래가 글자의 밑줄 자리(baseline)다
        const mark = document.createElement('i');
        mark.style.cssText = 'display:inline-block;width:0;height:0';
        h1.querySelector('span')!.append(mark);
        const baseline = mark.getBoundingClientRect().bottom;
        mark.remove();
        const css = getComputedStyle(h1);
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
        const tail = baseline + ctx.measureText(h1.textContent!).actualBoundingBoxDescent;
        // 표제가 없을 때도 표가 닿지 않아야 하므로 표제를 숨기고 바로 아래 자리를 잰다.
        document.querySelectorAll('main h1 + .headline').forEach((el) => ((el as HTMLElement).style.display = 'none'));
        return document.querySelector('main dl')!.getBoundingClientRect().top - tail;
      });
      expect(gap, `${slug} ${name}`).toBeGreaterThanOrEqual(8);
    }
  });
}

test('한 줄 표제: 짧으면 넓은 화면에서 한 줄이고, 길면 띄어쓰기에서 두 줄로 나뉜다', async ({ page }) => {
  const headline = page.locator('main h1 + p');
  for (const width of [1280, 768]) {
    await page.setViewportSize({ width, height: 900 });
    // 예시 자료 그대로: 긴 한 줄 표제
    await page.goto('/portfolio/mobile-full/');
    await expect(headline).not.toHaveClass(/is-multiline/);
    expect(await rowsOf(page, 'main h1 + p'), `${width}`).toBe(2);
    // 긴 표제는 한 줄에 맞추려고 작아지지 않고, 두 줄로 나뉘는 크기를 지킨다
    expect((await sizesOf(page))[1]).toBeGreaterThanOrEqual(Math.min(42, Math.max(27.5, width * 0.03125)));
    for (const slug of ['web-full', 'mobile-full']) {
      await page.goto(`/portfolio/${slug}/`);
      await setHero(page, 'Booting', '하루를 셋으로 나누기');
      expect(await rowsOf(page, 'main h1 + p'), `${width} ${slug}`).toBe(1);
      await setHero(page, 'Booting', '줄바꿈을 넣은 표제\n둘째 줄');
      expect(await rowsOf(page, 'main h1 + p'), `${width} ${slug}`).toBe(2);
    }
  }
  // 휴대폰에서는 글자를 줄이지 않고 띄어쓰기에서 나눈다
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/portfolio/mobile-full/');
  await expect(headline).toHaveCSS('font-size', '44px');
  expect(await rowsOf(page, 'main h1 + p')).toBeGreaterThan(2);
  await expectTextFits(page);
});

/** 맨 위 글 영역의 자리. 빈 요소와, 마지막 글 아래에 남은 여백을 함께 잰다. */
const heroBoxes = (page: Page) =>
  page.evaluate(() => {
    const top = document.querySelector<HTMLElement>('[data-hero] .top')!;
    const box = (selector: string) => top.querySelector(selector)?.getBoundingClientRect().toJSON() as DOMRect | undefined;
    const table = top.querySelector<HTMLElement>('dl');
    const css = getComputedStyle(top);
    const labels = [...top.querySelectorAll('dt')];
    return {
      empty: [...top.querySelectorAll('div, p, dl, dt, dd')]
        .filter((el) => !el.children.length && !el.textContent!.trim() && !el.closest('[data-device]'))
        .map((el) => el.outerHTML),
      top: top.getBoundingClientRect().toJSON() as DOMRect,
      rowWidth: top.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight),
      paddingBottom: parseFloat(css.paddingBottom),
      h1: box('h1')!,
      headline: box('h1 + .headline'),
      spec: box('dl'),
      specGap: table ? parseFloat(getComputedStyle(table).marginTop) : 0,
      items: labels.length,
      /** 정보 표의 줄 수 */
      specRows: new Set(labels.map((el) => Math.round(el.getBoundingClientRect().top))).size,
    };
  });

const REAL_HEADLINE = '책/강의 목차를 보고, 공부 계획을 짜주는 어플리케이션';

for (const width of [1440, 1280, 768, 375]) {
  test(`정보 표: ${width}px에서 표제 바로 아래에 오고, 웹앱형은 전체 폭을 쓴다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['web-full', 'mobile-full']) {
      for (const headline of [REAL_HEADLINE, '짧은 표제', '첫 줄\n둘째 줄', '첫 줄\n둘째 줄\n셋째 줄\n넷째 줄']) {
        const at = `${slug} ${headline}`;
        await page.goto(`/portfolio/${slug}/`);
        await setHero(page, 'Booting', headline);
        const boxes = await heroBoxes(page);
        expect(boxes.empty, at).toEqual([]);
        await expectTextFits(page);
        expect(boxes.spec!.top - boxes.headline!.bottom, at).toBeCloseTo(boxes.specGap, 0);
        expect(boxes.specGap, at).toBeGreaterThan(0);
        if (slug === 'web-full') {
          expect(boxes.spec!.width, at).toBeCloseTo(boxes.rowWidth, 0);
          expect(boxes.top.bottom - boxes.spec!.bottom, at).toBeCloseTo(boxes.paddingBottom, 0);
          // 넓으면 여러 열로 낮게 깔고, 휴대폰에서는 한 줄에 한 칸이다
          if (width >= 1280) expect(boxes.specRows, at).toBe(1);
          else if (width > 760) expect(boxes.specRows, at).toBe(2);
          else expect(boxes.specRows, at).toBe(boxes.items);
        } else {
          expect(boxes.specRows, at).toBe(boxes.items);
          // 넓은 화면의 모바일앱형은 영역 높이가 정해져 있다
          if (width <= 760) expect(boxes.top.bottom - boxes.spec!.bottom, at).toBeCloseTo(boxes.paddingBottom, 0);
        }
      }
    }
  });

  test(`정보 표: ${width}px에서 표제가 없으면 이름 아래에 온다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['web-min', 'mobile-min']) {
      await page.goto(`/portfolio/${slug}/`);
      await expect(page.locator('main h1 + .headline')).toHaveCount(0);
      const boxes = await heroBoxes(page);
      expect(boxes.empty, slug).toEqual([]);
      expect(boxes.spec!.top, slug).toBeGreaterThan(boxes.h1.bottom);
      await expectTextFits(page);
      // 넓은 화면의 모바일앱형은 표가 왼쪽 글 열에 머문다
      if (slug === 'mobile-min' && width > 760) continue;
      expect(boxes.spec!.width, slug).toBeCloseTo(boxes.rowWidth, 0);
      expect(boxes.specRows, slug).toBe(width > 760 ? 1 : boxes.items);
      expect(boxes.top.bottom - boxes.spec!.bottom, slug).toBeCloseTo(boxes.paddingBottom, 0);
    }
  });

  test(`정보 표: ${width}px에서 웹앱형은 표를 지워도 표제 아래에 남는 여백이 없다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/portfolio/web-full/');
    await page.locator('main dl').evaluate((el) => el.remove());
    const boxes = await heroBoxes(page);
    expect(boxes.empty).toEqual([]);
    expect(boxes.top.bottom - boxes.headline!.bottom).toBeCloseTo(boxes.paddingBottom, 0);
  });
}
