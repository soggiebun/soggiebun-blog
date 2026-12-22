import { getCollection } from 'astro:content';
import { isValidSlug } from './posts';
import type { Screen } from './project-schema';
import { visibleProjects, type Project } from './projects';
import { portfolioPath } from './urls';

export type ProjectCard = {
  slug: string;
  title: string;
  summary?: string;
  platform?: string;
  cardImage?: Screen;
  status: Project['status'];
  href: string | null; // 공개 예정은 상세 페이지가 없어 null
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

export async function getProjectCards(): Promise<ProjectCard[]> {
  const projects = await getProjects();
  return projects.map(({ slug, title, summary, platform, cardImage, status }) => ({
    slug,
    title,
    summary,
    platform,
    cardImage,
    status,
    href: status === 'upcoming' ? null : portfolioPath(slug),
  }));
}
