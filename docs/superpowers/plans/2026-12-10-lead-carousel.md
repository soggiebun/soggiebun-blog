# 홈 대표 글 캐러셀 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `featured` 글이 2편 이상이면 홈 대표 글 칸이 6초마다 옆으로 밀려 다음 글로 넘어가는 캐러셀(점 인디케이터·이전/다음·일시정지·위치 표시)이 된다.

**Architecture:** `pickLeads`가 대표 글 목록을 고른다. 기존 `LeadPost.astro`는 한 편을 그리는 슬라이드 겸 단독 칸으로 남기고, 새 `LeadCarousel.astro`가 여러 편을 한 줄 트랙에 놓고 컨트롤을 붙인다. 동작은 라이브러리 없이 `src/scripts/lead-carousel.ts` 하나가 맡는다.

**Tech Stack:** Astro 5 컴포넌트, TypeScript, Vitest + AstroContainer(단위), Playwright(e2e, `page.clock`, `emulateMedia`).

**Spec:** `docs/superpowers/specs/2026-12-10-lead-carousel-design.md`

## Global Constraints

- 작업 트리에 사용자의 미커밋 변경이 많다(`LeadPost.astro`, `posts.ts`, `index.astro`, `home.spec.ts` 등). **커밋하지 않는다.** `git add`/`git commit`/`git stash`/`git checkout -- <file>` 금지. 파일을 통째로 덮어쓰지 말고 필요한 부분만 고친다.
- 대표 글: `featured` 최신순, 최대 5편. `featured`가 없으면 최신 글 1편. 글이 없으면 빈 목록.
- 간격 6초(`6000`ms). 전환 600ms `transform`.
- 라이브러리 추가 금지.
- 문구(정확히): 섹션 `aria-label="대표 글"`, 슬라이드 `aria-label="N / M"`, 이전 `이전 대표 글`, 다음 `다음 대표 글`, 일시정지 `자동 넘김 일시정지`, 재생 `자동 넘김 재생`, 점 `N번째 대표 글로 이동`, 위치 표시 `01 / 03` 형식(두 자리).
- 모든 클래스·데이터 속성 이름은 아래 Interfaces 그대로 쓴다.
- 답변·보고는 한국어로.
- e2e는 4321 포트가 점유돼 있을 수 있으니 `E2E_PORT=4400 npx playwright test ...`로 돌린다.

## Review Focus

1. 일시정지 버튼으로 멈춘 뒤 마우스를 올렸다 빼도 다시 돌지 않아야 한다 → Task 3 `일시정지 후 hover를 빼도 멈춰 있다`.
2. 키보드로 컨트롤에 포커스가 있는 동안 넘어가지 않아야 한다 → Task 3 `포커스가 칸 안에 있으면 멈춘다`.
3. 보이지 않는 슬라이드의 링크로 Tab이 들어가면 안 된다 → Task 2 단위 테스트(`inert`), Task 3 이동 후 `inert` 확인.
4. 마지막 글에서 다음/자동 넘김은 첫 글로, 첫 글에서 이전은 마지막 글로 돈다 → Task 3 `끝에서 처음으로 돈다`.
5. 넘어갈 때 칸 높이가 바뀌지 않는다 → Task 3 `넘어가도 칸 높이가 같다`.

---

### Task 1: 대표 글 목록 고르기

**Files:**
- Modify: `src/lib/posts.ts` (`pickLead` → `pickLeads`)
- Modify: `tests/unit/posts.test.ts:22-30`

**Interfaces:**
- Produces: `export function pickLeads(posts: PostMeta[], max = 5): PostMeta[]` — `pickLead`는 지운다(다른 사용처는 `src/pages/index.astro`뿐이며 Task 2에서 바꾼다).

- [ ] **Step 1: 기존 `pickLead` 테스트를 아래로 바꾼다**

```ts
test('pickLeads: featured 최신순 최대 5편, 없으면 최신 1편, 글이 없으면 빈 배열', () => {
  const fs = ['11.01', '11.05', '11.10', '11.15', '11.20', '11.25'].map((md, i) =>
    make({ slug: `f${i}`, featured: true, date: d(md) }),
  );
  const c = make({ slug: 'c', date: d('12.05') });
  expect(pickLeads([...fs, c]).map((p) => p.slug)).toEqual(['f5', 'f4', 'f3', 'f2', 'f1']);
  expect(pickLeads([fs[0], fs[1], c], 5).map((p) => p.slug)).toEqual(['f1', 'f0']);
  expect(pickLeads([fs[0], c].map((p) => ({ ...p, featured: false }))).map((p) => p.slug)).toEqual(['c']);
  expect(pickLeads([])).toEqual([]);
});
```

- [ ] **Step 2:** `npx vitest run tests/unit/posts.test.ts` → FAIL(`pickLeads` 없음).
- [ ] **Step 3:** `pickLeads` 구현, `pickLead` 삭제.
- [ ] **Step 4:** `npx vitest run tests/unit/posts.test.ts` → PASS. (`index.astro`는 Task 2 전까지 빌드가 깨져도 된다.)

### Task 2: 캐러셀 마크업과 스타일

**Files:**
- Modify: `src/components/LeadPost.astro` (슬라이드 모드 추가)
- Create: `src/components/LeadCarousel.astro`
- Modify: `src/pages/index.astro` (`pickLead` → `pickLeads` + `LeadCarousel`)
- Modify: `tests/unit/components.test.ts` (LeadCarousel 테스트 추가)
- Modify: 콘텐츠 `src/content/posts/why-i-write-in-public.mdx`, `src/content/posts/building-this-blog-02-design.mdx`에 `featured: true` (e2e에서 3편 캐러셀이 되도록; 배포되면 실제 홈에도 3편이 돈다)

**Interfaces:**
- Consumes: `pickLeads` (Task 1)
- Produces (Task 3이 의존):
  - `LeadPost` props: `{ post: PostMeta; slide?: { index: number; total: number } }`. `slide`가 없으면 지금과 똑같다(`<section class="lead …" data-section="lead" aria-label="대표 글">`). `slide`가 있으면 루트가 `<article class="lead lead--slide …" aria-roledescription="slide" aria-label="{index+1} / {total}" data-slide="{index}">`이고 `data-section`·`aria-label="대표 글"`·아래 테두리가 없다. `index > 0`이면 `inert` 속성을 붙인다.
  - `LeadCarousel` props: `{ posts: PostMeta[] }`. 0편이면 아무것도 안 그림, 1편이면 `<LeadPost post={posts[0]} />`만(컨트롤·스크립트 없음).
  - 2편 이상 마크업:
    - `<section class="lead-carousel" data-section="lead" aria-label="대표 글" aria-roledescription="carousel" data-lead-carousel>`
    - 뷰포트 `<div class="lead-carousel__viewport">`(overflow hidden) 안에 트랙 `<div class="lead-carousel__track" aria-live="off">`(flex, 슬라이드는 `flex: 0 0 100%`, 높이는 stretch로 가장 긴 슬라이드에 맞춤, `transition: transform 600ms`, `prefers-reduced-motion: reduce`이면 transition 없음)
    - 컨트롤 `<div class="lead-carousel__controls" hidden>` (JS가 `hidden`을 뗀다): 왼쪽에 점 버튼들 `<button type="button" class="lead-carousel__dot" data-go="{i}" aria-label="{i+1}번째 대표 글로 이동" aria-current="true|false">`, 오른쪽에 `<span class="lead-carousel__pos">01 / 03</span>`, `<button data-prev aria-label="이전 대표 글">`, `<button data-toggle aria-label="자동 넘김 일시정지">`, `<button data-next aria-label="다음 대표 글">`. 아이콘은 인라인 stroke SVG(`aria-hidden="true"`), 버튼은 44×44px. 모양은 캔버스 C안(`https://claude.ai/artifact/BEzNvj5Syp1SwZy76mQTFC#artboard-CarouselC`)과 같다: 점은 9px 원, 테두리 1.5px `var(--ink)`, 현재 점은 채움.
    - `<script>import { initLeadCarousel } from '../scripts/lead-carousel'; document.querySelectorAll<HTMLElement>('[data-lead-carousel]').forEach(initLeadCarousel);</script>` (스크립트 파일은 Task 3에서 만든다. Task 2에서는 `export function initLeadCarousel(root: HTMLElement): void {}` 빈 함수로 파일을 만들어 둔다.)
  - 섹션 아래 테두리(`1px solid var(--ink)`)는 `lead-carousel`이 갖는다.

- [ ] **Step 1: 실패하는 단위 테스트** (`tests/unit/components.test.ts`의 기존 `post` 픽스처 사용)

```ts
describe('LeadCarousel', () => {
  it('1편이면 캐러셀 없이 대표 글 칸만 그린다', async () => {
    const { default: LeadCarousel } = await import('../../src/components/LeadCarousel.astro');
    const html = await (await AstroContainer.create()).renderToString(LeadCarousel, { props: { posts: [post] } });
    expect(html).toContain('data-section="lead"');
    expect(html).not.toContain('data-lead-carousel');
    expect(html).not.toContain('lead-carousel__dot');
  });
  it('3편이면 슬라이드 3개, 점 3개, 01 / 03, 첫 슬라이드 외에는 inert', async () => {
    const { default: LeadCarousel } = await import('../../src/components/LeadCarousel.astro');
    const posts = ['a', 'b', 'c'].map((s) => ({ ...post, slug: s }));
    const html = await (await AstroContainer.create()).renderToString(LeadCarousel, { props: { posts } });
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html.match(/aria-roledescription="slide"/g)).toHaveLength(3);
    expect(html.match(/class="lead-carousel__dot/g)).toHaveLength(3);
    expect(html).toContain('01 / 03');
    expect(html).toContain('aria-label="1 / 3"');
    expect(html.match(/\sinert(\s|=|>)/g)).toHaveLength(2);
    expect(html.match(/data-section="lead"/g)).toHaveLength(1);
  });
});
```

- [ ] **Step 2:** `npx vitest run tests/unit/components.test.ts` → FAIL.
- [ ] **Step 3:** 위 Interfaces대로 `LeadPost` 슬라이드 모드, `LeadCarousel.astro`, 빈 `src/scripts/lead-carousel.ts`, `index.astro`(`const leads = pickLeads(posts);` → `<LeadCarousel posts={leads} />`), 두 글의 `featured: true` 작성. 기존 `LeadPost` 테스트 두 개도 계속 통과해야 한다.
- [ ] **Step 4:** `npx vitest run` → 전부 PASS.

### Task 3: 자동 넘김 동작

**Files:**
- Modify: `src/scripts/lead-carousel.ts`
- Modify: `tests/e2e/home.spec.ts`

**Interfaces:**
- Consumes: Task 2의 마크업(클래스·`data-*`·`aria-*` 이름).
- Produces: `export function initLeadCarousel(root: HTMLElement): void`.

동작 규칙:
- 시작 시 컨트롤의 `hidden`을 뗀다. 상태: `index`, `userPaused`(버튼), `hovering`, `focusWithin`.
- `prefers-reduced-motion: reduce`면 `userPaused = true`로 시작.
- `go(i)`: `i`를 `(i + n) % n`으로 정규화. 트랙 `style.transform = translateX(-{i*100}%)`, 현재 슬라이드만 `inert` 제거(나머지 `inert` 추가), 점 `aria-current`, 위치 표시 갱신, 타이머 재시작.
- 타이머: `setTimeout` 6000ms, 끝나면 `go(index + 1)`. `userPaused || hovering || focusWithin`이면 타이머를 걸지 않는다. 멈춤 사유가 사라지면 6000ms를 처음부터 다시 건다.
- `pointerenter`/`pointerleave`(마우스만, `pointerType === 'mouse'`)로 `hovering`, `focusin`/`focusout`(`relatedTarget`이 루트 밖일 때만 해제)로 `focusWithin`.
- 토글 버튼: `userPaused` 반전, `aria-label`을 `자동 넘김 재생`/`자동 넘김 일시정지`로, 아이콘을 재생▶/일시정지❚❚로 바꾼다.
- 트랙 `aria-live`: 멈춤(`userPaused`) 상태면 `polite`, 아니면 `off`.

- [ ] **Step 1: 실패하는 e2e 테스트** (`tests/e2e/home.spec.ts`에 추가. 현재 대표 글은 Effect(12.05), 공개로 쓰는 이유(12.03), 블로그 만들기 2(12.01) 순)

```ts
test.describe('대표 글 캐러셀', () => {
  const pos = (page) => page.locator('.lead-carousel__pos');
  test('6초마다 다음 글로, 끝에서 처음으로 돈다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(pos(page)).toHaveText('01 / 03');
    await page.clock.runFor(6100);
    await expect(pos(page)).toHaveText('02 / 03');
    await expect(page.locator('[data-slide="1"]')).not.toHaveAttribute('inert', '');
    await expect(page.locator('[data-slide="0"]')).toHaveAttribute('inert', '');
    await page.clock.runFor(12200);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('다음·이전·점 버튼으로 이동하고 이전은 처음에서 마지막으로 돈다', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '이전 대표 글' }).click();
    await expect(pos(page)).toHaveText('03 / 03');
    await page.getByRole('button', { name: '2번째 대표 글로 이동' }).click();
    await expect(pos(page)).toHaveText('02 / 03');
    await expect(page.getByRole('button', { name: '2번째 대표 글로 이동' })).toHaveAttribute('aria-current', 'true');
    await page.getByRole('button', { name: '다음 대표 글' }).click();
    await expect(pos(page)).toHaveText('03 / 03');
  });
  test('일시정지 후 hover를 빼도 멈춰 있다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: '자동 넘김 일시정지' }).click();
    await expect(page.getByRole('button', { name: '자동 넘김 재생' })).toBeVisible();
    await page.mouse.move(0, 0);
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('포커스가 칸 안에 있으면 멈춘다', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('button', { name: '1번째 대표 글로 이동' }).focus();
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('동작 줄이기면 멈춘 채 시작한다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await page.goto('/');
    await expect(page.getByRole('button', { name: '자동 넘김 재생' })).toBeVisible();
    await page.clock.runFor(13000);
    await expect(pos(page)).toHaveText('01 / 03');
  });
  test('넘어가도 칸 높이가 같다', async ({ page }) => {
    await page.goto('/');
    const lead = page.locator('[data-section="lead"]');
    const h1 = (await lead.boundingBox())!.height;
    await page.getByRole('button', { name: '다음 대표 글' }).click();
    await page.waitForTimeout(700);
    expect((await lead.boundingBox())!.height).toBe(h1);
  });
});
```

`hover`·`focus` 테스트에서 마우스가 칸 밖(0,0)에 있도록 둔다. 기존 `대표 글은 featured 글이다` 테스트는 `lead.locator('h2')`가 슬라이드 수만큼 잡히므로 첫 슬라이드(`[data-slide="0"] h2`)를 보도록 고친다. 기존 `썸네일이 없는 대표 글은…` 테스트도 `.lead__body`를 첫 슬라이드 기준으로 고친다.

- [ ] **Step 2:** `E2E_PORT=4400 npx playwright test tests/e2e/home.spec.ts` → 캐러셀 테스트 FAIL.
- [ ] **Step 3:** 위 동작 규칙대로 `initLeadCarousel` 구현.
- [ ] **Step 4:** `npx vitest run` 와 `E2E_PORT=4400 npx playwright test` 전부 PASS.
