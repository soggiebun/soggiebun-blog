import { describe, expect, test } from 'vitest';
import { spreadLayout } from '../../src/lib/project-layout';
import type { Project } from '../../src/lib/projects';

const screen = (name: string) => ({ image: `/${name}.webp`, alt: name });
const screensOf = (web: number, phone: number): Project['screens'] =>
  Object.fromEntries([
    ...[1, 2].slice(0, web).map((n) => [`web${n}`, screen(`web${n}`)]),
    ...[1, 2, 3].slice(0, phone).map((n) => [`phone${n}`, screen(`phone${n}`)]),
  ]);

/** 줄 × 12칸을 칸마다 몇 번 덮는지 센다. 모두 1이면 빈칸도 겹침도 없다. */
function coverage({ cutArea, entryArea, small, rows }: ReturnType<typeof spreadLayout>) {
  const grid = rows.map(() => Array<number>(12).fill(0));
  for (const [row, col, rowEnd, colEnd] of [cutArea, entryArea, ...small.map((c) => c.area)].filter((a) => a !== undefined)) {
    for (let r = row; r < rowEnd; r++) for (let c = col; c < colEnd; c++) grid[r - 1][c - 1]++;
  }
  return grid;
}

const combos = [
  ...[0, 1, 2].flatMap((web) => [0, 1, 2, 3].map((phone) => ['web', web, phone] as const)),
  ...[0, 1, 2, 3].map((phone) => ['mobile', 0, phone] as const),
];

describe('spreadLayout', () => {
  test.each(combos)('%s: 웹 %i개, 휴대폰 %i개에서 빈칸과 겹침이 없다', (kind, web, phone) => {
    const layout = spreadLayout(kind, screensOf(web, phone));
    for (const row of coverage(layout)) expect(row).toEqual(Array(12).fill(1));
    expect(layout.cutArea === undefined).toBe(layout.cut === undefined);
  });

  const summary = (kind: Project['kind'], screens: Project['screens']) => {
    const { cut, small } = spreadLayout(kind, screens);
    return [cut?.alt, ...small.map((c) => `${c.screen.alt} ${c.tone}`)];
  };
  test('어떤 화면을 어느 면에 놓는지', () => {
    expect(summary('web', screensOf(2, 3))).toEqual(['web1', 'web2 pale', 'phone1 deep', 'phone3 pale']);
    expect(summary('web', { web2: screen('web2') })).toEqual(['web2']);
    expect(summary('mobile', screensOf(0, 3))).toEqual(['phone2', 'phone1 deep', 'phone3 pale']);
    expect(summary('mobile', screensOf(0, 2))).toEqual(['phone2', 'phone1 pale']);
    expect(summary('mobile', screensOf(0, 1))).toEqual(['phone1']);
  });

  test('정보가 지면 왼쪽 끝에 있는지, 작은 칸이 반칸인지 한 줄 전체인지 알려 준다', () => {
    expect(spreadLayout('web', screensOf(1, 0)).entryLeft).toBe(false);
    expect(spreadLayout('web', screensOf(0, 2)).entryLeft).toBe(true);
    expect(spreadLayout('mobile', screensOf(0, 3)).entryLeft).toBe(true);
    const sizes = (web: number, phone: number) => spreadLayout('web', screensOf(web, phone)).small.map((c) => c.size);
    expect(sizes(2, 0)).toEqual(['row']);
    expect(sizes(2, 1)).toEqual(['part', 'part']);
    expect(sizes(2, 2)).toEqual(['part', 'half', 'half']);
    expect(sizes(1, 1)).toEqual(['row']);
  });
});
