// 로컬 Kontrip(기본 http://localhost:3016)의 화면을 예시 자료로 찍는다. API 요청은 모두 가로채 백엔드에 닿지 않는다.
// 사용: node tools/mockup/projects/kontrip/capture.mjs [화면…]
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { PHOTO_ORIGIN, TRIP_ID, respond } from './fixtures.mjs';

const BASE = process.env.KONTRIP_URL ?? 'http://localhost:3016';
const here = import.meta.dirname;
const WEB = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

const pinBox = (page) => page.evaluate(() => {
  const r = [...document.querySelectorAll('[data-rank]')].map((el) => el.getBoundingClientRect()).filter((b) => b.width > 0);
  const x = r.map((b) => b.x + b.width / 2), y = r.map((b) => b.y + b.height);
  return { count: r.length, x: (Math.min(...x) + Math.max(...x)) / 2, y: (Math.min(...y) + Math.max(...y)) / 2, w: Math.max(...x) - Math.min(...x) };
});
// 휴대폰에서는 손가락, 컴퓨터에서는 마우스로 끈다.
async function drag(page, from, to) {
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  await (touch ? send('touchStart', from) : page.mouse.move(from.x, from.y).then(() => page.mouse.down()));
  for (let i = 1; i <= 10; i++) {
    const p = { x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 };
    await (touch ? send('touchMove', p) : page.mouse.move(p.x, p.y));
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(150);
  await (touch ? send('touchEnd') : page.mouse.up());
}
// 핀 다섯 개가 화면 안에 있고 다른 요소에 가려지지 않았는지 본다.
async function assertPinsClear(page) {
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-rank]')].filter((el) => {
    const r = el.getBoundingClientRect();
    return [0.15, 0.5, 0.85].some((k) => { const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height * k); return !hit || !el.contains(hit); });
  }).map((el) => el.dataset.rank));
  const { count } = await pinBox(page);
  if (hidden.length || count < 5) throw new Error(`가려진 핀: ${hidden.join(', ')} (보이는 핀 ${count}개)`);
}
// 지도를 옮기면 나오는 재검색 단추를 눌러 없앤다.
async function research(page) {
  const button = page.getByRole('button', { name: '이 지역 재검색' });
  if (await button.isVisible()) { await button.click(); await button.waitFor({ state: 'hidden' }); }
}
// 지도는 전국으로 열리고, 겹친 핀은 앱이 하나만 남기고 숨긴다. 휠로 핀이 모인 곳까지 확대하고 끌어서 핀의 가운데를 target에 놓는다.
async function zoomToPins(page, minWidth, zoomAt, target = zoomAt) {
  await page.waitForFunction(() => document.querySelectorAll('[data-rank]').length >= 1, null, { timeout: 15_000 });
  // 지도 바탕 그림이 뜨기 전의 휠은 무시된다.
  await page.waitForFunction(() => { const t = [...document.images].filter((i) => /daumcdn|kakaocdn/.test(i.src)); return t.length >= 4 && t.every((i) => i.complete); }, null, { timeout: 15_000 });
  await page.waitForTimeout(800);
  let box = await pinBox(page);
  const center = async (target) => {
    for (let i = 0; i < 4 && Math.hypot(target.x - box.x, target.y - box.y) > 12; i++) {
      // 핀이 아닌 지도 바탕을 잡아 끈다. 한 번에 200px까지만 움직인다.
      const dx = Math.max(-200, Math.min(200, target.x - box.x)), dy = Math.max(-200, Math.min(200, target.y - box.y));
      const from = { x: target.x - dx / 2 + 135, y: target.y - dy / 2 };
      await drag(page, from, { x: from.x + dx, y: from.y + dy });
      await page.waitForTimeout(350);
      box = await pinBox(page);
    }
  };
  for (let i = 0; i < 14 && (box.count < 5 || box.w < minWidth); i++) {
    await center(zoomAt);
    await page.mouse.move(zoomAt.x, zoomAt.y + 14);
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(600);
    box = await pinBox(page);
    if (box.count === 0) throw new Error('핀이 화면에서 사라짐');
  }
  await center(target);
  if (box.count < 5 || box.w < minWidth) throw new Error(`핀이 벌어지지 않음: ${JSON.stringify(box)}`);
  console.log('핀 위치', JSON.stringify(box));
}
// text가 화면 아래쪽에 걸리도록 내린다. 이미 보이면 그대로 둔다.
const showBottom = (page, text) => page.getByText(text).first().evaluate((el) => { const over = el.getBoundingClientRect().bottom - innerHeight + 60; if (over > 0) scrollBy({ top: over, behavior: 'instant' }); });
// 장소 이름이 위에 붙는 날짜 막대에 가려지지 않는 가장 아래까지 내린다.
const showTitle = (page, text) => page.evaluate(async (text) => {
  const title = () => [...document.querySelectorAll('h2, h3, h4, a, p, strong')].filter((e) => e.textContent.trim() === text && e.getBoundingClientRect().height > 0).at(-1);
  const clear = () => { const e = title(), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + 8, r.y - 16); return r.y > 0 && r.bottom < innerHeight && hit && !hit.closest('[class*=sticky]') && getComputedStyle(hit).position !== 'sticky' && [0.1, 0.9].every((k) => e.contains(document.elementFromPoint(r.x + 8, r.y + r.height * k))); };
  if (!title()) throw new Error(`제목 없음: ${text}`);
  scrollTo(0, scrollY + title().getBoundingClientRect().top - 40);
  for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 40)); if (clear()) return; scrollBy(0, -10); }
  throw new Error(`제목이 가려짐: ${text}`);
}, text);
const SHOTS = {
  'web-1': { ...WEB, path: '/map', async ready(page) { await zoomToPins(page, 250, { x: 1130, y: 500 }); await research(page); await page.getByRole('button', { name: /달빛 우체국 앞 계단/ }).first().click(); await page.getByTestId('map-place-detail-scroll').waitFor(); await page.waitForTimeout(500); await assertPinsClear(page); } },
  'web-2': { ...WEB, path: `/trips/${TRIP_ID}/edit`, async ready(page) { await page.getByText('여름 골목 서점').first().waitFor(); await page.waitForTimeout(1500); await showBottom(page, '점심은 따뜻한 국수'); } },
  'phone-1': { ...PHONE, path: '/map', async ready(page) { await zoomToPins(page, 150, { x: 195, y: 262 }, { x: 195, y: 282 }); await research(page); await assertPinsClear(page); } },
  'phone-2': { ...PHONE, path: '/places/9001', async ready(page) { await page.getByText('무장애 정보').first().waitFor(); await showBottom(page, '1층에 있음'); } },
  'phone-3': { ...PHONE, path: `/trips/${TRIP_ID}`, reader: true, async ready(page) { await page.getByText('여름 골목 서점').first().waitFor(); await showTitle(page, '달빛 우체국 앞 계단'); } },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
const unknown = new Set();
mkdirSync(join(here, 'screens'), { recursive: true });
const browser = await chromium.launch();
const results = await Promise.allSettled(names.map(async (name) => {
  const { path, ready, reader = false, ...device } = SHOTS[name];
  const context = await browser.newContext({ ...device, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.route(`${PHOTO_ORIGIN}/**`, (route) => route.fulfill({ contentType: 'image/webp', body: readFileSync(join(here, 'photos', new URL(route.request().url()).pathname.slice(1))) }));
  await context.route((url) => url.origin === BASE && url.pathname.startsWith('/api/'), (route) => {
    const request = route.request();
    const data = respond(request.method(), new URL(request.url()), { reader });
    if (data === null) { unknown.add(`${request.method()} ${new URL(request.url()).pathname}`); return route.abort(); }
    return route.fulfill({ json: { success: true, data } });
  });
  const page = await context.newPage();
  try {
    await page.goto(BASE + path, { waitUntil: 'load' });
    await ready(page);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15_000 });
    await page.waitForTimeout(2500); // 지도 바탕 그림이 다 뜰 시간
  } finally {
    await page.screenshot({ path: join(here, 'screens', `${name}.png`) });
    await context.close();
  }
}));
await browser.close();
results.forEach((r, i) => console.log(names[i], r.status === 'fulfilled' ? '완료' : `실패: ${r.reason.message.split('\n')[0]}`));
for (const item of unknown) console.log(`준비하지 않은 요청: ${item}`);
process.exit(unknown.size || results.some((r) => r.status === 'rejected') ? 1 : 0);
