// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { SITE } from './src/site.config.ts';
import { isPlaceholderUrl } from './src/lib/seo.ts';

if (isPlaceholderUrl(SITE.url)) {
  console.warn(
    '[seo] SITE.url이 자리표시자예요. 모든 페이지가 noindex로 나갑니다. 도메인을 연결하면 src/site.config.ts를 고쳐 주세요.',
  );
}

/** ```jsx title="Form.jsx" 의 title을 코드 블록 오른쪽 위 파일 이름으로 붙인다. */
const filenameTransformer = {
  name: 'code-filename',
  pre(node) {
    const raw = this.options.meta?.__raw ?? '';
    const m = raw.match(/title=(?:"([^"]+)"|'([^']+)')/);
    const title = m?.[1] ?? m?.[2];
    if (!title) return;
    node.children.unshift({
      type: 'element',
      tagName: 'span',
      properties: { 'data-filename': '' },
      children: [{ type: 'text', value: title }],
    });
  },
};

export default defineConfig({
  site: SITE.url,
  trailingSlash: 'always',
  build: { format: 'directory' },
  markdown: { shikiConfig: { theme: 'github-dark', transformers: [filenameTransformer] } },
  integrations: [mdx(), sitemap({ filter: (page) => !/^\/404\/?$/.test(new URL(page).pathname) })],
});
