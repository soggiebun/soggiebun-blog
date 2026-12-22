import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { postSchemaFor } from './lib/schema';
import { projectSchema } from './lib/project-schema';

export { postSchemaFor };

const posts = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/posts' }),
  schema: postSchemaFor(reference('series')),
});

const series = defineCollection({
  loader: file('src/content/series.yaml'),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    status: z.enum(['ongoing', 'complete']),
  }),
});

// 화면 확인·E2E용: PORTFOLIO_FIXTURES=1이면 예시 프로젝트를 읽는다. 배포 빌드에서는 켤 수 없다.
const useFixtures = process.env.PORTFOLIO_FIXTURES === '1';
if (useFixtures && process.env.WORKERS_CI) {
  throw new Error('PORTFOLIO_FIXTURES=1은 배포 빌드(WORKERS_CI)에서 쓸 수 없어요');
}

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: useFixtures ? './tests/fixtures/projects' : './src/content/projects' }),
  schema: projectSchema,
});

export const collections = { posts, series, projects };
