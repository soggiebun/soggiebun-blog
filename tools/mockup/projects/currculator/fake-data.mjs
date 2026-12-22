// 캡처용 가짜 강의와 책. 실제 강의명, 강사명, 책 제목을 쓰지 않는다.
const SECTIONS = {
  'HTTP와 API': [
    '요청 한 번에 일어나는 일', '주소와 메서드', '상태 코드 고르기', '헤더와 본문', 'JSON 주고받기', '첫 API 만들기',
    '입력값 검사하기', '오류 응답 정하기', '목록 나눠 보내기', '검색 조건 받기', 'API 문서 쓰기', 'API 테스트하기',
  ],
  데이터베이스: [
    '표로 생각하기', '테이블 만들기', '조회의 기본', '두 테이블 잇기', '인덱스가 하는 일', '느린 조회 찾기',
    '트랜잭션', '동시에 고칠 때', '모델 나누기', '변경 이력 관리', '백업과 복구', '조회 실습',
  ],
  '인증과 보안': [
    '로그인의 흐름', '비밀번호 저장', '세션과 쿠키', '실습: 로그인 서버 만들기', '토큰 다루기', '권한 나누기',
    '안전한 입력 처리', '요청 횟수 제한', '비밀값 관리', '접속 기록', '취약점 점검', '보안 정리',
  ],
  '배포와 운영': [
    '환경 나누기', '서버에 올리기', '자동 배포', '로그 읽기', '상태 확인', '알림 받기',
    '캐시 쓰기', '작업 미루기', '늘어나는 요청', '장애 대응', '운영 점검표', '마무리',
  ],
};
// 수업 길이(분). 평일 60분, ±10분, ×1.5면 학습일 17일, 범위 밖 1일이 된다.
const MINUTES = [
  10, 12, 18, 15, 11, 18, 17, 11, 14, 13, 11, 15, 9, 18, 15, 11, 9, 16, 15, 14, 16, 18, 12, 11,
  14, 11, 15, 52, 14, 12, 15, 17, 16, 11, 14, 10, 15, 9, 11, 14, 16, 14, 14, 18, 18, 9, 17, 11,
];

export const COURSE_URL = 'https://www.inflearn.com/course/backend-basics';

const items = [];
let n = 0;
Object.entries(SECTIONS).forEach(([section, lessons], s) => {
  const base = { source: 'origin', excluded: false };
  items.push({ ...base, id: `s${s}`, title: section, level: 0, order: items.length, sectionId: null, durationSec: null });
  for (const title of lessons) {
    items.push({ ...base, id: `l${n}`, title, level: 1, order: items.length, sectionId: `s${s}`, durationSec: MINUTES[n++] * 60 });
  }
});

export const extractResponse = {
  ok: true,
  curriculum: {
    title: '백엔드 기초: 요청부터 저장까지', sourceUrl: COURSE_URL, platform: 'inflearn', courseId: '1',
    instructor: null, droppedCount: 0, items,
  },
};

const book = { isbn: '9790000000001', title: '백엔드 교과서 (예시)' };
export const tocResponse = {
  toc: {
    ...book, source: 'nl', pageCountYes24: 320, pageCountNl: 320,
    entries: Array.from({ length: 6 }, (_, c) => [
      { id: `c${c}`, title: `${c + 1}장`, depth: 0, pageStart: 7 + c * 52, excluded: false },
      ...[1, 2, 3].map((k) => ({ id: `c${c}-${k}`, title: `${c + 1}.${k}절`, depth: 1, pageStart: 7 + c * 52 + (k - 1) * 17, excluded: false })),
    ]).flat(),
  },
  notice: null,
};
