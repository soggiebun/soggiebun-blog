// 떠 있는 로컬 지도에서 UI를 숨기고 지도 바탕(assets/map.png)과 핀 위치(pins.json)를 만든다. /api 요청은 모두 가로챈다.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { PHOTO_ORIGIN, respond } from '../fixtures.mjs';
import { zoomToPins } from '../pins.mjs';
const D = import.meta.dirname, K = D + '/../';
const BASE = 'http://localhost:3016', TOP = 141, H = 708;
const browser = await chromium.launch();
setTimeout(() => { console.log('시간 초과'); process.exit(1); }, 55000).unref();
try {
  const c = await browser.newContext({ viewport: { width: 390, height: TOP + H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await c.route(PHOTO_ORIGIN + '/**', (r) => r.fulfill({ contentType: 'image/webp', body: readFileSync(K + 'photos' + new URL(r.request().url()).pathname) }));
  await c.route((u) => u.origin === BASE && u.pathname.startsWith('/api/'), (r) => { const q = r.request(), d = respond(q.method(), new URL(q.url())); return d === null ? r.abort() : r.fulfill({ json: { success: true, data: d } }); });
  const page = await c.newPage();
  await page.goto(BASE + '/map', { waitUntil: 'load' });
  await page.addStyleTag({ content: '[class$="__panel"],[class*="__panel "]{display:none!important}' });
  await zoomToPins(page, 175, { x: 195, y: TOP + 270 }, { x: 195, y: TOP + 288 });
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => {
    const pins = [...document.querySelectorAll('[data-rank]')].map((e) => { const r = e.getBoundingClientRect(); return { rank: +e.dataset.rank, x: r.x + r.width / 2, y: r.bottom, w: r.width, h: r.height }; });
    const tile = [...document.images].find((i) => /daumcdn|kakaocdn/.test(i.src) && i.getBoundingClientRect().width > 200);
    let m = tile; while (m.parentElement && !(m.getBoundingClientRect().width === 390 && m.getBoundingClientRect().height > 500 && getComputedStyle(m).overflow === 'hidden')) m = m.parentElement;
    const logo = [...m.querySelectorAll('a')].map((a) => ({ href: a.href, r: a.getBoundingClientRect().toJSON(), p: a.parentElement.outerHTML.slice(0, 400) }));
    m.dataset.keep = '1';
    return { pins, box: m.getBoundingClientRect().toJSON(), logo };
  });
  await page.addStyleTag({ content: '*{visibility:hidden!important}[data-keep],[data-keep] *{visibility:visible!important}[data-rank],[data-rank] *{visibility:hidden!important}' });
  // 로고가 시트에 가리지 않게 시트 위로 올린다.
  await page.evaluate(() => { const a = document.querySelector('[data-keep] a[href*="map.kakao"], [data-keep] a'); if (a) a.parentElement.parentElement.style.transform = 'translateY(-280px)'; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: D + '/assets/map.png', clip: { x: 0, y: TOP, width: 390, height: H } });
  info.pins = info.pins.map((p) => ({ ...p, y: p.y - TOP }));
  writeFileSync(D + '/pins.json', JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info));
} finally { await browser.close(); }
