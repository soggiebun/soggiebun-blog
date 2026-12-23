import type { Screen } from './project-schema';
import type { Project } from './projects';

/** 12칸 격자의 자리: 시작 줄, 시작 칸, 끝 줄, 끝 칸(끝은 포함하지 않는다). */
export type Area = [row: number, col: number, rowEnd: number, colEnd: number];

export type CoverShot = { device: 'web' | 'phone'; screen: Screen };

export type SpreadLayout = {
  /** 앱을 대표하는 화면 하나. 등록한 화면이 없으면 비고, 정보가 전체 폭을 쓴다. */
  shot?: CoverShot & { area: Area };
  entryArea: Area;
};

/** 앱을 대표하는 화면. 틀에 맞는 첫 화면을 쓰고, 없으면 같은 종류의 다음 화면, 다른 종류 순서로 대신한다. */
export function coverShot(kind: Project['kind'], screens: Project['screens']): CoverShot | undefined {
  const web = [screens.web1, screens.web2].map((screen) => ({ device: 'web' as const, screen }));
  const phone = [screens.phone1, screens.phone2, screens.phone3].map((screen) => ({ device: 'phone' as const, screen }));
  for (const { device, screen } of kind === 'web' ? [...web, ...phone] : [...phone, ...web]) {
    if (screen) return { device, screen };
  }
}

/** 목록 지면 하나의 배치. */
export function spreadLayout(kind: Project['kind'], screens: Project['screens']): SpreadLayout {
  const shot = coverShot(kind, screens);
  if (!shot) return { entryArea: [1, 1, 2, 13] };
  return { shot: { ...shot, area: [1, 1, 2, 9] }, entryArea: [1, 9, 2, 13] };
}
