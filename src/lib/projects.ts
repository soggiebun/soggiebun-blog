import { toKstIso } from './format';
import type { ProjectData } from './project-schema';

export type Project = ProjectData & { slug: string };
export type SectionKey =
  | 'problem'
  | 'goals'
  | 'approach'
  | 'choice1'
  | 'choice2'
  | 'gallery'
  | 'result'
  | 'proof'
  | 'regrets';
export type ShotLayout = { width: 'full' | 'wide' | 'mid'; ratio: string; mobileRatio?: string };

/** 화면에 놓이는 구간 순서. */
const SECTIONS: SectionKey[] = [
  'problem',
  'goals',
  'approach',
  'choice1',
  'choice2',
  'gallery',
  'result',
  'proof',
  'regrets',
];

// "스타일 기준"의 칸별 폭과 비율. 없는 칸은 목업 자리가 없다.
const SHOTS: Record<Project['kind'], Partial<Record<SectionKey, ShotLayout>>> = {
  web: {
    problem: { width: 'full', ratio: '16 / 9', mobileRatio: '1 / 1' },
    goals: { width: 'mid', ratio: '1 / 1' },
    approach: { width: 'full', ratio: '16 / 9', mobileRatio: '16 / 10' },
    choice1: { width: 'mid', ratio: '4 / 5' },
    choice2: { width: 'wide', ratio: '4 / 3' },
    gallery: { width: 'full', ratio: '12 / 5', mobileRatio: '6 / 5' },
    result: { width: 'full', ratio: '16 / 9', mobileRatio: '5 / 4' },
  },
  mobile: {
    problem: { width: 'mid', ratio: '4 / 5' },
    goals: { width: 'full', ratio: '16 / 9', mobileRatio: '1 / 1' },
    approach: { width: 'mid', ratio: '4 / 5' },
    choice1: { width: 'wide', ratio: '4 / 3' },
    choice2: { width: 'full', ratio: '16 / 9', mobileRatio: '5 / 4' },
    result: { width: 'full', ratio: '16 / 9', mobileRatio: '5 / 4' },
  },
};

/**
 * 순서(같으면 slug, 없으면 맨 뒤)대로 보이는 프로젝트. `includeDrafts`(개발 서버)면 초안도 공개로 친다.
 * 공개가 하나도 없으면 "공개 예정"도 보이지 않는다.
 */
export function visibleProjects(all: Project[], includeDrafts: boolean): Project[] {
  const shown = all.filter((p) => includeDrafts || p.status !== 'draft');
  if (!shown.some((p) => p.status !== 'upcoming')) return [];
  const rank = (p: Project) => p.order ?? Number.MAX_SAFE_INTEGER;
  return shown.sort((a, b) => rank(a) - rank(b) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}

/** 순서상 뒤의 두 개. 끝이면 처음으로 돌아가고 자기 자신은 뺀다. */
export function nextProjects(visible: Project[], slug: string): Project[] {
  const i = visible.findIndex((p) => p.slug === slug);
  if (i < 0) return [];
  return [...visible.slice(i + 1), ...visible.slice(0, i)].slice(0, 2);
}

/** 글이 있는 구간만 화면 순서대로. 화면 모음은 웹앱형에만 있다. */
export function sectionsOf(p: Project): SectionKey[] {
  return SECTIONS.filter((key) => {
    if (key === 'gallery' && p.kind === 'mobile') return false;
    const section: { say?: string; title?: string; body?: string } = p[key];
    return Boolean(section.say || section.title || section.body);
  });
}

export function shotLayout(kind: Project['kind'], key: SectionKey): ShotLayout | null {
  return SHOTS[kind][key] ?? null;
}

/** 빈 줄로 문단을 나눈다. */
export function paragraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** 상세 맨 위와 공유 이미지에서 가장 크게 쓰는 앱 이름. */
export function displayName(p: Pick<Project, 'title' | 'titleEn'>): string {
  return p.titleEn ?? p.title;
}

/** 표제를 줄바꿈대로 나눈다. 비면 빈 목록. */
export function headlineLines(p: Pick<Project, 'headline'>): string[] {
  return (p.headline ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/** 큰 글자(이름, 표제) 한 줄의 어림 폭(em). Literata·SUIT 800을 재서 종류마다 넓은 쪽으로 잡았고, 자간 -0.04em을 뺀다. */
function lineEms(line: string): number {
  const width = (char: string) => {
    if (/[가-힣]/.test(char)) return 0.875;
    if (char === ' ') return 0.22;
    if (/[fijltI.,!·:'()/-]/.test(char)) return 0.42;
    if (/[mwMW]/.test(char)) return 1.03;
    if (/[A-Z]/.test(char)) return 0.82;
    if (/[a-z0-9?]/.test(char)) return 0.67;
    return 1.1;
  };
  return [...line].reduce((sum, char) => sum + width(char) - 0.04, 0);
}

/** 큰 글자를 화면 폭에 맞출 때 쓰는, 가장 넓은 글의 폭(em). */
export function widestEms(texts: string[]): number {
  return Math.max(...texts.map(lineEms));
}

export type FitText = {
  /** 나뉘면 안 되는 조각. 줄바꿈을 넣은 글은 줄마다, 한 줄인 글은 단어마다. */
  parts: string[];
  multiline: boolean;
  /** 가장 넓은 조각의 폭(em) */
  ems: number;
  /** 나누지 않았을 때 가장 넓은 줄의 폭 */
  wideEms: number;
  /** 한 줄인 글을 띄어쓰기에서 두 줄로 고르게 나눴을 때 넓은 줄의 폭. 나눌 수 없으면 `wideEms`와 같다. */
  twoEms: number;
};

/** 큰 글자를 자리에 맞출 때 쓰는 조각과 폭. */
export function fitText(lines: string[]): FitText {
  const multiline = lines.length > 1;
  const words = lines.map((line) => line.split(/\s+/).filter(Boolean));
  const rows = words.map((row) => row.join(' '));
  const parts = multiline ? rows : words[0];
  const wideEms = widestEms(rows);
  const halves = multiline ? [] : parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(' '), parts.slice(i + 1).join(' ')]);
  return { parts, multiline, ems: widestEms(parts), wideEms, twoEms: Math.min(wideEms, ...halves.map(widestEms)) };
}

/** 영문 이름이 제목과 다르면(대소문자·공백은 무시) 따로 보여 줄 제목, 같거나 없으면 null. */
export function nameBesideTitleEn(p: Pick<Project, 'title' | 'titleEn'>): string | null {
  const bare = (text: string) => text.replace(/\s+/g, '').toLowerCase();
  return bare(displayName(p)) === bare(p.title) ? null : p.title;
}

/** 공유 이미지의 아래 글자: 한 줄로 이은 표제, 비면 제목. 제목이 큰 글자와 같으면 null. */
export function ogSubtitle(p: Pick<Project, 'title' | 'titleEn' | 'headline'>): string | null {
  return headlineLines(p).join(' ') || nameBesideTitleEn(p);
}

/** 기간의 연도(Asia/Seoul): `2026`, `2025–2026`, 진행 중이면 `2026–`. 시작일이 없으면 빈 글. */
export function projectYear(p: Project): string {
  if (!p.startDate) return '';
  const year = (d: Date) => toKstIso(d).slice(0, 4);
  const start = year(p.startDate);
  if (!p.endDate) return `${start}–`;
  const end = year(p.endDate);
  return start === end ? start : `${start}–${end}`;
}
