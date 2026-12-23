import { afterEach, beforeEach, describe, test, expect, vi } from 'vitest';
import { getCollection } from 'astro:content';
import { getProjectCards, getProjects } from '../../src/lib/projects-content';
import { projectSchema } from '../../src/lib/project-schema';

vi.mock('astro:content', () => ({ getCollection: vi.fn() }));

const entry = (id: string, input: Record<string, unknown>, fileName = id) => ({
  id,
  filePath: `src/content/projects/${fileName}.yaml`,
  data: projectSchema.parse(input),
});
const load = (...entries: ReturnType<typeof entry>[]) => vi.mocked(getCollection).mockResolvedValue(entries as never);

beforeEach(() => vi.mocked(getCollection).mockReset());

test('getProjects는 순서대로 slug를 붙여 돌려준다', async () => {
  load(entry('b', { title: '둘', order: 2 }), entry('a', { title: '하나', order: 1 }));
  expect((await getProjects()).map((p) => [p.slug, p.title])).toEqual([
    ['a', '하나'],
    ['b', '둘'],
  ]);
});

test('파일 이름이 주소 규칙에 어긋나면 실패', async () => {
  load(entry('my-app', { title: '앱' }, 'My App'));
  await expect(getProjects()).rejects.toThrow('My App');
});

describe('getProjectCards', () => {
  const picture = (name: string) => ({ image: `/${name}.png`, alt: name });
  /** 공개 필수 칸은 여기서 볼 일이 아니라 초안으로 검사한 뒤 상태만 바꾼다. */
  const published = (id: string, input: Record<string, unknown>) => {
    const e = entry(id, input);
    return { ...e, data: { ...e.data, status: 'published' as const } };
  };
  const slugs = async () => (await getProjectCards()).map((c) => c.slug);

  afterEach(() => vi.unstubAllEnvs());

  test('배포 빌드에서는 공개한 앱만 포트폴리오 순서대로 나온다', async () => {
    vi.stubEnv('DEV', false);
    load(
      published('c', { title: '셋', order: 3 }),
      entry('draft', { title: '초안', order: 2 }),
      entry('soon', { title: '예정', order: 1, status: 'upcoming' }),
      published('a', { title: '하나', order: 1 }),
    );
    expect(await slugs()).toEqual(['a', 'c']);
    load(entry('draft', { title: '초안' }), entry('soon', { title: '예정', status: 'upcoming' }));
    expect(await slugs()).toEqual([]);
  });

  test('개발 서버에서는 초안도 나오고 공개 예정은 빠진다', async () => {
    load(entry('draft', { title: '초안' }), entry('soon', { title: '예정', status: 'upcoming' }));
    expect(await slugs()).toEqual(['draft']);
  });

  test('카드에 쓰는 칸만 돌려주고, 없는 칸은 비운다', async () => {
    load(
      entry('a', { title: '하나', titleEn: 'One', order: 1, summary: '설명', platform: '웹', color: '#22A6AA', role: '역할' }),
      entry('b', { title: '둘', order: 2 }),
    );
    expect(await getProjectCards()).toEqual([
      { slug: 'a', name: 'One', summary: '설명', platform: '웹', color: '#22A6AA', href: '/portfolio/a/' },
      { slug: 'b', name: '둘', href: '/portfolio/b/' },
    ]);
  });

  test('그림은 카드 그림이 먼저고, 없으면 목록의 대표 화면이다', async () => {
    const screens = { web1: picture('web1'), phone1: picture('phone1') };
    load(
      entry('a', { title: '카드', order: 1, screens, cardImage: picture('card') }),
      entry('b', { title: '웹', order: 2, kind: 'web', screens }),
      entry('c', { title: '모바일', order: 3, kind: 'mobile', screens }),
    );
    expect((await getProjectCards()).map(({ cardImage, shot }) => [cardImage?.alt, shot?.device, shot?.screen.alt])).toEqual([
      ['card', undefined, undefined],
      [undefined, 'web', 'web1'],
      [undefined, 'phone', 'phone1'],
    ]);
  });
});
