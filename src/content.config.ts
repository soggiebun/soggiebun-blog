import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { postSchemaFor } from './lib/schema';
import { projectSchema } from './lib/project-schema';
import { projectsDir } from './lib/project-source';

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

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: projectsDir(process.env, process.argv) }),
  schema: projectSchema,
});

export const collections = { posts, series, projects };
