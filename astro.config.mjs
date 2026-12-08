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

export default defineConfig({
  site: SITE.url,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [mdx(), sitemap()],
});
