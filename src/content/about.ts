/** 소개 페이지(/about/)의 구조가 있는 내용. 소개 글은 about.md에 있다. */
export interface Strength {
  title: string;
  body: string;
}
export interface Work {
  title: string;
  period: string;
  body: string;
}
export interface Duty {
  title: string;
  items: string[];
}
export interface Career {
  company: string;
  role: string;
  period: string;
  skills: string[];
  duties: Duty[];
  projects: Work[];
}
export interface ToolGroup {
  label: string;
  items: string[];
}

export const PROFILE = {
  name: '이하정',
  job: '백엔드 개발자',
  tagline: '필요한 서비스를 먼저 찾아내고, 기획부터 개발까지 완성하는 백엔드 개발자',
};

export const STRENGTHS: Strength[] = [
  {
    title: '주체적인 문제 해결',
    body: '비효율을 그냥 넘기지 않고, 원인을 찾아 더 나은 방식으로 바꿉니다.',
  },
  {
    title: '아이디어 기획과 구현',
    body: '실제 쓰이는 상황을 살펴 꼭 필요한 기능을 가려내고, 문제는 원인부터 찾아 해결합니다.',
  },
  {
    title: '개발부터 배포까지',
    body: '아이디어에서 멈추지 않고, 사용자가 쓸 수 있는 서비스로 완성합니다.',
  },
];

// 이력서에 날짜가 없어 기간은 yyyy.mm까지만 쓴다.
export const CAREER: Career = {
  company: '현대오토에버',
  role: '검색플랫폼개발팀 백엔드 개발',
  period: '2022.10 ~ 2025.08',
  skills: ['Java', 'Spring Boot', 'Elasticsearch', 'Logstash', 'Kibana', 'Cerebro'],
  duties: [
    {
      title: '주요 운영 서비스',
      items: [
        'Elasticsearch 검색엔진 (ELK 스택)',
        'Spring Boot 기반 검색 API 서버 (내비게이션 단말, 루토맵, 현대차 모바일앱)',
        '지도 데이터 → 검색 데이터 변환 ETL 자동화 파이프라인 (Logstash, Zeppelin, MySQL procedure)',
      ],
    },
    {
      title: '현대차 검색 서비스 백엔드 API 개발·운영',
      items: [
        '맛집 추천 서비스, 온라인 전기차 신규 API 개발과 운영 이슈 분석 및 해결',
        '2주 단위 검색 서비스 정기 업데이트 담당',
        '검색엔진(Elasticsearch) 데이터 파이프라인 개발 및 색인 데이터 업데이트',
        '서비스 모니터링 및 장애 대응',
        '기존 데이터 중심 테스트 코드를 단위 테스트와 통합 테스트로 수정하고 추가 작성해 보완',
      ],
    },
  ],
  projects: [
    {
      title: '자사 어플리케이션 Modernization',
      period: '2024.11 ~ 2025.08',
      // \u2060: "구·신"이 줄 끝에서 갈라지지 않게 붙인다.
      body: '클라우드로 이관하면서 Spring Boot 2.7 → 3.4, JDK 8 → 21, Elasticsearch 6.8 → 8.17로 올렸습니다. 3개월치 운영 로그로 구\u2060·\u2060신 서버의 검색 응답을 비교하는 검증 앱을 만들어 98.6% 일치를 확인했고, 전환 후 2개월간 검색 관련 장애와 롤백이 없었습니다.',
    },
    {
      title: 'Kafka connector를 이용한 CDC 데이터 파이프라인 구현',
      period: '2023.09 ~ 2024.01',
      body: '여러 도구에 흩어진 색인 과정을 대체하려고, DB 변경분을 검색 색인에 반영하는 CDC 파이프라인을 구현했습니다. 필요한 커넥터와 변환 모듈을 직접 개발했고, 테스트에서 약 1,000만 건의 색인 생성 시간을 3시간 20분에서 32분으로 줄였습니다.',
    },
    {
      title: '맛집 추천 서비스 개발',
      period: '2023.05 ~ 2024.03',
      body: '자동차 사용자 로그로 고른 맛집을 내비게이션과 모바일앱에 제공하는 API를 개발하고 운영했습니다. 지역별 맛집 검색과, 추천 점수와 거리를 함께 반영하는 정렬을 구현했습니다.',
    },
  ],
};

export const TOOLS: ToolGroup[] = [
  { label: '백엔드', items: ['Java', 'Spring Boot', 'JPA'] },
  { label: '검색·데이터', items: ['Elasticsearch', 'Logstash', 'Kibana', 'Kafka', 'MySQL'] },
  { label: '운영', items: ['Jenkins', 'Ansible', 'Linux'] },
];

export const AI_USAGE =
  '무엇을 만들지와 보안 기준은 직접 정하고, 구현과 검증은 서로 다른 AI 에이전트에 나눠 맡기는 워크플로를 설계해 사용합니다.';

export const CONTACT = {
  email: '961210eee@gmail.com',
  github: 'https://github.com/healtheefart',
};
