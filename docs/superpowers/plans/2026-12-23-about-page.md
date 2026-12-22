# 소개 페이지 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/about/`에서 이하정이 누구인지, 직군과 강점 3개, 소개 글, 경력, 도구, 연락처를 보여 준다.

**Architecture:** 구조가 있는 내용은 `src/content/about.ts`에 데이터로, 소개 글은 `src/content/about.md`에 둔다. `src/pages/about.astro`가 둘을 읽어 정적으로 그린다. JS는 쓰지 않는다.

**Tech Stack:** Astro, TypeScript, Playwright(e2e).

**Spec:** `docs/superpowers/specs/2026-12-23-about-page-design.md` (화면에 넣을 문구의 원본)

## Global Constraints

- 고치는 파일은 `src/pages/about.astro`, `src/content/about.md`, `src/content/about.ts`, `tests/e2e/series-about.spec.ts`뿐이다. 다른 세션이 같은 폴더의 `main`에서 포트폴리오를 만들고 있어 헤더, 레이아웃, `site.config.ts`, `keystatic.config.tsx`는 고치지 않는다.
- 커밋과 push는 하지 않는다. push하면 바로 배포된다. `git stash`, `git checkout -- <file>`도 쓰지 않는다.
- 문구는 설계 문서의 "문구 초안"을 글자 그대로 옮긴다. 새 사실이나 숫자를 더하지 않는다.
- 전화번호를 화면, 코드, 테스트 어디에도 쓰지 않는다. 레포가 공개 상태다.
- 색과 글꼴은 `src/styles/tokens.css`의 변수만 쓴다. 노란 hover 효과는 넣지 않는다.
- `/portfolio/` 링크는 넣지 않는다. 아직 없는 페이지다.
- 4321 포트가 점유돼 있으면 `E2E_PORT=4400`으로 돌린다. 점유한 프로세스는 종료하지 않는다.

## Review Focus

1. 휴대폰(375px)에서 긴 이메일이나 도구 이름 때문에 가로로 넘치면 안 된다 → Task 1 `375px에서 넘치지 않고 강점이 세로로 쌓인다`.
2. PC 첫 화면(1280×800)에서 강점 3개가 스크롤 없이 보여야 한다 → Task 1 `PC 첫 화면에 강점 3개가 들어온다`.
3. 전화번호가 실수로 들어가면 안 된다 → Task 1 `전화번호가 없다`.
4. 제목 단계가 `h1` → `h2` → `h3`로 이어져야 한다 → Task 1 `제목 단계를 건너뛰지 않는다`.
5. 새 탭으로 여는 외부 링크에는 `noopener`가 있어야 한다 → Task 1 `연락 링크 주소가 맞다`.

---

### Task 1: 소개 페이지

**Files:**
- Create: `src/content/about.ts`
- Modify: `src/content/about.md`(전체 교체), `src/pages/about.astro`(전체 교체)
- Test: `tests/e2e/series-about.spec.ts`(기존 `/about/` 테스트는 그대로 두고 아래에 추가)

**Interfaces:**
- Produces: `src/content/about.ts`

```ts
export interface Strength { title: string; body: string }
export interface Work { title: string; period: string; body: string }
export interface Career { company: string; role: string; period: string; works: Work[] }
export interface ToolGroup { label: string; items: string[] }

export const PROFILE: { name: string; job: string; tagline: string };
export const STRENGTHS: Strength[];   // 3개
export const CAREER: Career;          // works 3개
export const TOOLS: ToolGroup[];      // 백엔드, 검색·데이터, 운영
export const AI_USAGE: string;
export const CONTACT: { email: string; github: string };
```

- 마크업 표시: `[data-about="profile" | "strengths" | "intro" | "career" | "tools" | "contact"]`

- [ ] **Step 1: 실패하는 테스트 추가**

```ts
test.describe('/about/ 소개 내용', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/about/');
  });

  test('이름, 직군, 한 줄 소개, 강점 3개, 경력이 보인다', async ({ page }) => {
    const profile = page.locator('[data-about="profile"]');
    await expect(profile).toContainText('이하정');
    await expect(profile).toContainText('필요한 서비스를 먼저 찾아내고, 기획부터 개발까지 완성하는 백엔드 개발자');
    await expect(page.locator('[data-about="strengths"] h3')).toHaveText([
      '문제 발견 · 서비스 기획',
      '검색 · 데이터 백엔드',
      '안전한 시스템 전환',
    ]);
    await expect(page.locator('[data-about="intro"] p')).toHaveCount(4);
    await expect(page.locator('[data-about="career"]')).toContainText('현대오토에버');
    await expect(page.locator('[data-about="career"] li')).toHaveCount(3);
    await expect(page.locator('main')).not.toContainText('자리표시');
  });

  test('연락 링크 주소가 맞다', async ({ page }) => {
    const contact = page.locator('[data-about="contact"]');
    await expect(contact.locator('a[href^="mailto:"]')).toHaveAttribute('href', /^mailto:[^@\s]+@naver\.com$/);
    await expect(contact.locator('a[href="https://github.com/healtheefart"]')).toBeVisible();
    for (const a of await contact.locator('a[target="_blank"]').all()) {
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
  });

  test('전화번호가 없다', async ({ page }) => {
    expect(await page.content()).not.toMatch(/01[016789][-. ]?\d{3,4}[-. ]?\d{4}/);
  });

  test('제목 단계를 건너뛰지 않는다', async ({ page }) => {
    const levels = await page.locator('main :is(h1,h2,h3,h4)').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((l, i) => expect(l - levels[i]).toBeLessThanOrEqual(1));
  });

  test('PC 첫 화면에 강점 3개가 들어온다', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const box = await page.locator('[data-about="strengths"]').boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(800);
  });

  test('375px에서 넘치지 않고 강점이 세로로 쌓인다', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    const xs = await page.locator('[data-about="strengths"] h3').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().x));
    expect(new Set(xs).size).toBe(1);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `E2E_PORT=4400 npx playwright test tests/e2e/series-about.spec.ts`
Expected: 이름, 연락 링크, 강점 관련 새 테스트가 FAIL. 기존 테스트는 PASS.

- [ ] **Step 3: `src/content/about.ts`와 `about.md` 작성**

값은 설계 문서의 "강점", "경력", "도구", "연락"에서 그대로 옮긴다. `about.md`에는 "소개 글"의 네 문단을 굵은 글씨까지 넣고 인용 기호(`>`)는 뺀다. 이메일은 이력서의 네이버 메일이다.

- [ ] **Step 4: `src/pages/about.astro` 작성**

- `BaseLayout`에 `title="소개"`, `activeNav="about"`, `description="이하정, 필요한 서비스를 먼저 찾아내고 기획부터 개발까지 완성하는 백엔드 개발자. 강점과 경력, 연락처를 소개해요."`를 넘긴다.
- 순서: `h1` "소개" → profile → strengths → intro → career → tools → contact.
- profile의 이름·직군과 한 줄 소개는 `p`로 쓴다. strengths에는 화면에서 숨긴 `h2` "강점"을 두고, 나머지 구역은 보이는 `h2`(소개, 경력, 도구, 연락)를 쓴다.
- 최대 폭은 홈과 같은 1240px, 좌우 여백은 40px(760px 이하는 20px)이다. 소개 글의 줄 길이는 720px까지로 제한한다.
- 760px 초과: 강점은 3단, 나머지 구역은 왼쪽 라벨과 오른쪽 내용의 2단. 760px 이하: 모두 1단.
- 구역 사이에는 `1px solid var(--ink)`, 항목 사이에는 `var(--rule)` 선을 쓴다. 한 줄 소개는 `--serif`, 기간과 라벨은 `--mono`를 쓴다.
- 한글은 `word-break: keep-all`, 링크는 `overflow-wrap: anywhere`로 둔다.
- Threads 주소는 `SITE.threads`를 쓴다. GitHub와 Threads는 새 탭, `rel="me noopener noreferrer"`로 연다.

- [ ] **Step 5: 통과 확인**

Run: `E2E_PORT=4400 npx playwright test tests/e2e/series-about.spec.ts`
Expected: 모두 PASS.

### Task 2: 전체 확인

**Files:** 없음(확인만 한다)

- [ ] **Step 1: 전체 검사** — `verifier`에게 `npm test`, `npx tsc --noEmit`, 전체 e2e를 맡긴다. Expected: 모두 PASS. 실패가 포트폴리오 세션의 변경 때문이면 고치지 않고 보고한다.
- [ ] **Step 2: 화면 확인** — `verifier`에게 `node scripts/shot.mjs <baseUrl> about/ --widths 375,1280` 캡처를 맡겨 잘림, 겹침, 어색한 줄바꿈을 확인한다.
- [ ] **Step 3: 범위 확인** — `git status --short`에서 이 작업의 변경이 Global Constraints의 네 파일과 설계·계획 문서뿐인지 본다.
- [ ] **Step 4: 보고** — 로컬 미리보기 주소를 사용자에게 보여 주고, 커밋과 배포 여부를 확인받는다.
