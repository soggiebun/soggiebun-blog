import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import PostTable from '../../src/components/PostTable.astro';
import TopicColumns from '../../src/components/TopicColumns.astro';
import Figure from '../../src/components/Figure.astro';
import NextProjects from '../../src/components/portfolio/NextProjects.astro';
import type { PostMeta } from '../../src/lib/posts';
import { projectSchema, type ProjectData } from '../../src/lib/project-schema';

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
    expect(essay).toMatch(/>\s*전체 0 →\s*</);
    expect(html).toMatch(/href="\/topics\/study\/"[^>]*>\s*전체 1 →\s*</);
    expect(html).not.toContain('공부 기록 전체 →');
    expect(html).toContain('datetime="2026-11-28T00:00:00+09:00"');
    expect(html).toContain('>2026.11.28</time> · 5 min');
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

describe('LeadPost', () => {
  it('썸네일이 있으면 그 이미지를 보이고 글자 표지는 쓰지 않는다', async () => {
    const { default: LeadPost } = await import('../../src/components/LeadPost.astro');
    const c = await AstroContainer.create();
    const html = await c.renderToString(LeadPost, {
      props: { post: { ...post, cover: '표지', thumbnail: '/images/posts/a-post/thumbnail.png' } },
    });
    expect(html).toContain('src="/images/posts/a-post/thumbnail.png"');
    expect(html).toContain('lead--thumb');
    expect(html).not.toContain('class="cover');
  });

  it('썸네일이 없으면 이미지 칸 없이 글 박스만 남는다', async () => {
    const { default: LeadPost } = await import('../../src/components/LeadPost.astro');
    const c = await AstroContainer.create();
    const html = await c.renderToString(LeadPost, { props: { post: { ...post, cover: '표지' } } });
    expect(html).not.toContain('<img');
    expect(html).not.toContain('class="cover');
    expect(html).not.toContain('lead--thumb');
    expect(html).toContain('대표 글');
  });
});

describe('LeadCarousel', () => {
  it('1편이면 캐러셀 없이 대표 글 칸만 그린다', async () => {
    const { default: LeadCarousel } = await import('../../src/components/LeadCarousel.astro');
    const html = await (await AstroContainer.create()).renderToString(LeadCarousel, { props: { posts: [post] } });
    expect(html).toContain('data-section="lead"');
    expect(html).not.toContain('data-lead-carousel');
    expect(html).not.toContain('lead-carousel__dot');
  });
  it('3편이면 슬라이드 3개, 점 3개, 01 / 03, 첫 슬라이드 외에는 inert', async () => {
    const { default: LeadCarousel } = await import('../../src/components/LeadCarousel.astro');
    const posts = ['a', 'b', 'c'].map((s) => ({ ...post, slug: s }));
    const html = await (await AstroContainer.create()).renderToString(LeadCarousel, { props: { posts } });
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html.match(/aria-roledescription="slide"/g)).toHaveLength(3);
    expect(html.match(/class="lead-carousel__dot/g)).toHaveLength(3);
    expect(html).toContain('01 / 03');
    expect(html).toContain('aria-label="1 / 3"');
    expect(html.match(/\sinert(\s|=|>)/g)).toHaveLength(2);
    expect(html.match(/data-section="lead"/g)).toHaveLength(1);
  });
});

describe('NextProjects', () => {
  const render = async (status: 'draft' | 'upcoming') => {
    const data = projectSchema.parse({ title: '장부', status, platform: '웹', color: '#22a6aa', objectImage: '/object.webp' }) as ProjectData;
    const c = await AstroContainer.create();
    return c.renderToString(NextProjects, { props: { projects: [{ ...data, slug: 'jangboo' }] } });
  };

  it('공개 예정은 물체 이미지와 대표색, 링크 없이 이름과 "공개 예정"만 보인다', async () => {
    const html = await render('upcoming');
    expect(html).toContain('장부');
    expect(html).toContain('공개 예정');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('#22a6aa');
    expect(html).not.toContain('/portfolio/jangboo/');
  });

  it('상세가 있는 프로젝트는 물체 이미지와 링크가 보인다', async () => {
    const html = await render('draft');
    expect(html).toContain('src="/object.webp"');
    expect(html).toContain('href="/portfolio/jangboo/"');
  });
});
