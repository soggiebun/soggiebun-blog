// 사용법: node cli.mjs still <slug> [칸…] [--draft]  |  node cli.mjs video <slug> [칸…]  |  node cli.mjs check <slug>
import path from 'node:path';
import fs from 'node:fs';
import { clean } from './lib/clean.mjs';
import { encode } from './lib/encode.mjs';
import { finish } from './lib/finish.mjs';
import { bare, corners, flicker, report } from './lib/flicker.mjs';
import { WORK, checkProject, loadProject, outputOf } from './lib/project.mjs';
import { frames, stageOf, still, withStage } from './lib/render.mjs';

const args = process.argv.slice(2);
const draft = args.includes('--draft');
const [mode, slug, ...picked] = args.filter((a) => !a.startsWith('--'));
const fail = (text) => {
  console.error(text);
  process.exit(1);
};
if (!['still', 'video', 'check'].includes(mode) || !slug)
  fail('사용법: node cli.mjs still <slug> [칸…] [--draft]\n        node cli.mjs video <slug> [칸…]\n        node cli.mjs check <slug>');

let loaded;
try {
  loaded = loadProject(slug);
} catch (e) {
  fail(e.message);
}
const { project, screens } = loaded;
const problems = checkProject(project, screens);
if (problems.length) fail(`${slug}/project.json을 고쳐 주세요\n- ${problems.join('\n- ')}`);
if (mode === 'check') {
  console.log('이상 없어요');
  process.exit(0);
}

const all = Object.keys(mode === 'video' ? (project.play ?? {}) : project.shots);
const slots = picked.length ? picked : all;
const wrong = slots.filter((s) => !all.includes(s));
if (wrong.length) fail(`${mode === 'video' ? 'play' : 'shots'}에 없는 칸이에요: ${wrong.join(', ')} (${all.join(', ')})`);

const short = (f) => path.relative(process.cwd(), f).replaceAll('\\', '/');
const work = (slot, name) => path.join(WORK, slug, slot, name);

await withStage(async (page) => {
  for (const slot of slots) {
    const t0 = Date.now();
    const took = () => `${((Date.now() - t0) / 1000).toFixed(0)}초`;
    if (mode === 'still') {
      const s = stageOf(project, slot);
      const png = work(slot, draft ? 'draft.png' : 'still.png');
      await still(page, s, png, { draft, label: slot });
      const file = draft ? path.join(WORK, 'draft', slug, `${slot}.webp`) : outputOf(slug, slot);
      const { w, h, kb } = await finish(png, file, s);
      console.log(`${slot} ${s.type} ${w}×${h} ${kb}KB ${took()} → ${short(file)}`);
      continue;
    }
    const s = stageOf(project, slot, { video: true });
    const plate = work(slot, 'plate.png');
    // MAX(초)을 넘기면 멈춘다. 같은 명령을 다시 실행하면 이어서 찍는다
    const r = await frames(page, s, work(slot, 'frames'), { budget: Number(process.env.MAX ?? Infinity), label: slot });
    if (!r.done) {
      console.log(`${slot}: ${r.at}/${r.total}장까지 찍고 멈췄어요. 같은 명령으로 이어서 찍어요 (${took()})`);
      continue;
    }
    await still(page, s, plate, { label: slot });
    await clean(work(slot, 'frames'), plate, work(slot, 'clean'), { quads: r.quads, quiet: r.quiet, denoise: s.denoise });
    const file = outputOf(slug, slot, 'video');
    encode(work(slot, 'clean'), file);
    console.log(`${slot} ${s.type} ${s.size.join('×')} ${s.dur.toFixed(1)}초 ${(fs.statSync(file).size / 1e6).toFixed(2)}MB, 걸린 시간 ${took()} → ${short(file)}`);
    const at = bare(r.quads, ...s.size);
    const jumps = report(flicker(at.length ? corners(file).map((row) => at.map((k) => row[k])) : []));
    if (jumps) console.log(`  확인: ${slot} 영상의 ${jumps}`);
  }
});
