import { beforeEach, test, expect, vi } from 'vitest';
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

test('getProjectCards는 카드 칸만 돌려주고 공개 예정은 주소가 없다', async () => {
  const cardImage = { image: '/a.png', alt: '그림' };
  load(
    entry('a', { title: '하나', order: 1, summary: '설명', platform: '웹', cardImage }),
    entry('b', { title: '둘', order: 2, status: 'upcoming' }),
  );
  expect(await getProjectCards()).toEqual([
    { slug: 'a', title: '하나', summary: '설명', platform: '웹', cardImage, status: 'draft', href: '/portfolio/a/' },
    { slug: 'b', title: '둘', status: 'upcoming', href: null },
  ]);
});
