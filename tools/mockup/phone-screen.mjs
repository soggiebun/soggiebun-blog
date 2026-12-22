// 앱 캡처 한 장에 상태 표시줄과 제스처 막대를 붙여 휴대폰 전체 화면(390×844의 3배)으로 만든다.
// 사용법: node phone-screen.mjs <입력.png> <출력.png> [--bar '#ffffff'] [--nav '#ffffff'] [--time 9:41] [--address 'app.example.com']
// 입력은 390×780을 3배로 찍은 1170×2340. 브라우저로 여는 앱은 --address를 주고 390×728(1170×2184)로 찍는다.
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, sharp } from './lib/deps.mjs';
import { SCALE, inputProblem, partsOf } from './lib/phone.mjs';

const stop = (message) => {
  console.error(message);
  process.exit(1);
};
const text = (fallback) => ({ type: 'string', default: fallback });
let args;
try {
  args = parseArgs({ allowPositionals: true, options: { bar: text('#ffffff'), nav: text('#ffffff'), time: text('9:41'), address: text('') } });
} catch (e) {
  stop(e.message);
}
const { bar, nav, time, address } = args.values;
const [input, output] = args.positionals;
if (!input || !output) stop("사용법: node phone-screen.mjs <입력.png> <출력.png> [--bar '#ffffff'] [--nav '#ffffff'] [--time 9:41] [--address 'app.example.com']");
if (resolve(input) === resolve(output)) stop('입력과 출력이 같은 파일이에요. 원본 캡처가 지워지지 않게 다른 이름을 써 주세요.');
if (!/^\d{1,2}:\d{2}$/.test(time)) stop(`--time은 9:41처럼 써요: ${time}`);
for (const [name, v] of [['bar', bar], ['nav', nav]]) if (!/^#[0-9a-f]{6}$/i.test(v)) stop(`--${name}은 #ffffff처럼 여섯 자리로 써요: ${v}`);

const font = join(import.meta.dirname, '../../node_modules/@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.woff2');
const { html, layout, ids } = partsOf({ bar, nav, time, address, fontUrl: `data:font/woff2;base64,${readFileSync(font).toString('base64')}` });

const app = await sharp(input).removeAlpha().png().toBuffer({ resolveWithObject: true }).catch((e) => stop(`입력을 읽지 못했어요: ${e.message}`));
const problem = inputProblem(app.info.width, app.info.height, layout);
if (problem) stop(problem);

// 상태 표시줄 색이 앱 맨 위와 다르면 경계가 보이므로 알려 준다
const top = await sharp(app.data).extract({ left: (layout.width * SCALE) / 2, top: 1, width: 1, height: 1 }).raw().toBuffer();
if ([...top.subarray(0, 3)].some((v, i) => Math.abs(v - parseInt(bar.slice(1 + i * 2, 3 + i * 2), 16)) > 6)) {
  const hex = '#' + [...top.subarray(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
  console.warn(`알림: 앱 맨 위 색(${hex})이 --bar(${bar})와 달라요. 이어 보이게 하려면 --bar '${hex}'를 쓰세요.`);
}

const browser = await chromium.launch();
const parts = {};
try {
  const page = await browser.newPage({ viewport: { width: layout.width, height: 160 }, deviceScaleFactor: SCALE });
  await page.setContent(html);
  await page.evaluate(() => Promise.all(['700 15px', '500 15px'].map((f) => document.fonts.load(`${f} "SUIT Variable"`, '9:41 가a'))));
  for (const id of ids) parts[id] = await page.locator(`#${id}`).screenshot();
} finally {
  await browser.close();
}

const appTop = layout.status + layout.address;
mkdirSync(dirname(resolve(output)), { recursive: true });
await sharp({ create: { width: layout.width * SCALE, height: layout.height * SCALE, channels: 3, background: bar } })
  .composite([
    { input: parts.status, left: 0, top: 0 },
    ...(parts.address ? [{ input: parts.address, left: 0, top: layout.status * SCALE }] : []),
    { input: app.data, left: 0, top: appTop * SCALE },
    { input: parts.gesture, left: 0, top: (appTop + layout.app) * SCALE },
  ])
  .png()
  .toFile(output);
console.log(output);
