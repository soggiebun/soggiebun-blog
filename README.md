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
8. [검색 노출](#검색-노출)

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
- 역자 주는 `<TranslatorNote>`로 씁니다. import 없이 바로 쓸 수 있어요. 편집기에서 열리려면 여는 태그, 내용, 닫는 태그를 각각 다른 줄에 쓰세요(한 줄로 쓰면 편집기가 그 글을 열지 못하고, 테스트도 실패합니다).

```mdx
<TranslatorNote>
  원문의 “escape hatch”는 ‘탈출구’로 옮겼다.
</TranslatorNote>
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

## 검색 노출

검색에 잘 잡히게 하려고 사이트가 자동으로 해 주는 것(사이트맵, RSS, `robots.txt`, 글 메타 정보, 404 페이지)은 이미 들어 있어요. 직접 챙길 것만 적습니다.

### 글 쓸 때

[글 쓰는 법](#글-쓰는-법)의 규칙이 곧 검색 규칙이에요. 특히 파일 이름(영어 소문자·하이픈, 주소가 됨), `description`(80자 안팎 권장, 160자 상한), 본문 `##`부터 시작(`#` 금지)을 지켜 주세요. 본문 이미지에는 `alt`를 꼭 쓰세요.

### 도메인을 연결하면

- `src/site.config.ts`의 `url`을 실제 주소로 고치고 다시 배포하세요. 고치기 전에는 모든 페이지가 `noindex`라 검색에 나오지 않아요.
- `*.pages.dev` 주소는 `public/_headers`의 규칙으로 `X-Robots-Tag: noindex`가 붙어서 검색에 중복으로 잡히지 않아요.
- (선택) Cloudflare Bulk Redirects로 `pages.dev` 주소를 실제 도메인으로 301 리다이렉트할 수 있어요.

### 검색엔진 등록 (배포·도메인 연결 뒤, 직접)

**1. 배포 확인**

- 실제 도메인의 페이지 소스에 `noindex`가 없고 canonical이 실제 도메인인지 확인해요.
- `https://<도메인>/robots.txt`, `/sitemap-index.xml`, `/rss.xml`이 열리는지 확인해요.
- `curl -I https://<프로젝트>.pages.dev/` 응답 헤더에 `X-Robots-Tag: noindex`가 있는지 확인해요.
- `https://<도메인>/no-such-page/`가 404로 나오는지 확인해요.

**2. Google Search Console**

1. 속성을 추가해요. DNS를 직접 관리한다면 **도메인 속성**(DNS TXT 레코드)을 권장해요. 나중에 다른 서브도메인도 같이 보입니다. 아니면 URL 접두어 속성 + HTML 태그 방식으로 받은 `content` 값을 `src/site.config.ts`의 `SITE.verification.google`에 넣고 배포하세요.
2. Sitemaps 메뉴에 `sitemap-index.xml`을 제출해요.
3. URL 검사로 홈과 글 1편에 "색인 생성 요청"을 해요.
4. [리치 결과 테스트](https://search.google.com/test/rich-results)에 글 1편을 넣어 BlogPosting·BreadcrumbList가 오류 없이 읽히는지 확인해요.

**3. 네이버 서치어드바이저** ([searchadvisor.naver.com](https://searchadvisor.naver.com))

1. 웹마스터 도구 → 사이트 등록에 `https://<서브도메인>`을 입력해요. 소유 확인은 **HTML 태그** 방식으로, 받은 `content` 값을 `SITE.verification.naver`에 넣고 배포한 뒤 확인하세요.
2. 요청 → 사이트맵 제출에 `https://<도메인>/sitemap-index.xml`을 넣어요. 오류가 나면 `sitemap-0.xml`을 직접 제출하세요.
3. 요청 → RSS 제출에 `https://<도메인>/rss.xml`을 넣어요.
4. 검증 → robots.txt에서 수집 허용을 확인하고, 웹 페이지 최적화로 글 1편을 점검해요.
5. (선택) 새 글을 올린 직후 빨리 반영하고 싶으면 요청 → 웹 페이지 수집에 글 주소를 넣어요.

**4. 2~4주 뒤 점검**

- 구글 `site:<도메인>`, 네이버 웹문서 탭 `site:<도메인>`으로 색인을 확인해요.
- Search Console 페이지 색인 보고서에 "크롤링됨 - 현재 색인이 생성되지 않음"이나 "중복" 항목이 있으면 해당 주소를 확인하세요.
- PageSpeed Insights로 글 1편의 모바일 점수를 확인해요.

**5. (선택)** Bing 웹마스터 도구(Search Console에서 가져오기), Daum 웹마스터도구에도 등록할 수 있어요.
