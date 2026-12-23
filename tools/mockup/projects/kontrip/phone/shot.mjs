// 휴대폰 화면 3장(390×780, 3배)을 찍고 글자 잘림·대비·터치 크기를 잰다. 결과는 test-results/kontrip-phone/.
// 사용: node tools/mockup/projects/kontrip/phone/shot.mjs
// 그다음 tools/mockup/phone-screen.mjs로 상태 표시줄과 제스처 막대를 붙여 screens/phone-N.png를 만든다.
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import './build.mjs';

const D = import.meta.dirname, OUT = join(D, '../../../../../test-results/kontrip-phone');
mkdirSync(OUT, { recursive: true });
setTimeout(() => process.exit(1), 50000).unref();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 });
for (const n of [1, 2, 3]) {
  await p.goto(pathToFileURL(`${D}/phone-${n}.html`).href); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(OUT, `phone-${n}.png`) });
  console.log(n, JSON.stringify(await p.evaluate(() => {
    const rgb = (s) => s.match(/[\d.]+/g).map(Number), L = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const small = {}, low = [], cut = [], out = [], touch = [], vis = (r) => r.width && r.top < 780;
    const w = document.createTreeWalker(document.body, 4); let t;
    while ((t = w.nextNode())) { if (!t.data.trim()) continue; const e = t.parentElement, s = getComputedStyle(e), g = document.createRange(); g.selectNodeContents(t); const r = g.getBoundingClientRect(); if (!vis(r)) continue;
      const f = parseFloat(s.fontSize), k = t.data.trim(); if (f < 16) (small[f] ??= []).push(k);
      let q = e, bg = null; while (q) { const c = rgb(getComputedStyle(q).backgroundColor); if (c[3] !== 0) { bg = c; break; } q = q.parentElement; }
      if (e.closest('.pin')) bg = [255, 255, 255];
      const x = L(rgb(s.color).slice(0, 3)), y = L(bg.slice(0, 3)), cr = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (cr < 4.5) low.push(k + ' ' + cr.toFixed(2));
      if (r.right > 390 || r.left < 0) out.push(k); if (r.bottom > 780) cut.push(k + ' ' + Math.round(r.bottom));
      const lines = new Set([...g.getClientRects()].map((z) => Math.round(z.top))).size; if (/H1|H2|H3/.test(e.tagName)) (small.lines ??= []).push(k + ':' + lines); }
    for (const e of document.querySelectorAll('a,button')) { const r = e.getBoundingClientRect(); if (vis(r) && (r.width < 44 || r.height < 44)) touch.push((e.ariaLabel || e.textContent.trim()) + ` ${r.width}x${r.height}`); }
    const pins = [...document.querySelectorAll('.pin')].map((e) => { const r = e.getBoundingClientRect(); return [.15, .5, .9].every((k) => e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height * k))); });
    const box = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && [r.top, r.bottom].map(Math.round); };
    return { small, low, cut, out, touch, pins, sw: document.documentElement.scrollWidth, sh: document.querySelector('main').scrollHeight, info: box('.info'), chips: document.querySelector('.chips')?.getBoundingClientRect().right, stops: [...document.querySelectorAll('.card')].map((e) => Math.round(e.getBoundingClientRect().bottom)) };
  }))); }
await b.close();
for (const n of [1, 2, 3]) rmSync(`${D}/phone-${n}.html`);
