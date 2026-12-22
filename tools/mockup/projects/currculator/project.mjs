// rects.json의 좌표로 project.json을 만든다. 화면을 다시 그린 뒤 실행한다. 사용: node project.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const at = (f) => join(import.meta.dirname, f);
const R = JSON.parse(readFileSync(at('screens/rects.json'), 'utf8'));
const box = (o, r, z, more) => ({ kind: 'box', x: o.x, y: o.y, w: o.width, h: o.height, r, z, ...more });
const inside = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const popup = R['web-2'].popup[0];
// 뜬 창에 걸친 수업 카드는 띄우지 않는다
const lessons = R['web-2'].lessons.filter((o) => !inside(o, popup));
const HOT = 10; // 뜬 창이 설명하는 수업(12일 두 번째)

const project = {
  kind: 'web',
  color: '#1D1D1F',
  lifts: {
    'web-1': [
      ...R['web-1'].cards.map((o, i) => box(o, 19, i ? 20 : 30)),
      ...R['web-1'].cta.map((o, i) => box(o, 31, 14, i ? { on: 1 } : { on: 0, tap: true })),
    ],
    'web-2': [...lessons.map((o, i) => box(o, 10, i === HOT ? 26 : 14, i === HOT ? { tap: true } : {})), box(popup, 17, 42)],
    'web-3': [...R['web-3'].days.map((o) => box(o, 11, 14)), box(R['web-3'].create[0], 32, 22, { tap: true })],
    'phone-1': [...R['phone-1'].days.map((o) => box(o, 8, 16)), ...R['phone-1'].lessons.map((o) => box(o, 8, 24))],
    'phone-2': [
      ...R['phone-2'].options.map((o) => box(o, 18, R['phone-2'].selected.some((s) => s.x === o.x && s.y === o.y) ? 28 : 12)),
      box(R['phone-2'].next[0], 24, 18, { tap: true }),
    ],
    'phone-3': [...R['phone-3'].days.map((o) => box(o, 8, 16)), ...R['phone-3'].lessons.map((o) => box(o, 8, 24))],
  },
  play: { problem: ['web-3', 'web-2'], choice1: ['phone-1'] },
  shots: {
    problem: { type: 'clay' },
    goals: { type: 'material', surface: 'oak', props: ['notebook', 'pencil'], screens: ['phone-1'] },
    approach: { type: 'shadow', shadow: 'bars', screens: ['web-1', 'phone-1'] },
    choice1: { type: 'exploded' },
    choice2: { type: 'macro', screens: ['phone-2'], focus: [105, 375] },
    gallery: { type: 'lineup', arrange: 'row', screens: ['phone-1', 'web-1', 'phone-2', 'web-2', 'phone-3'] },
    result: { type: 'reflection', screens: ['web-2'] },
    objectImage: { type: 'object', screens: ['web-1'] },
  },
};
writeFileSync(at('project.json'), `${JSON.stringify(project, null, 2)}\n`);
