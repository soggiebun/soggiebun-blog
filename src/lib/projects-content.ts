import { getCollection } from 'astro:content';
import { isValidSlug } from './posts';
import { coverShot, type CoverShot } from './project-layout';
import type { Screen } from './project-schema';
import { displayName, visibleProjects, type Project } from './projects';
import { portfolioPath } from './urls';

/** 소개 페이지의 앱 카드 */
export type ProjectCard = {
  slug: string;
  /** 목록과 상세 맨 위에 쓰는 이름 */
  name: string;
  summary?: string;
  platform?: string;
  color?: string;
  cardImage?: Screen;
  /** 카드 그림이 없을 때 대신 쓰는, 목록과 같은 대표 화면 */
  shot?: CoverShot;
  href: string;
};

/** 보이는 프로젝트를 화면 순서대로. 개발 서버에서는 초안도 나온다. */
export async function getProjects(): Promise<Project[]> {
  const entries = await getCollection('projects');
  const projects = entries.map((e): Project => {
    const fileName = (e.filePath ?? e.id).split(/[\\/]/).pop()!.replace(/\.yaml$/, '');
    if (!isValidSlug(e.id) || !isValidSlug(fileName)) {
      throw new Error(`프로젝트 파일 이름은 영어 소문자·숫자·하이픈만 써 주세요: ${fileName}`);
    }
    return { ...e.data, slug: e.id };
  });
  return visibleProjects(projects, import.meta.env.DEV);
}

/** 상세가 있는 앱만 화면 순서대로. 공개 예정은 뺀다. */
export async function getProjectCards(): Promise<ProjectCard[]> {
  const projects = await getProjects();
  return projects
    .filter((p) => p.status !== 'upcoming')
    .map(({ slug, title, titleEn, summary, platform, color, cardImage, kind, screens }) => ({
      slug,
      name: displayName({ title, titleEn }),
      summary,
      platform,
      color,
      cardImage,
      shot: cardImage ? undefined : coverShot(kind, screens),
      href: portfolioPath(slug),
    }));
}
