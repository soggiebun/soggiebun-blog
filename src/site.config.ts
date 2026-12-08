export const SITE = {
  title: 'soggiebun',
  tagline: 'DEV NOTES · SINCE 2026',
  description:
    'soggiebun의 개발 블로그. 공부한 내용, 만들며 겪은 일, 공식 문서 번역, 개발에 대한 생각을 기록해요.',
  // 배포 도메인. 주소를 바꾸면 Keystatic GitHub App의 callback URL도 다시 설정해야 한다(README).
  url: 'https://blog.soggiebun.com',
  threads: 'https://www.threads.com/@capt.soggiebun',
  github: null as string | null,
  // 댓글 전용 공개 저장소(블로그 저장소는 비공개). 값은 README의 "댓글 (giscus)" 절 참고.
  giscus: {
    repo: 'soggiebun/blog-comments',
    repoId: 'R_kgDOWLOfWg',
    category: 'Announcements',
    categoryId: 'DIC_kwDOWLOfWs4DM9AT',
  } as {
    repo: string;
    repoId: string;
    category: string;
    categoryId: string;
  } | null,
  verification: {
    google: null as string | null,
    naver: null as string | null,
  },
};
