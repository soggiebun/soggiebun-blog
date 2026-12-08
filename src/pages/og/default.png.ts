import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';

export const GET: APIRoute = async () => {
  const png = await renderOg({ kind: 'default' });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
