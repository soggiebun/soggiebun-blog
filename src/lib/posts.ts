import { TOPICS, type TopicId } from './topics';
import { SLUG_RE } from './field-rules';

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  topic: TopicId;
  date: Date;
  cover?: string;
  thumbnail?: string;
  series?: string;
  seriesOrder?: number;
  featured: boolean;
  draft: boolean;
  readingMinutes: number;
  source?: { title: string; url: string; site: string; translatedAt: string };
};

export type SeriesMeta = {
  slug: string;
  title: string;
  description: string;
  status: 'ongoing' | 'complete';
};

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

export function visiblePosts(posts: PostMeta[], includeDrafts: boolean): PostMeta[] {
  return includeDrafts ? [...posts] : posts.filter((p) => !p.draft);
}

export function sortByDateDesc(posts: PostMeta[]): PostMeta[] {
  return [...posts].sort(
    (a, b) => b.date.getTime() - a.date.getTime() || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0),
  );
}

/** 홈 대표 글: featured 글을 최신순으로 최대 max편, featured가 없으면 최신 1편, 글이 없으면 빈 배열. */
export function pickLeads(posts: PostMeta[], max = 5): PostMeta[] {
  const sorted = sortByDateDesc(posts);
  const featured = sorted.filter((p) => p.featured);
  return featured.length > 0 ? featured.slice(0, max) : sorted.slice(0, 1);
}

export function latestByTopic(posts: PostMeta[], n = 3): Record<TopicId, PostMeta[]> {
  const sorted = sortByDateDesc(posts);
  const result = {} as Record<TopicId, PostMeta[]>;
  for (const t of TOPICS) result[t.id] = sorted.filter((p) => p.topic === t.id).slice(0, n);
  return result;
}

export function countByTopic(posts: PostMeta[]): Record<TopicId, number> {
  const result = {} as Record<TopicId, number>;
  for (const t of TOPICS) result[t.id] = posts.filter((p) => p.topic === t.id).length;
  return result;
}

export function numberPosts(posts: PostMeta[]): Array<PostMeta & { no: number }> {
  const sorted = sortByDateDesc(posts);
  return sorted.map((p, i) => ({ ...p, no: sorted.length - i }));
}

export function readingMinutes(text: string): number {
  const prose = text.replace(/```[\s\S]*?```/g, ' ');
  const hangul = (prose.match(/[가-힣]/g) ?? []).length;
  const words = (prose.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) ?? []).length;
  return Math.max(1, Math.ceil(hangul / 500 + words / 200));
}

export function coverText(post: Pick<PostMeta, 'title' | 'cover'>): string {
  if (post.cover) return post.cover;
  const title = post.title.trim();
  // 콜론으로 시작하는 제목처럼 앞부분이 비면 제목 전체를 쓴다.
  const head = title.split(/[:：]/)[0].trim() || title;
  return head.length > 16 ? head.slice(0, 15) + '…' : head;
}

export function seriesPosts(posts: PostMeta[], seriesSlug: string): PostMeta[] {
  return posts
    .filter((p) => p.series === seriesSlug)
    .sort((a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0));
}

/** 시리즈 목록 페이지용: 글이 1편 이상인 시리즈만, 진행 중 먼저 그다음 완결(같은 상태끼리는 원래 순서). */
export function seriesForList(
  series: SeriesMeta[],
  posts: PostMeta[],
): Array<{ series: SeriesMeta; posts: PostMeta[] }> {
  const items = series
    .map((s) => ({ series: s, posts: seriesPosts(posts, s.slug) }))
    .filter((x) => x.posts.length > 0);
  return [
    ...items.filter((x) => x.series.status === 'ongoing'),
    ...items.filter((x) => x.series.status === 'complete'),
  ];
}

export function pickActiveSeries(
  series: SeriesMeta[],
  posts: PostMeta[],
): { series: SeriesMeta; posts: PostMeta[] } | null {
  let best: { series: SeriesMeta; posts: PostMeta[]; latest: number } | null = null;
  for (const s of series) {
    if (s.status !== 'ongoing') continue;
    const list = seriesPosts(posts, s.slug);
    if (list.length === 0) continue;
    const latest = Math.max(...list.map((p) => p.date.getTime()));
    if (!best || latest > best.latest) best = { series: s, posts: list, latest };
  }
  return best ? { series: best.series, posts: best.posts } : null;
}

export function seriesNeighbors(
  posts: PostMeta[],
  slug: string,
): { index: number; total: number; prev: PostMeta | null; next: PostMeta | null } | null {
  const post = posts.find((p) => p.slug === slug);
  if (!post?.series) return null;
  const list = seriesPosts(posts, post.series);
  const i = list.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  return { index: i + 1, total: list.length, prev: list[i - 1] ?? null, next: list[i + 1] ?? null };
}
