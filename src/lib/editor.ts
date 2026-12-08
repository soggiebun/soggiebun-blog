// 웹 글쓰기 편집기(Keystatic) 경로 판별. 검색엔진에 노출하지 않을 곳을 한 군데서 정한다.

const EDITOR_PREFIXES = ['/keystatic', '/api/keystatic'];

/** `/keystatic`, `/keystatic/...`, `/api/keystatic`, `/api/keystatic/...`이면 true. `/keystatic-tips/` 같은 주소는 false. */
export function isEditorPath(pathname: string): boolean {
  return EDITOR_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** 편집기 응답에 붙이는 헤더. */
export const EDITOR_ROBOTS_HEADER = { name: 'X-Robots-Tag', value: 'noindex, nofollow' } as const;
