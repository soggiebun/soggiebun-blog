import { SITE } from '../site.config';
import type { TopicId } from './topics';

export const postPath = (slug: string): string => `/posts/${slug}/`;
export const topicPath = (id: TopicId): string => `/topics/${id}/`;
export const seriesPath = (slug?: string): string => (slug ? `/series/${slug}/` : '/series/');
export const postsPath = (): string => '/posts/';
export const portfolioPath = (slug?: string): string => (slug ? `/portfolio/${slug}/` : '/portfolio/');
export const aboutPath = (): string => '/about/';
export const seriesIndexPath = (): string => '/series/';
export const ogImagePath = (slug?: string): string =>
  slug ? `/og/posts/${slug}.png` : '/og/default.png';

export const projectOgPath = (slug: string): string => `/og/portfolio/${slug}.png`;

export function absoluteUrl(path: string, siteUrl: string = SITE.url): string {
  return new URL(path, siteUrl).href;
}
