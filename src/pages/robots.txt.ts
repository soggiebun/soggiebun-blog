import type { APIContext } from 'astro';
import { robotsTxt } from '../lib/seo';
import { SITE } from '../site.config';

export function GET(context: APIContext) {
  return new Response(robotsTxt(context.site?.origin ?? SITE.url), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
