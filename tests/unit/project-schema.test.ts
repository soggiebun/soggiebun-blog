import { test, expect } from 'vitest';
import { projectSchema, type ProjectData } from '../../src/lib/project-schema';

const shot = { image: '/a.webp', alt: '화면' };
const full = () => ({
  title: '장부',
  status: 'published',
  color: '#22a6aa',
  platform: '웹',
  summary: '한 줄 설명',
  outcome: '결과 한 줄',
  role: '백엔드',
  startDate: '2026-01-02',
  tech: ['Astro'],
  screens: { web1: { ...shot } },
  problem: { say: '한 문장', body: '본문', media: { ...shot } },
  approach: { say: '한 문장', body: '본문', diagram: { ...shot } } as Record<string, unknown>,
  result: { say: '한 문장', body: '본문' },
  proof: { body: '본문' },
});

const parse = (input: unknown) => projectSchema.safeParse(input);
const data = (input: unknown): ProjectData => projectSchema.parse(input) as ProjectData;
const paths = (input: unknown) => {
  const r = parse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};
/** 완전한 자료에서 'a.b' 칸 하나를 뺀다. */
const without = (path: string) => {
  const input = full() as Record<string, any>;
  const [head, tail] = path.split('.');
  if (tail) delete input[head][tail];
  else delete input[head];
  return input;
};

test('완전한 공개 자료는 통과', () => {
  const d = data(full());
  expect(d.startDate).toEqual(new Date('2026-01-02'));
  expect(d.kind).toBe('web');
  expect(d.problem.media).toEqual(shot);
});

test('초안은 제목만 있어도 통과', () => {
  expect(data({ title: '장부' })).toEqual({
    title: '장부',
    status: 'draft',
    kind: 'web',
    tech: [],
    links: [],
    screens: {},
    problem: {},
    goals: {},
    approach: {},
    choice1: {},
    choice2: {},
    gallery: {},
    result: {},
    proof: {},
    regrets: {},
  });
});

test('공개 예정은 제목만 있어도 통과', () => {
  expect(data({ title: '장부', status: 'upcoming' }).status).toBe('upcoming');
});

test('제목은 상태와 상관없이 필수', () => {
  expect(paths({})).toEqual(['title']);
  expect(paths({ title: '  ' })).toEqual(['title']);
});

test.each(['draft', 'upcoming'])('%s는 쓰다 만 값이나 틀린 값이 있어도 통과하고 그 값만 버린다', (status) => {
  const d = data({
    title: '장부',
    status,
    order: '첫째',
    color: 'teal',
    role: 3,
    startDate: '아직',
    endDate: '2020-01-01',
    tech: 'Astro',
    links: [{ label: '저장소' }, { label: '글', url: 'https://a.dev/x' }],
    screens: { web1: { image: '/a.webp' }, web2: { ...shot } },
    problem: { say: '남는 문장', media: { alt: '그림만 없음' } },
    approach: { diagram: { image: '/d.svg' }, media: { ...shot, caption: 1 } },
    goals: '글자',
  });
  expect(d.color).toBeUndefined();
  expect(d.order).toBeUndefined();
  expect(d.role).toBeUndefined();
  expect(d.startDate).toBeUndefined();
  expect(d.tech).toEqual([]);
  expect(d.links).toEqual([{ label: '글', url: 'https://a.dev/x' }]);
  expect(d.screens).toEqual({ web2: shot });
  expect(d.problem).toEqual({ say: '남는 문장' });
  expect(d.approach.diagram).toBeUndefined();
  expect(d.approach.media?.image).toBe('/a.webp');
  expect(d.approach.media?.caption).toBeUndefined();
  expect(d.goals).toEqual({});
});

test.each([
  'color',
  'platform',
  'summary',
  'outcome',
  'role',
  'startDate',
  'tech',
  'problem.say',
  'problem.body',
  'approach.say',
  'approach.body',
  'result.say',
  'result.body',
  'proof.body',
])('공개는 필수 칸이 비면 실패: %s', (path) => {
  expect(paths(without(path))).toContain(path);
});

test('과제는 목업이 없어도 통과하고, 넣었으면 이미지와 대체 글이 모두 있어야 한다', () => {
  expect(parse(without('problem.media')).success).toBe(true);
  const media = (m: object) => ({ ...full(), problem: { say: '한 문장', body: '본문', media: m } });
  expect(paths(media({ image: '/a.webp' }))).toEqual(['problem.media.alt']);
  expect(paths(media({ alt: '화면' }))).toEqual(['problem.media.image']);
});

test('없어진 요약문(deck)은 남아 있어도 오류 없이 버린다', () => {
  expect(data({ ...full(), deck: '남은 글' })).not.toHaveProperty('deck');
});

test('접근은 구조도나 목업 중 하나만 있어도 통과, 둘 다 없으면 실패', () => {
  const input = full();
  input.approach = { say: '한 문장', body: '본문', media: { ...shot } };
  expect(parse(input).success).toBe(true);
  input.approach = { say: '한 문장', body: '본문' };
  expect(paths(input)).toEqual(['approach.media']);
});

test('첫 화면: 웹앱형은 web1, 모바일앱형은 phone1이 필수', () => {
  expect(paths(without('screens.web1'))).toEqual(['screens.web1']);
  expect(paths({ ...full(), kind: 'mobile' })).toEqual(['screens.phone1']);
  expect(parse({ ...full(), kind: 'mobile', screens: { phone1: shot } }).success).toBe(true);
});

test('이미지가 있으면 대체 글 필수', () => {
  const noAlt = { image: '/a.webp', alt: '' };
  expect(paths({ ...full(), screens: { web1: shot, web2: noAlt } })).toEqual(['screens.web2.alt']);
  expect(paths({ ...full(), cardImage: noAlt })).toEqual(['cardImage.alt']);
  expect(paths({ ...full(), goals: { body: '본문', media: noAlt } })).toEqual(['goals.media.alt']);
  expect(paths({ ...full(), choice1: { body: '본문', diagram: noAlt } })).toEqual(['choice1.diagram.alt']);
});

test('글 없이 목업만 있는 구간은 실패', () => {
  expect(paths({ ...full(), gallery: { media: shot } })).toEqual(['gallery.body']);
  expect(paths({ ...full(), choice2: { diagram: shot } })).toEqual(['choice2.body']);
  expect(parse({ ...full(), choice2: { title: '제목', media: shot } }).success).toBe(true);
});

test('종료일이 시작일보다 빠르면 실패', () => {
  expect(paths({ ...full(), endDate: '2025-12-31' })).toEqual(['endDate']);
  expect(parse({ ...full(), endDate: '2026-01-02' }).success).toBe(true);
});

test('공개는 선택 칸이라도 형식이 틀리면 실패', () => {
  expect(paths({ ...full(), endDate: '아직' })).toEqual(['endDate']);
  expect(paths({ ...full(), order: '첫째' })).toEqual(['order']);
});

test('편집기가 남긴 null, \'\', {}는 없음으로 본다', () => {
  const d = data({
    ...full(),
    order: null,
    endDate: '',
    titleEn: '',
    headline: '   ',
    heroCaption: null,
    objectImage: '',
    cardImage: { image: null, alt: '' },
    links: [{ label: '', url: '' }],
    screens: { web1: shot, web2: {}, phone1: { image: '', alt: '' } },
    problem: { say: '한 문장', body: '본문', media: { ...shot, video: null, caption: '' } },
    goals: { body: '', media: { image: null, alt: '', video: '' } },
    choice1: {},
    choice2: null,
  });
  expect(d.order).toBeUndefined();
  expect(d.endDate).toBeUndefined();
  expect(d.titleEn).toBeUndefined();
  expect(d.headline).toBeUndefined();
  expect(d.heroCaption).toBeUndefined();
  expect(d.objectImage).toBeUndefined();
  expect(d.cardImage).toBeUndefined();
  expect(d.links).toEqual([]);
  expect(d.screens).toEqual({ web1: shot });
  expect(d.problem.media).toEqual(shot);
  expect(d.goals).toEqual({});
  expect(d.choice1).toEqual({});
  expect(d.choice2).toEqual({});
});

test('영문 이름은 선택이고 있으면 그대로 둔다', () => {
  expect(data({ ...full(), titleEn: 'Booting' }).titleEn).toBe('Booting');
  expect(data(full()).titleEn).toBeUndefined();
});

test('대표색', () => {
  for (const color of ['#22a6aa', '#22A6AA']) expect(parse({ ...full(), color }).success).toBe(true);
  for (const color of ['22a6aa', 'teal', '#fff']) expect(paths({ ...full(), color })).toEqual(['color']);
});

test('링크', () => {
  const link = (url: string) => ({ label: '링크', url });
  expect(data({ ...full(), links: [link('https://a.dev/x')] }).links).toEqual([link('https://a.dev/x')]);
  for (const url of ['javascript:alert(1)', 'react.dev']) {
    expect(paths({ ...full(), links: [link(url)] })).toEqual(['links.0.url']);
    expect(data({ title: '장부', links: [link(url)] }).links).toEqual([]);
  }
  expect(paths({ ...full(), links: [{ label: '링크' }] })).toEqual(['links.0.url']);
});

test.each([
  ['result.media.image', { result: { say: '한 문장', body: '본문', media: { alt: '화면', video: '/a.mp4' } } }],
  ['cardImage.image', { cardImage: { alt: '화면' } }],
  ['gallery.media.image', { gallery: { media: { video: '/a.mp4' } } }],
  ['choice1.diagram.image', { choice1: { body: '본문', diagram: { alt: '구조' } } }],
])('이미지가 빠진 묶음은 공개면 실패, 초안이면 버린다: %s', (path, over) => {
  const r = parse({ ...full(), ...over });
  expect(r.success).toBe(false);
  if (!r.success) {
    // 대체 글까지 빠진 묶음은 대체 글 오류도 함께 나온다.
    expect(r.error.issues.map((i) => [i.path.join('.'), i.message])).toContainEqual([path, '이미지를 넣어 주세요']);
  }
  const draft = data({ ...full(), ...over, status: 'draft' }) as Record<string, any>;
  const [head, ...rest] = path.split('.').slice(0, -1);
  expect(rest.reduce((v, k) => v?.[k], draft[head])).toBeUndefined();
});

test('모바일앱형은 화면 모음이 있으면 공개만 실패', () => {
  const input = { ...full(), kind: 'mobile', screens: { phone1: shot }, gallery: { body: '본문' } };
  expect(paths(input)).toEqual(['gallery']);
  expect(paths({ ...input, gallery: { media: shot } })).toEqual(['gallery']);
  expect(data({ ...input, status: 'draft' }).gallery).toEqual({ body: '본문' });
});

test('영상과 캡션은 결과에 남는다', () => {
  const media = { ...shot, video: '/a.mp4', caption: '목업 설명' };
  const diagram = { ...shot, caption: '구조 설명' };
  const d = data({ ...full(), approach: { say: '한 문장', body: '본문', media, diagram } });
  expect(d.approach.media).toEqual(media);
  expect(d.approach.diagram).toEqual(diagram);
});
