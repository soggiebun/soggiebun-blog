import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { postSchemaFor } from './lib/schema';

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

export const collections = { posts, series };
