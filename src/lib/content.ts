import { getCollection, getEntry } from 'astro:content';
import { isValidSlug, readingMinutes, sortByDateDesc, visiblePosts, type PostMeta, type SeriesMeta } from './posts';

export async function getPosts(): Promise<PostMeta[]> {
  const entries = await getCollection('posts');
  const metas: PostMeta[] = entries.map((e) => {
    const fileName = (e.filePath ?? e.id).split(/[\\/]/).pop()!.replace(/\.mdx$/, '');
    if (!isValidSlug(e.id) || !isValidSlug(fileName)) {
      throw new Error(`글 파일 이름은 영어 소문자·숫자·하이픈만 써 주세요: ${fileName}`);
    }
    const d = e.data;
    return {
      slug: e.id,
      title: d.title,
      description: d.description,
      topic: d.topic,
      date: d.date,
      cover: d.cover,
      thumbnail: d.thumbnail,
      series: d.series?.id,
      seriesOrder: d.seriesOrder,
      featured: d.featured,
      draft: d.draft,
      readingMinutes: readingMinutes(e.body ?? ''),
      source: d.source,
    };
  });
  return sortByDateDesc(visiblePosts(metas, import.meta.env.DEV));
}

export async function getSeries(): Promise<SeriesMeta[]> {
  const entries = await getCollection('series');
  return entries.map((e) => ({ slug: e.id, ...e.data }));
}

export async function getPostEntry(slug: string) {
  return getEntry('posts', slug);
}
