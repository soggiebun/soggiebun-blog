# soggiebun 개인 개발 블로그 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Works in Progress 분위기(미색 배경·세리프·mono 라벨)의 정적 개발 블로그를 Astro로 만들어 Cloudflare Pages에 올릴 수 있는 상태로 완성한다.

**Architecture:** Astro 정적 사이트. 글은 `src/content/posts/*.mdx`, 시리즈는 `src/content/series.yaml`. 목록·선택 규칙은 Astro에 의존하지 않는 순수 함수(`src/lib/posts.ts`)로 모아 단위 테스트하고, 페이지·인터랙션은 빌드 결과물을 Playwright로 검증한다. 자바스크립트는 헤더(드롭다운·숨김), 검색, 목차 강조, giscus에만 쓴다.

**Tech Stack:** Node 24, npm, Astro 7.x, `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/sitemap`, Pagefind 1.x, Vitest, Playwright, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-07-soggiebun-blog-design.md` (시안: `docs/superpowers/specs/2026-12-07-blog-mockups/`, 시안과 문서가 다르면 문서 우선)

## Global Constraints

- 모든 UI 문구는 한국어(라벨의 영문 표기 `Topics`, `DEV NOTES · SINCE 2026` 등은 스펙 그대로).
- 색: paper `#fff7f4`, ink `#121212`, rule `rgba(18,18,18,.2)`, hover `#f2cf6b`. 주제 색은 아래 `TOPICS` 표 그대로.
- 폰트: 세리프 `'Literata', 'SUIT Variable', serif` / mono `'DM Mono', 'SUIT Variable', monospace` / 본문 `'SUIT Variable', sans-serif`. Literata·DM Mono는 Google Fonts, SUIT는 `@sun-typeface/suit` 패키지 또는 jsDelivr. 유료 폰트(Editor, GT America) 금지.
- radius 0, 구분선 1px.
- 다크 모드·햄버거·태그·원문 나란히 보기 만들지 않음.
- WIP·getdesign.kr의 이름·로고·폰트 파일을 쓰지 않음.
- Threads: `https://www.threads.com/@capt.soggiebun`
- 미정 값(도메인 `site`, GitHub 저장소, giscus `repo`/`repoId`/`category`/`categoryId`)은 `src/site.config.ts` 한 곳에만 둔다.
- 글 주소 `/posts/<파일이름>`, 주제 `/topics/<topicId>`, 시리즈 `/series`·`/series/<slug>`, 소개 `/about`, RSS `/rss.xml`.
- Astro 7 API(콘텐츠 레이어 `glob`/`file` 로더, `render()`, `astro/zod`)는 설치된 버전 문서(`node_modules/astro` 및 docs.astro.build)로 확인하고 쓴다.

## Review Focus

1. **`cover`가 없는 글** → 표지는 제목에서 만든 문구로 채워지고 빈 칸이 되지 않아야 한다. (Task 2 `coverText` 테스트, Task 4 e2e)
2. **글이 0편인 주제** → 첫 화면 칸은 "아직 글이 없어요"를 보이고, 드롭다운은 0을 보이고, `/topics/<id>`는 빈 표 안내와 함께 빌드돼야 한다. (Task 2 `countByTopic`/`latestByTopic` 테스트, Task 7 e2e)
3. **진행 중 시리즈가 없음** → 첫 화면 시리즈 띠가 아예 렌더링되지 않아야 한다. (Task 2 `pickActiveSeries` 테스트)
4. **번역 글인데 `source`가 없음 / 없는 시리즈를 가리킴** → 빌드가 분명한 오류 메시지로 실패해야 한다. (Task 2 스키마 테스트)
5. **폭 375px 휴대폰** → 페이지 전체 가로 스크롤 없이 mono 줄만 가로로 밀려야 한다. (Task 3 e2e)

---

## File Structure

```
astro.config.mjs            site, integrations(mdx, sitemap), markdown.shikiConfig
package.json                scripts: dev, build(astro build && pagefind --site dist), preview, test, test:e2e
vitest.config.ts / playwright.config.ts / tsconfig.json
src/site.config.ts          SITE 상수 (미정 값 자리표시자)
src/content.config.ts       posts, series 컬렉션 + 스키마
src/content/posts/*.mdx     예시 글
src/content/series.yaml     시리즈 메타
src/lib/topics.ts           TOPICS 표, TopicId
src/lib/posts.ts            순수 함수 (정렬·선택·번호·읽는 시간·표지 문구·시리즈)
src/lib/content.ts          getCollection → PostMeta/SeriesMeta 변환 (Astro 의존)
src/lib/format.ts           날짜 포맷
src/styles/tokens.css       CSS 변수 / global.css 기본 타이포
src/layouts/BaseLayout.astro, PostLayout.astro
src/components/             SiteHeader, Footer, TopicPill, Cover, LeadPost, SeriesBand, TopicColumns,
                            PostTable, Toc, SourceBox, TranslatorNote, SeriesNav, Giscus, SearchDialog
src/scripts/header.ts, toc.ts, search.ts
src/pages/                  index, posts/index, posts/[slug], topics/[topic], series/index,
                            series/[slug], about.mdx, rss.xml.ts
public/giscus-theme.css
tests/unit/*.test.ts, tests/e2e/*.spec.ts
README.md                   글 쓰기·배포·도메인 연결 방법
```

---

### Task 1: 프로젝트 뼈대, 디자인 토큰, 테스트 환경

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/site.config.ts`, `src/styles/tokens.css`, `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`(임시), `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Produces:
  - `SITE: { title: 'soggiebun'; tagline: 'DEV NOTES · SINCE 2026'; description: string; url: string /* 자리표시자 'https://blog.example.com' */; threads: 'https://www.threads.com/@capt.soggiebun'; github: string | null; giscus: { repo: string; repoId: string; category: string; categoryId: string } | null }` (`src/site.config.ts`)
  - `BaseLayout` props: `{ title?: string; description?: string; activeNav?: 'posts' | 'series' | 'about' }` — `<head>`(폰트, 메타, RSS link), slot. 헤더·푸터는 Task 3에서 끼워 넣는다.
  - CSS 변수: `--paper --ink --rule --hover --serif --mono --sans`, `--topic-<id>-cover-bg/-cover-fg/-pill-bg/-pill-fg/-dot`(Task 2의 TOPICS와 같은 값)
  - npm scripts: `dev`, `build`(= `astro build && pagefind --site dist`), `preview`, `test`(vitest run), `test:e2e`(playwright test, webServer = `npm run build && npm run preview`)

- [ ] **Step 1:** `npm create astro@latest`(빈 템플릿, TypeScript strict) 후 `@astrojs/mdx @astrojs/sitemap @astrojs/rss pagefind vitest @playwright/test`와 SUIT 폰트 설치, `npx playwright install chromium`.
- [ ] **Step 2: 실패하는 smoke 테스트 작성** `tests/e2e/smoke.spec.ts`

```ts
test('첫 화면이 미색 배경과 한국어 문서로 뜬다', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(255, 247, 244)');
});
```

- [ ] **Step 3:** `npm run test:e2e` → FAIL(배경색 불일치) 확인.
- [ ] **Step 4:** `tokens.css`·`global.css`·`BaseLayout.astro`·`site.config.ts` 작성, 임시 `index.astro`가 `BaseLayout` 사용.
- [ ] **Step 5:** `npm run build && npm run test:e2e` → PASS.
- [ ] **Step 6:** 커밋 `chore: Astro 뼈대와 디자인 토큰, 테스트 환경`

---

### Task 2: 콘텐츠 스키마, 주제 표, 목록 규칙 함수, 예시 글

**Files:**
- Create: `src/lib/topics.ts`, `src/lib/posts.ts`, `src/lib/format.ts`, `src/lib/content.ts`, `src/content.config.ts`, `src/content/series.yaml`, `src/content/posts/*.mdx`(예시), `tests/unit/posts.test.ts`, `tests/unit/format.test.ts`, `tests/unit/schema.test.ts`

**Interfaces:**
- Produces (`src/lib/topics.ts`):
  - `type TopicId = 'study' | 'devlog' | 'translation' | 'essay'`
  - `TOPICS: readonly Topic[]` 순서 고정(공부 기록, 개발기, 번역, 생각), `Topic = { id; label; coverBg; coverFg; pillBg; pillFg; dot }`

    | id | label | coverBg | coverFg | pillBg | pillFg | dot |
    |---|---|---|---|---|---|---|
    | study | 공부 기록 | #2f3a8f | #dcdff4 | #dcdff4 | #2f3a8f | #2f3a8f |
    | devlog | 개발기 | #d9381e | #fbe3dc | #fbe3dc | #d9381e | #d9381e |
    | translation | 번역 | #0f3d30 | #cfe3dc | #cfe3dc | #0f3d30 | #0f3d30 |
    | essay | 생각 | #f2cf6b | #4a3808 | #f2cf6b | #4a3808 | #4a3808 |
  - `getTopic(id: TopicId): Topic`
- Produces (`src/lib/posts.ts`, Astro 비의존):
  - `PostMeta = { slug: string; title: string; description: string; topic: TopicId; date: Date; cover?: string; series?: string; seriesOrder?: number; featured: boolean; draft: boolean; readingMinutes: number; source?: { title: string; url: string; site: string; translatedAt: string } }`
  - `SeriesMeta = { slug: string; title: string; description: string; status: 'ongoing' | 'complete' }`
  - `visiblePosts(posts: PostMeta[], includeDrafts: boolean): PostMeta[]`
  - `sortByDateDesc(posts: PostMeta[]): PostMeta[]` (같은 날짜면 slug 오름차순)
  - `pickLead(posts: PostMeta[]): PostMeta | null`
  - `latestByTopic(posts: PostMeta[], n?: number /* 3 */): Record<TopicId, PostMeta[]>`
  - `countByTopic(posts: PostMeta[]): Record<TopicId, number>`
  - `numberPosts(posts: PostMeta[]): Array<PostMeta & { no: number }>` (가장 오래된 글 = 1, 결과는 최신순)
  - `readingMinutes(text: string): number`
  - `coverText(post: Pick<PostMeta, 'title' | 'cover'>): string`
  - `seriesPosts(posts: PostMeta[], seriesSlug: string): PostMeta[]` (seriesOrder 오름차순)
  - `pickActiveSeries(series: SeriesMeta[], posts: PostMeta[]): { series: SeriesMeta; posts: PostMeta[] } | null`
  - `seriesNeighbors(posts: PostMeta[], slug: string): { index: number; total: number; prev: PostMeta | null; next: PostMeta | null } | null`
- Produces (`src/lib/format.ts`): `formatDate(d: Date, style: 'long' | 'short' | 'md'): string` → `'2026.12.05' | '26.12.05' | '12.05'` (Asia/Seoul 기준)
- Produces (`src/lib/content.ts`): `getPosts(): Promise<PostMeta[]>`(빌드에선 draft 제외, `import.meta.env.DEV`면 포함, 최신순), `getSeries(): Promise<SeriesMeta[]>`, `getPostEntry(slug: string)`
- 스키마 (`src/content.config.ts`): posts = `glob({ pattern: '**/*.mdx', base: './src/content/posts' })`, 필드는 스펙 5.2 frontmatter 그대로, `series`는 `reference('series')`, `topic === 'translation'`이면 `source` 필수(superRefine, 메시지 `"번역 글에는 source가 필요해요"`). series = `file('src/content/series.yaml')`.

- [ ] **Step 1: 실패하는 단위 테스트 작성** `tests/unit/posts.test.ts` — 테스트용 `make(overrides)` 헬퍼로 PostMeta 생성.

```ts
test('pickLead: featured 중 최신, 없으면 최신 글, 글이 없으면 null', ...)
  // featured 2편(11.01, 11.20)+일반 12.05 → '11.20' 글 / featured 없음 → 12.05 글 / [] → null
test('latestByTopic: 주제마다 최신 3편, 글 없는 주제는 빈 배열', ...)
  // essay 0편 → result.essay toEqual([]); study 5편 → 길이 3, 첫 글이 최신
test('countByTopic: 네 주제 키가 항상 있다', ...)  // toEqual({study:2, devlog:0, translation:1, essay:0})
test('numberPosts: 가장 오래된 글이 1번, 결과는 최신순', ...)  // 3편 → no [3,2,1]
test('visiblePosts: draft는 includeDrafts=false면 빠진다', ...)
test('readingMinutes: 한글 500자=1분, 영어 200단어=1분, 코드블록 제외, 최소 1', ...)
  // '가'.repeat(1500) → 3 / 'word '.repeat(400) → 2 / '' → 1 / '```\n'+'x '.repeat(5000)+'\n```' → 1
test('coverText: cover가 있으면 그대로, 없으면 제목의 콜론 앞부분, 16자 넘으면 15자+…', ...)
  // {title:'React 공식 문서: You…'} → 'React 공식 문서' / {title:'가'.repeat(20)} → '가'.repeat(15)+'…' / {cover:'Effect\n없이.'} → 'Effect\n없이.'
test('pickActiveSeries: 진행 중 시리즈 중 최근 글이 가장 최신인 것, 없으면 null', ...)
  // ongoing A(마지막 11.16), ongoing B(마지막 12.01), complete C(12.05) → B / ongoing 없음 → null / 글 0편인 ongoing만 → null
test('seriesNeighbors: 순서와 이전·다음, 시리즈 밖 글이면 null', ...)
  // 3편 중 2번째 → {index:2,total:3,prev:1편,next:3편} / 첫 글 → prev null
```

  `tests/unit/format.test.ts`: `formatDate(new Date('2026-12-05T00:00:00+09:00'), 'long'|'short'|'md')` → `'2026.12.05'`, `'26.12.05'`, `'12.05'`.

  `tests/unit/schema.test.ts`: `content.config.ts`에서 posts 스키마의 zod 객체를 `postSchema`로 export 해 두고 직접 파싱 — `topic:'translation'`에 source 없음 → 실패 & 메시지에 `source` 포함 / `topic:'essay'` source 없음 → 성공. (`reference()`는 테스트에서 `z.string()`로 대체할 수 있게 `postSchemaFor(seriesRef)` 팩토리로 만든다.)
- [ ] **Step 2:** `npm test` → 함수 미정의로 FAIL 확인.
- [ ] **Step 3:** `topics.ts`, `format.ts`, `posts.ts`, `content.config.ts`, `content.ts` 구현.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: 예시 콘텐츠** — `series.yaml`에 `react-docs`(ongoing, "React 공식 문서 번역"), `building-this-blog`(ongoing, "블로그를 직접 만들기"). 예시 글: 공부 기록 1, 개발기 2(시리즈 `building-this-blog` 1·2편), 번역 2(시리즈 `react-docs` 1·2편, 2편은 `featured: true`, `cover: "Effect\n없이."`, `source` 포함), 생각 1(cover 없음), draft 1편. 본문에 h2 2개 이상과 코드 블록 1개(번역 2편).
- [ ] **Step 6:** `npm run build` 성공 확인. 일부러 번역 글 하나의 `source`를 지우고 빌드 → `번역 글에는 source가 필요해요` 오류로 실패하는지 확인 후 되돌림.
- [ ] **Step 7:** 커밋 `feat: 콘텐츠 스키마와 목록 규칙 함수, 예시 글`

---

### Task 3: 헤더(Topics 드롭다운·숨김)와 푸터

**Files:**
- Create: `src/components/SiteHeader.astro`, `src/components/Footer.astro`, `src/components/TopicPill.astro`, `src/scripts/header.ts`, `tests/e2e/header.spec.ts`
- Modify: `src/layouts/BaseLayout.astro`(헤더·푸터 삽입)

**Interfaces:**
- Consumes: `TOPICS`, `getPosts`, `countByTopic`, `SITE`
- Produces: `TopicPill` props `{ topic: TopicId }`(옅은 배경 + 진한 글자, mono) — Task 4~8에서 사용. `SiteHeader` props `{ activeNav?: 'posts' | 'series' | 'about' }`.
- 마크업 약속(e2e가 의존): 헤더 `header.site-header`, 숨김 상태 클래스 `is-collapsed`, 드롭다운 버튼 `button[aria-controls="topics-menu"]`(`aria-expanded`), 메뉴 `#topics-menu`, 전체 개수 `[data-testid="total-count"]`, 가로 스크롤 되는 mono 줄 래퍼 `.site-header__links-scroll`, 메뉴 칸 링크 텍스트 `글`, `시리즈`, `소개`, `⌕ 검색`(버튼, `data-search-open`), `Threads ↗`.

구성은 스펙 4.2 그대로: 로고 줄(세리프 `soggiebun` + mono `DEV NOTES · SINCE 2026`, 햄버거 없음) / mono 줄(위아래 1px `#000`): 왼쪽 `Topics ▾` + 전체 글 수, 드롭다운엔 주제 4개만(색 점·이름·글 수, hover 시 pillBg). 오른쪽 칸들(세로선 구분, hover·현재 페이지 `--hover`, 마지막 Threads 칸 검정 배경·미색 글자, 새 탭). 푸터: `© 2026 soggiebun` + GitHub(값 있을 때만)·Threads·RSS.

- [ ] **Step 1: 실패하는 e2e 작성** `tests/e2e/header.spec.ts`

```ts
test('Topics 드롭다운엔 주제 4개만 있고 고르면 주제 목록으로 간다', ...)
  // 버튼 클릭 → aria-expanded="true", #topics-menu 링크 텍스트가 ['공부 기록','개발기','번역','생각']로 시작(글 수 포함), '전체' 없음
  // '번역' 클릭 → URL /topics/translation
test('Topics 옆에 전체 글 수가 보인다', ...)  // total-count 텍스트 === 예시 글 중 draft 제외 수('6')
test('Esc와 바깥 클릭으로 드롭다운이 닫힌다', ...)
test('아래로 스크롤하면 헤더가 숨고, 위로 올리면 나타난다. 드롭다운이 열려 있으면 숨지 않는다', ...)
test('햄버거 버튼이 없다', ...)  // header 안 button 중 aria-label에 '메뉴' 없음, .burger 0개
test('375px 폭에서 페이지 가로 스크롤이 없고 mono 줄만 가로 스크롤된다', ...)
  // viewport 375 → document.documentElement.scrollWidth <= 375, .site-header__links-scroll의 scrollWidth > clientWidth
test('Threads 링크가 새 탭으로 열린다', ...)  // href === SITE.threads, target="_blank", rel에 noopener
```

- [ ] **Step 2:** `npm run test:e2e -- header` → FAIL 확인.
- [ ] **Step 3:** 컴포넌트와 `header.ts`(드롭다운 토글·Esc·바깥 클릭, 스크롤 방향 감지로 `is-collapsed` 토글, 140px 이하에선 항상 보임) 구현.
- [ ] **Step 4:** e2e PASS 확인.
- [ ] **Step 5:** 커밋 `feat: Topics 드롭다운 헤더와 푸터`

---

### Task 4: 글 읽는 화면

**Files:**
- Create: `src/pages/posts/[slug].astro`, `src/layouts/PostLayout.astro`, `src/components/Cover.astro`, `src/components/SourceBox.astro`, `src/components/TranslatorNote.astro`, `src/components/Toc.astro`, `src/components/SeriesNav.astro`, `src/scripts/toc.ts`, `tests/e2e/post.spec.ts`
- Modify: `astro.config.mjs`(shiki 테마·파일 이름 transformer), `src/styles/global.css`(본문·코드 스타일)

**Interfaces:**
- Consumes: `getPosts`, `getPostEntry`, `getSeries`, `seriesPosts`, `seriesNeighbors`, `coverText`, `formatDate`, `TopicPill`
- Produces: `Cover` props `{ topic: TopicId; text: string; size: 'lead' | 'card' }` — Task 6에서 재사용. MDX에서 `<TranslatorNote>…</TranslatorNote>` 사용 가능(PostLayout이 components 맵으로 주입). 본문 컨테이너 `article[data-pagefind-body]`, 주제는 `data-pagefind-filter="topic"` 메타(Task 9가 의존).

구성은 스펙 4.4 그대로. 머리(표지 + 태그·세리프 제목·소개·`날짜 · N min read · 시리즈: 이름 n/N`), 번역이면 SourceBox(`원문` · site · "제목" ↗, `YYYY.MM 기준 원문을 옮겼어요. 원문이 바뀌었을 수 있어요.`), 본문 680px·SUIT 17px·줄간격 1.85·h2 세리프, 왼쪽 sticky 목차(h2/h3, 현재 위치 강조 `aria-current="true"`) + 시리즈 목록, 코드 블록 `#121212` 배경·DM Mono·```` ```jsx title="Form.jsx" ```` 면 오른쪽 위 파일 이름, 끝에 SeriesNav(이전·다음) → Giscus 자리(Task 5).

- [ ] **Step 1: 실패하는 e2e 작성** `tests/e2e/post.spec.ts`

```ts
test('번역 글: 원문 상자에 링크와 기준 월이 있다', ...)  // a[href=source.url] 보임, '2026.11 기준' 텍스트
test('번역이 아닌 글엔 원문 상자가 없다', ...)
test('cover 없는 글도 표지 문구가 비어 있지 않다', ...)  // 생각 예시 글 → [data-testid=cover-text] 텍스트 길이 > 0
test('목차에 h2가 나오고 스크롤하면 현재 항목이 강조된다', ...)
test('시리즈 글: n/N 표시와 이전·다음 링크', ...)  // react-docs 2편 → '2/2', 이전=1편 링크, 다음 없음
test('역자 주와 코드 블록 파일 이름이 렌더링된다', ...)
test('draft 글 주소는 빌드에 없다', ...)  // 응답 404
```

- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현. (`getStaticPaths`는 `getPosts()` 기반이라 draft 제외가 자동으로 따라온다.)
- [ ] **Step 4:** PASS 확인.
- [ ] **Step 5:** 커밋 `feat: 글 읽는 화면`

---

### Task 5: giscus 댓글

**Files:**
- Create: `src/components/Giscus.astro`, `public/giscus-theme.css`, `tests/e2e/giscus.spec.ts`, `tests/unit/giscus.test.ts`
- Modify: `src/layouts/PostLayout.astro`(SeriesNav 아래 삽입)

**Interfaces:**
- Consumes: `SITE.giscus`
- 설정: `data-mapping="pathname"`, `data-lang="ko"`, `data-reactions-enabled="1"`, `data-input-position="top"`, `data-theme` = `${SITE.url}/giscus-theme.css`(배포 도메인에서만 적용, 로컬에선 `light`로 대체), `loading="lazy"`.
- `Giscus` props `{ config: SITE['giscus']; siteUrl: string }` — PostLayout이 `SITE.giscus`를 넘긴다. `config`가 `null`이면 아무것도 렌더링하지 않는다.

- [ ] **Step 1: 실패하는 테스트** — e2e: 기본 설정(`giscus: null`)에서 글 화면에 `script[src*="giscus.app"]`가 0개. 단위(`tests/unit/giscus.test.ts`, Astro Container API `experimental_AstroContainer`로 렌더링): 값이 있는 `config`를 넘기면 결과 HTML에 `src="https://giscus.app/client.js"`, `data-mapping="pathname"`, `data-lang="ko"`가 있고, `config: null`이면 빈 문자열.
- [ ] **Step 2:** FAIL 확인 → **Step 3:** 구현(`giscus-theme.css`는 giscus 커스텀 테마 변수로 paper/ink/rule/mono 반영) → **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: giscus 댓글 (설정 있을 때만)`

---

### Task 6: 첫 화면

**Files:**
- Create: `src/components/LeadPost.astro`, `src/components/SeriesBand.astro`, `src/components/TopicColumns.astro`, `tests/e2e/home.spec.ts`, `tests/unit/components.test.ts`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `getPosts`, `getSeries`, `pickLead`, `pickActiveSeries`, `latestByTopic`, `countByTopic`, `Cover`, `TopicPill`, `formatDate`
- 마크업 약속: `[data-section="lead"]`, `[data-section="series"]`, `[data-section="topics"]`, 칸마다 `[data-topic="<id>"]`.

스펙 4.3 그대로: ① 대표 글(Cover lead + 태그·세리프 제목·소개·날짜·읽는 시간) ② 시리즈 검은 띠(이름·설명·`Series · N편`, 편 목록 01/02…) — `pickActiveSeries`가 null이면 섹션 자체를 렌더링하지 않음 ③ 주제별 4칸(태그·글 수·최신 3편 `MM.DD · N min`, `○○ 전체 →`, 0편이면 "아직 글이 없어요"), 섹션 제목 `주제별 최신 글` + `전체 N편 보기 →`. 좁은 화면에서 4칸은 세로로 쌓인다.

- [ ] **Step 1: 실패하는 e2e**

```ts
test('대표 글은 featured 글이다', ...)  // lead 제목 === 번역 2편 제목
test('시리즈 띠는 가장 최근 글이 붙은 진행 중 시리즈다', ...)  // 예시 데이터 기준 기대 시리즈 이름
test('주제 4칸이 순서대로 있고 각 칸 최대 3편', ...)  // data-topic 순서 ['study','devlog','translation','essay']
test('전체 N편 보기 링크가 /posts로 간다', ...)
```

  단위(`tests/unit/components.test.ts`, Astro Container API): `TopicColumns`에 `essay: []`, 개수 0을 넘기면 essay 칸에 `아직 글이 없어요`와 `0`이 보인다.

- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 첫 화면 (대표 글·시리즈·주제별 최신 글)`

---

### Task 7: 글 번호 표와 주제별 목록

**Files:**
- Create: `src/components/PostTable.astro`, `src/pages/posts/index.astro`, `src/pages/topics/[topic].astro`, `tests/e2e/archive.spec.ts`

**Interfaces:**
- Consumes: `getPosts`, `numberPosts`, `TOPICS`, `TopicPill`, `formatDate`
- `PostTable` props `{ rows: Array<PostMeta & { no: number }> }`; 열 `No. │ 주제 │ 제목 │ 날짜('short')`, 번호는 전체 기준(주제 페이지에서도 전체 번호 유지), 페이지 나누기 없음. 빈 배열이면 "아직 글이 없어요".
- `/topics/[topic]`의 `getStaticPaths`는 **TOPICS 4개 전부**를 만든다(글이 0편이어도).

- [ ] **Step 1: 실패하는 e2e**

```ts
test('/posts: 모든 글이 최신순, 첫 행 번호 = 전체 글 수', ...)
test('/topics/translation: 번역 글만, 번호는 전체 기준 유지', ...)
test('네 주제 페이지가 모두 열리고 행 수가 주제별 글 수와 같다', ...)
test('헤더의 글 칸이 /posts에서 현재 페이지로 표시된다', ...)  // aria-current="page"
```

  예시 글엔 0편 주제가 없으므로, 빈 상태는 `tests/unit/components.test.ts`에 추가: `PostTable`에 `rows: []` → `아직 글이 없어요`.
- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 글 번호 표와 주제별 목록`

---

### Task 8: 시리즈 페이지와 소개

**Files:**
- Create: `src/pages/series/index.astro`, `src/pages/series/[slug].astro`, `src/pages/about.mdx`, `tests/e2e/series-about.spec.ts`
- Modify: `src/components/SeriesBand.astro`(목록 페이지에서도 쓰도록 `variant: 'home' | 'list'` prop 추가)

**Interfaces:**
- Consumes: `getSeries`, `seriesPosts`, `SeriesBand`
- `/series`: 진행 중 먼저, 그다음 완결. 시리즈마다 `SeriesBand`(이름·설명·`진행 중`/`완결`·편 목록 링크). 글 0편 시리즈는 목록에서 뺀다.
- `/about`: `BaseLayout` 사용, 짧은 소개(사용자가 나중에 채울 자리표시 문단) + Threads·GitHub 링크.

- [ ] **Step 1: 실패하는 e2e** — `/series`에 두 시리즈와 상태 라벨, 편 링크 클릭 시 글로 이동 / `/series/react-docs`에 2편 순서대로 / `/about`에 Threads 링크.
- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** PASS.
- [ ] **Step 5:** 커밋 `feat: 시리즈 페이지와 소개`

---

### Task 9: 검색 (Pagefind, ⌘K)

**Files:**
- Create: `src/components/SearchDialog.astro`, `src/scripts/search.ts`, `tests/e2e/search.spec.ts`
- Modify: `src/layouts/BaseLayout.astro`(대화상자 삽입)

**Interfaces:**
- Consumes: 헤더의 `[data-search-open]` 버튼, 글 화면의 `data-pagefind-body`·`data-pagefind-filter="topic"`
- `<dialog id="search-dialog">` 안에 Pagefind Default UI(`/pagefind/pagefind-ui.js`, 처음 열 때 동적 로드)를 마운트하고 CSS 변수로 paper/ink/mono에 맞춘다. 열기: 버튼, `⌘K`/`Ctrl+K`. 닫기: Esc, 바깥 클릭. 열리면 입력창에 포커스.

- [ ] **Step 1: 실패하는 e2e**

```ts
test('검색 버튼과 Ctrl+K로 검색창이 열리고 입력창에 포커스가 간다', ...)
test('번역 글 본문 단어로 검색하면 그 글이 결과에 나온다', ...)  // 예시 번역 글 본문의 고유 단어
test('Esc로 닫힌다', ...)
```

- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** `npm run build`(pagefind 색인 포함) 후 PASS.
- [ ] **Step 5:** 커밋 `feat: Pagefind 검색 대화상자`

---

### Task 10: RSS, 사이트맵, 배포 안내

**Files:**
- Create: `src/pages/rss.xml.ts`, `README.md`, `tests/e2e/feeds.spec.ts`
- Modify: `astro.config.mjs`(sitemap 확인)

**Interfaces:**
- Consumes: `getPosts`, `SITE`
- RSS: 제목 `SITE.title`, 항목 = draft 제외 전 글(title, description, pubDate, link `/posts/<slug>/`).

- [ ] **Step 1: 실패하는 e2e** — `/rss.xml` 200·`<item>` 수 = 공개 글 수 / `/sitemap-index.xml` 200 / 첫 화면 `<head>`에 `link[rel=alternate][type="application/rss+xml"]`.
- [ ] **Step 2:** FAIL → **Step 3:** 구현.
- [ ] **Step 4:** `README.md` 작성: 글 쓰는 법(frontmatter 예시 = 스펙 5.2, `<TranslatorNote>`, 코드 블록 `title=`), 시리즈 추가법, `src/site.config.ts`에서 채울 값 목록(도메인·GitHub·giscus), Cloudflare Pages 설정(빌드 명령 `npm run build`, 출력 `dist`, `NODE_VERSION=24`), 서브도메인 연결 절차(Custom domains → DNS에 `CNAME <서브도메인> → <프로젝트>.pages.dev`), giscus 설정(저장소 공개 + Discussions 켜기 + giscus 앱 설치 + `Announcements` 형식 카테고리).
- [ ] **Step 5:** `npm test && npm run test:e2e` 전체 PASS.
- [ ] **Step 6:** 커밋 `feat: RSS와 사이트맵, 배포 안내`
