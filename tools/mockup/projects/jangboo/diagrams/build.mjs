// 떡집 대목 장부 구조도 3장. 실행: node tools/mockup/projects/jangboo/diagrams/build.mjs
// 이미지 속 SVG는 사이트 글꼴을 못 쓰므로, SVG 원본을 SUIT 글꼴로 그려 1760px PNG로 저장한다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = resolve(import.meta.dirname, '../../../../..');
const INK = '#121212', PALE = '#DEE4F4', DEEP = '#3182F6';
const WIDTH = 880, PAD = 28, GAP = 26, FONT = 18, LINE = 25;

// 줄마다 칸 이름. '|'는 칸 안의 줄바꿈, '*'로 시작하면 강조할 칸이다.
const DIAGRAMS = {
  approach: [
    ['컴퓨터에서|떡 추가', '추가한 떡만|보냄', '*서버에|한꺼번에 저장', '변경 알림', '태블릿|화면도 바뀜'],
    ['저장 중|문제 발생', '이번 변경|모두 취소'],
  ],
  choice1: [
    ['손님이|떡을 가져감', "'가져감'을|누름", '*떡을 모두|포장 완료로', '만들 양에서|빠짐'],
    ['다른 기기에서|포장 취소', '가져간 주문인지|확인', '거절'],
  ],
  choice2: [
    ['새 휴대폰', '관리자가|기기 등록', 'PIN 입력', '*주문을 볼 때마다|기기 확인', '손님 주문|보임'],
    ['등록 안 된|기기', '거절'],
  ],
};

function draw(rows) {
  const most = Math.max(...rows.map((r) => r.length));
  const w = (WIDTH - PAD * 2 - GAP * (most - 1)) / most;
  const lines = Math.max(...rows.flat().map((t) => t.split('|').length));
  const h = lines * LINE + 40;
  const height = PAD * 2 + rows.length * h + (rows.length - 1) * 28;
  const parts = rows.flatMap((row, y) => row.flatMap((text, x) => {
    const left = PAD + x * (w + GAP), top = PAD + y * (h + 28), mid = top + h / 2;
    const words = text.replace(/^\*/, '').split('|');
    const start = mid - ((words.length - 1) * LINE) / 2 + 6;
    return [
      `<rect x="${left}" y="${top}" width="${w}" height="${h}" fill="${text.startsWith('*') ? DEEP : PALE}" stroke="${INK}"/>`,
      `<text text-anchor="middle" font-size="${FONT}" font-weight="700" fill="${INK}">${words.map((t, i) => `<tspan x="${left + w / 2}" y="${start + i * LINE}">${t}</tspan>`).join('')}</text>`,
      ...(x < row.length - 1 ? [`<path d="M${left + w + 4} ${mid}h${GAP - 9}m-6 -5l6 5l-6 5" fill="none" stroke="${INK}"/>`] : []),
    ];
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" font-family="SUIT Variable, SUIT, sans-serif">\n<rect width="100%" height="100%" fill="${PALE}"/>\n${parts.join('\n')}\n</svg>\n`;
}

const font = readFileSync(join(ROOT, 'node_modules/@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.woff2')).toString('base64');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 600 }, deviceScaleFactor: 2 });
  for (const [name, rows] of Object.entries(DIAGRAMS)) {
    const svg = draw(rows);
    writeFileSync(join(import.meta.dirname, `${name}.svg`), svg);
    await page.setContent(`<style>@font-face{font-family:"SUIT Variable";src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0}svg{display:block}</style>${svg}`);
    await page.evaluate(() => document.fonts.load('700 18px "SUIT Variable"', '가'));
    // 글자가 칸 밖으로 나가면 멈춘다
    const over = await page.evaluate(() => [...document.querySelectorAll('text')].filter((t) => {
      const a = t.getBoundingClientRect(), b = t.previousElementSibling.getBoundingClientRect();
      return a.left < b.left + 4 || a.right > b.right - 4 || a.top < b.top || a.bottom > b.bottom;
    }).map((t) => t.textContent));
    if (over.length > 0) throw new Error(`${name}: 글자가 칸을 넘침: ${over.join(', ')}`);
    const dir = join(ROOT, 'public/images/portfolio/jangboo', name, 'diagram');
    mkdirSync(dir, { recursive: true });
    await page.locator('svg').screenshot({ path: join(dir, 'image.png') });
    console.log(name, svg.match(/viewBox="([^"]+)"/)[1]);
  }
} finally {
  await browser.close();
}
