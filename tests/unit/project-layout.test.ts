import { describe, expect, test } from 'vitest';
import { coverShot, spreadLayout } from '../../src/lib/project-layout';
import type { Project } from '../../src/lib/projects';

const NAMES = ['web1', 'web2', 'phone1', 'phone2', 'phone3'] as const;
type Name = (typeof NAMES)[number];
const screensOf = (...names: Name[]): Project['screens'] =>
  Object.fromEntries(names.map((name) => [name, { image: `/${name}.webp`, alt: name }]));

/** 화면 다섯 칸을 채우는 모든 조합 32가지 */
const combos = Array.from({ length: 2 ** NAMES.length }, (_, bits) => NAMES.filter((_, i) => bits & (1 << i)));
const KINDS = ['web', 'mobile'] as const;

/** 12칸을 칸마다 몇 번 덮는지 센다. 모두 1이면 빈칸도 겹침도 없다. */
function coverage({ shot, entryArea }: ReturnType<typeof spreadLayout>) {
  const row = Array<number>(12).fill(0);
  for (const area of [shot?.area, entryArea]) {
    if (!area) continue;
    expect([area[0], area[2]]).toEqual([1, 2]);
    for (let c = area[1]; c < area[3]; c++) row[c - 1]++;
  }
  return row;
}

describe('spreadLayout', () => {
  test.each(KINDS)('%s: 어떤 조합이든 이미지는 많아야 하나이고 빈칸과 겹침이 없다', (kind) => {
    for (const names of combos) {
      const layout = spreadLayout(kind, screensOf(...names));
      expect(coverage(layout), names.join()).toEqual(Array(12).fill(1));
      expect(layout.shot === undefined, names.join()).toBe(names.length === 0);
    }
  });

  test('웹앱형과 모바일앱형이 같은 격자를 쓴다', () => {
    const web = spreadLayout('web', screensOf('web1'));
    const mobile = spreadLayout('mobile', screensOf('phone1'));
    expect(web.shot?.area).toEqual([1, 1, 2, 9]);
    expect(mobile.shot?.area).toEqual(web.shot?.area);
    expect(mobile.entryArea).toEqual(web.entryArea);
  });

  test.each<[Project['kind'], Name[], Name, 'web' | 'phone']>([
    ['web', ['web1', 'web2', 'phone1', 'phone2', 'phone3'], 'web1', 'web'],
    ['web', ['web2', 'phone1'], 'web2', 'web'],
    ['web', ['phone2', 'phone3'], 'phone2', 'phone'],
    ['mobile', ['web1', 'web2', 'phone1', 'phone2', 'phone3'], 'phone1', 'phone'],
    ['mobile', ['web1', 'phone2', 'phone3'], 'phone2', 'phone'],
    ['mobile', ['web1', 'phone3'], 'phone3', 'phone'],
    ['mobile', ['web1', 'web2'], 'web1', 'web'],
  ])('%s에 %j가 있으면 %s를 %s 틀로 보여 준다', (kind, names, picked, device) => {
    const { shot } = spreadLayout(kind, screensOf(...names));
    expect([shot?.screen.alt, shot?.device]).toEqual([picked, device]);
    // 소개 페이지 카드도 같은 화면을 쓴다
    expect(coverShot(kind, screensOf(...names))).toEqual({ device, screen: shot?.screen });
  });
});
