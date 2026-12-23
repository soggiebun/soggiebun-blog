import { beforeEach, expect, test, vi } from 'vitest';
import { getCollection } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
// @ts-ignore tsc는 .astro 파일의 타입을 모른다
import About from '../../src/pages/about.astro';
import { projectSchema } from '../../src/lib/project-schema';

vi.mock('astro:content', () => ({ getCollection: vi.fn(), getEntry: vi.fn() }));

const render = async (projects: Record<string, unknown>[]) => {
  const entries = projects.map((input, i) => ({ id: `app-${i + 1}`, data: projectSchema.parse(input) }));
  vi.mocked(getCollection).mockImplementation((async (name: string) => (name === 'projects' ? entries : [])) as never);
  const c = await AstroContainer.create();
  return c.renderToString(About, { request: new Request('https://blog.soggiebun.com/about/') });
};

beforeEach(() => vi.mocked(getCollection).mockReset());

test('보여 줄 앱이 없으면 제목까지 구역 전체가 없다', async () => {
  for (const projects of [[], [{ title: '예정', status: 'upcoming' }]]) {
    const html = await render(projects);
    expect(html).toContain('data-about="career"');
    expect(html).not.toContain('data-about="apps"');
    expect(html).not.toContain('직접 만든 앱');
  }
});

test('앱이 있으면 경력과 도구 사이에 카드가 나온다', async () => {
  const html = await render([
    { title: '앱 이름', summary: '한 줄 설명', platform: '웹', screens: { web1: { image: '/web1.webp', alt: '화면' } } },
    { title: '예정', status: 'upcoming' },
  ]);
  const at = ['career', 'apps', 'tools'].map((name) => html.indexOf(`data-about="${name}"`));
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at[0]).toBeGreaterThan(0);
  expect(html.match(/data-app="/g)).toHaveLength(1);
  for (const text of ['직접 만든 앱', '앱 이름', '한 줄 설명', 'src="/web1.webp"', 'href="/portfolio/app-1/"']) {
    expect(html).toContain(text);
  }
});

test('없는 칸은 자리도 남기지 않는다', async () => {
  const html = await render([{ title: '이름뿐인 앱' }]);
  const card = html.slice(html.indexOf('data-app="'), html.indexOf('data-about="tools"'));
  expect(card).toContain('이름뿐인 앱');
  expect(card).not.toContain('<img');
  expect(card).not.toContain('data-art');
  expect(card).not.toMatch(/<p[^>]*>\s*<\/p>/);
});
