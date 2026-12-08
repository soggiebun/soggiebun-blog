import type { PostMeta } from '../../src/lib/posts';

let seq = 0;
export function make(overrides: Partial<PostMeta> = {}): PostMeta {
  seq += 1;
  return {
    slug: `post-${seq}`,
    title: `글 ${seq}`,
    description: '설명',
    topic: 'study',
    date: new Date('2026-12-01T00:00:00+09:00'),
    featured: false,
    draft: false,
    readingMinutes: 1,
    ...overrides,
  };
}
