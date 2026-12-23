import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// 빌드 산출물(dist/client: 어댑터가 만든 정적 파일)에서 센 값. 글을 더하거나 지워도 e2e 숫자를 손으로 고치지 않게 한다.
// (draft 글은 getStaticPaths에서 빠지므로 dist에 없다.)
const DIST = join(process.cwd(), 'dist', 'client');
const SKIP = new Set(['_astro', 'pagefind']);

function indexPages(dir: string, prefix = '/'): string[] {
  const out: string[] = [];
  if (existsSync(join(dir, 'index.html'))) out.push(prefix);
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || SKIP.has(e.name)) continue;
    out.push(...indexPages(join(dir, e.name), `${prefix}${e.name}/`));
  }
  return out;
}

/** dist에 있는 모든 HTML 페이지 주소(404 제외). */
export function distPagePaths(): string[] {
  return indexPages(DIST);
}

/** 공개된 글 수 = dist/posts/<slug>/index.html 개수. */
export function distPostCount(): number {
  return distPagePaths().filter((p) => /^\/posts\/[^/]+\/$/.test(p)).length;
}

/** 공개된 앱 수 = dist/portfolio/<slug>/index.html 개수. */
export function distProjectCount(): number {
  return distPagePaths().filter((p) => /^\/portfolio\/[^/]+\/$/.test(p)).length;
}
