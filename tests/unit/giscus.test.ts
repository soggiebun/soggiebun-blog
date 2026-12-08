import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Giscus from '../../src/components/Giscus.astro';

const config = { repo: 'me/blog', repoId: 'R_1', category: 'Announcements', categoryId: 'DIC_1' };

describe('Giscus', () => {
  it('config가 있으면 giscus 스크립트를 렌더링한다', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(Giscus, { props: { config, siteUrl: 'https://soggiebun.dev' } });
    expect(html).toContain('src="https://giscus.app/client.js"');
    expect(html).toContain('data-mapping="pathname"');
    expect(html).toContain('data-lang="ko"');
    expect(html).toContain('data-repo="me/blog"');
    expect(html).toContain('data-repo-id="R_1"');
    expect(html).toContain('data-category="Announcements"');
    expect(html).toContain('data-category-id="DIC_1"');
    expect(html).toContain('data-reactions-enabled="1"');
    expect(html).toContain('data-input-position="top"');
    expect(html).toContain('data-theme="https://soggiebun.dev/giscus-theme.css"');
    expect(html).toContain('loading="lazy"');
  });

  it('자리표시자 도메인이면 light 테마', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(Giscus, { props: { config, siteUrl: 'https://blog.example.com' } });
    expect(html).toContain('data-theme="light"');
  });

  it('config가 null이면 빈 문자열', async () => {
    const c = await AstroContainer.create();
    const html = await c.renderToString(Giscus, { props: { config: null, siteUrl: 'https://soggiebun.dev' } });
    expect(html.trim()).toBe('');
  });
});
