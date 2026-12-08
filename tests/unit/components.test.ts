import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import PostTable from '../../src/components/PostTable.astro';
import TopicColumns from '../../src/components/TopicColumns.astro';
import Figure from '../../src/components/Figure.astro';
import type { PostMeta } from '../../src/lib/posts';

const post: PostMeta = {
  slug: 'a-post',
  title: '공부 글',
  description: 'd',
  topic: 'study',
  date: new Date('2026-11-28T00:00:00+09:00'),
  featured: false,
  draft: false,
  readingMinutes: 5,
};

describe('TopicColumns', () => {
  it('글이 없는 주제 칸에 "아직 글이 없어요"와 0이 보인다', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(TopicColumns, {
      props: {
        byTopic: { study: [post], devlog: [], translation: [], essay: [] },
        counts: { study: 1, devlog: 0, translation: 0, essay: 0 },
      },
    });
    const essay = html.slice(html.indexOf('data-topic="essay"'));
    expect(essay).toContain('아직 글이 없어요');
    expect(essay).toMatch(/>\s*0\s*</);
    expect(html).toContain('datetime="2026-11-28T00:00:00+09:00"');
    expect(html).toContain('>11.28</time> · 5 min');
    expect(html).toContain('href="/posts/a-post/"');
    expect(html.indexOf('data-topic="study"')).toBeLessThan(html.indexOf('data-topic="essay"'));
  });
});

describe('PostTable', () => {
  it('빈 배열이면 "아직 글이 없어요"만 보이고 표는 없다', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(PostTable, { props: { rows: [] } });
    expect(html).toContain('아직 글이 없어요');
    expect(html).not.toContain('<table');
  });

  it('행에 번호·주제·제목 링크·time이 있다', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(PostTable, { props: { rows: [{ ...post, no: 3 }] } });
    expect(html).toContain('href="/posts/a-post/"');
    expect(html).toContain('datetime="2026-11-28T00:00:00+09:00"');
    expect(html).toContain('공부 기록');
    expect(html).toMatch(/class="no[^"]*"[^>]*>\s*3\s*</);
  });
});

describe('SeriesBand', () => {
  const series = { slug: 's', title: '시리즈 이름', description: '설명', status: 'complete' as const };
  it("variant 'list'는 상태 라벨을 보이고 home은 기존 문구를 유지한다", async () => {
    const { default: SeriesBand } = await import('../../src/components/SeriesBand.astro');
    const c = await AstroContainer.create();
    const list = await c.renderToString(SeriesBand, { props: { series, posts: [post], variant: 'list' } });
    expect(list).toContain('완결');
    expect(list).toContain('1편');
    expect(list).toContain('href="/series/s/"');
    const home = await c.renderToString(SeriesBand, { props: { series, posts: [post] } });
    expect(home).toContain('Series · 1편');
    expect(home).not.toContain('완결');
  });
});

async function render(component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>) {
  const c = await AstroContainer.create();
  return c.renderToString(component, { props });
}

describe('Figure', () => {
  it('폭·정렬을 data 속성으로, alt를 img에 넣는다', async () => {
    const html = await render(Figure, { src: '/images/posts/a/x.png', alt: '설명', width: '50', align: 'right' });
    expect(html).toContain('data-width="50"');
    expect(html).toContain('data-align="right"');
    expect(html).toMatch(/<img[^>]+alt="설명"/);
    expect(html).not.toContain('<figcaption');
  });
  it('기본값은 full·center, 캡션이 있으면 figcaption', async () => {
    const html = await render(Figure, { src: '/x.png', alt: 'a', caption: '캡션' });
    expect(html).toContain('data-width="full"');
    expect(html).toContain('data-align="center"');
    expect(html).toMatch(/<figcaption[^>]*>캡션<\/figcaption>/);
  });
});
