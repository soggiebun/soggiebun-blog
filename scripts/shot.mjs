import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const args = process.argv.slice(2);
const positional = [];
let selector = null;
let widths = [375, 1280];

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--selector') selector = args[++i];
  else if (args[i] === '--widths')
    widths = String(args[++i]).split(',').map((w) => Number(w.trim())).filter((w) => w > 0);
  else positional.push(args[i]);
}

const [rawBase, rawPath = '/'] = positional;
const baseUrl = rawBase ? rawBase.replace(/\/+$/, '') : rawBase;
const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
if (!baseUrl || widths.length === 0) {
  // Git Bash는 앞 슬래시 인자를 경로로 바꾸므로, 앞 슬래시 없이 posts/a/ 형태로 넘기거나 path를 생략한다.
  console.error('사용법: node scripts/shot.mjs <baseUrl> [path] [--selector <css>] [--widths 375,1280]');
  process.exit(1);
}

const slug = path.replace(/^\/+|\/+$/g, '').replace(/[^A-Za-z0-9가-힣]+/g, '-').replace(/^-+|-+$/g, '') || 'home';
const outDir = 'test-results/shots';
await mkdir(outDir, { recursive: true });

let browser;
let code = 0;
try {
  browser = await chromium.launch();
  const files = [];
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(baseUrl + path, { waitUntil: 'networkidle' });
    const file = `${outDir}/${slug}-${width}.png`;
    if (selector) {
      const loc = page.locator(selector).first();
      if ((await page.locator(selector).count()) === 0) {
        console.error(`selector를 찾지 못함: ${selector}`);
        code = 1;
        break;
      }
      await loc.screenshot({ path: file });
    } else {
      await page.screenshot({ path: file, fullPage: false });
    }
    files.push(file);
    await page.close();
  }
  if (code === 0) for (const f of files) console.log(f);
} catch (e) {
  console.error(`캡처 실패: ${e.message}`);
  code = 1;
} finally {
  if (browser) await browser.close();
}
process.exit(code);
