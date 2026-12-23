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

// 화면 분해에서 조각이 뜨는 높이는 순서로 정해진다(낮음, 높음, 중간). 위 줄이 더 높아야 아래 줄에 덮이지 않는다
const [row1, row2, row3] = R['phone-1'].lessons;
const lessonRows = [row3, row1, row2];

// 화면을 평평하게 두는 칸(사용자 결정). 빈 배열이면 아무 조각도 띄우지 않는다
const flat = (screens) => ({ screens, pieces: Object.fromEntries(screens.map((name) => [name, []])) });
const row = ['phone-1', 'web-1', 'phone-2', 'web-2', 'phone-3'];

const project = {
  kind: 'web',
  color: '#1D1D1F',
  lifts: {
    'web-1': [
      ...R['web-1'].cards.map((o, i) => box(o, 19, i ? 20 : 30)),
      ...R['web-1'].cta.map((o, i) => box(o, 31, 14, i ? { on: 1 } : { on: 0, tap: true })),
    ],
    'web-2': [...lessons.map((o, i) => box(o, 10, i === HOT ? 26 : 14, i === HOT ? { tap: true } : {})), box(popup, 17, 42)],
    // 요일별 시간 칸을 띄우면 빛이 번져 숫자가 안 읽힌다. 단추만 띄운다
    'web-3': [box(R['web-3'].create[0], 32, 22, { tap: true })],
    'phone-1': [...R['phone-1'].days.map((o) => box(o, 8, 16)), ...lessonRows.map((o) => box(o, 8, 24))],
    'phone-2': [
      ...R['phone-2'].options.map((o) => box(o, 18, R['phone-2'].selected.some((s) => s.x === o.x && s.y === o.y) ? 28 : 12)),
      box(R['phone-2'].next[0], 24, 18, { tap: true }),
    ],
    'phone-3': [...R['phone-3'].days.map((o) => box(o, 8, 16)), ...R['phone-3'].lessons.map((o) => box(o, 8, 24))],
  },
  play: { problem: ['web-3', 'web-2'] },
  shots: {
    problem: { type: 'clay', pieces: { 'web-3': [], 'web-2': [] } },
    goals: { type: 'material', surface: 'oak', props: ['notebook', 'pencil'], ...flat(['phone-1']) },
    approach: { type: 'shadow', shadow: 'bars', ...flat(['web-1', 'phone-1']) },
    // 11월 2일의 수업 세 줄에 초점을 맞춘다
    choice1: { type: 'macro', focus: [195, row2.y + row2.height / 2], ...flat(['phone-1']) },
    gallery: { type: 'lineup', arrange: 'row', ...flat(row) },
    objectImage: { type: 'object', ...flat(['web-1']) },
  },
};
writeFileSync(at('project.json'), `${JSON.stringify(project, null, 2)}\n`);
