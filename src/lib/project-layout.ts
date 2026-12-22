import type { Screen } from './project-schema';
import type { Project } from './projects';

/** 12칸 격자의 자리: 시작 줄, 시작 칸, 끝 줄, 끝 칸(끝은 포함하지 않는다). */
export type Area = [row: number, col: number, rowEnd: number, colEnd: number];

export type Cell = {
  device: 'web' | 'phone';
  screen: Screen;
  tone: 'deep' | 'pale';
  area: Area;
  /** half: 휴대폰 두 대 중 하나(좁은 화면에서 반씩), row: 혼자 한 줄 전체 */
  size: 'part' | 'half' | 'row';
};

export type SpreadLayout = {
  /** 확대해서 보여 줄 화면. 없으면 정보가 그 자리까지 쓴다. */
  cut?: Screen;
  cutArea?: Area;
  entryArea: Area;
  /** 정보가 지면 왼쪽 끝에 붙는지 */
  entryLeft: boolean;
  small: Cell[];
  /** 줄 높이(grid-template-rows). --u는 지면 폭의 1/12 */
  rows: string[];
};

const have = (...list: (Screen | undefined)[]) => list.filter((s) => s !== undefined);
const units = (n: number) => `calc(var(--u) * ${n})`;

/** 목록 지면 하나의 배치. 없는 화면의 칸은 접혀 옆 칸이 그 자리를 채운다. */
export function spreadLayout(kind: Project['kind'], screens: Project['screens']): SpreadLayout {
  return kind === 'web' ? webLayout(screens) : mobileLayout(screens);
}

/** 웹앱형: 위에 확대한 웹 화면과 정보, 아래에 웹 전체 화면과 휴대폰 두 대. */
function webLayout(screens: Project['screens']): SpreadLayout {
  const [cut, full] = have(screens.web1, screens.web2);
  const all = have(screens.phone1, screens.phone2, screens.phone3);
  const phones = all.length > 2 ? [all[0], all[2]] : all;
  const small: Cell[] = [];
  let col = 1;
  if (full) {
    const end = 13 - phones.length * 3;
    small.push({ device: 'web', screen: full, tone: 'pale', area: [2, 1, 3, end], size: phones.length === 0 ? 'row' : 'part' });
    col = end;
  }
  const span = (13 - col) / phones.length;
  phones.forEach((screen, i) => {
    const start = col + span * i;
    small.push({
      device: 'phone',
      screen,
      tone: i === 0 ? 'deep' : 'pale',
      area: [2, start, 3, start + span],
      size: phones.length === 2 ? 'half' : full ? 'part' : 'row',
    });
  });
  return {
    cut,
    cutArea: cut && [1, 1, 2, 9],
    entryArea: cut ? [1, 9, 2, 13] : [1, 1, 2, 13],
    entryLeft: !cut,
    small,
    rows: [
      cut ? `minmax(${units(5.2)}, auto)` : 'auto',
      // 웹 화면이 줄 전체를 쓰면 그만큼 키운다.
      ...(small.length > 0 ? [units(full && phones.length === 0 ? 6 : 4)] : []),
    ],
  };
}

/** 모바일앱형: 오른쪽에 확대한 휴대폰, 왼쪽 위에 휴대폰 두 대, 왼쪽 아래에 정보. */
function mobileLayout(screens: Project['screens']): SpreadLayout {
  const cut = screens.phone2 ?? screens.phone1 ?? screens.phone3;
  if (!cut) return { entryArea: [1, 1, 2, 13], entryLeft: true, small: [], rows: ['auto'] };

  const phones = have(screens.phone1, screens.phone2, screens.phone3).filter((s) => s !== cut);
  if (phones.length === 0) {
    return { cut, cutArea: [1, 7, 2, 13], entryArea: [1, 1, 2, 7], entryLeft: true, small: [], rows: [`minmax(${units(8)}, auto)`] };
  }
  const two = phones.length === 2;
  const span = 6 / phones.length;
  return {
    cut,
    cutArea: [1, 7, 3, 13],
    entryArea: [2, 1, 3, 7],
    entryLeft: true,
    small: phones.map((screen, i) => ({
      device: 'phone',
      screen,
      // 한 대뿐이면 오른쪽 대표색 면과 맞닿으므로 옅은 면을 쓴다.
      tone: i === 0 && two ? 'deep' : 'pale',
      area: [1, 1 + span * i, 2, 1 + span * (i + 1)],
      size: two ? 'half' : 'part',
    })),
    rows: [units(4.6), `minmax(${units(3.4)}, auto)`],
  };
}
