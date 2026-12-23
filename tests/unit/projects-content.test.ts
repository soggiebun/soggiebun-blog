import { beforeEach, test, expect, vi } from 'vitest';
import { getCollection } from 'astro:content';
import { getProjects } from '../../src/lib/projects-content';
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
