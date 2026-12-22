// 점토 바닥색 맞추기: node lib/floor.mjs '#22a6aa' ['#0066cc' …]
// 점토 세트를 낮은 품질로 찍어, 소품과 그림자가 없는 바닥의 평균색이 대표색이 되는 재질 색을 찾는다.
import path from 'node:path';
import { deltaE, fromLinearRgb, hex, linear, worldOf } from '../stage/worlds.js';
import { sharp } from './deps.mjs';
import { WORK, loadProject } from './project.mjs';
import { stageOf, still, withStage } from './render.mjs';

const VIEWS = [['sample-web', 'problem'], ['sample-web', 'choice1'], ['sample-mobile', 'goals'], ['sample-mobile', 'approach']];
const colors = process.argv.slice(2).map((c) => c.toLowerCase());

/** 네 구도에서 잰 바닥색. */
export async function measure(page, color, floor) {
  const out = [];
  for (const [slug, slot] of VIEWS) {
    const { project } = loadProject(slug);
    const p = { ...project, color, floor, play: {}, shots: { [slot]: { type: 'clay', screens: [slot === 'problem' ? 'web-1' : 'phone-1'] } } };
    const png = path.join(WORK, 'floor', `${color.slice(1)}-${slug}-${slot}.png`);
    await still(page, stageOf(p, slot), png, { draft: true, label: slot });
    const spots = await page.evaluate(() => window.openFloor());
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const sum = [0, 0, 0];
    let n = 0;
    for (const [x, y] of spots)
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) {
          const k = ((y + j) * info.width + x + i) * 3;
          if (y + j < 0 || y + j >= info.height || x + i < 0 || x + i >= info.width) continue;
          for (let c = 0; c < 3; c++) sum[c] += data[k + c];
          n++;
        }
    out.push(hex(sum.map((v) => v / n)));
  }
  return out;
}

await withStage(async (page) => {
  for (const color of colors) {
    let floor = worldOf(color).brand.floor;
    let best;
    for (let i = 0; i < 6; i++) {
      const got = await measure(page, color, floor);
      const d = got.map((g) => deltaE(g, color));
      const worst = Math.max(...d);
      console.log(color, '재질', floor, '찍힌 색', got.join(' '), '차이', d.map((v) => v.toFixed(1)).join(' '));
      if (!best || worst < best.worst) best = { floor, worst };
      const mean = [0, 1, 2].map((k) => got.reduce((a, g) => a + linear(g)[k], 0) / got.length);
      floor = fromLinearRgb(linear(floor).map((v, k) => v * Math.min(2, Math.max(0.4, (linear(color)[k] + 0.002) / (mean[k] + 0.002)))));
    }
    console.log(`→ '${color}': '${best.floor}', // 가장 큰 차이 ${best.worst.toFixed(1)}`);
  }
});
