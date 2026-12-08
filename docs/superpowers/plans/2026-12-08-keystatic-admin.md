# 웹 글쓰기 편집기(Keystatic) 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 배포된 `https://blog.soggiebun.com/keystatic`에서 GitHub로 로그인해 MDX 글을 쓰고, 이미지 폭·정렬을 고르고, 저장하면 `main`에 커밋되어 자동 배포되게 한다.

**Architecture:** Astro 사이트에 `@keystatic/astro`를 붙인다. 글 페이지·OG 이미지·피드는 계속 빌드 때 만들어지고(prerender), 서버로 도는 경로는 `/keystatic/**`, `/api/keystatic/**`뿐이다. 배포는 `@astrojs/cloudflare` 어댑터로 Cloudflare Workers(정적 파일 + Worker)다.

**Tech Stack:** Astro 7, `@astrojs/mdx`, `@keystatic/core` 0.6.x, `@keystatic/astro` 6.x, `@astrojs/react` 7.x + React 19, `@astrojs/cloudflare` 14.x, wrangler 4, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-keystatic-admin-design.md` (반드시 함께 읽는다). 시험판 브랜치 `spike/keystatic`(워크트리 `../soggiebun-blog-spike`)는 참고용이며 코드를 그대로 가져오지 않는다.

## Global Constraints

- 모든 답변·커밋 메시지 본문·문서는 한국어. 코드·식별자·경로는 원문.
- 커밋 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- 글 페이지, 목록, 피드, 사이트맵, OG 이미지는 정적(prerender)으로 남는다. 서버 경로는 `/keystatic/**`, `/api/keystatic/**`만.
- Keystatic 코드는 고치지 않는다(포크·patch-package 금지). 설정과 콘텐츠 컴포넌트만 쓴다.
- 이미지 폭 값: `full` | `75` | `50` (기본 `full`). 정렬 값: `center` | `left` | `right` (기본 `center`).
- 이미지 저장 경로: `public/images/posts/<글 파일 이름>/`, 본문 주소 `/images/posts/<글 파일 이름>/<파일>`.
- 새 글의 `draft` 기본값 `true`.
- 사이트 주소 `https://blog.soggiebun.com`. 저장소 `soggiebun/soggiebun-blog`(비공개).
- 비밀값(`KEYSTATIC_*`)은 커밋하지 않는다. 로컬은 `.dev.vars`/`.env`(gitignore).
- 작업 끝에 `npm test`, `npm run test:e2e`가 모두 통과해야 한다.

## Review Focus

1. **편집기로 저장한 번역 아닌 글**(`source: {}`가 들어감)이 빌드를 깨지 않아야 한다 → Task 1 테스트.
2. **`source`를 일부만 채운 번역 글**은 지금처럼 빌드에서 걸려야 한다(빈 객체만 "없음" 취급) → Task 1 테스트.
3. **한 줄 `<TranslatorNote>`가 새로 들어오면** 편집기에서 그 글이 안 열린다 → Task 2의 저장소 전체 검사 테스트.
4. **`trailingSlash: 'ignore'` 이후 `/posts/x`(슬래시 없음)로 들어온 요청**의 canonical이 여전히 `/posts/x/`여야 한다 → Task 4 E2E.
5. **`/keystatic`이 검색에 노출**(robots·사이트맵·헤더) → Task 7 테스트.

## 시험판에서 알게 된 요령 (2026-12-08)

이 대화 밖에서는 알 수 없는 것들이다. 같은 시행착오를 반복하지 않게 적어 둔다.

- **편집기 주소는 끝에 `/`를 붙이지 않는다.** `/keystatic/collection/posts/item/<slug>/`는 Keystatic 안에서 Not found가 된다. `/keystatic/collection/posts/item/<slug>`로 연다.
- **Playwright로 편집기 조작하기** (Task 4 확인, Task 5 왕복 저장):
  - Playwright 스크립트는 ESM이면 `NODE_PATH`가 안 먹는다. 프로젝트 안(예: 커밋하지 않을 `.spike/` 폴더, 끝나면 삭제)에 두고 실행한다.
  - 편집기 UI는 영어다. 저장 버튼 `getByRole('button', { name: /^Save$/ })`, 내용이 바뀌면 상단에 `Unsaved` 표시.
  - frontmatter 입력칸은 설정의 라벨로 찾는다(`getByLabel('요약')`). 값을 실제로 바꿔야 저장된다(바꿨다 되돌리면 저장할 게 없다).
  - 본문 블록 넣기: 툴바 오른쪽 `+ ▾` 버튼 → 컴포넌트 라벨 클릭 → 블록의 `Edit` 버튼 → 대화상자. 이미지 파일은 `Choose file`을 누를 때 생기는 파일 선택 창으로 넣는다(`page.waitForEvent('filechooser')`). select는 대화상자 안의 버튼 → `getByRole('option')`. 마지막에 `Done`.
  - 본문 편집 영역은 `[contenteditable=true]`. 목록 끝에서 Enter 한 번은 새 목록 항목이 된다(두 번 눌러 빠져나온다).
- **Keystatic 저장 형식(실측):** 따옴표 제거, 키 순서는 설정의 필드 순서, `featured: false` 항상 기록, 빈 `source`는 `source: {}`, `cover`의 줄바꿈은 `|-` 블록 문자열, 목록 `-` → `*`, frontmatter 뒤 빈 줄 제거, 줄바꿈 LF, wrapper 컴포넌트 안 내용은 2칸 들여쓰기. 코드 블록 `title="…"`와 여러 줄 `TranslatorNote`는 유지. `Figure`는 `<Figure src="…" alt="…" width="50" align="right" caption="…" />` 한 줄로 저장.
- **어댑터 관련 실측:** `@astrojs/cloudflare` 14.x는 기본으로 workerd에서 prerender해서 `@resvg/resvg-js` 네이티브 모듈 때문에 빌드가 실패한다 → `prerenderEnvironment: 'node'`로 빌드 성공. 개발 서버는 이 옵션을 줘도 의존성 사전 번들 단계에서 같은 `@resvg` 오류로 멈췄다. 어댑터가 만든 `wrangler.json`에는 `SESSION` KV, `IMAGES` 바인딩이 들어 있었다.
- **npm 설치 경고:** `workerd`, `esbuild`의 설치 스크립트가 `allowScripts`에 없어 실행되지 않았다는 경고가 나온다. 빌드는 그 상태로도 됐다. 개발 서버나 `wrangler dev`가 이상하면 이것부터 의심한다.
- **메모리:** 이 컴퓨터는 메모리가 빠듯해서, 띄워 둔 개발 서버가 시스템에 의해 강제 종료된 적이 있다. 개발 서버·preview는 확인이 끝나면 바로 끈다.
- **시험판 위치:** `../soggiebun-blog-spike`(브랜치 `spike/keystatic`). `keystatic.config.tsx`, `src/components/Figure.astro`, `.spike/*.mjs`(Playwright 스크립트)를 참고할 수 있다. 코드는 그대로 가져오지 않는다.

---

## 파일 구조

| 파일 | 역할 | 작업 |
|---|---|---|
| `src/lib/schema.ts` | 빈 `source` 처리 | Task 1 |
| `tests/unit/content-format.test.ts` | 모든 글의 MDX 형식 규칙 검사 | Task 2 (신규) |
| `src/components/Figure.astro` | 본문 이미지 블록 렌더링 | Task 3 (신규) |
| `src/layouts/PostLayout.astro` | MDX `components`에 `Figure` 추가 | Task 3 |
| `src/lib/series-options.ts` | `series.yaml` → 편집기 선택지 | Task 4 (신규) |
| `keystatic.config.tsx` | 편집기 설정 | Task 4 (신규), Task 7 |
| `astro.config.mjs` | 통합·어댑터·trailingSlash·사이트맵 필터 | Task 4, 6, 7 |
| `src/lib/editor.ts` | 편집기 경로 판별, 응답 헤더 | Task 7 (신규) |
| `src/middleware.ts` | 편집기 경로에 noindex 헤더 | Task 7 (신규) |
| `src/lib/seo.ts` | `robotsTxt`에 `Disallow` 추가 | Task 7 |
| `public/_headers` | pages.dev → workers.dev 규칙 | Task 6 |
| `tests/e2e/dist-counts.ts`, `giscus.spec.ts`, `seo-crawl.spec.ts` | `dist` → `dist/client` | Task 6 |
| `package.json` | 의존성, `build` 스크립트 | Task 4, 6 |
| `src/site.config.ts` | `url` | Task 7 |
| `README.md` | 글쓰기·배포·도메인·댓글 안내 | Task 2, 8 |

---

### Task 1: 빈 `source`를 "없음"으로 받는 스키마

**Files:**
- Modify: `src/lib/schema.ts`
- Test: `tests/unit/schema.test.ts`

**Interfaces:**
- Produces: `postSchemaFor(seriesRef)` 시그니처 불변. `source: {}`는 파싱 결과에서 `source: undefined`.

- [x] **Step 1: 실패하는 테스트 추가** (`tests/unit/schema.test.ts`, 기존 `base`, `source` 재사용)

```ts
test('번역 아닌 글의 빈 source({})는 없는 것으로 본다', () => {
  const r = schema.safeParse({ ...base, source: {} });
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.source).toBeUndefined();
});

test('번역 글의 빈 source({})는 source 없음 오류', () => {
  const r = schema.safeParse({ ...base, topic: 'translation', source: {} });
  expect(r.success).toBe(false);
  if (!r.success) expect(r.error.issues.map((i) => i.message)).toContain('번역 글에는 source가 필요해요');
});

test('source를 일부만 채우면 실패한다', () => {
  expect(schema.safeParse({ ...base, topic: 'translation', source: { title: 'T' } }).success).toBe(false);
});
```

- [x] **Step 2: 실패 확인** — `npx vitest run tests/unit/schema.test.ts` → 새 테스트 첫째·둘째 FAIL.
- [x] **Step 3: 구현** — `source`를 `z.preprocess`로 감싸, 키가 하나도 없는 객체면 `undefined`로 바꾼다. 나머지 규칙(`superRefine`)은 그대로.
- [x] **Step 4: 통과 확인** — `npx vitest run tests/unit/schema.test.ts` → 전부 PASS. `npm test` 전체 PASS.
- [x] **Step 5: 커밋** — `fix: 빈 source 객체는 source 없음으로 처리`

---

### Task 2: 역자 주는 여러 줄 형식만 허용

**Files:**
- Create: `tests/unit/content-format.test.ts`
- Modify: `src/content/posts/you-might-not-need-an-effect.mdx`, `README.md` (글 쓰는 법의 `TranslatorNote` 예시)

**Interfaces:**
- Produces: `tests/unit/content-format.test.ts` — Task 5가 같은 파일에 검사를 추가한다.

- [x] **Step 1: 실패하는 테스트** — `src/content/posts/*.mdx`를 모두 읽어, 같은 줄에 `<TranslatorNote>`와 `</TranslatorNote>`가 함께 있거나 `<TranslatorNote>` 뒤에 같은 줄에 글자가 이어지는 파일이 없어야 한다.

```ts
test('TranslatorNote는 여닫는 태그가 각자 한 줄에 있다', () => {
  const bad = posts().filter(([, src]) => /<TranslatorNote>[^\r\n]/.test(src)).map(([f]) => f);
  expect(bad).toEqual([]);
});
```
(`posts()`는 `[파일 이름, 내용][]`을 돌려주는 테스트 파일 안의 작은 도우미.)

- [x] **Step 2: 실패 확인** — `npx vitest run tests/unit/content-format.test.ts` → FAIL, `you-might-not-need-an-effect.mdx`가 목록에 나옴.
- [x] **Step 3: 글 고치기** — 해당 글의 역자 주를 여는 태그 / 내용 / 닫는 태그 세 줄로. README 예시도 같은 형식으로 바꾸고 "편집기에서 열리려면 여러 줄로 쓴다"는 한 줄을 붙인다.
- [x] **Step 4: 통과 확인** — 단위 테스트 PASS. `npm run build` 후 `dist/posts/you-might-not-need-an-effect/index.html`에 `class="translator-note"`가 있고 내용 문장이 `<p>` 안에 있다.
- [x] **Step 5: 커밋** — `fix: 역자 주를 여러 줄 형식으로 통일하고 검사 추가`

---

### Task 3: `Figure` 이미지 블록 컴포넌트

**Files:**
- Create: `src/components/Figure.astro`
- Modify: `src/layouts/PostLayout.astro` (`<Content components={{ TranslatorNote, Figure }} />`)
- Test: `tests/unit/components.test.ts`

**Interfaces:**
- Produces: `Figure` props `{ src: string; alt: string; width?: 'full' | '75' | '50'; align?: 'center' | 'left' | 'right'; caption?: string }`. Task 4의 콘텐츠 컴포넌트 이름 `Figure`와 속성 이름이 이것과 같아야 한다.

- [x] **Step 1: 실패하는 테스트** (`AstroContainer.renderToString`, 기존 패턴)

```ts
describe('Figure', () => {
  it('폭·정렬을 data 속성으로, alt를 img에 넣는다', async () => {
    const html = await render(Figure, { src: '/images/posts/a/x.png', alt: '설명', width: '50', align: 'right' });
    expect(html).toContain('data-width="50"');
    expect(html).toContain('data-align="right"');
    expect(html).toMatch(/<img[^>]+alt="설명"/);
    expect(html).not.toContain('<figcaption');
  });
  it('기본값은 full·center, 캡션이 있으면 figcaption', async () => {
    const html = await render(Figure, { src: '/x.png', alt: 'a', caption: '캡션' });
    expect(html).toContain('data-width="full"');
    expect(html).toContain('data-align="center"');
    expect(html).toMatch(/<figcaption[^>]*>캡션<\/figcaption>/);
  });
});
```

- [x] **Step 2: 실패 확인** — `npx vitest run tests/unit/components.test.ts` → FAIL (모듈 없음).
- [x] **Step 3: 구현** — `<figure data-width data-align><img loading="lazy"><figcaption?></figure>`. 스타일: `75`/`50`은 해당 % 폭, `left`/`right`는 그쪽에 붙임, `center`는 가운데. **좁은 화면(기존 레이아웃의 모바일 기준 폭과 같은 미디어 쿼리)에서는 폭 100%.** 색·글자 크기는 기존 디자인 토큰(`src/styles`) 사용. `PostLayout`에 등록.
- [x] **Step 4: 통과 확인** — 단위 테스트 PASS.
- [x] **Step 5: 커밋** — `feat: 폭·정렬을 고르는 Figure 이미지 컴포넌트`

---

### Task 4: Keystatic 편집기 (로컬 저장)

**Files:**
- Create: `keystatic.config.tsx`, `src/lib/series-options.ts`, `tests/unit/series-options.test.ts`, `tests/e2e/editor.spec.ts`
- Modify: `astro.config.mjs`, `package.json`, `tests/e2e/seo-head.spec.ts`

**Interfaces:**
- Consumes: Task 3의 `Figure` 속성 이름.
- Produces: `seriesOptions(yamlText: string): { label: string; value: string }[]` — `series.yaml`의 각 항목을 `{ label: title, value: id }`로, 파일 순서 그대로. 빈 선택지("시리즈 없음", 값 `''`)는 넣지 않는다(설정 쪽에서 처리).
- Produces: `keystatic.config.tsx`의 기본 export. Task 7이 `storage`만 바꾼다.

- [x] **Step 1: 의존성 설치** — `npm install @keystatic/core @keystatic/astro @astrojs/react react react-dom`(+ 필요한 `@types/react`, `@types/react-dom` dev). 설치 후 `npm test` PASS 유지.
- [x] **Step 2: `seriesOptions` 실패하는 테스트**

```ts
test('series.yaml 항목을 title/id 선택지로 바꾼다', () => {
  const yaml = '- id: a\n  title: "에이"\n  description: d\n  status: ongoing\n- id: b\n  title: 비\n  description: d\n  status: complete\n';
  expect(seriesOptions(yaml)).toEqual([{ label: '에이', value: 'a' }, { label: '비', value: 'b' }]);
});
```
- [x] **Step 3: 실패 확인 후 구현** — YAML 파서는 이미 의존성에 있는 것을 쓰고, 없으면 `yaml` 패키지를 추가한다. 설정 파일에서는 `src/content/series.yaml?raw`로 읽어 넘긴다(브라우저 번들에서도 동작해야 하므로 `node:fs` 금지).
- [x] **Step 4: `keystatic.config.tsx` 작성** — 스펙 5.2 표와 5.3 그대로:
  - `storage: { kind: 'local' }`, `ui.brand.name: 'soggiebun 글쓰기'`
  - 컬렉션 `posts`: `path: 'src/content/posts/*'`, `format: { contentField: 'body' }`, `slugField: 'title'`, `entryLayout: 'content'`
  - 필드: `title`(`fields.slug`, 라벨 "제목"/"파일 이름(주소)", 파일 이름 설명 "영어 소문자·숫자·하이픈"), `description`(여러 줄, 길이 1~160), `topic`(select 4개), `date`(필수), `cover`(여러 줄), `series`(select: 맨 앞 `{ label: '없음', value: '' }` + `seriesOptions`, 빈 값이면 frontmatter에 안 쓰이는지 확인 — 쓰이면 Task 1처럼 스키마에서 `''`를 없음으로 처리하는 테스트·구현을 이 Task에 추가), `seriesOrder`(integer), `featured`(checkbox), `draft`(checkbox, 기본 `true`), `source`(object 4개 텍스트)
  - 본문 `fields.mdx`: 툴바 이미지 옵션은 Global Constraints의 경로 규칙; 컴포넌트 `TranslatorNote`(`wrapper`, 라벨 "역자 주"), `Figure`(`block`, 라벨 "이미지 (크기·위치)", 필드 `src`(image, 필수, 같은 경로 규칙), `alt`(필수), `width`, `align`, `caption`, `ContentView`로 폭·정렬 미리보기)
- [x] **Step 5: `astro.config.mjs`** — `react()`, `keystatic()`를 `mdx()` 앞에 추가. `trailingSlash: 'ignore'`로 변경(이유 주석 한 줄: Keystatic 경로가 슬래시 없는 주소를 쓴다).
  - **실제(2026-12-08):** 어댑터 없이는 Keystatic 서버 경로 때문에 `astro build`가 `NoAdapterInstalled`로 멈춘다. 그래서 Task 6 전까지 `astro.config.mjs`의 `devOnly()`로 `astro dev`에서만 Keystatic을 켠다. **Task 6에서 어댑터를 붙일 때 `devOnly`를 걷어낸다.**
  - **실제:** 시리즈 "없음"은 `series: ''`로 저장돼서, `schema.ts`에서 `''`를 없음으로 처리하고 `schema.test.ts`에 테스트를 추가했다.
- [x] **Step 6: E2E 추가** — `tests/e2e/seo-head.spec.ts`에: `/posts/git-rebase-basics`(슬래시 없음)로 들어가도 canonical이 `/posts/git-rebase-basics/`로 끝난다. 내부 링크가 모두 `/`로 끝나는 것은 기존 `seo-crawl`이 검사하는지 확인하고, 아니면 같은 파일에 추가.
- [x] **Step 7: 수동 확인** — `npm run dev` → `/keystatic`가 열리고 글 목록에 7편이 보인다. `/api/keystatic/tree`가 404가 아니다. 새 글을 만들어 `Figure` 하나를 넣고 저장 → `src/content/posts/<새 파일>.mdx`와 `public/images/posts/<새 파일>/`이 생기고, `/posts/<새 파일>/`에서 이미지가 보인다. 확인 후 그 글과 이미지는 지운다.
- [x] **Step 8: 테스트** — `npm test`, `npm run test:e2e` PASS.
- [x] **Step 9: 커밋** — `feat: Keystatic 편집기 추가 (로컬 저장)`

---

### Task 5: 기존 글을 편집기 저장 형식으로 정리

**Files:**
- Modify: `src/content/posts/*.mdx` (7편)
- Modify: `tests/unit/content-format.test.ts`

- [x] **Step 1: 기준 빌드 보관** — `npm run build` 후 `dist/**/*.html`을 스크래치 폴더로 복사.
- [x] **Step 2: 왕복 저장** — `npm run dev`를 띄우고 7편을 편집기에서 하나씩 열어 저장한다. 내용 변경 없이 저장 버튼이 켜지지 않으면, 요약 끝에 글자를 붙여 저장한 뒤 다시 지우고 저장한다. 자동화(Playwright 스크립트)는 스크래치 폴더에 두고 커밋하지 않는다. 결과 파일이 LF 줄바꿈이어도 그대로 둔다(git이 처리).
- [x] **Step 3: 같은지 확인** — 다시 `npm run build`, Step 1의 HTML과 비교. 차이는 없어야 한다. 차이가 있으면 원인을 찾아 보고하고 다음으로 넘어가지 않는다.
- [x] **Step 4: 형식 검사 추가** — `content-format.test.ts`에: 번역 아닌 글에는 `source`가 없거나 `{}`이고, 모든 글 frontmatter 뒤 본문 첫 제목이 `## `로 시작한다(기존 README 규칙 유지 확인).
- [x] **Step 5: 테스트** — `npm test` PASS.
- [x] **Step 6: 커밋** — `chore: 기존 글을 편집기 저장 형식으로 정리`

---

### Task 6: Cloudflare Workers 빌드로 전환

**Files:**
- Modify: `astro.config.mjs`, `package.json`, `public/_headers`, `tests/e2e/dist-counts.ts`, `tests/e2e/giscus.spec.ts`, `tests/e2e/seo-crawl.spec.ts`, `playwright.config.ts`(필요 시), `.gitignore`
- Create: `wrangler.jsonc`(필요 시)

**Interfaces:**
- Produces: 빌드 결과 `dist/client`(정적), `dist/server`(Worker). E2E와 README는 이 경로를 쓴다.

- [x] **Step 1: 설치** — `npm install @astrojs/cloudflare wrangler`(wrangler는 dev). `workerd`·`esbuild` 설치 스크립트가 막혀 있으면 `npm install-scripts approve`로 허용하고, 무엇을 허용했는지 커밋 메시지에 적는다.
- [x] **Step 2: 어댑터** — `adapter: cloudflare({ prerenderEnvironment: 'node' })`. `npm run build` 성공 확인.
- [x] **Step 3: 개발 서버 (스펙 6.4)** — `npm run dev`에서 `/keystatic` 열림, 저장 시 **실제 파일 변경**, 글 페이지·`/og/posts/git-rebase-basics.png` 열림을 확인한다. 실패하면 순서대로: (a) Worker 쪽 의존성 사전 번들에서 `@resvg/resvg-js` 제외, (b) `astro dev`일 때만 어댑터를 빼기(판별은 `process.argv.includes('dev')`; 단 Step 4의 vitest처럼 다른 명령에서 설정을 읽는 경우도 고려해, "build·preview일 때만 어댑터를 켠다"가 더 안전하면 그쪽으로). 어느 방법을 썼는지 `astro.config.mjs`에 이유 주석을 남긴다.
  - **실제(2026-12-08):** (a) `vite.optimizeDeps.exclude: ['@resvg/resvg-js']`로 사전 번들 오류는 넘어가고 글·OG 이미지도 열렸지만, workerd에서 `/api/keystatic/tree`가 500(`exports is not defined`)이라 로컬 편집기를 쓸 수 없었다. 그래서 (b) `astro build`·`astro preview`일 때만 어댑터를 켠다(`process.argv`). 개발 서버(어댑터 없음)에서 편집기 저장 → 실제 파일 변경, 글 페이지·OG 이미지 열림 확인.
- [x] **Step 4: vitest 확인** — `vitest.config.ts`는 `getViteConfig`로 Astro 설정을 읽는다. `npm test`가 그대로 PASS인지 확인하고, 어댑터 때문에 깨지면 테스트 환경에서 어댑터를 빼는 방법으로 고친다.
- [x] **Step 5: 검색 색인** — `package.json`의 `build`를 `astro build && pagefind --site dist/client`로.
- [x] **Step 6: E2E 경로** — `dist-counts.ts`의 `DIST`를 `dist/client`로, `giscus.spec.ts`·`seo-crawl.spec.ts`의 `dist/_headers`도 `dist/client/_headers`로. `npm run preview`가 어댑터에서 동작하지 않으면 `playwright.config.ts`의 `webServer.command`를 `wrangler dev`(빌드 결과 `dist/server/wrangler.json` 사용) 등 동작하는 방식으로 바꾸고, `E2E_PORT` 처리는 유지한다.
  - **실제:** `astro preview`가 어댑터에서(workerd, `127.0.0.1`) 그대로 동작해 `playwright.config.ts`는 바꾸지 않았다.
- [x] **Step 7: `_headers`** — pages.dev 두 규칙을 workers.dev 규칙으로 바꾼다: `https://:worker.:account.workers.dev/*` → `X-Robots-Tag: noindex`. `seo-crawl.spec.ts`의 해당 테스트 기대값도 같이 바꾼다. (실제로 적용되는지는 배포 후 사용자 확인 단계 Task 8에서 `curl -I`로 본다.)
- [x] **Step 8: KV·세션** — 빌드된 `dist/server/wrangler.json`에 `SESSION` KV 바인딩이 생긴다. Astro 세션을 쓰지 않으므로 바인딩 없이 배포 가능한 설정이 있으면 그걸 쓰고, 없으면 루트 `wrangler.jsonc`에 `name: "soggiebun-blog"`와 KV 바인딩 자리를 두고 README(Task 8)에 KV 만드는 단계를 넣는다. 어느 쪽인지 커밋 메시지에 적는다. `.dev.vars`를 `.gitignore`에 추가.
  - **실제:** `session: false`(Astro 세션 미사용, Keystatic은 자체 쿠키)와 `imageService: 'passthrough'`(astro:assets 변환 미사용)로 `SESSION` KV·`IMAGES` 바인딩이 빠졌다. 루트 `wrangler.jsonc` 없이 `npx wrangler deploy --dry-run`이 `dist/server/wrangler.json`을 찾고 바인딩은 `ASSETS`뿐. KV 만들기 단계는 필요 없다.
- [x] **Step 9: 테스트** — `npm test`, `npm run test:e2e` PASS. `dist/client/posts/*/index.html`이 있고, `dist/client/keystatic`은 없다(서버 경로).
- [x] **Step 10: 커밋** — `build: Cloudflare Workers 어댑터로 전환`

---

### Task 7: 배포용 GitHub 저장과 편집기 검색 차단, 사이트 주소

**Files:**
- Create: `src/lib/editor.ts`, `src/middleware.ts`, `tests/unit/editor.test.ts`
- Modify: `keystatic.config.tsx`, `src/lib/seo.ts`, `tests/unit/robots.test.ts`, `astro.config.mjs`(사이트맵 필터), `src/site.config.ts`, `tests/e2e/seo-crawl.spec.ts`

**Interfaces:**
- Produces: `isEditorPath(pathname: string): boolean` — `/keystatic`, `/keystatic/...`, `/api/keystatic`, `/api/keystatic/...`이면 true. `/keystatic-tips/` 같은 글 주소는 false.

- [x] **Step 1: 실패하는 테스트**

```ts
test.each([
  ['/keystatic', true], ['/keystatic/collection/posts', true], ['/api/keystatic/tree', true],
  ['/posts/keystatic-tips/', false], ['/', false],
])('isEditorPath(%s) = %s', (p, want) => expect(isEditorPath(p)).toBe(want));
```
`robots.test.ts`의 기대값을 다음으로 바꾼다:
```ts
'User-agent: *\nAllow: /\nDisallow: /keystatic\nDisallow: /api/keystatic\n\nSitemap: https://blog.x.dev/sitemap-index.xml\n'
```
- [x] **Step 2: 실패 확인** — `npx vitest run tests/unit/editor.test.ts tests/unit/robots.test.ts` → FAIL.
- [x] **Step 3: 구현** — `isEditorPath`; `robotsTxt`에 두 줄; `src/middleware.ts`는 `isEditorPath`면 응답에 `X-Robots-Tag: noindex, nofollow`를 붙인다; 사이트맵 `filter`에 `!isEditorPath(pathname)` 추가.
- [x] **Step 4: 저장 방식** — `keystatic.config.tsx`의 `storage`를 `import.meta.env.PROD ? { kind: 'github', repo: { owner: 'soggiebun', name: 'soggiebun-blog' } } : { kind: 'local' }`로.
- [x] **Step 5: 사이트 주소** — `src/site.config.ts`의 `url`을 `'https://blog.soggiebun.com'`, 주석의 "자리표시자" 문구 제거. `github`는 `null` 유지(저장소 비공개).
- [x] **Step 6: E2E** — `seo-crawl.spec.ts`에: `/robots.txt`에 `Disallow: /keystatic`, 사이트맵 XML에 `keystatic`이 없다. 기존 noindex 관련 테스트는 `isPlaceholderUrl` 분기라 그대로 통과해야 한다(실제 주소이므로 robots 메타 없음).
- [x] **Step 7: 테스트** — `npm test`, `npm run test:e2e` PASS. `npm run build`가 GitHub 저장 설정에서도 성공(비밀값 없이 빌드 가능한지 확인; 빌드에 필요하면 README에 명시).
  - **실제(2026-12-08):** 비밀값 없이 빌드 성공. 단 `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`는 편집기 화면 번들에 빌드 때 박히므로 Workers Builds의 빌드 변수로 넣어야 한다. 나머지 셋은 런타임 비밀값(`astro:env/server`의 `getSecret`). 비밀값이 없으면 `/api/keystatic/*`는 500. Keystatic의 GitHub App 자동 생성(`/api/keystatic/github/created-app`)은 `NODE_ENV=development`에서만 허용되고 개발 서버는 `local` 저장이라 쓸 수 없어서, README에는 GitHub에서 App을 직접 만드는 절차를 쓴다. E2E에 `/keystatic`의 `X-Robots-Tag` 확인도 추가했다.
- [x] **Step 8: 커밋** — `feat: 배포 시 GitHub 저장, 편집기 검색 차단, 사이트 주소 설정`

---

### Task 8: README와 사용자 안내

**Files:**
- Modify: `README.md`

- [x] **Step 1: "글 쓰는 법"** — 편집기 사용을 먼저: 배포된 `https://blog.soggiebun.com/keystatic`(GitHub 로그인) 또는 로컬 `npm run dev` 후 `http://localhost:4321/keystatic`. 새 글은 초안으로 시작, 발행은 "초안" 체크 해제 후 저장. 이미지 블록(폭·정렬·캡션·alt)과 역자 주 블록 사용법. 파일로 직접 쓰는 기존 설명은 아래에 "직접 파일로 쓰기"로 남기고 frontmatter 예시를 편집기 저장 형식에 맞춘다.
- [x] **Step 2: "배포"** — Cloudflare Pages 절을 Workers로 교체: 저장소 연결(Workers Builds), 빌드 명령 `npm run build`, 배포 명령(Task 6에서 정한 것, 예: `npx wrangler deploy`), `NODE_VERSION`, KV(Task 6 결과에 따라).
- [x] **Step 3: "서브도메인 연결"** — Workers 프로젝트에 사용자 도메인 `blog.soggiebun.com` 추가(도메인이 Cloudflare에 있으므로 DNS 자동). 배포 후 `curl -I https://<worker>.<account>.workers.dev/`에 `X-Robots-Tag: noindex` 확인, 없으면 Workers 설정에서 workers.dev 주소를 끈다.
- [x] **Step 4: "편집기 로그인 설정" (새 절)** — 스펙 8절 순서: 저장소 비공개 전환 → `https://blog.soggiebun.com/keystatic`에서 GitHub App 만들기 → 나온 `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`를 Workers 비밀값/변수에 넣기 → 다른 기기에서 로그인·저장·배포 확인. 주소를 바꾸면 GitHub App의 callback URL을 다시 설정해야 한다는 경고.
  - **실제(2026-12-08):** Keystatic의 App 자동 생성은 개발 모드 전용이라(Task 7 메모) GitHub에서 App을 직접 만드는 절차(Keystatic manifest와 같은 callback URL·권한)로 썼다. `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`는 빌드 변수, 나머지는 런타임 Secret. KV 단계는 없음(Task 6).
- [x] **Step 5: "댓글 (giscus)"** — 블로그 저장소가 비공개이므로 댓글 전용 공개 저장소(예: `soggiebun/blog-comments`)를 만들어 Discussions·giscus 앱을 설치하고, 그 값을 `SITE.giscus`에 넣도록 고친다.
- [x] **Step 6: "검색 노출"** — pages.dev 언급을 workers.dev로. 기존 Pages 프로젝트가 있으면 정리하라는 한 줄.
- [x] **Step 7: 확인** — README의 명령과 경로가 실제 `package.json`·설정과 맞는지 한 번 대조. 목차 링크 갱신.
- [x] **Step 8: 커밋** — `docs: 편집기 사용법과 Workers 배포 안내`

---

## 마무리

- 시험판 워크트리와 브랜치(`../soggiebun-blog-spike`, `spike/keystatic`)는 구현 완료 후 사용자에게 확인받고 지운다.
- 실제 배포·GitHub 로그인 확인은 사용자가 README 안내대로 진행하며, 그때 함께 점검한다.
