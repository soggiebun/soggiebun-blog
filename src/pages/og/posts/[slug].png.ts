import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts } from '../../../lib/content';
import { coverText } from '../../../lib/posts';
import { renderOg } from '../../../lib/og';

export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return posts.map((post) => ({ params: { slug: post.slug }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as Awaited<ReturnType<typeof getStaticPaths>>[number]['props'];
  const png = await renderOg({
    kind: 'post',
    topic: post.topic,
    coverText: coverText(post),
    title: post.title,
  });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
