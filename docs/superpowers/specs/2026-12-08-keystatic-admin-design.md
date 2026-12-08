# 웹 글쓰기 편집기(Keystatic) 설계

- 작성일: 2026-12-08
- 상태: 승인됨 (2026-12-08)
- 관련: 기존 사이트 설계 `docs/superpowers/specs/2026-12-07-soggiebun-blog-design.md`
- 시험판: 브랜치 `spike/keystatic` (워크트리 `../soggiebun-blog-spike`). **버리는 코드**다. 참고만 하고 그대로 가져오지 않는다.

---

## 1. 의도와 이유

지금은 글을 쓰려면 `src/content/posts/`에 MDX 파일을 직접 만들고 frontmatter와 마크다운 문법을 손으로 써야 한다. 사용자는 이게 불편하다.

원하는 것:
- **웹 화면에서 서식을 보면서** 글을 쓴다 (마크다운 문법을 직접 치지 않는다).
- **이미지를 쉽게 넣고 크기·위치를 정한다.**
- **다른 기기나 바깥에서도** 쓴다. 이 컴퓨터에서 `npm run dev`를 켜 둘 때만 되는 것으로는 부족하다.

글은 계속 **저장소의 MDX 파일**로 남는다. 편집기는 그 파일을 대신 만들고 고쳐서 GitHub에 커밋해 주는 도구다. 커밋되면 지금처럼 자동 배포된다.

## 2. 목표 / 비목표 / 반목표

**목표**
- 배포된 사이트의 `/keystatic`에서 GitHub로 로그인해 글을 만들고, 고치고, 저장(=`main`에 커밋)할 수 있다.
- frontmatter 항목은 한국어 라벨이 붙은 입력칸으로 채운다.
- 본문에 **이미지 블록**을 넣고 폭(본문 폭 / 75% / 50%)·정렬(가운데 / 왼쪽 / 오른쪽)·캡션·alt를 고른다.
- 본문에 **역자 주 블록**(`TranslatorNote`)을 넣는다.
- 기존 글 일곱 편을 편집기로 열고 저장해도 화면 결과가 달라지지 않는다.
- 로컬 `npm run dev`에서도 편집기를 쓸 수 있다 (파일에 바로 저장).

**비목표 (이번에 만들지 않는 것)**
- 이미지 모서리를 마우스로 끌어서 크기 조절 (사용자가 꼭 필요하지 않다고 함)
- Keystatic 코드 수정·포크 (설정과 콘텐츠 컴포넌트로만 커스터마이즈)
- 편집기 화면(버튼·안내 문구)의 한국어화. Keystatic 기본 영어 UI를 그대로 쓴다.
- 이미지 자동 최적화(`astro:assets` 변환, 반응형 srcset)
- 여러 사람이 쓰는 권한 관리. 글쓴이는 저장소 주인 한 명이다.
- 시리즈 추가·편집을 편집기에서 하기 (`series.yaml`은 지금처럼 손으로 고친다)

**반목표 (기술적으로 돌아가도 이러면 실패)**
- 편집기 때문에 블로그 글 페이지가 정적 HTML이 아니게 되는 것 (글·목록·피드·OG 이미지는 지금처럼 빌드 때 만들어진다)
- 편집기로 저장한 글이 빌드를 깨뜨리는 것 (스키마 검사 실패 등)
- `/keystatic`이 검색엔진에 색인되거나 사이트맵에 들어가는 것
- 지금 동작하는 기능(검색, OG 이미지, SEO 헤드, 댓글 등)이 깨지는 것. 기존 단위·E2E 테스트는 모두 통과해야 한다.

## 3. 접근 방법 (검토한 것과 고른 것)

| 후보 | 장점 | 단점 |
|---|---|---|
| **Keystatic** (선택) | MDX 컴포넌트를 블록으로 등록할 수 있다. 콘텐츠 컴포넌트와 `ContentView`로 편집기 안 미리보기를 직접 그린다. 오픈소스(MIT) | 로그인 처리에 서버 경로가 필요하다. 이미지 크기는 입력칸으로 고른다 |
| TinaCMS | 실제 화면 위에서 고치는 비주얼 편집 | Tina Cloud 또는 백엔드 운영 필요, 유료 구간 |
| Sveltia CMS | 사이트를 정적으로 둔 채 작은 로그인 Worker만 추가 | MDX 컴포넌트 보존이 불확실 |
| 직접 만든 편집기 (Tiptap 등) | 드래그 크기 조절까지 원하는 대로 | 작업량이 가장 크다 |

사용자가 Keystatic을 골랐다. 드래그 크기 조절이 필수가 아니어서 직접 만들 이유가 없고, MDX 컴포넌트(`TranslatorNote`, 이미지 블록)를 가장 자연스럽게 다룬다.

## 4. 사용자가 정한 것

- 편집기: **Keystatic**, 설정과 콘텐츠 컴포넌트로만 커스터마이즈한다.
- 이미지 크기·위치: 블록의 입력칸에서 **선택지로 고른다** (드래그 아님).
- 쓰는 곳: **배포된 사이트**(다른 기기·바깥 포함). GitHub 로그인.
- 배포: **Cloudflare Pages → Cloudflare Workers로 옮긴다** (2026-12-08 승인). 로그인 처리에 작은 서버가 필요하고, 현재 `@astrojs/cloudflare`는 Workers용 결과물(정적 파일 + Worker)만 만든다.
- 시험판에서 발견된 문제는 **모두 해결하고** 간다 (6절).
- 블로그 저장소는 **비공개(private)** 로 둔다 (2026-12-08). 편집기가 초안(`draft: true`)도 `main`에 커밋하므로, 쓰다 만 글이 공개되지 않게 하려는 것.
- 편집기가 frontmatter 모양을 바꾸는 것(6.6)은 받아들인다 (2026-12-08).
- 도메인은 `soggiebun.com` (사용자 구매). 기존 사이트 설계대로 블로그는 서브도메인 **`blog.soggiebun.com`**, 편집기는 `https://blog.soggiebun.com/keystatic`.

## 5. 설계

### 5.1 구조

- `@keystatic/core`, `@keystatic/astro`, `@astrojs/react`, `react`, `react-dom`, `@astrojs/cloudflare`를 추가한다.
- `keystatic.config.tsx`를 저장소 루트에 둔다.
- 저장 방식: 개발(`npm run dev`)은 `local`(파일에 바로 저장), 배포는 `github`(저장소 `main`에 커밋).
- 서버로 도는 경로는 Keystatic이 주입하는 `/keystatic/**`와 `/api/keystatic/**`뿐이다. 나머지 페이지는 모두 빌드 때 만들어진다(prerender).

### 5.2 글 입력 양식 (frontmatter)

현재 스키마(`src/lib/schema.ts`)와 1:1로 맞춘다.

| 키 | 입력칸 | 비고 |
|---|---|---|
| `title` + 파일 이름 | `fields.slug` (라벨 "제목", "파일 이름(주소)") | 파일 이름은 영어 소문자·숫자·하이픈. 한국어 제목에서 자동 생성되는 값은 쓸모없으므로 직접 입력을 안내한다 |
| `description` | 여러 줄 텍스트, 1~160자 검사 | |
| `topic` | 선택 (study / devlog / translation / essay) | |
| `date` | 날짜, 필수 | |
| `cover` | 여러 줄 텍스트 | 줄바꿈이 그대로 표지 줄바꿈이 된다 (YAML 블록 문자열로 저장돼도 같은 값) |
| `series` | 시리즈 선택 | `series.yaml`의 id 목록에서 고르게 한다 (방법은 구현자 몫, 7절) |
| `seriesOrder` | 정수 | |
| `featured` | 체크박스 | 편집기는 `false`도 써 넣는다. 스키마 기본값과 같으므로 문제없다 |
| `draft` | 체크박스, **새 글 기본값 true** | 실수로 바로 발행되지 않게 한다 (내 결정) |
| `source` | 묶음 입력 (원문 제목·URL·사이트·번역 시점) | 번역 글만 채운다. 비어 있으면 편집기가 `source: {}`로 저장한다 → 6.3 |

### 5.3 본문 블록 (콘텐츠 컴포넌트)

- **역자 주** `TranslatorNote`: wrapper 형태. 저장 형식은 여러 줄:
  ```mdx
  <TranslatorNote>
    원문의 “escape hatch”는 ‘탈출구’로 옮겼다.
  </TranslatorNote>
  ```
- **이미지** `Figure`: block 형태. 속성은 `src`(필수), `alt`(필수), `width`(`full` | `75` | `50`, 기본 `full`), `align`(`center` | `left` | `right`, 기본 `center`), `caption`(선택).
  - 이미지 파일은 `public/images/posts/<글 파일 이름>/`에 저장되고, 본문에는 `/images/posts/<글 파일 이름>/<파일>`로 들어간다.
  - 편집기 안에서는 `ContentView`로 폭·정렬이 대략 보이게 그린다.
  - 사이트에서는 새 `src/components/Figure.astro`로 그리고, `PostLayout`의 `components`에 `TranslatorNote`와 함께 넘긴다.
  - 좁은 화면(모바일)에서는 75%·50% 이미지도 본문 폭으로 펼친다 (내 결정: 작은 화면에서 반쪽 이미지는 너무 작다).
- 툴바 기본 이미지 버튼(마크다운 `![]()`)도 그대로 둔다. 이미지는 `public/images/posts/`에 같은 규칙으로 저장한다.
- 코드 블록의 `title="…"` 메타는 편집기를 거쳐도 유지된다 (시험판에서 확인).

### 5.4 배포 (Cloudflare Workers)

- `@astrojs/cloudflare` 어댑터, `prerenderEnvironment: 'node'` (OG 이미지가 Node 전용 `@resvg/resvg-js`와 `node:fs`를 빌드 때 쓰기 때문).
- 빌드 결과: `dist/client`(정적 파일), `dist/server`(Worker + `wrangler.json`).
- 검색 색인: `pagefind --site dist/client`로 바꾼다.
- 세션용 KV 바인딩(`SESSION`)은 어댑터가 요구한다. 생성·연결은 사용자가 Cloudflare에서 한다.
- Keystatic GitHub 모드에 필요한 값: `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, (클라이언트용) `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`. GitHub App은 Keystatic의 안내 흐름으로 만든다. 값은 Workers 비밀값과 로컬 `.dev.vars`(커밋 금지)에 둔다.
- `public/_headers`의 `*.pages.dev` noindex 규칙을 `*.workers.dev`(사용하는 미리보기 주소 형태)에 맞게 바꾼다.
- README의 "배포", "서브도메인 연결" 절을 Workers 기준으로 다시 쓰고, 글쓰기 절에 편집기 사용법을 추가한다.

### 5.5 주소

- `src/site.config.ts`의 `url`을 `https://blog.soggiebun.com`으로 바꾼다 (이번 작업에 포함, 내 결정). `workers.dev` 미리보기 주소는 `_headers` 규칙으로 noindex이므로, 도메인 연결 전에 배포돼도 검색에 중복으로 잡히지 않는다.
- Keystatic GitHub App은 처음부터 `https://blog.soggiebun.com` 기준으로 만든다. 그래서 8절 순서는 **도메인 연결 → GitHub App 생성**이다.
- `soggiebun.com`은 Cloudflare에서 샀으므로 DNS가 이미 Cloudflare에 있다. 네임서버 이전 단계는 필요 없다.

### 5.6 저장소 비공개에 따른 변경

- giscus는 공개 저장소의 Discussions가 필요하다. 그래서 **댓글 전용 공개 저장소**(이름 예: `soggiebun/blog-comments`)를 따로 두고, `src/site.config.ts`의 `giscus.repo`를 그 저장소로 한다. 코드 변경은 없고 설정 값과 README의 giscus 절 안내만 바뀐다 (내 결정).
- 푸터의 GitHub 링크(`SITE.github`)는 비공개 저장소를 가리키지 않는다. `null`로 둔다.
- Cloudflare 배포 연결과 Keystatic GitHub App은 비공개 저장소에서도 동작한다. GitHub App 설치 시 이 저장소에 접근 권한을 준다.

### 5.7 검색엔진·보안

- `/keystatic/**`는 `noindex` 응답 헤더를 붙이고, `robots.txt`에서 `Disallow: /keystatic`, 사이트맵에서 제외한다. `/api/keystatic/**`도 같다.
- 저장(커밋) 권한은 GitHub 로그인한 사용자의 저장소 권한을 그대로 따른다. 따로 권한 체계를 만들지 않는다.

## 6. 시험판에서 찾은 문제와 해결

| # | 문제 | 해결 | 확인 방법 |
|---|---|---|---|
| 6.1 | `trailingSlash: 'always'`면 `/keystatic`·`/api/keystatic/*`가 404 | `trailingSlash: 'ignore'`로 바꾼다. `build.format: 'directory'`는 그대로라 정적 페이지 주소는 계속 `/`로 끝난다. 내부 링크·canonical·사이트맵이 `/`로 끝나는지 확인한다 | 기존 `seo-head`, `seo-crawl` E2E 통과 + 필요하면 테스트 추가 |
| 6.2 | 한 줄 `<TranslatorNote>…</TranslatorNote>`(문단 안 요소)는 편집기에서 열리지 않음 | `you-might-not-need-an-effect.mdx`를 여러 줄 형식으로 바꾼다. README 규칙도 여러 줄로 고친다. 모든 글에 한 줄 형식이 없는지 검사하는 단위 테스트를 추가한다 | 단위 테스트 |
| 6.3 | 편집기가 빈 `source: {}`를 써서 스키마 실패 | 스키마에서 빈 객체 `source`를 "없음"으로 취급한다(`z.preprocess`). 번역 글의 `source` 필수 규칙은 유지한다 | `schema.test.ts`에 케이스 추가 |
| 6.4 | 어댑터를 붙이면 빌드·개발 서버가 `@resvg` 네이티브 모듈에서 멈춤 | 빌드는 `prerenderEnvironment: 'node'`로 해결됨(시험판 확인). 개발 서버는 미해결. 먼저 어댑터를 켠 채로 Worker 쪽 의존성 사전 번들에서 `@resvg/resvg-js`를 빼는 방법을 시도한다. 단, **어댑터를 켠 개발 서버(workerd)에서 Keystatic `local` 모드가 실제 파일에 저장되는지는 확인되지 않았다.** 저장이 안 되거나 `@resvg` 문제가 안 풀리면, 개발 서버는 어댑터 없이 띄운다(예: 설정에서 `astro dev`일 때 어댑터 제외). 이유: 로컬 편집기의 파일 저장이 "개발·배포 환경 일치"보다 사용자에게 중요하고, 배포 경로는 빌드와 E2E가 검증한다 (내 결정) | `npm run dev`로 `/keystatic`에서 저장 → 실제 파일 변경, 글 페이지·`/og/posts/<slug>.png` 열림 + `og.test.ts` 통과 |
| 6.5 | 검색 색인이 `dist/pagefind`에 생겨 배포되지 않음 | `pagefind --site dist/client` | `search` E2E 통과 |
| 6.6 | 편집기가 frontmatter 모양을 바꿈 (따옴표 제거, 키 순서, 목록 `-`→`*`, frontmatter 뒤 빈 줄 제거) | 값이 같으므로 그대로 둔다 (사용자 승인). 기존 글 일곱 편은 편집기 저장 형식으로 **한 커밋에서 미리 정리**한다(6.2 변환 포함). 처음 편집할 때마다 큰 diff가 생기지 않게 하려는 것 (내 결정) | 정리 커밋 전후 빌드 결과(HTML) 동일 |

E2E는 지금 `astro preview`로 띄운다. 어댑터 도입 후 preview가 Worker 런타임으로 바뀌면 `playwright.config.ts`의 서버 실행 방법을 맞춘다.

## 7. 구현자에게 맡기는 것

- `series` 입력칸을 `series.yaml`에서 어떻게 목록으로 만들지 (예: 설정 파일에서 yaml을 읽어 `fields.select` 선택지로). 어떤 방식이든 없는 id는 기존 `reference('series')` 검사로 빌드에서 걸린다.
- `ContentView`의 정확한 모양.
- `Figure.astro`의 세부 스타일 (기존 디자인 토큰을 따른다).
- 6.4의 개발 서버 해결 방법 (위 순서를 권장).
- 기존 글 왕복 저장을 자동으로 검증하는 방법 (시험판처럼 Playwright로 편집기를 조작하거나, 생략하고 수동 확인).

## 8. 사용자가 직접 할 일 (구현 후 안내 문서로 제공)

1. 블로그 저장소를 비공개로 바꾸고, 댓글 전용 공개 저장소를 만들어 giscus를 설정한다.
2. Cloudflare에서 Workers 프로젝트를 만들고 GitHub 저장소를 연결한다. KV 네임스페이스를 만들어 `SESSION`에 연결한다.
3. Workers 프로젝트에 사용자 도메인 `blog.soggiebun.com`을 붙인다.
4. `https://blog.soggiebun.com/keystatic`에서 Keystatic 안내에 따라 GitHub App을 만들고, 나온 값을 Workers 비밀값에 넣는다.
5. 다른 기기에서 로그인 → 글 저장 → 커밋 → 자동 배포까지 한 번 확인한다.
6. 기존 Pages 프로젝트가 있으면 정리한다.

## 9. 확인하지 못한 위험

- 실제 GitHub 로그인·커밋 흐름과 KV 세션은 계정 설정이 필요해 시험판에서 해 보지 않았다.
- 휴대폰 화면에서 Keystatic 편집기가 얼마나 쓸 만한지 확인하지 않았다.
