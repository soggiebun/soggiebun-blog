import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { projectSchema, type ProjectData } from '../../src/lib/project-schema';

const source = () => readFileSync('src/content/projects/booting.yaml', 'utf8');
const data = (): ProjectData => projectSchema.parse(parse(source()));

const SECTIONS = ['problem', 'goals', 'approach', 'choice1', 'choice2', 'result', 'proof', 'regrets'] as const;

/** 구간의 글(제목·본문·캡션). 이미지 주소는 뺀다. */
const texts = (value: object): string[] =>
  Object.entries(value).flatMap(([key, v]) => {
    if (v && typeof v === 'object') return texts(v);
    return typeof v === 'string' && !['image', 'video'].includes(key) ? [v] : [];
  });

/** 괄호 안을 지운다. 겹친 괄호는 안쪽부터 지운다. */
const withoutParens = (text: string): string => {
  const next = text.replace(/\([^()]*\)/g, '');
  return next === text ? text : withoutParens(next);
};

/** 손실 WebP의 폭과 높이. 머리의 26바이트부터 폭, 28바이트부터 높이(각 14비트)다. */
const webpSize = (image: string): number[] => {
  const file = readFileSync(`public${image}`);
  expect(file.toString('latin1', 8, 16)).toBe('WEBPVP8 ');
  return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
};

test('기본 정보', () => {
  const p = data();
  expect(p).toMatchObject({ title: '부팅', titleEn: 'Booting', status: 'published', kind: 'mobile', order: 0 });
  expect(p.color?.toUpperCase()).toBe('#F0603F');
  expect(p.startDate?.toISOString().slice(0, 10)).toBe('2026-11-10');
  expect(p.endDate).toBeUndefined();
  // 저장소가 비공개라 링크를 걸지 않는다.
  expect(p.links).toEqual([]);
});

test('모든 구간에 본문이 있다', () => {
  const p = data();
  for (const key of SECTIONS) expect(p[key].body, key).toBeTruthy();
});

test('없앤 기능과 옛 기준이 없다', () => {
  expect(source()).not.toMatch(/챙겨주기|찌르기|댓글|2~5초/);
});

test('개인정보가 없다', () => {
  expect(source()).not.toMatch(/01[016789]-?\d{3,4}-?\d{4}|[\w.+-]+@[\w-]+\.\w+/);
});

test('기술 용어는 괄호 안에만 있다', () => {
  const p = data();
  for (const text of SECTIONS.flatMap((key) => texts(p[key]))) {
    expect(withoutParens(text)).not.toMatch(/RLS|트리거|RPC|SQL|push_outbox|PGlite|멱등|아웃박스|ADR|대기열/);
  }
});

test('출시 전임을 밝힌다', () => {
  expect(data().result.body).toContain('출시 전');
});

test.each([
  [
    'approach',
    '규칙에 맞는 기록만 저장되고 소식으로 올라간다',
    '앱의 저장 요청을 데이터베이스가 확인하고, 규칙에 맞는 기록만 저장돼 가족 채팅에 소식으로 올라간다',
  ],
  [
    'choice1',
    '인터넷이 끊겨도 기록은 휴대폰에 남는다',
    '찍은 영상을 휴대폰에 먼저 저장했다가 연결되면 올리고, 이미 받은 번호인지 확인해 하나만 저장한다',
  ],
  [
    'choice2',
    '실패한 기기만 목록으로 돌아가 다시 시도한다',
    '가족의 새 소식이 보낼 알림 목록을 거쳐 휴대폰으로 가고, 실패한 기기만 목록으로 돌아가 최대 10번 시도한다',
  ],
] as const)('%s 구조도', (key, caption, alt) => {
  const image = `/images/portfolio/booting/${key}/diagram/image.svg`;
  expect(data()[key].diagram).toEqual({ image, alt, caption });

  const svg = readFileSync(`public${image}`, 'utf8');
  expect(svg).toMatch(/viewBox="0 0 880 \d+"/);
  const sizes = [...svg.matchAll(/font-size[=:]\s*"?(\d+)/g)].map((m) => Number(m[1]));
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/<script|<image|https?:\/\//);
});

test('첫 화면은 대표색으로 채우고 표제는 두 줄이다', () => {
  expect(data().heroFill).toBe(true);
  expect(data().headline).toBe('전화나 메시지 대신\n3초 영상으로 안부를 묻다');
});

test.each([
  ['phone1', '파란 바탕이 웃는 얼굴이 되고 아래에서 주황 캐릭터가 다가오는, 앱을 켜면 처음 나오는 부팅 화면'],
  ['phone2', '엄마의 쪽지에 가족이 영상으로 답한 채팅 화면'],
  ['phone3', '가족 네 명이 읽은 쪽수가 보이는 교환독서 상세 화면'],
] as const)('%s 화면', (key, alt) => {
  const image = `/images/portfolio/booting/screens/${key}/image.webp`;
  const video = key === 'phone1' ? { video: '/images/portfolio/booting/screens/phone1/video.mp4' } : {};
  expect(data().screens[key]).toEqual({ image, alt, ...video });
  if (video.video) expect(existsSync(`public${video.video}`)).toBe(true);

  expect(webpSize(image)).toEqual([1170, 2532]);
});

test('첫 화면에 요약문을 두지 않는다', () => {
  expect(source()).not.toMatch(/^deck:/m);
});

test.each([
  ['problem', 1280, 1600, "가족과 함께 책을 읽는 '교환독서' 챌린지", '담요 위에 책, 머그컵과 함께 놓인 휴대폰에 챌린지 화면이 보인다'],
  ['goals', 1920, 1080, '챌린지마다 지금까지 얼마나 했는지 첫 화면에서 보인다', '점토로 만든 듯한 소품 사이에 놓인 휴대폰에 챌린지 화면이 보인다'],
  ['approach', 1280, 1600, '첫 화면의 [기록하기]에서 바로 영상 기록을 시작한다', '창문 그림자가 드리운 면 위에 놓인 휴대폰에 챌린지 화면이 보인다'],
  ['choice1', 1280, 960, '인터넷이 연결되면 올라갈 기록', '휴대폰 화면을 가까이서 본 모습. 올리기를 기다리고 있다는 안내가 보인다'],
  ['choice2', 1920, 1080, '한 사람이 기록하면 다른 가족에게도 소식이 간다', '서로 기대어 선 휴대폰 세 대. 가운데에 가족 채팅이 보인다'],
  ['result', 1920, 1080, '엄마의 쪽지에 영상으로 답한 가족 채팅', '가족 채팅이 보이는 휴대폰이 서 있고 바닥에 화면이 비친다'],
] as const)('%s 목업', (key, width, height, caption, alt) => {
  const image = `/images/portfolio/booting/${key}/media/image.webp`;
  expect(data()[key].media).toEqual({ image, alt, caption });
  expect(webpSize(image)).toEqual([width, height]);
});

test('다음 프로젝트 이미지', () => {
  expect(data().objectImage).toBe('/images/portfolio/booting/objectImage.webp');
  expect(webpSize('/images/portfolio/booting/objectImage.webp')).toEqual([1280, 1280]);
});

test('공개 상태로 바꿔도 필수 칸이 모두 차 있다', () => {
  const result = projectSchema.safeParse({ ...parse(source()), status: 'published' });
  expect(result.success ? [] : result.error.issues).toEqual([]);
});

// 앱 코드와 대조해 확인한 한계. 글을 다듬다가 빠지면 사실과 달라진다.
test.each([
  ['choice1', '앱을 켜 둔 상태라면'],
  ['choice1', '인터넷이 없는 곳에서 앱을 새로 켜면'],
  ['choice2', '같은 알림이 두 번 갈 수 있다'],
  ['choice2', '알림은 사라질 수 있'],
] as const)('%s에 한계를 밝힌다: %s', (key, text) => {
  expect(data()[key].body).toContain(text);
});
