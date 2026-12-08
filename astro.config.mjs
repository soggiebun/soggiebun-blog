// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import { SITE } from './src/site.config.ts';
import { isPlaceholderUrl } from './src/lib/seo.ts';
import { isEditorPath } from './src/lib/editor.ts';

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
 * Cloudflare 어댑터는 `astro build`·`astro preview`에서만 켠다.
 * 어댑터를 켠 개발 서버는 서버 경로를 workerd에서 돌리는데, 그러면 OG 이미지의 @resvg 네이티브 모듈이
 * 사전 번들에서 멈추고, 그걸 제외해도 Keystatic local 저장 API(/api/keystatic/*)가 workerd에서 500이라 로컬 편집기를 못 쓴다.
 * 그래서 `astro dev`(와 설정을 읽는 vitest 등)는 어댑터 없이 Node로 돌고, 배포 경로는 빌드와 E2E가 검증한다.
 */
const useAdapter = process.argv.some((a) => a === 'build' || a === 'preview');

/**
 * 편집기 GitHub App의 공개 이름(github.com/apps/<slug>). 비밀값이 아니라 코드에 둔다.
 * Keystatic 화면이 빌드 때 import.meta.env로 읽으므로, Cloudflare 빌드 변수 없이도 들어가게 define으로 넣는다.
 * 빌드 변수 PUBLIC_KEYSTATIC_GITHUB_APP_SLUG가 있으면 그 값이 우선한다.
 */
const githubAppSlug = process.env.PUBLIC_KEYSTATIC_GITHUB_APP_SLUG || 'soggiebun-keystatic';

export default defineConfig({
  site: SITE.url,
  // prerender는 Node에서: OG 이미지가 빌드 때 @resvg/resvg-js와 node:fs를 쓴다.
  // imageService 'passthrough': astro:assets 변환을 쓰지 않으므로 Cloudflare Images(IMAGES) 바인딩이 필요 없다.
  adapter: useAdapter ? cloudflare({ prerenderEnvironment: 'node', imageService: 'passthrough' }) : undefined,
  // Astro 세션을 쓰지 않는다(Keystatic 로그인은 자체 쿠키). 끄면 어댑터가 SESSION KV 바인딩을 요구하지 않는다.
  session: false,
  // Keystatic 경로(/keystatic, /api/keystatic/*)가 슬래시 없는 주소를 쓴다. 정적 페이지 주소는 build.format으로 계속 /로 끝난다.
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  vite: {
    define: { 'import.meta.env.PUBLIC_KEYSTATIC_GITHUB_APP_SLUG': JSON.stringify(githubAppSlug) },
  },
  markdown: { shikiConfig: { theme: 'github-dark', transformers: [filenameTransformer] } },
  integrations: [
    react(),
    keystatic(),
    mdx(),
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        return !/^\/404\/?$/.test(pathname) && !isEditorPath(pathname);
      },
    }),
  ],
});
