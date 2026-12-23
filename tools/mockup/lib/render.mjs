// 크로미움에서 장면을 찍어 PNG로 저장한다
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { sceneOf } from '../stage/scenes.js';
import { chromium } from './deps.mjs';
import { lock } from './lock.mjs';
import { ROOT, WORK } from './project.mjs';
import { serve } from './server.mjs';

const FPS = 30;

/** 브라우저 하나를 띄우고 fn(page)를 부른 뒤 닫는다. */
export async function withStage(fn) {
  const unlock = lock();
  const server = await serve();
  fs.mkdirSync(WORK, { recursive: true });
  const browser = await chromium.launchPersistentContext(path.join(WORK, 'profile'), {
    viewport: { width: 800, height: 600 },
    channel: 'chromium',
    args: ['--use-angle=' + (process.platform === 'win32' ? 'd3d11' : 'default'), '--enable-gpu', '--force_high_performance_gpu', '--ignore-gpu-blocklist'],
  }).catch((e) => {
    server.close();
    unlock();
    throw new Error(`브라우저를 띄우지 못했어요. 목업 도구가 이미 돌고 있는지 확인해 주세요(한 번에 하나만 찍어요)\n${e.message.split('\n')[0]}`);
  });
  try {
    const page = browser.pages()[0] ?? (await browser.newPage());
    page.setDefaultTimeout(540_000);
    page.on('console', (m) => m.type() === 'error' && console.log('브라우저 오류:', m.text().slice(0, 400)));
    page.on('pageerror', (e) => console.log('브라우저 오류:', e.message));
    await page.goto(`${server.url}/stage/index.html`);
    return await fn(page);
  } finally {
    await browser.close();
    server.close();
    unlock();
  }
}

/** 캡처 주소를 붙인 장면 자료. dir은 캡처 폴더의 주소. */
export function stageOf(project, slot, opts, dir = `/projects/${project.slug}/screens`) {
  const s = sceneOf(project, slot, opts);
  const names = new Set(s.devices.flatMap((d) => [d.screen, ...(d.play ?? []).map((x) => x.screen)]));
  return { ...s, urls: Object.fromEntries([...names].map((n) => [n, `${dir}/${n}.png`])) };
}

async function setup(page, s, [w, h], label) {
  // 큰 사진은 새 화면에서 찍는다. 앞 장면의 그림이 그래픽 메모리에 쌓이지 않는다
  if (w * h > 1e6) await page.reload();
  await page.waitForFunction(() => window.ready);
  const covered = await page.evaluate(([s, w, h]) => window.setup(s, w, h), [s, w, h]);
  covered.forEach((k, i) => k > 0.03 && console.log(`  확인: ${label}의 ${s.devices[i].screen} 화면이 ${Math.round(k * 100)}% 가려져요`));
  if (s.dropped?.length) console.log(`  확인: ${label}에 놓을 자리가 없어 뺀 소품 → ${s.dropped.join(', ')}`);
  return page.evaluate(() => window.quads());
}
const shoot = async (page, spp, file) => {
  await page.evaluate((n) => window.trace(n), spp);
  const url = await page.evaluate(() => window.grab());
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
};

/** 정지 이미지 한 장. draft면 절반 크기, 낮은 표본. */
export async function still(page, s, file, { draft = false, spp = draft ? 60 : (s.spp ?? 260), label = '' } = {}) {
  const size = draft ? s.size.map((v) => Math.round(v / 2)) : s.size;
  await setup(page, s, size, label);
  await shoot(page, spp, file);
}

/**
 * 영상 프레임. 끊겨도 이어서 찍는다(장면이 바뀌면 처음부터). 멈춘 구간은 한 장을 높은 표본으로 찍어 복사한다.
 * budget(초)을 넘기면 멈추고 false를 돌려준다.
 */
export async function frames(page, s, dir, { spp = 64, hold = s.spp ?? 260, budget = Infinity, label = '' } = {}) {
  const t0 = Date.now();
  const code = ['mock.js', 'props.js', 'kit.js'].map((f) => fs.readFileSync(path.join(ROOT, 'stage', f)));
  const photos = fs.readdirSync(path.join(ROOT, 'assets')).sort().map((f) => fs.readFileSync(path.join(ROOT, 'assets', f)));
  const shots = Object.values(s.urls).map((u) => fs.readFileSync(path.join(ROOT, u)));
  const hash = [JSON.stringify([{ ...s, denoise: undefined }, spp, hold]), ...code, ...photos, ...shots].reduce((h, x) => h.update(x), crypto.createHash('md5')).digest('hex');
  const mark = path.join(dir, 'scene.txt');
  if (!fs.existsSync(mark) || fs.readFileSync(mark, 'utf8') !== hash) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(mark, hash);

  const quads = await setup(page, s, s.size, label);
  const file = (i) => path.join(dir, `${String(i).padStart(4, '0')}.png`);
  const total = Math.round(s.dur * FPS);
  let held = null;
  const quiet = []; // 멈춘 구간의 프레임 번호
  for (let i = 0; i < total; i++) {
    const calm = await page.evaluate((t) => window.seek(t), i / FPS);
    if (calm) quiet.push(i);
    if (!fs.existsSync(file(i))) {
      if (calm && held !== null) fs.copyFileSync(file(held), file(i));
      else {
        if ((Date.now() - t0) / 1000 > budget) return { done: false, at: i, total, quads };
        await shoot(page, calm ? hold : spp, file(i));
      }
    }
    held = calm ? i : null;
  }
  return { done: true, total, quads, quiet };
}
