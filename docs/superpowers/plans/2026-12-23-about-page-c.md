# 소개 페이지 C안 구현 계획 (1단계)

**Goal:** `/about/`를 확정된 C안으로 바꾼다. "직접 만든 앱"은 2단계에서 붙인다.

**Architecture:** 문구는 `src/content/about.ts`, 소개 글은 `about.md`(그대로), 화면과 강점 스크립트는 `src/pages/about.astro`에 둔다.

**Spec:** `docs/superpowers/specs/2026-12-23-about-page-design.md`, 치수는 옆 `2026-12-23-about-mockups/`의 C안

## Global Constraints

- 고치는 파일은 `about.astro`, `about.ts`, `series-about.spec.ts`뿐이다. 이전 계획(`2026-12-23-about-page.md`)의 결과 위에 고친다.
- 커밋·push·`git stash`·`git checkout -- <file>`을 하지 않는다. `/portfolio/` 링크와 전화번호를 넣지 않는다.
- `PROFILE.job`을 유지한다. 색·글꼴은 토큰만 쓴다.

## Review Focus (모두 Task 1 테스트에 넣는다)

1. 휴대폰에서 강점 하나를 연 채 다른 것을 눌러도 한 번에 열린다.
2. 스크립트가 꺼져도 강점 설명이 보인다.
3. `Esc`로 닫고, 키보드만으로 열린다.
4. 375px에서 긴 제목과 이메일이 넘치지 않는다.
5. PC에서 강점을 열어도 아래 내용이 밀리지 않는다.

## Task 1: 데이터, 화면, 테스트

- [x] `series-about.spec.ts`를 새 문구와 동작에 맞게 고친다.
- [x] `about.ts`: `Duty { title; items: string[] }`를 더하고 `Career`를 `{ company, role, period, skills, duties, projects: Work[] }`로 바꾼다.
- [x] `about.astro`: 검은 띠, 소개, 경력, 도구, 연락과 강점 스크립트를 옮긴다.
- [x] `npx tsc --noEmit`, `npm test`, `E2E_PORT=4400 npm run test:e2e`가 통과한다.
- [x] `verifier`가 375·900·1280px 화면을 시안과 비교한다.
