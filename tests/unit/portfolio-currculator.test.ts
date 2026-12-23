import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { projectSchema } from '../../src/lib/project-schema';

const raw = () => parse(readFileSync('src/content/projects/currculator.yaml', 'utf8'));

describe('Currculator 포트폴리오 글', () => {
  it('맨 위는 앱 이름과 소개 문장뿐이고 요약문은 없다', () => {
    const data = projectSchema.parse(raw());
    expect(data.titleEn).toBe('Currculator');
    expect(data.headline?.split('\n').join(' ')).toBe('책/강의 목차를 보고, 공부 계획을 짜주는 어플리케이션');
    expect(data).not.toHaveProperty('deck');
  });

  it('공개 상태이고 필수 칸이 모두 차 있다', () => {
    expect(raw().status).toBe('published');
    expect(projectSchema.safeParse(raw()).success).toBe(true);
  });

  it('책 이야기가 과제부터 결과까지 있다', () => {
    const data = projectSchema.parse(raw());
    for (const body of [data.problem.body, data.goals.body, data.approach.body, data.choice1.body, data.choice2.body, data.gallery.body, data.result.body]) {
      expect(body).toContain('책');
    }
  });

  it('책의 새 기능은 배포 전이라고 밝힌다', () => {
    const data = projectSchema.parse(raw());
    expect(data.choice2.body).toContain('아직 배포 전');
    expect(data.gallery.body).toContain('아직 배포 전');
  });

  it('32%의 비교 대상과 한계를 함께 적는다', () => {
    const data = projectSchema.parse(raw());
    expect(data.outcome).not.toContain('32%');
    expect(data.result.body).toContain('단순한 규칙도 만들어');
    expect(data.result.body).toContain('5개 중 수업 수가 적은 2개');
  });

  it('코드 이름과 설명 없는 기술 용어를 쓰지 않는다', () => {
    const text = JSON.stringify(projectSchema.parse(raw()));
    for (const word of ['buildPlan', 'distributeByTarget', 'robots.txt', 'fixture', 'ADR-', '리다이렉트']) {
      expect(text).not.toContain(word);
    }
  });

  it('목업은 선택 2와 결과를 뺀 여섯 장이고 영상은 없다', () => {
    const data = projectSchema.parse(raw());
    for (const key of ['problem', 'goals', 'approach', 'choice1', 'gallery'] as const) {
      expect(data[key].media?.image).toBe(`/images/portfolio/currculator/${key}/media/image.webp`);
      expect(data[key].media?.alt).toBeTruthy();
      expect(data[key].media).not.toHaveProperty('video');
    }
    expect(data.choice2).not.toHaveProperty('media');
    expect(data.result).not.toHaveProperty('media');
    expect(data.objectImage).toBe('/images/portfolio/currculator/objectImage.webp');
    expect(data.gallery.media?.caption).toContain('배포 전');
  });

  it('대표색과 틀', () => {
    const data = projectSchema.parse(raw());
    expect(data.color).toBe('#1D1D1F');
    expect(data.kind).toBe('web');
  });
});
