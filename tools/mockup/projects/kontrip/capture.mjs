// 로컬 Kontrip(기본 http://localhost:3016)의 화면을 예시 자료로 찍는다. API 요청은 모두 가로채 백엔드에 닿지 않는다.
// 사용: node tools/mockup/projects/kontrip/capture.mjs [화면…]  (안 적으면 web-1, web-2)
// now-1~3은 지금 앱의 휴대폰 화면이며 비교할 때만 찍는다. 포트폴리오의 phone-1~3은 phone/에서 만든다.
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { PHOTO_ORIGIN, TRIP_ID, respond } from './fixtures.mjs';
import { assertPinsClear, research, zoomToPins } from './pins.mjs';

const BASE = process.env.KONTRIP_URL ?? 'http://localhost:3016';
const here = import.meta.dirname;
const WEB = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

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
  'web-1': { ...WEB, path: '/map', async ready(page) { await zoomToPins(page, 250, { x: 1130, y: 500 }); await research(page); await page.getByRole('button', { name: /제주목 관아/ }).first().click(); await page.getByTestId('map-place-detail-scroll').waitFor(); await page.waitForTimeout(500); await assertPinsClear(page); } },
  'web-2': { ...WEB, path: `/trips/${TRIP_ID}/edit`, async ready(page) { await page.getByText('롤링브루잉').first().waitFor(); await page.waitForTimeout(1500); await showBottom(page, '체크인하고 바다 보기'); } },
  'now-1': { ...PHONE, path: '/map', async ready(page) { await zoomToPins(page, 175, { x: 195, y: 262 }, { x: 195, y: 282 }); await research(page); await assertPinsClear(page, 2); } },
  'now-2': { ...PHONE, path: '/places/25791', async ready(page) { await page.getByText('무장애 정보').first().waitFor(); await showBottom(page, '장애인 화장실 있음'); } },
  'now-3': { ...PHONE, path: `/trips/${TRIP_ID}`, reader: true, async ready(page) { await page.getByText('롤링브루잉').first().waitFor(); await showTitle(page, '제주목 관아'); } },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : ['web-1', 'web-2'];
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
