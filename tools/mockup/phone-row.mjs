// 완성한 휴대폰 화면 1~3장을 색 면 위에 나란히 놓은 평면 이미지(1920×1200)를 만든다.
// 사용법: node phone-row.mjs <출력.png> '#3182F6' <화면1.png> [화면2.png] [화면3.png]
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from './lib/deps.mjs';
import { PHONE_CSS } from './lib/phone.mjs';

const [output, color, ...screens] = process.argv.slice(2);
if (!output || !/^#[0-9a-f]{6}$/i.test(color ?? '') || screens.length < 1 || screens.length > 3) {
  console.error("사용법: node phone-row.mjs <출력.png> '#3182F6' <화면1.png> [화면2.png] [화면3.png]");
  process.exit(1);
}
const phones = screens.map((f) => `<div class="phone"><img src="data:image/png;base64,${readFileSync(f).toString('base64')}"></div>`).join('');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1200 } });
  await page.setContent(`<!doctype html><style>body{margin:0;height:1200px;display:flex;align-items:center;justify-content:center;gap:112px;background:${color};--w:440px}${PHONE_CSS}</style>${phones}`);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  mkdirSync(dirname(resolve(output)), { recursive: true });
  await page.screenshot({ path: output });
  console.log(output);
} finally {
  await browser.close();
}
