// splash.html을 찍어 첫 화면의 정지 이미지와 반복 영상을 만든다: node splash.mjs
// 글꼴 파일이 이 폴더에 있어야 한다(README 참고).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, sharp } from '../../../lib/deps.mjs';
import { ffmpeg } from '../../../lib/clean.mjs';

const FPS = 30;
const FRAMES = 4.8 * FPS;
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '../../../../../public/images/portfolio/booting/screens/phone1');
const missing = ['WantedSans-SemiBold.ttf', 'Ionicons.ttf'].filter((f) => !fs.existsSync(path.join(here, f)));
if (missing.length) throw new Error(`글꼴이 없어요: ${missing.join(', ')}`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'splash-'));
const browser = await chromium.launch();
try {
  const open = async (scale) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale });
    await page.goto(pathToFileURL(path.join(here, 'splash.html')).href);
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const seek = (page, ms) =>
    page.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), ms);

  const still = await open(3);
  await seek(still, 0);
  await sharp(await still.screenshot()).webp({ quality: 90, smartSubsample: true }).toFile(path.join(out, 'image.webp'));

  const page = await open(2);
  for (let i = 0; i < FRAMES; i++) {
    await seek(page, (i * 1000) / FPS);
    await page.screenshot({ path: path.join(dir, `${String(i).padStart(4, '0')}.png`) });
  }
  ffmpeg('-framerate', String(FPS), '-i', path.join(dir, '%04d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', '-an', path.join(out, 'video.mp4'));
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
