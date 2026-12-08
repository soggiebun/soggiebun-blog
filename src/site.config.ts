export const SITE = {
  title: 'soggiebun',
  tagline: 'DEV NOTES · SINCE 2026',
  description:
    'soggiebun의 개발 블로그. 공부한 내용, 만들며 겪은 일, 공식 문서 번역, 개발에 대한 생각을 기록해요.',
  // 자리표시자: 배포 도메인이 정해지면 여기서만 바꾼다.
  url: 'https://blog.example.com',
  threads: 'https://www.threads.com/@capt.soggiebun',
  github: null as string | null,
  giscus: null as {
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
