// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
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

/**
 * Keystatic은 서버 경로(/keystatic, /api/keystatic)를 넣는데, 어댑터가 없으면 빌드가 NoAdapterInstalled로 멈춘다.
 * 어댑터(Task 6)를 붙이기 전까지는 `astro dev`에서만 켠다.
 * @param {import('astro').AstroIntegration} integration
 * @returns {import('astro').AstroIntegration}
 */
const devOnly = (integration) => ({
  name: integration.name,
  hooks: {
    'astro:config:setup': (options) => {
      if (options.command === 'dev') return integration.hooks['astro:config:setup']?.(options);
    },
  },
});

export default defineConfig({
  site: SITE.url,
  // Keystatic 경로(/keystatic, /api/keystatic/*)가 슬래시 없는 주소를 쓴다. 정적 페이지 주소는 build.format으로 계속 /로 끝난다.
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: { shikiConfig: { theme: 'github-dark', transformers: [filenameTransformer] } },
  integrations: [react(), devOnly(keystatic()), mdx(), sitemap({ filter: (page) => !/^\/404\/?$/.test(new URL(page).pathname) })],
});
