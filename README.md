# soggiebun 블로그

Astro 정적 사이트로 만든 개발 블로그예요. 글은 MDX 파일 하나가 글 하나입니다.

## 목차

1. [시작하기](#시작하기)
2. [글 쓰는 법](#글-쓰는-법)
3. [시리즈 추가하기](#시리즈-추가하기)
4. [설정 값 채우기](#설정-값-채우기)
5. [배포 (Cloudflare Pages)](#배포-cloudflare-pages)
6. [서브도메인 연결](#서브도메인-연결)
7. [댓글 (giscus)](#댓글-giscus)

## 시작하기

```sh
npm install
npm run dev        # 개발 서버 (http://localhost:4321, draft 글도 보임)
npm run build      # dist/ 생성 + 검색 색인(Pagefind)
npm test           # 단위 테스트 (vitest)
npm run test:e2e   # 브라우저 테스트 (Playwright, 빌드 후 preview 서버를 직접 띄움)
```

4321 포트를 다른 프로세스가 쓰고 있으면 포트만 바꿔서 실행하세요: `E2E_PORT=4400 npm run test:e2e` (PowerShell: `$env:E2E_PORT=4400; npm run test:e2e`).

`public/_headers`는 Cloudflare Pages용 응답 헤더 설정이에요. giscus가 `/giscus-theme.css`를 가져갈 수 있게 CORS를 허용합니다.

## 글 쓰는 법

`src/content/posts/`에 `.mdx` 파일을 하나 만들면 글이 됩니다.

- 파일 이름은 영어 소문자·숫자·하이픈만 써요. 파일 이름이 그대로 주소가 됩니다. 예: `my-first-post.mdx` → `/posts/my-first-post/`. 날짜는 주소에 들어가지 않아요.
- 맨 위에 frontmatter를 씁니다.

```yaml
---
title: "React 공식 문서: You Might Not Need an Effect"
description: "Effect 없이 해결할 수 있는 흔한 경우들과 그 대안."
topic: translation        # study | devlog | translation | essay
date: 2026-12-05
cover: "Effect\n없이."    # 표지에 크게 들어갈 문구 (없으면 제목 앞부분). 줄바꿈은 \n
series: react-docs         # 선택. src/content/series.yaml의 id
seriesOrder: 3             # 선택. 시리즈 안의 순서
featured: true             # 선택. 첫 화면 대표 글 (여러 편이면 가장 최신 글)
source:                    # 번역 글(topic: translation)만, 필수
  title: "You Might Not Need an Effect"
  url: "https://react.dev/learn/you-might-not-need-an-effect"
  site: "react.dev"
  translatedAt: 2026-11
draft: false               # true면 개발 서버에서만 보이고 빌드에서는 빠짐
---
```

글 규칙:

- `description`은 160자 이하(검색 결과에 보이는 문장이라 80자 안팎을 권장해요). 넘으면 빌드가 실패합니다.
- 본문에 `#`(h1)을 쓰지 마세요. 제목이 이미 h1이라 본문은 `##`(h2)부터 시작합니다.
- 번역 글은 `source`가 꼭 있어야 해요.
- 읽는 시간은 본문 글자 수로 자동 계산됩니다.
- 역자 주는 `<TranslatorNote>`로 씁니다. import 없이 바로 쓸 수 있어요.

```mdx
<TranslatorNote>원문의 “escape hatch”는 ‘탈출구’로 옮겼다.</TranslatorNote>
```

- 코드 블록 오른쪽 위에 파일 이름을 보이려면 여는 줄에 `title="파일이름"`을 붙여요.

````mdx
```jsx title="Form.jsx"
export default function Form() {}
```
````

## 시리즈 추가하기

1. `src/content/series.yaml`에 항목을 추가합니다.

```yaml
- id: my-series
  title: "시리즈 제목"
  description: "한두 문장 소개."
  status: ongoing        # ongoing | complete
```

2. 이 시리즈에 넣을 글의 frontmatter에 `series: my-series`와 `seriesOrder: 1`을 씁니다.

시리즈 페이지는 `/series/my-series/`로 자동 생성돼요.

## 설정 값 채우기

아직 정해지지 않은 값은 모두 `src/site.config.ts` 한 곳에서 채웁니다.

| 값 | 설명 |
| --- | --- |
| `url` | 배포 도메인(예: `https://blog.내도메인.com`). 자리표시자인 동안은 모든 페이지가 noindex로 나가요. |
| `github` | GitHub 저장소 주소. 푸터에 링크로 나옵니다. |
| `giscus` | `repo`, `repoId`, `category`, `categoryId`. 비어 있으면 댓글 영역이 나오지 않아요. |

## 배포 (Cloudflare Pages)

GitHub 공개 저장소를 Cloudflare Pages에 연결하면 `main`에 푸시할 때마다 자동으로 빌드·배포돼요.

- 빌드 명령: `npm run build`
- 출력 디렉터리: `dist`
- 환경 변수: `NODE_VERSION=24`

## 서브도메인 연결

첫 배포 뒤에 직접 진행합니다.

1. Cloudflare Pages 프로젝트의 **Custom domains**에서 쓸 서브도메인을 추가해요.
2. 도메인을 관리하는 곳의 DNS에 `CNAME <서브도메인> → <프로젝트>.pages.dev`를 등록합니다.
3. 연결되면 `src/site.config.ts`의 `url`을 실제 주소로 바꾸고 다시 배포해요.

## 댓글 (giscus)

1. 저장소를 공개로 두고 **Discussions**를 켭니다.
2. [giscus 앱](https://github.com/apps/giscus)을 저장소에 설치해요.
3. Discussions에 `Announcements` 형식의 카테고리를 만듭니다(답글은 독자도 달 수 있고 새 글은 저장소 주인만 만들 수 있어요).
4. [giscus.app](https://giscus.app)에서 저장소와 카테고리를 고르고(매핑은 `pathname`) 나온 `repo`, `repoId`, `category`, `categoryId`를 `src/site.config.ts`의 `giscus`에 넣습니다.
