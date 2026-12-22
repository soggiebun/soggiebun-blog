import type { APIRoute, GetStaticPaths } from 'astro';
import { getProjects } from '../../../lib/projects-content';
import { displayName, ogSubtitle } from '../../../lib/projects';
import { renderOg } from '../../../lib/og';

export const getStaticPaths = (async () => {
  const projects = await getProjects();
  return projects
    .filter((p) => p.status === 'published')
    .map((project) => ({ params: { slug: project.slug }, props: { project } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { project } = props as Awaited<ReturnType<typeof getStaticPaths>>[number]['props'];
  // 공개한 프로젝트에는 대표색과 플랫폼이 반드시 있다(project-schema).
  const png = await renderOg({
    kind: 'project',
    color: project.color!,
    name: displayName(project),
    sub: ogSubtitle(project),
    label: project.platform!,
  });
  // 복사본은 ArrayBuffer 타입이라 Response 본문으로 바로 넘길 수 있다.
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
