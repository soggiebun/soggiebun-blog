import { SITE } from '../site.config';
import { getTopic, type TopicId } from './topics';
import type { PostMeta, SeriesMeta } from './posts';
import { absoluteUrl, aboutPath, postPath, seriesPath, ogImagePath } from './urls';
import { toKstIso } from './format';

export const HOME_TITLE = 'soggiebun | 개발 공부 기록·개발기·번역';

export const TOPIC_DESCRIPTIONS: Record<TopicId, string> = {
  study: '공부한 개발 개념과 기술을 정리한 글 모음.',
  devlog: '무언가를 직접 만들며 겪은 과정과 시행착오 기록.',
  translation: '개발 공식 문서를 한국어로 옮긴 번역 글 모음.',
  essay: '개발과 일에 대한 개인적인 생각과 에세이.',
};

export function pageTitle(title?: string): string {
  return title ? `${title} | soggiebun` : HOME_TITLE;
}

export function canonicalUrl(pathname: string, siteUrl: string = SITE.url): string {
  const clean = pathname.split('#')[0].split('?')[0];
  const last = clean.split('/').pop() ?? '';
  const path = clean.endsWith('/') || last.includes('.') ? clean : `${clean}/`;
  return new URL(path, siteUrl).href;
}

export function isPlaceholderUrl(url: string): boolean {
  const host = new URL(url).hostname;
  return host === 'example.com' || host.endsWith('.example.com');
}

export function robotsContent(opts: { noindex?: boolean; siteUrl?: string }): string | null {
  const { noindex = false, siteUrl = SITE.url } = opts;
  return noindex || isPlaceholderUrl(siteUrl) ? 'noindex, follow' : null;
}

export function robotsTxt(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  return `User-agent: *\nAllow: /\nDisallow: /keystatic\nDisallow: /api/keystatic\n\nSitemap: ${base}/sitemap-index.xml\n`;
}

/** <script type="application/ld+json"> 안에 안전하게 넣을 문자열. `<`를 이스케이프한다. */
export function jsonLdString(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.title,
    url: SITE.url.endsWith('/') ? SITE.url : `${SITE.url}/`,
    description: SITE.description,
    inLanguage: 'ko-KR',
  };
}

export function authorSameAs(threads: string, github: string | null): string[] {
  return [threads, github].filter((u): u is string => Boolean(u));
}

export function blogPostingJsonLd(
  post: PostMeta,
  opts: { series?: SeriesMeta } = {},
): Record<string, unknown> {
  const url = absoluteUrl(postPath(post.slug));
  const json: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: toKstIso(post.date),
    inLanguage: 'ko-KR',
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(ogImagePath(post.slug)),
    articleSection: getTopic(post.topic).label,
    author: {
      '@type': 'Person',
      name: SITE.title,
      url: absoluteUrl(aboutPath()),
      sameAs: authorSameAs(SITE.threads, SITE.github),
    },
  };
  if (post.source) json.isBasedOn = post.source.url;
  if (opts.series) {
    json.isPartOf = {
      '@type': 'CreativeWorkSeries',
      name: opts.series.title,
      url: absoluteUrl(seriesPath(opts.series.slug)),
    };
  }
  return json;
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}
