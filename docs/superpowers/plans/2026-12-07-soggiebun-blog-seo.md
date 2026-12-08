# soggiebun 블로그 SEO 구현 계획 (구글·네이버)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 블로그의 모든 공개 페이지가 구글과 네이버에서 수집·색인되고, 검색 결과와 공유 미리보기(카카오톡·Threads 등)에 알맞은 제목·설명·이미지로 나오게 한다.

**Architecture:** 기본 계획(`2026-12-07-soggiebun-blog.md`)에 끼워 넣는 보조 계획이다. SEO 규칙은 Astro에 의존하지 않는 순수 함수(`src/lib/seo.ts`, `src/lib/urls.ts`)에 모아 단위 테스트하고, `<head>` 출력은 `SeoHead.astro` 하나가 맡아 `BaseLayout`이 끼운다. 글마다 공유 이미지를 빌드 때 표지(`Cover`)와 같은 모양의 PNG로 만들고, 크롤링 설정(robots.txt, 404, pages.dev 차단)은 빌드 결과물 전체를 도는 e2e로 검증한다.

**Tech Stack:** 기본 계획과 같음 + `satori`, `@resvg/resvg-js`(공유 이미지), `@fontsource/literata`, `@fontsource/dm-mono`(이미지용 woff 폰트).

**Spec:** `docs/superpowers/specs/2026-12-07-soggiebun-blog-design.md`, 기본 계획 `docs/superpowers/plans/2026-12-07-soggiebun-blog.md` (둘 다 같이 읽는다)

## 이 문서를 읽는 법

- **기존 Task 수정**(「Part A」): 기본 계획의 Task 1~10에 덧붙이거나 바꿀 내용. 해당 Task를 실행할 때 같이 반영한다.
- **새 Task**(「Part B」): 번호를 `S1`~`S5`로 붙여 기존 번호를 밀지 않는다.
- **실행 순서:** `1 → S1 → 2 → S2 → S3 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → S4 → (배포·도메인 연결 후) S5`
  - S1을 Task 1 바로 뒤에 두는 이유: Task 3~10이 만드는 모든 페이지가 처음부터 `SeoHead`와 URL 함수를 쓰게 하려고.
  - S2·S3는 `PostMeta`·`coverText`(Task 2)가 필요하고, Task 4(글 화면)가 결과를 쓴다.

## Global Constraints (기본 계획의 Global Constraints에 추가·변경)

- **변경:** 모든 내부 주소는 끝에 `/`를 붙인다: 글 `/posts/<slug>/`, 주제 `/topics/<topicId>/`, 시리즈 `/series/`·`/series/<slug>/`, 소개 `/about/`, 글 목록 `/posts/`. 파일(`/rss.xml`, `/og/…png`, `/robots.txt`)은 붙이지 않는다. 이유: Cloudflare Pages는 `posts/foo/index.html`을 `/posts/foo/`로 내보내고 `/posts/foo`는 308로 넘긴다. 주소·canonical·사이트맵·RSS가 한 모양이어야 중복 URL이 생기지 않는다.
- 내부 링크는 손으로 쓰지 않고 `src/lib/urls.ts`의 함수로 만든다.
- 페이지마다 `<h1>`은 정확히 1개.
- 번역 글의 canonical은 **자기 자신**이다(원문 주소가 아님). 원문은 JSON-LD `isBasedOn`으로만 밝힌다.
- 검색엔진 확인 값(구글·네이버)도 미정 값이므로 `src/site.config.ts`에만 둔다.
- 날짜를 기계용으로 쓸 때(`<time datetime>`, `article:published_time`, JSON-LD)는 `toKstIso()`의 결과(`+09:00`)만 쓴다.

## Review Focus

1. **`SITE.url`이 자리표시자(`https://blog.example.com`)인 채로 배포됨** → 모든 페이지에 `noindex`가 붙고 빌드 로그에 경고가 나와야 한다. canonical이 example.com을 가리킨 채 색인되면 안 된다. (S1 `robotsContent`·`isPlaceholderUrl` 테스트)
2. **같은 글이 여러 주소로 열림** (`/posts/foo`, `/posts/foo/`, `<프로젝트>.pages.dev`, 미리보기 배포 주소) → canonical은 항상 `SITE.url` + 슬래시로 끝나는 경로, pages.dev는 `X-Robots-Tag: noindex`. (S1 `canonicalUrl` 테스트, S4 `_headers` 테스트)
3. **없는 주소 요청** → Cloudflare에서 홈 화면이 200으로 나오는 대신(최상위 `404.html`이 없으면 Pages는 SPA로 보고 루트를 돌려준다) 404 상태와 `noindex` 페이지가 나와야 한다. (S4)
4. **제목·설명에 `"`, `<`, `</script>`, 이모지가 들어간 글** → 메타 태그와 JSON-LD가 깨지지 않아야 한다. (S2 `jsonLdString` 테스트, S4 크롤 테스트)
5. **글 파일 이름에 한글·공백·대문자** → `%EC%…` 주소가 만들어지지 않고 빌드가 분명한 메시지로 실패해야 한다. (Task 2 수정 `isValidSlug` 테스트)

---

# Part A. 기존 Task 수정

### Task 1 수정: 사이트 설정과 주소 모양

- `SITE`(`src/site.config.ts`)에 필드 추가 — 기존 필드는 그대로:
  - `verification: { google: string | null; naver: string | null }` (기본 `null`, 각 검색엔진이 주는 meta `content` 값)
  - `description` 값을 확정: `'soggiebun의 개발 블로그. 공부한 내용, 만들며 겪은 일, 공식 문서 번역, 개발에 대한 생각을 기록해요.'`
- `astro.config.mjs`: `site: SITE.url`(`./src/site.config.ts`에서 import, 값을 두 곳에 쓰지 않는다), `trailingSlash: 'always'`, `build: { format: 'directory' }`.
- `BaseLayout`의 "메타" 부분은 S1의 `SeoHead`로 옮겨진다. Task 1에서는 `<title>`과 `lang="ko"`만 두고, S1에서 교체한다.

### Task 2 수정: slug 규칙과 설명 길이

- `src/lib/posts.ts`에 `isValidSlug(slug: string): boolean` 추가 — `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`.
- `getPosts()`(`src/lib/content.ts`)는 slug가 규칙에 맞지 않으면 `글 파일 이름은 영어 소문자·숫자·하이픈만 써 주세요: <파일이름>`으로 throw.
- 스키마: `description`은 `z.string().min(1).max(160, 'description은 160자 이하로 써 주세요')`. (구글·네이버 결과에 잘리지 않고 보이는 길이는 한국어 80자 안팎이다. 160자는 상한일 뿐이고, README에 "80자 안팎 권장"을 적는다.)
- 테스트 추가(`tests/unit/posts.test.ts`):

```ts
test('isValidSlug: 영어 소문자·숫자·하이픈만', ...)
  // 'you-might-not-need-an-effect' → true / '이펙트' → false / 'My Post' → false / 'a--b' → false / '-a' → false
```

  `tests/unit/schema.test.ts`: description 161자 → 실패, 메시지에 `160자` 포함.

### Task 3 수정: 로고와 h1, 링크 모양

- `SiteHeader` props에 `logoTag: 'h1' | 'p'` 추가. `BaseLayout`은 `Astro.url.pathname === '/'`이면 `'h1'`, 아니면 `'p'`를 넘긴다. 로고 안에는 `<a href="/">soggiebun</a>`.
- 드롭다운·메뉴 칸 링크는 `topicPath`·`/posts/`·`/series/`·`/about/`(S1 `urls.ts`)로 만든다.
- e2e 기대값 변경: `'번역' 클릭 → URL /topics/translation/`.
- 테스트 추가: `test('로고는 첫 화면에서만 h1이다', ...)` // `/`에서 `header h1` 1개, `/posts/`에서 `header h1` 0개.

### Task 4 수정: 글 화면의 SEO 출력

- `posts/[slug].astro`가 `BaseLayout`에 넘기는 값: `title: post.title`, `description: post.description`, `ogType: 'article'`, `ogImage: ogImagePath(post.slug)`, `article: { publishedTime: post.date, section: getTopic(post.topic).label }`, `jsonLd: [blogPostingJsonLd(post, { series }), breadcrumbJsonLd([...])]`.
  - 경로 목록(breadcrumb): `홈 /` → `<주제 label> topicPath(topic)` → `<글 제목> postPath(slug)`.
- 글 제목은 `<h1>`. 본문 MDX의 `#`(h1)은 쓰지 않는다(README에 적고, 목차는 h2부터).
- 날짜는 `<time datetime={toKstIso(post.date)}>{formatDate(post.date, 'long')}</time>`.
- SourceBox의 원문 링크에 `rel="noopener"`(nofollow는 붙이지 않는다 — 출처 표기는 정상 링크).
- 테스트 추가(`tests/e2e/post.spec.ts`):

```ts
test('글 화면 head: canonical·og:type article·og:image·JSON-LD BlogPosting', ...)
  // canonical pathname === '/posts/<번역 2편 slug>/', meta[property="og:type"] === 'article'
  // og:image가 '/og/posts/<slug>.png'로 끝남, ld+json 중 @type 'BlogPosting'의 headline === 글 제목
test('번역 글 JSON-LD에 isBasedOn = source.url', ...)
test('날짜 time 요소의 datetime이 +09:00으로 끝난다', ...)
```

### Task 6 수정: 첫 화면

- `BaseLayout`에 `title` 없이, `jsonLd: websiteJsonLd()`를 넘긴다(제목은 `pageTitle()` 기본값).
- 목록의 날짜도 `<time datetime={toKstIso(...)}>`.
- e2e 기대값 변경: `전체 N편 보기` 링크 href === `/posts/`.

### Task 7 수정: 글 목록·주제 목록

- `/posts/`: `title: '글 목록'`, `description: \`지금까지 쓴 글 ${n}편을 최신순 번호 표로 모았어요.\``, `<h1>글</h1>`.
- `/topics/<id>/`: `title: \`${label} 글 목록\``, `description: TOPIC_DESCRIPTIONS[id]`(S1), `<h1>{label}</h1>`.
- 표의 제목 칸 링크는 `postPath(slug)`, 날짜는 `<time datetime>`.
- 시안에 제목 줄이 없으면 h1을 표 위 mono 라벨 줄 모양으로 쓴다(숨긴 h1은 쓰지 않는다).

### Task 8 수정: 시리즈·소개

- `/series/`: `title: '시리즈'`, `description: '여러 편으로 이어지는 연재 글 모음.'`, `<h1>시리즈</h1>`.
- `/series/<slug>/`: `title: \`${series.title} 시리즈\``, `description: series.description`, `<h1>{series.title}</h1>`.
- `/about/`: `title: '소개'`, `description: 'soggiebun 소개와 연락처(Threads, GitHub).'`, `<h1>소개</h1>`. `about.mdx`는 frontmatter `layout` 대신 이 값을 넘길 수 있게 `src/pages/about.astro` + `src/content/about.md`로 바꿔도 된다(빌더 판단).

### Task 9 수정

없음. (검색 대화상자는 `<dialog>` 안이라 색인 대상 본문에 섞이지 않는다. `/pagefind/`는 robots.txt에서 막지 않는다 — 막아도 이득이 없고, 막으면 구글이 페이지 렌더링 때 JS를 못 읽는다.)

### Task 10 수정: RSS·사이트맵

- RSS 항목 link는 `postPath(slug)`, 채널에 `customData: '<language>ko</language>'`. 네이버 서치어드바이저에 RSS를 제출하므로 description은 글의 `description` 그대로.
- `astro.config.mjs` sitemap: `sitemap({ filter: (page) => !page.includes('/404') })`.
- `tests/e2e/feeds.spec.ts`에 추가: 사이트맵의 모든 `<loc>`이 `SITE.url`로 시작하고 `/`로 끝난다 / 글 주소가 공개 글 수만큼 있다 / `404`가 없다 / RSS `<language>ko</language>`.
- README의 검색엔진 등록 부분은 S4에서 쓴다.

---

# Part B. 새 Task

### Task S1: SEO 기본 — 주소 함수, `SeoHead`, `BaseLayout` props

**Files:**
- Create: `src/lib/urls.ts`, `src/lib/seo.ts`, `src/components/SeoHead.astro`, `tests/unit/seo.test.ts`, `tests/unit/urls.test.ts`, `tests/e2e/seo-head.spec.ts`
- Modify: `src/layouts/BaseLayout.astro`, `astro.config.mjs`(자리표시자 경고), `src/lib/format.ts`(`toKstIso` 추가 — Task 2보다 먼저면 파일을 새로 만들고 Task 2가 `formatDate`를 덧붙인다), `tests/unit/format.test.ts`

**Interfaces:**
- Consumes: `SITE`(verification 포함, Task 1 수정), `TopicId`(Task 2 — S1이 Task 2보다 먼저면 `TopicId`만 `src/lib/topics.ts`에 먼저 만들어 둔다)
- Produces (`src/lib/urls.ts`):
  - `postPath(slug: string): string` → `'/posts/<slug>/'`
  - `topicPath(id: TopicId): string` → `'/topics/<id>/'`
  - `seriesPath(slug?: string): string` → `'/series/'` | `'/series/<slug>/'`
  - `ogImagePath(slug?: string): string` → `'/og/posts/<slug>.png'` | 인자 없으면 `'/og/default.png'`
  - `absoluteUrl(path: string, siteUrl?: string /* 기본 SITE.url */): string`
- Produces (`src/lib/seo.ts`):
  - `HOME_TITLE = 'soggiebun | 개발 공부 기록·개발기·번역'`
  - `pageTitle(title?: string): string` → 없으면 `HOME_TITLE`, 있으면 `` `${title} | soggiebun` ``
  - `canonicalUrl(pathname: string, siteUrl?: string): string` — 확장자 없는 경로는 끝에 `/`를 붙이고, 쿼리·해시는 버린다.
  - `isPlaceholderUrl(url: string): boolean` — hostname이 `example.com`이거나 `.example.com`으로 끝나면 true.
  - `robotsContent(opts: { noindex?: boolean; siteUrl?: string }): string | null` → noindex이거나 자리표시자면 `'noindex, follow'`, 아니면 `null`(메타를 출력하지 않음).
  - `TOPIC_DESCRIPTIONS: Record<TopicId, string>`:
    - study `'공부한 개발 개념과 기술을 정리한 글 모음.'`
    - devlog `'무언가를 직접 만들며 겪은 과정과 시행착오 기록.'`
    - translation `'개발 공식 문서를 한국어로 옮긴 번역 글 모음.'`
    - essay `'개발과 일에 대한 개인적인 생각과 에세이.'`
- Produces (`src/lib/format.ts`): `toKstIso(d: Date): string` — 그 순간을 Asia/Seoul 시각으로 `YYYY-MM-DDTHH:mm:ss+09:00`
- Produces (`BaseLayout` props, 기존 셋은 그대로):
  `{ title?: string; description?: string; activeNav?: 'posts' | 'series' | 'about'; ogType?: 'website' | 'article' /* 기본 website */; ogImage?: string /* 사이트 기준 경로 */; noindex?: boolean; article?: { publishedTime: Date; section: string }; jsonLd?: object | object[] }`
- `SeoHead`가 출력하는 것(이 순서, 값은 그대로):
  - `<title>{pageTitle(title)}</title>`, `meta[name=description]` = `description ?? SITE.description`
  - `link[rel=canonical]` = `canonicalUrl(Astro.url.pathname)`
  - `meta[name=robots]` = `robotsContent(...)`가 null이 아닐 때만
  - `og:type`, `og:site_name`=`soggiebun`, `og:locale`=`ko_KR`, `og:title`=`title ?? HOME_TITLE`(접미사 없이), `og:description`, `og:url`=canonical
  - `og:image`(절대 주소) + `og:image:width`=`1200` + `og:image:height`=`630` + `og:image:alt`=og:title — `ogImage`가 있을 때만(S3가 기본값 추가)
  - `twitter:card`=`summary_large_image`
  - `article`이 있으면 `article:published_time`=`toKstIso(publishedTime)`, `article:section`
  - `google-site-verification`, `naver-site-verification` — 값이 null이 아닐 때만
  - `jsonLd`가 있으면 항목마다 `<script type="application/ld+json" set:html={jsonLdString(item)} />`(S2가 만드는 함수 — S1에서는 `jsonLdString`만 먼저 만들어 둔다: `JSON.stringify` 결과의 `<`를 `<`로 바꾼다)
- `astro.config.mjs`: `isPlaceholderUrl(SITE.url)`이면 빌드 시작 때 `console.warn('[seo] SITE.url이 자리표시자예요. 모든 페이지가 noindex로 나갑니다. 도메인을 연결하면 src/site.config.ts를 고쳐 주세요.')`.

- [ ] **Step 1: 실패하는 단위 테스트**

```ts
// tests/unit/urls.test.ts
test('경로 함수는 끝에 /를 붙이고 파일은 붙이지 않는다', ...)
  // postPath('a-b') === '/posts/a-b/', topicPath('essay') === '/topics/essay/', seriesPath() === '/series/'
  // ogImagePath('a-b') === '/og/posts/a-b.png', ogImagePath() === '/og/default.png'
test('absoluteUrl', ...)  // absoluteUrl('/posts/a/', 'https://blog.x.dev') === 'https://blog.x.dev/posts/a/'

// tests/unit/seo.test.ts
test('pageTitle', ...)  // pageTitle() === HOME_TITLE, pageTitle('소개') === '소개 | soggiebun'
test('canonicalUrl: 슬래시 보정, 쿼리·해시 제거, 파일은 그대로', ...)
  // ('/posts/a', S) → S+'/posts/a/' / ('/posts/a/?x=1#h', S) → S+'/posts/a/' / ('/', S) → S+'/' / ('/rss.xml', S) → S+'/rss.xml'
test('isPlaceholderUrl', ...)  // 'https://blog.example.com' → true, 'https://blog.soggiebun.dev' → false
test('robotsContent: 자리표시자거나 noindex면 noindex, follow', ...)
  // ({siteUrl:'https://blog.example.com'}) → 'noindex, follow' / ({siteUrl:real}) → null / ({noindex:true, siteUrl:real}) → 'noindex, follow'
test('jsonLdString은 </script>를 깨지 않게 바꾼다', ...)
  // jsonLdString({headline:'a</script><b>'}) 에 '</script>' 없음, JSON.parse 결과 headline 원래 값과 같음

// tests/unit/format.test.ts
test('toKstIso: 같은 순간을 +09:00으로', ...)
  // new Date('2026-12-05T00:00:00Z') → '2026-12-05T09:00:00+09:00'
  // new Date('2026-12-05T00:00:00+09:00') → '2026-12-05T00:00:00+09:00'
```

- [ ] **Step 2:** `npm test` → FAIL 확인.
- [ ] **Step 3:** `urls.ts`, `seo.ts`, `toKstIso` 구현.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: 실패하는 e2e** `tests/e2e/seo-head.spec.ts` — 첫 화면에 title === `HOME_TITLE`, description === `SITE.description`, canonical pathname `/`, og:locale `ko_KR`, twitter:card `summary_large_image`, 자리표시자 상태이므로 `meta[name=robots]` === `'noindex, follow'`, `SITE.verification`이 null이므로 `meta[name="naver-site-verification"]` 0개.
- [ ] **Step 6:** `SeoHead.astro` 작성, `BaseLayout`의 `<head>`에 끼우고 props 확장, `astro.config.mjs` 경고 추가.
- [ ] **Step 7:** `npm run build && npm run test:e2e -- seo-head` → PASS, 빌드 로그에 `[seo]` 경고가 보이는지 확인.
- [ ] **Step 8:** 커밋 `feat: SEO 기본 head와 주소 함수`

---

### Task S2: 구조화 데이터 (JSON-LD)

**Files:**
- Create: `tests/unit/jsonld.test.ts`
- Modify: `src/lib/seo.ts`(함수 추가)

**Interfaces:**
- Consumes: `PostMeta`, `SeriesMeta`, `getTopic`(Task 2), `SITE`, `postPath`·`seriesPath`·`ogImagePath`·`absoluteUrl`·`toKstIso`(S1)
- Produces:
  - `websiteJsonLd(): object` — `{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.title, url: SITE.url + '/', description: SITE.description, inLanguage: 'ko-KR' }`
  - `blogPostingJsonLd(post: PostMeta, opts?: { series?: SeriesMeta }): object` — `@type 'BlogPosting'`, `headline`, `description`, `datePublished: toKstIso(post.date)`, `inLanguage 'ko-KR'`, `url`·`mainEntityOfPage` = `absoluteUrl(postPath(slug))`, `image` = `absoluteUrl(ogImagePath(slug))`, `articleSection` = 주제 label, `author` = `{ '@type': 'Person', name: SITE.title, url: absoluteUrl('/about/'), sameAs: [SITE.threads, SITE.github].filter(Boolean) }`. 번역 글이면 `isBasedOn: post.source.url`, 시리즈면 `isPartOf: { '@type': 'CreativeWorkSeries', name: series.title, url: absoluteUrl(seriesPath(series.slug)) }`.
  - `breadcrumbJsonLd(items: Array<{ name: string; path: string }>): object` — `BreadcrumbList`, `position`은 1부터, `item`은 절대 주소.
- `dateModified`는 넣지 않는다(아래 「이번에 하지 않는 것」).

- [ ] **Step 1: 실패하는 테스트**

```ts
// tests/unit/jsonld.test.ts  (make() 헬퍼는 posts.test.ts와 같은 것을 tests/unit/helpers.ts로 옮겨 같이 쓴다)
test('blogPostingJsonLd 기본 필드', ...)
  // @type 'BlogPosting', url이 '/posts/<slug>/'로 끝남, image가 '/og/posts/<slug>.png'로 끝남, author.name 'soggiebun', inLanguage 'ko-KR'
test('번역 글엔 isBasedOn, 아닌 글엔 없음', ...)
test('시리즈 글엔 isPartOf.name = 시리즈 이름', ...)
test('github이 null이면 sameAs에 Threads만', ...)
test('breadcrumbJsonLd: position 1..n, 절대 주소', ...)
test('websiteJsonLd url은 / 로 끝난다', ...)
```

- [ ] **Step 2:** FAIL 확인 → **Step 3:** 구현 → **Step 4:** `npm test` PASS.
- [ ] **Step 5:** 커밋 `feat: 글·사이트 구조화 데이터 함수`

(페이지에 끼우는 일은 Task 4·6 수정에서 한다.)

---

### Task S3: 공유 이미지 (og:image) 빌드 생성

글마다 일러스트를 쓰지 않는다는 스펙(비목표)에 맞춰, 표지와 같은 "주제 색 + 큰 글씨" 이미지를 빌드 때 PNG로 만든다. 카카오톡·Threads·네이버 미리보기와 구글 Discover가 이 이미지를 쓴다.

**Files:**
- Create: `src/lib/og.ts`, `src/pages/og/posts/[slug].png.ts`, `src/pages/og/default.png.ts`, `src/assets/og/`(폰트), `tests/unit/og.test.ts`
- Modify: `src/components/SeoHead.astro`(`ogImage` 기본값 `ogImagePath()`), `package.json`

**Interfaces:**
- Consumes: `getTopic`, `coverText`, `getPosts`(Task 2), `ogImagePath`(S1)
- Produces:
  - `type OgInput = { kind: 'post'; topic: TopicId; coverText: string; title: string } | { kind: 'default' }`
  - `renderOg(input: OgInput): Promise<Uint8Array>` (`src/lib/og.ts`) — satori → resvg, 1200×630 PNG
  - 정적 파일 `/og/posts/<slug>.png`(공개 글마다), `/og/default.png`
- 폰트(satori는 woff2를 못 읽는다): Literata 700 latin woff(`@fontsource/literata`), DM Mono 500 latin woff(`@fontsource/dm-mono`), SUIT Bold는 설치한 SUIT 패키지에 ttf/otf/woff가 있으면 그 경로, 없으면 SUIT 공식 배포본의 `SUIT-Bold.ttf`를 `src/assets/og/`에 넣는다(OFL, 빌드 때만 쓰고 배포하지 않음). 글자마다 Literata → SUIT 순서로 대체.
- 그림 구성 (고정값):
  - post: 배경 `coverBg`, 글자 `coverFg`. 왼쪽 위(64px 여백) mono 28px `SOGGIEBUN · <주제 label>`. 가운데 왼쪽 정렬 세리프 96px 줄간격 1.1 `coverText`(줄바꿈 `\n` 유지). 아래 64px 위에 1px `coverFg` 선, 그 아래 SUIT 36px 글 제목(최대 2줄, `wordBreak: 'keep-all'`, 넘치면 말줄임).
  - default: 배경 paper `#fff7f4`, 글자 ink `#121212`, 세리프 120px `soggiebun`, 아래 mono 32px `DEV NOTES · SINCE 2026`.

- [ ] **Step 1: 실패하는 단위 테스트** `tests/unit/og.test.ts`

```ts
const size = (png: Uint8Array) => { const v = new DataView(png.buffer, png.byteOffset); return [v.getUint32(16), v.getUint32(20)]; };
test('글 이미지는 1200×630 PNG', ...)  // 첫 8바이트 = PNG 시그니처, size === [1200, 630]
test('기본 이미지도 1200×630', ...)
test('긴 제목(100자)·줄바꿈 있는 표지 문구·한글만 있는 문구에서도 오류 없이 만든다', ...)
```

- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** `satori @resvg/resvg-js @fontsource/literata @fontsource/dm-mono` 설치, `og.ts`와 두 엔드포인트(`getStaticPaths`는 `getPosts()` 기반이라 draft는 자동 제외) 구현, `SeoHead`의 `ogImage` 기본값을 `ogImagePath()`로.
- [ ] **Step 4:** `npm test` PASS → `npm run build` 후 `dist/og/posts/`에 공개 글 수만큼 PNG가 있는지, 하나를 열어 눈으로 표지와 같은 색·문구인지 확인.
- [ ] **Step 5:** 커밋 `feat: 글마다 공유 이미지 생성`

---

### Task S4: 크롤링 설정과 전체 페이지 점검

**Files:**
- Create: `src/pages/robots.txt.ts`, `src/pages/404.astro`, `public/_headers`, `tests/unit/robots.test.ts`, `tests/e2e/seo-crawl.spec.ts`
- Modify: `src/lib/seo.ts`(`robotsTxt` 추가), `README.md`(「검색 노출」 절 추가)

**Interfaces:**
- Consumes: `SITE`, `pageTitle`, `canonicalUrl`, `robotsContent`, `isPlaceholderUrl`, `BaseLayout`(`noindex`)
- Produces:
  - `robotsTxt(siteUrl: string): string` → 정확히

    ```
    User-agent: *
    Allow: /

    Sitemap: <siteUrl>/sitemap-index.xml
    ```
  - `/404.html` (`404.astro`): `BaseLayout`에 `title: '페이지를 찾을 수 없어요'`, `noindex: true`. 본문 `<h1>페이지를 찾을 수 없어요</h1>` + `/`·`/posts/` 링크.
  - `public/_headers` 내용 그대로(Cloudflare Pages의 호스트 자리표시자 문법):

    ```
    https://:project.pages.dev/*
      X-Robots-Tag: noindex

    https://:version.:project.pages.dev/*
      X-Robots-Tag: noindex
    ```

- [ ] **Step 1: 실패하는 테스트**

```ts
// tests/unit/robots.test.ts
test('robotsTxt', ...)  // robotsTxt('https://blog.x.dev') === 위 내용 그대로(끝 줄바꿈 1개)

// tests/e2e/seo-crawl.spec.ts — '/'에서 시작해 같은 출처의 확장자 없는 a[href]를 모두 따라가며(BFS) 페이지 목록을 만든다
test('모든 페이지: 200, h1 1개, canonical = SITE.url + 현재 경로, og:title·og:image·description 있음', ...)
test('모든 페이지의 <title>이 서로 다르다', ...)
test('내부 링크는 모두 /로 끝난다(파일 제외)', ...)
test('사이트맵의 글·주제·시리즈 주소 = 크롤로 찾은 주소 (빠진 페이지·고아 페이지 없음)', ...)
  // sitemap-0.xml의 <loc>을 pathname으로 바꿔 비교
test('robots meta는 자리표시자 상태에서 모든 페이지에 noindex, follow', ...)
  // isPlaceholderUrl(SITE.url)이 false가 되면 404 외에는 robots meta 0개를 기대하도록 분기
test('없는 주소는 404 상태와 noindex 페이지', ...)  // '/no-such-page/' → status 404, h1 '페이지를 찾을 수 없어요', robots 'noindex, follow'
test('/robots.txt에 Sitemap 줄이 있다', ...)
test('dist/_headers에 pages.dev noindex 규칙이 있다', ...)  // node:fs로 dist/_headers 읽기
```

- [ ] **Step 2:** `npm run build && npm run test:e2e -- seo-crawl` → FAIL 확인.
- [ ] **Step 3:** `robotsTxt`, `robots.txt.ts`, `404.astro`, `public/_headers` 구현. 크롤 테스트가 잡는 다른 페이지의 문제(h1 누락, 슬래시 없는 링크 등)는 그 페이지에서 고친다.
- [ ] **Step 4:** `npm test && npm run test:e2e` 전체 PASS.
- [ ] **Step 5: README 「검색 노출」 절** — 아래 내용을 적는다.
  - 글 쓸 때: 파일 이름은 영어 소문자·하이픈(주소가 된다), `description`은 80자 안팎 권장(160자 상한), 본문에 `#` 쓰지 않기(h2부터), 이미지엔 `alt` 필수.
  - 도메인을 연결하면 `src/site.config.ts`의 `SITE.url`을 고친다 — 고치기 전에는 모든 페이지가 noindex다.
  - pages.dev 주소는 `_headers`로 noindex다. (선택) Cloudflare Bulk Redirects로 pages.dev → 실제 도메인 301.
  - 검색엔진 등록 절차는 S5 체크리스트와 같은 내용.
- [ ] **Step 6:** 커밋 `feat: robots.txt, 404, pages.dev noindex, 전체 페이지 SEO 점검`

---

### Task S5: 검색엔진 등록 (배포·도메인 연결 후, 사용자가 직접)

코드 작업이 아니라 운영 체크리스트다. 서브도메인을 연결하고 `SITE.url`을 실제 주소로 바꿔 배포한 뒤 진행한다.

- [ ] **Step 1: 배포 확인** — 실제 도메인에서 페이지 소스에 `noindex`가 없고 canonical이 실제 도메인인지, `https://<도메인>/robots.txt`·`/sitemap-index.xml`·`/rss.xml`이 열리는지, `https://<프로젝트>.pages.dev/` 응답 헤더에 `X-Robots-Tag: noindex`가 있는지(`curl -I`), `https://<도메인>/no-such-page/`가 404인지.
- [ ] **Step 2: Google Search Console**
  - 속성 추가: DNS를 직접 관리하면 **도메인 속성**(DNS TXT 레코드)을 권장 — 나중에 다른 서브도메인도 같이 보인다. 아니면 URL 접두어 속성 + HTML 태그 방식으로 `content` 값을 `SITE.verification.google`에 넣고 배포.
  - Sitemaps 메뉴에 `sitemap-index.xml` 제출.
  - URL 검사로 홈과 글 1편 "색인 생성 요청".
  - 리치 결과 테스트(search.google.com/test/rich-results)에 글 1편을 넣어 BlogPosting·BreadcrumbList가 오류 없이 읽히는지 확인.
- [ ] **Step 3: 네이버 서치어드바이저** (searchadvisor.naver.com)
  - 웹마스터 도구 → 사이트 등록에 `https://<서브도메인>` 입력 → 소유 확인은 **HTML 태그** 방식, `content` 값을 `SITE.verification.naver`에 넣고 배포한 뒤 확인.
  - 요청 → 사이트맵 제출: `https://<도메인>/sitemap-index.xml`. 오류가 나면 `sitemap-0.xml`을 직접 제출.
  - 요청 → RSS 제출: `https://<도메인>/rss.xml`.
  - 검증 → robots.txt에서 수집 허용 확인, 웹 페이지 최적화로 글 1편 점검.
  - 새 글을 올린 직후 빨리 반영하고 싶으면 요청 → 웹 페이지 수집에 글 주소를 넣는다(선택).
- [ ] **Step 4: 2~4주 뒤 점검** — 구글 `site:<도메인>`, 네이버 웹문서 탭 `site:<도메인>`로 색인 확인. Search Console 페이지 색인 보고서에서 "크롤링됨 - 현재 색인이 생성되지 않음"·"중복" 항목이 있으면 주소를 확인한다. PageSpeed Insights로 글 1편의 모바일 점수 확인.
- [ ] **Step 5 (선택):** Bing 웹마스터 도구(Search Console에서 가져오기), Daum 웹마스터도구 등록.

---

## 이번에 하지 않는 것

- **`dateModified`/`updated` 필드와 사이트맵 `lastmod`**: 화면에 수정일을 보이지 않는 스펙이라, 보이지 않는 날짜만 넣으면 구글 지침(보이는 날짜와 일치)과 어긋난다. 글 수정이 잦아지면 frontmatter `updated` + 화면 표시 + JSON-LD·사이트맵을 한 번에 넣는다.
- **hreflang**: 한국어 한 언어뿐이다.
- **주제·시리즈 페이지 전용 공유 이미지**: 기본 이미지로 충분하다.
- **IndexNow 자동 알림**: 사이트맵·RSS 제출과 수동 수집 요청으로 시작하고, 글이 많아지면 검토한다.
- **사이트링크 검색창(SearchAction)**: 구글이 더 이상 표시하지 않는다.
