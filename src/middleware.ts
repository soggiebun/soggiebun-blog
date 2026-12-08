import { defineMiddleware } from 'astro:middleware';
import { isEditorPath, EDITOR_ROBOTS_HEADER } from './lib/editor';

// 편집기(/keystatic, /api/keystatic) 응답은 검색엔진이 색인하지 않게 한다.
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (isEditorPath(context.url.pathname)) {
    response.headers.set(EDITOR_ROBOTS_HEADER.name, EDITOR_ROBOTS_HEADER.value);
  }
  return response;
});
