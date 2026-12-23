# 포트폴리오 공통 틀 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 편집기에서 칸을 채우면 `/portfolio/` 목록과 앱별 상세가 완성되고, 네 앱의 이미지와 영상이 한 시리즈처럼 보이는 공통 틀을 만든다.

**Architecture:** 프로젝트 하나는 `src/content/projects/<slug>.yaml` 하나다. 규칙은 순수 함수(`src/lib/projects.ts`)에 두고, 화면은 웹앱형·모바일앱형 두 틀로 그린다. 3D 목업은 블로그 빌드와 분리된 `tools/mockup/`에서 만들어 결과 파일만 `public/images/portfolio/`에 넣는다.

**Tech Stack:** Astro 7, Keystatic, vitest, Playwright. 목업 도구만 three.js, three-gpu-pathtracer, ffmpeg-static.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md`

## Global Constraints

- 선행 조건: 소개 페이지 작업(`src/content/about.ts`의 `PROFILE`)이 `main`에 커밋돼 있다. `about.*` 파일은 고치지 않는다.
- branch `portfolio/base`의 별도 작업 폴더에서 구현한다. 커밋은 이 branch에만 한다. push와 `main` 병합은 사용자에게 따로 확인받는다.
- 저장소가 공개다. 비밀값, 실제 고객 정보, 전화번호를 넣지 않는다.
- 바탕과 글자는 `tokens.css`의 `--paper`, `--ink`, 앱 지면은 "앱별 대표색"의 값만 쓴다. 선은 1px, 모서리는 각지게. 둥근 모서리는 기기 틀에만 쓴다. 노란 형광펜 hover 금지.
- 날짜는 `yyyy.mm.dd`이고 `src/lib/format.ts`를 거친다. `trailingSlash: 'always'` 금지. `astro check` 금지.
- 블로그 `package.json`에 목업용 패키지를 넣지 않는다.
- 타입 검사: 저장소에 `typescript`가 없어 `node ../currculator/node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`로 대신한다(작업 폴더 위치에 맞게 절대 경로 사용). 기존 오류 19건은 그대로 두고, 새로 만들거나 고친 파일의 오류는 0이어야 한다.
- 4321 포트의 서버는 다른 세션 것이다. 끄지 않는다.

## 스타일 기준

네 앱이 함께 지키는 값이다. 앱별 세션은 이 값을 바꾸지 않고 내용만 넣는다. 3D 장면의 바닥색은 Task 6의 견본을 사용자가 보고 확정한다.

### 앱별 대표색

앱 저장소의 디자인 토큰, 아이콘, 로고에서 확인한 값이다(2026.12.23). 비슷한 색으로 바꾸지 않고 코드 그대로 쓴다.

| 앱 | 대표색 `deep` | 근거 | 큰 면 위 글자 `onDeep` (대비) | 옅은 면 `pale` |
|---|---|---|---|---|
| Kontrip | `#22A6AA` 청록 | `kontrip-frontend/src/styles/brand-tokens.css`의 `--kontrip-teal`, `--kontrip-primary-cta` | `#121212` (6.34) | `#DCEAE8` |
| Currculator | `#1D1D1F` 먹색 | 앱의 글자색. 사용자가 직접 선택(2026.12.23) | `#FFFFFF` (16.83) | `#DBD4D2` |
| 떡집 대목 장부 | `#3182F6` 밝은 파랑 | 앱 아이콘 `public/icon-512.png`의 바탕색, 토큰 `--blue-500` | `#121212` (5.04) | `#DEE4F4` |
| 부팅 | `#F0603F` 코랄 | `MOBILE-DESIGN.md`의 로고 코랄 | `#121212` (5.75) | `#FDDFD7` |

브랜드의 다른 공식 색(참고, 지면에는 쓰지 않음):
- Kontrip: 심볼 주황 `#FE5D11`, 짙은 초록 `#0E4C4A`
- 떡집 대목 장부: 주 버튼 `--blue-600`(약 `#1065CC`)
- 부팅: 로고 파랑 `#2F6FED`(토큰 `brand`), 로고 남색 `#192C48`, 반짝임 `#FFC72C`

부팅의 공식 `brand`는 파랑이다. 파란 앱이 셋이 되어 목록에서 구분되지 않으므로 로고의 두 번째 색인 코랄을 대표색으로 제안한다.

- 편집기에는 대표색 코드 하나만 넣는다. 나머지는 계산한다.
  - `onDeep`: 대비가 4.5:1 이상인 첫 번째 색을 `#ffffff` → `#121212` → `#000000` 순서로 고른다
  - `pale`: 대표색 16% + 미색 `#fff7f4` 84%
  - `title`(미색 위 큰 표제): 대표색의 대비가 3:1 이상이면 대표색, 아니면 `#121212`
- 앱 화면 속 색은 바꾸지 않는다. 대표색은 앱 바깥의 지면과 3D 세트에만 쓴다.
- 한 페이지에 대표색은 하나다. 본문은 미색 `#fff7f4` 바탕에 `#121212` 글자이고, `pale` 위의 글자도 `#121212`다.
- 대표색이 큰 면으로 나오는 곳은 위쪽 영역과 3D 세트 둘뿐이다. 본문 제목이나 링크에는 칠하지 않는다.

### 글자

| 자리 | 값 (761px 이상 / 760px 이하) |
|---|---|
| 앱 이름(영문, 가장 큰 글자) | Literata·SUIT 800. 웹앱형 최대 187px, 모바일앱형 `calc(var(--u) * 14.6)` / 27vw |
| 표제(두 번째로 큰 글자) | Literata·SUIT 800, `clamp(50px, 5vw, 72px)` / 44px (제안값) |
| 구간 제목(과제·접근·결과) | Literata·SUIT 800, 48 / 40px |
| 한 문장 | SUIT 800, 26 / 22px |
| 작은 제목 | SUIT 800, 24 / 21px |
| 본문 | SUIT, 19 / 17px, 줄 간격 1.75, 폭 640px |
| 캡션 | DM Mono 13px, 가운데 |

- **상세 위쪽의 순서 [결정, 2026.12.23]:** 영문 앱 이름 → 바로 아래 표제. 크기도 이 순서다. 요약문은 두지 않는다. 예: `Booting` → `3초씩 나누고 / 하루 종일 같이`. 앱 이름이 `h1`이다.
  - 영문 이름은 새 칸(제안: `titleEn`, 편집기 "영문 이름")에 넣고, 비면 제목을 쓴다. 표제가 비면 표제 줄을 내지 않는다.
  - 한글 이름은 정보 표의 "이름"에 남긴다.
  - Task 1, 2, 4, 5에서 표제를 가장 큰 글자로 보던 부분(`headlineLines`의 빈 값 처리, `h1`, 공유 이미지, 예시 자료, 테스트)은 이 결정에 맞춘다.
- 앱 이름과 표제가 길면 한 줄이 화면 폭에 맞게 줄어든다. 단어 중간에서 자르거나 줄이지 않는다(`…` 금지).

### 모바일 화면

**[결정, 2026.12.23]** 휴대폰 화면은 지금 앱을 찍어 바로 넣지 않는다. impeccable로 개선한 UI 시안을 사용자가 확인한 뒤, 확정한 시안을 캡처와 목업에 쓴다. 네 앱 모두 같다.

1. **평가:** impeccable `critique`로 지금 모바일 화면의 점수와 큰 문제를 정리한다.
2. **시안:** 개선한 화면을 비공개 아티팩트에서 "지금 / 개선"으로 나란히 보여 준다. 앱 코드는 고치지 않는다.
3. **수정:** 사용자 의견을 반영하고 확정받는다. 확정 전에는 페이지와 목업에 넣지 않는다.
4. **사용:** 확정한 시안을 `screens/phone-*`와 목업에 쓴다.

- 앱의 디자인 토큰, 글꼴, 말투와 실제 기능을 지킨다. 없는 기능은 그리지 않고, 데이터는 지어낸 값만 쓴다.
- [결정, 2026.12.23] "개선 시안"이라는 말은 캡션, 대체 글, 본문 어디에도 적지 않는다. 네 앱 공통이다.
- 시안은 390×780으로 만들고, 위 40px 상태 표시줄과 아래 24px 제스처 막대를 합쳐 390×844로 쓴다. 브라우저로 여는 웹앱은 주소창도 보이게 한다.

### 웹 화면

**[결정, 2026.12.23]** 웹앱의 웹 화면(`web1`, `web2`)은 앱을 찍어 그대로 넣지 않는다. 단색 배경 위에 둥근 앱 창을 띄우고 창 안에 마우스 커서를 놓은 이미지로 만든다. Currculator에 적용하고, 떡집 대목 장부는 시안을 보고 정한다. Kontrip은 지금 앱의 웹 화면을 그대로 쓴다(휴대폰 화면만 개선 시안). 부팅은 웹 화면이 없어 해당하지 않는다.

- **본보기:** Currculator 확정안 "나" https://claude.ai/artifact/5RQ7KB3jMsQ32AfeBBf4t4, 코드는 `portfolio-currculator` 작업 폴더의 `tools/mockup/projects/currculator/web-ui.mjs`
- **이미지:** 1440×900을 2배로 만들고 폭 1920 WebP로 줄인다. 배경, 창, 그림자, 커서가 모두 이미지 안에 들어간다.
- **창:** 창 1352×812, 모서리 18px, 부드러운 그림자. 왼쪽 위에 점 세 개만 두고 주소창은 넣지 않는다.
- **테두리 [결정, 2026.12.23]:** 웹 화면 이미지 둘레에는 선을 두르지 않는다. 상세와 목록 모두, 네 앱 공통이다. 먹색처럼 어두운 대표색에서 자동으로 넣던 옅은 테두리도 없앤다. 이미지 안에도 바깥 선을 그리지 않는다.
- **배경:** Currculator는 `#E1E5EE`로 확정했다. [제안] 다른 앱도 이 색에서 시작하고, 앱마다 사용자에게 확인받는다.
- **화면:** 관리자 도구처럼 왼쪽 패널과 넓은 작업 영역으로 짠다. 커서는 주요 단추나 항목 위에 놓고, 그 항목은 눌리기 직전 모습(hover)이나 상세 창이 뜬 모습으로 그린다. 커서가 글자를 가리지 않게 한다.
- **첫 화면(`web1`):** 휴대폰이 이미지의 오른쪽 아래를 덮는다. 실제 페이지에서 잰 시작점은 1280px에서 왼쪽 74.7%·위 39.3%, 768px에서 74.3%·41.7%, 375px에서 72.7%다. 주요 내용과 커서는 왼쪽 70% 안쪽에 둔다.
- **지킬 것:** 앱의 색, 글꼴, 말투와 실제 기능을 지킨다. 없는 기능은 그리지 않고, 데이터는 지어낸 값만 쓴다. 앱 코드는 고치지 않는다.
- **순서:** 비공개 아티팩트로 시안을 보여 주고, 앱마다 사용자가 확정한 뒤에 페이지에 넣는다. 지금 앱과 다른 점을 시안에 적는다.

### 이미지

한 가지 세트를 되풀이하지 않는다. 아래 여덟 유형을 섞고, 앱마다 재질과 소품을 다르게 쓴다.

| 유형 | 모습 | 어울리는 내용 |
|---|---|---|
| 점토 세트 | 대표색 한 가지로 된 무광 바닥과 도형 소품 | 앱의 첫인상, 대표 동작 |
| 실물 재질 | 나무, 돌, 천, 종이 위에 놓인 기기와 앱에 어울리는 물건 | 앱을 쓰는 상황, 문제 |
| 빛과 그림자 | 단순한 벽이나 바닥에 창살, 나뭇잎 그림자가 드리움 | 조용한 전환, 제약 |
| 초근접 | 화면 일부를 비스듬히 확대하고 앞뒤를 흐림 | 세부 결정 |
| 화면 분해 | 실제 화면의 카드와 단추가 층층이 떠오름 | 구조, 접근 방법 |
| 반사면 | 어두운 유리나 광택 판에 기기가 비침 | 결과 |
| 나란히 | 기기 여러 대를 줄, 겹침, 높낮이로 배열 | 흐름, 여러 사람이 함께 쓰는 기능 |
| 단독 오브제 | 미색 바탕에 기기 하나만 | 쉬어 가는 컷, 다음 프로젝트 |

**앱별 배정 (웹앱형)**

| 칸 | Kontrip | Currculator | 떡집 대목 장부 |
|---|---|---|---|
| 과제 (영상) | 실물 재질: 접힌 종이 지도, 돌 | 점토 세트 | 실물 재질: 나무 작업대, 면포 |
| 목표와 제약 | 단독 오브제 | 실물 재질: 나무 책상, 공책 | 빛과 그림자: 창호 격자 |
| 접근 | 화면 분해 | 빛과 그림자: 창살 | 나란히: 함께 보는 기기 여러 대 |
| 선택 1 (영상) | 점토 세트 | 화면 분해 | 점토 세트 |
| 선택 2 | 초근접 | 초근접 | 초근접 |
| 화면 모음 | 나란히 | 나란히 | 화면 분해 |
| 결과 | 빛과 그림자: 나뭇잎 | 반사면 | 실물 재질: 한지 |

**앱별 배정 (모바일앱형)**

| 칸 | 부팅 |
|---|---|
| 과제 | 실물 재질: 포근한 천 |
| 목표와 제약 (영상) | 점토 세트 |
| 접근 (영상) | 빛과 그림자: 창가 |
| 선택 1 | 초근접 |
| 선택 2 | 나란히: 서로 기댄 기기 |
| 결과 | 반사면 |

- **섞는 규칙:** 한 앱에 5가지 이상을 쓴다. 목업이 5장보다 적으면 장마다 유형이 달라야 한다(4장이면 4가지) [결정, 2026.12.23]. 같은 유형을 이어 놓지 않고, 점토 세트는 앱마다 한 번만 쓴다. 앱별 세션은 글에 더 맞는 유형으로 바꿀 수 있지만 이 규칙은 지킨다.
- **시리즈로 묶는 것:** 같은 기기 모양, 칸별 폭과 비율, 실제 앱 화면. 대표색은 바닥, 소품, 그림자 진 벽 중 한 곳에는 보이게 한다. 단독 오브제와 초근접은 예외다.
- **빛과 각도:** 장면마다 달라도 된다. 빛은 한 방향으로 하고, 화면 속 글자는 읽혀야 한다.
- **소품:** 앱의 상황을 떠올리게 하는 물건 1~4개. 화면을 가리지 않는다. 사람, 손, 실제 상표, 읽히는 글자는 넣지 않는다.
- **재질 사진:** Poly Haven처럼 CC0(출처 표시 없이 쓸 수 있는 조건)인 것만 쓰고, 이름과 주소를 `tools/mockup/README.md`에 적는다.
- **금지:** 앱에 없는 기능 꾸미기("모바일 화면"과 "웹 화면"의 확정 시안은 쓸 수 있다), 뜻 없는 그라데이션, 반짝임 효과.
- **파일:** WebP 품질 89~90. 전체 폭 1920px, 넓게·중간 1280px. 한 장 250KB 이하 목표. 이름은 편집기가 저장하는 경로와 같게 한다: `<slug>/<칸 경로>.<확장자>` (예: `problem/media/image.webp`, `problem/media/video.mp4`, `approach/diagram/image.svg`, `screens/web1/image.webp`, `objectImage.webp`). 다른 이름은 편집기에서 저장할 때 이 이름으로 바뀐다.

**칸별 폭과 비율** (유형이 바뀌어도 고정, 괄호는 760px 이하)

| 칸 | 웹앱형 | 모바일앱형 |
|---|---|---|
| 과제 | 영상 · 전체 · 16:9 (1:1) | 중간 · 4:5 |
| 목표와 제약 | 중간 · 1:1 | 영상 · 전체 · 16:9 (1:1) |
| 접근 | 전체 · 16:9 (16:10) | 영상 · 중간 · 4:5 |
| 선택 1 | 영상 · 중간 · 4:5 | 넓게 · 4:3 |
| 선택 2 | 넓게 · 4:3 | 전체 · 16:9 (5:4) |
| 화면 모음 | 전체 · 12:5 (6:5) | 없음 |
| 결과 | 전체 · 16:9 (5:4) | 전체 · 16:9 (5:4) |
| 다음 프로젝트 | 단독 오브제 · 1:1 | 단독 오브제 · 1:1 |

폭: 전체 = 화면 폭, 넓게 = 880px, 중간 = 640px. 화면이 이보다 좁으면 넓게와 중간은 좌우 16px만 남긴다.

### 영상

- 앱마다 2개. 한 영상은 앱의 동작 하나만 보여 준다.
- **움직임:** 카메라와 소품은 고정, 화면 속만 움직인다. 누름 0.42초 → 가라앉음 0.34초 → 옆으로 넘어감 0.46초 → 새 화면이 솟음 0.5초(조각마다 0.045초 차이). 각 화면은 3~3.6초 보인다.
- **유형별 움직임:** 화면 분해 영상은 화면의 층이 벌어졌다가 다시 모인다. 다른 유형의 영상은 위의 화면 전환을 쓴다.
- **길이:** 6~10.2초, 처음과 끝이 이어지는 반복. 자막, 소리, 커서, 장면 전환이 없다.
- **파일:** H.264 mp4, 30fps, crf 18, 소리 트랙 없음. 가로 1280×720, 세로 720×900. 하나에 1.1MB 이하 목표.
- **정지 화면:** 첫 화면의 조각이 다 솟은 상태를 쓴다. 영상 없이 봐도 내용이 통해야 한다.
- **재생:** 화면에 들어오면 받아서 재생하고 벗어나면 멈춘다. 오른쪽 아래 44px 멈춤 단추. "움직임 줄이기"에서는 정지 화면만 보인다.

### 구조도

- 바탕 `pale`, 선과 글자 `#121212`, 강조할 칸 하나만 `deep` 면에 `onDeep` 글자. 1px 선, 각진 칸, 3D 효과 없음.
- 폭 880px, 그림 속 글자는 880px에서 16px 이상. 왼쪽에서 오른쪽으로 흐르고 칸은 7개 이하.
- 760px 이하에서는 그림을 640px로 두고 상자 안에서만 옆으로 민다.

## Review Focus

1. 띄어쓰기 없는 긴 표제나 4줄 표제: 잘리거나 페이지가 옆으로 넘치지 않는다. (Task 4)
2. 웹앱형에 휴대폰 화면이 하나도 없음: 빈 기기 틀이 나오지 않고 옆 칸이 넓어진다. (Task 3, 4)
3. 영상을 받지 못하거나 자동 재생이 막힘: 정지 화면이 남고 단추는 "재생" 상태다. (Task 4)
4. 링크 칸에 `javascript:`나 `react.dev` 같은 값: 공개할 때 빌드가 이유를 알리며 실패한다. (Task 1)
5. 순서 숫자가 같거나 비어 있음: 빌드할 때마다 순서가 바뀌지 않는다. (Task 1)

## 파일 구조

| 파일 | 맡은 일 |
|---|---|
| `src/lib/project-colors.ts` | 대표색 코드에서 지면 색 네 가지를 계산 |
| `src/lib/project-schema.ts` | YAML 검사, 공개할 때만 필수 칸 검사 |
| `src/lib/projects.ts` | 노출, 순서, 번호, 다음 프로젝트, 틀별 칸 배치(순수 함수) |
| `src/lib/projects-content.ts` | 컬렉션을 읽어 위 함수에 넘김, 소개 페이지용 카드 |
| `src/pages/portfolio/[...slug].astro` | 목록과 상세 주소. 공개 0개면 아무 페이지도 만들지 않음 |
| `src/components/portfolio/*.astro` | `ProjectList`, `ProjectSpread`, `ProjectDetail`, `ProjectHero`, `StorySection`, `Shot`, `Diagram`, `NextProjects`, `DeviceFrame` |
| `src/scripts/project-video.ts` | 영상 재생과 멈춤 |
| `src/pages/og/portfolio/[slug].png.ts` | 공유 이미지 |
| `tools/mockup/` | 목업 제작 도구와 사용 문서 |
| `tests/fixtures/projects/*.yaml` | 화면 확인용 예시. 배포에 절대 쓰지 않음 |

---

### Task 1: 색, 스키마, 규칙

**Files:**
- Create: `src/lib/project-colors.ts`, `src/lib/project-schema.ts`, `src/lib/projects.ts`
- Test: `tests/unit/project-colors.test.ts`, `tests/unit/project-schema.test.ts`, `tests/unit/projects.test.ts`

**Interfaces (Produces):**

```ts
// project-colors.ts
export type Hex = string; // '#rrggbb'
export type Palette = { deep: Hex; pale: Hex; onDeep: Hex; title: Hex };
export function contrast(a: Hex, b: Hex): number;   // WCAG 대비
export function paletteOf(deep: Hex): Palette;

// project-schema.ts
export type Media = { image: string; alt: string; caption?: string; video?: string };
export type Diagram = { image: string; alt: string; caption?: string };
export type Screen = { image: string; alt: string };
export const projectSchema: z.ZodType; // 아래 ProjectData를 돌려준다
export type ProjectData = {
  title: string; status: 'draft' | 'upcoming' | 'published'; order?: number;
  kind: 'web' | 'mobile'; color?: Hex;
  platform?: string; headline?: string;
  summary?: string; outcome?: string;   // 한 줄 설명, 결과 한 줄
  role?: string; startDate?: Date; endDate?: Date; tech: string[]; links: { label: string; url: string }[];
  screens: { web1?: Screen; web2?: Screen; phone1?: Screen; phone2?: Screen; phone3?: Screen };
  heroCaption?: string; cardImage?: Screen; objectImage?: string;
  problem: { say?: string; body?: string; media?: Media };
  goals: { body?: string; media?: Media };
  approach: { say?: string; body?: string; diagram?: Diagram; media?: Media };
  choice1: { title?: string; body?: string; diagram?: Diagram; media?: Media };
  choice2: { title?: string; body?: string; diagram?: Diagram; media?: Media };
  gallery: { body?: string; media?: Media };
  result: { say?: string; body?: string; media?: Media };
  proof: { body?: string }; regrets: { body?: string };
};

// projects.ts
export type Project = ProjectData & { slug: string };
export type SectionKey = 'problem' | 'goals' | 'approach' | 'choice1' | 'choice2' | 'gallery' | 'result' | 'proof' | 'regrets';
export type ShotLayout = { width: 'full' | 'wide' | 'mid'; ratio: string; mobileRatio?: string };
export function visibleProjects(all: Project[], includeDrafts: boolean): Project[]; // 순서대로. 공개가 0개면 []
export function nextProjects(visible: Project[], slug: string): Project[];           // 뒤의 2개, 끝이면 처음으로
export function sectionsOf(p: Project): SectionKey[];                                // 내용이 있는 구간만, 화면 순서대로
export function shotLayout(kind: Project['kind'], key: SectionKey): ShotLayout | null;
export function paragraphs(text: string): string[];                                  // 빈 줄로 나눔
export function headlineLines(p: Pick<Project, 'title' | 'headline'>): string[];
export function projectYear(p: Project): string;          // '2026', '2025–2026', 진행 중이면 '2026–'
```

- [ ] **Step 1: 실패하는 테스트를 쓴다.** 이름과 확인할 내용:
  - `앱 네 색의 지면 색`: `paletteOf`의 `onDeep`, `pale`이 대표색 표와 같다(대소문자 무시). `title`은 Kontrip만 `#121212`이고 나머지는 대표색이다.
  - `어떤 색이어도 읽힌다`: `#000000`, `#ffffff`, `#777777`, `#ffd400`에서도 `onDeep`/`deep` ≥ 4.5, `#121212`/`pale` ≥ 4.5, `title`/`#fff7f4` ≥ 3
  - `대표색`: `#22a6aa`, `#22A6AA`는 통과, `22a6aa`, `teal`, `#fff`는 실패
  - `초안은 제목만 있어도 통과`, `공개 예정은 제목만 있어도 통과`
  - `공개는 필수 칸이 비면 실패`: 완전한 자료에서 하나씩 뺀 `test.each`. 대상은 `color`, `platform`, `summary`, `outcome`, `role`, `startDate`, `tech`, `problem.say`, `problem.body`, `approach.say`, `approach.body`, `result.say`, `result.body`, `proof.body`. 오류의 `path`가 그 칸을 가리킨다. `problem.media`는 필수가 아니다 [결정, 2026.12.23].
  - `접근은 구조도나 목업 중 하나만 있어도 통과, 둘 다 없으면 실패`
  - `첫 화면`: 웹앱형은 `screens.web1`, 모바일앱형은 `screens.phone1`이 없으면 실패
  - `이미지가 있으면 대체 글 필수`, `글 없이 목업만 있는 구간은 실패`, `종료일이 시작일보다 빠르면 실패`
  - `편집기가 남긴 null, '', {}는 없음으로 본다`: 이미지, 영상, 글, 날짜, 구간 객체
  - `링크`: `https://a.dev/x`는 통과. `javascript:alert(1)`, `react.dev`는 공개일 때 실패, 초안이면 그 링크를 버린다.
  - `visibleProjects`: 초안 제외, `includeDrafts`면 포함, 공개 예정만 있으면 `[]`. 순서가 같으면 slug순, 순서가 없으면 맨 뒤.
  - `nextProjects`: `[a,b,c,d]`에서 `c` → `[d,a]`, `[a,b]`에서 `a` → `[b]`, `[a]` → `[]`
  - `sectionsOf`: 글이 없는 구간은 빠지고, 모바일앱형에는 `gallery`가 없다.
  - `shotLayout`: "칸별 폭과 비율" 표 전체를 그대로 비교한다. `proof`, `regrets`는 `null`.
  - `headlineLines`: 줄바꿈대로 나누고, 비면 `[title]`. `paragraphs`: `'가\n나\n\n다'` → `['가\n나', '다']`
- [ ] **Step 2: 실패 확인.** `npx vitest run tests/unit/project` → 모듈을 찾지 못해 FAIL
- [ ] **Step 3: 세 파일을 구현한다.** 빈 값 정리는 `schema.ts`처럼 `z.preprocess`, 공개 검사는 `superRefine`으로 한다. 링크 검사는 `field-rules.ts`의 `SOURCE_URL_RE`에 빈 값 금지를 더한다.
- [ ] **Step 4: 통과 확인.** 같은 명령 → PASS
- [ ] **Step 5: 커밋.** `feat: 포트폴리오 데이터 규칙과 대표색`

### Task 2: 컬렉션과 편집기 메뉴

**Files:**
- Create: `src/lib/projects-content.ts`, `src/content/projects/.gitkeep`, `tests/fixtures/projects/{web-full,web-min,mobile-full,mobile-min,upcoming}.yaml`, `tests/fixtures/projects/README.md`
- Modify: `src/content.config.ts`, `keystatic.config.tsx`, `src/lib/urls.ts`
- Test: `tests/unit/project-fixtures.test.ts`, `tests/unit/urls.test.ts`

**Interfaces:**
- Consumes: Task 1 전체
- Produces:

```ts
// projects-content.ts
export async function getProjects(): Promise<Project[]>; // visibleProjects(…, import.meta.env.DEV)
export type ProjectCard = { slug: string; title: string; summary?: string; platform?: string;
  cardImage?: Screen; status: 'draft' | 'upcoming' | 'published'; href: string | null }; // 공개 예정은 href null
export async function getProjectCards(): Promise<ProjectCard[]>;
// urls.ts
export const portfolioPath = (slug?: string): string; // '/portfolio/' 또는 `/portfolio/${slug}/`
// 환경 변수: PORTFOLIO_FIXTURES=1이면 컬렉션이 tests/fixtures/projects를 읽는다
```

- [ ] **Step 1: 실패하는 테스트를 쓴다.** 예시 5개가 `projectSchema`를 통과한다. `*-min`은 필수 칸만 있고 `web-min`에는 휴대폰 화면이 없다. `*-full`은 모든 칸이 차 있다. 공개 예시 4개가 앱 네 색을 하나씩 쓴다. `portfolioPath()`와 `portfolioPath('kontrip')`의 값도 확인한다.
- [ ] **Step 2: 실패 확인.** `npx vitest run tests/unit/project-fixtures.test.ts tests/unit/urls.test.ts` → FAIL
- [ ] **Step 3: 컬렉션과 함수를 만든다.** `projects`는 `glob({ pattern: '*.yaml' })`. slug는 `isValidSlug`로 검사한다. `PORTFOLIO_FIXTURES=1`인데 개발 서버(`astro dev`)가 아니면 오류로 멈춘다. 예시 이미지는 이미 있는 `/apple-touch-icon.png`를 쓴다.
- [ ] **Step 4: 편집기에 "프로젝트" 메뉴를 더한다.** `path: 'src/content/projects/*'`, `format: { data: 'yaml' }`, `slugField: 'title'`. 이미지와 영상은 `directory: 'public/images/portfolio'`, `publicPath: '/images/portfolio/'`. 영상은 `fields.file`. 대표색은 `#rrggbb`만 받는 글자 칸이다. 필드 이름은 `ProjectData`와 1:1이고, 상태 기본값은 `draft`다. 각 목업 칸의 설명에 권장 크기를 적는다(예: `영상, 1280×720`).
- [ ] **Step 5: 통과 확인.** 같은 명령 → PASS. `npm run build` → 성공(프로젝트 0개)
- [ ] **Step 6: 편집기를 직접 확인한다.** 빈 포트에서 dev 서버를 띄우고 Playwright로 새 프로젝트를 만들어 이미지, SVG 구조도, mp4를 올리고 저장한 뒤 다시 연다. 파일이 `public/images/portfolio/<slug>/`에 있고 값이 그대로다. 손으로 쓴 YAML(이미지 이름이 `problem.webp`)도 열고 저장해 경로가 깨지지 않는지 본다. 만든 시험 파일은 지우고 서버를 끈다.
- [ ] **Step 7: 커밋.** `feat: 편집기 프로젝트 메뉴와 컬렉션`

### Task 3: 주소, 메뉴, 목록 화면

**Files:**
- Create: `src/pages/portfolio/[...slug].astro`, `src/components/portfolio/{ProjectList,ProjectSpread,DeviceFrame}.astro`, `playwright.portfolio.config.ts`, `tests/e2e-portfolio/list.spec.ts`, `tests/e2e/portfolio-empty.spec.ts`
- Modify: `src/components/SiteHeader.astro`, `src/layouts/BaseLayout.astro`, `package.json`(스크립트 `test:e2e:portfolio`)

**Interfaces:**
- Consumes: `getProjects`, `portfolioPath`, `paletteOf`
- Produces: `DeviceFrame` props `{ kind: 'web' | 'phone'; src: string; alt: string }`. `activeNav`에 `'portfolio'` 추가. 지면 최상위 요소에 `--deep --pale --on-deep --title`을 넣는다. 예시 자료로 도는 dev 서버용 Playwright 설정(포트 4410, `PORTFOLIO_FIXTURES=1`).

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `portfolio-empty.spec.ts`(일반 빌드): dist에 `/portfolio/`가 없으면 메뉴에 "포트폴리오"가 없고, 주소는 404이며, 사이트맵에도 없다. dist에 있으면 셋 다 있다.
  - `list.spec.ts`(예시 자료): 메뉴 순서가 `글, 시리즈, 포트폴리오, 소개`. `h1` 1개는 `포트폴리오`이고[제안] 직군은 없다[결정, 2026.12.23]. 공개 지면마다 이미지가 1개이고 면 안에 다 보인다[결정, 2026.12.23]. 지면이 순서대로이고 번호가 `No.1`부터 이어진다. 역할·연도·결과가 보인다. 공개 예정에는 링크가 없고 "공개 예정"이 있다. "소개와 연락 보기"가 `/about/`으로 간다. `web-min`에 `[data-device="phone"]`이 0개이고 남은 칸의 폭 합이 지면 폭과 같다. 1280·768·375px에서 `scrollWidth <= clientWidth`.
- [ ] **Step 2: 실패 확인.** `npm run test:e2e:portfolio` → FAIL
- [ ] **Step 3: 구현한다.** 배치는 `2026-12-23-portfolio-mockups/list.html`의 `.s1`(웹앱형), `.s2`(모바일앱형), `.s3`(공개 예정)을 따른다. 단, 앱마다 이미지는 하나만 두고 두 틀이 같은 격자를 쓴다[결정, 2026.12.23]. 이미지는 `web1`·`phone1`이다[제안]. 자세한 것은 스펙의 "목록 페이지"에 있다. 시안의 역량, 한 줄 소개, 소개·연락 구역은 만들지 않는다. `getStaticPaths`는 공개가 있을 때만 `{ slug: undefined }`(목록)와 공개된 slug를 돌려준다.
- [ ] **Step 4: 통과 확인.** `npm run test:e2e:portfolio` → PASS. `npm run build` 뒤 `E2E_PORT=4400 npm run test:e2e` → 기존 테스트까지 PASS
- [ ] **Step 5: 커밋.** `feat: 포트폴리오 목록 화면`

### Task 4: 상세 화면

**Files:**
- Create: `src/components/portfolio/{ProjectDetail,ProjectHero,StorySection,Shot,Diagram,NextProjects}.astro`, `src/scripts/project-video.ts`, `tests/e2e-portfolio/detail.spec.ts`, `tests/fixtures/clip.webm`(1초짜리 무음)
- Modify: `src/pages/portfolio/[...slug].astro`, `tests/fixtures/projects/web-full.yaml`(긴 표제)

**Interfaces:**
- Consumes: `sectionsOf`, `shotLayout`, `nextProjects`, `paragraphs`, `headlineLines`, `DeviceFrame`
- Produces: `Shot` props `{ media: Media; layout: ShotLayout }`, `Diagram` props `{ diagram: Diagram }`

- [ ] **Step 1: 실패하는 테스트를 쓴다.**
  - `순서`: `web-full`의 제목이 과제 → 목표와 제약 → 접근 → 선택 1 → 선택 2 → 화면 모음 → 결과 → 확인한 방법 → 아쉬운 점과 다음에 바꿀 점 → 다음 프로젝트다. 선택 1·2는 입력한 제목으로 나온다. `web-min`에는 비운 구간의 제목이 없다.
  - `정보`: 역할, 기간 `yyyy.mm.dd ~ yyyy.mm.dd`, 종료일이 없으면 `~ 진행 중`, 기술, 링크. 링크가 없으면 그 줄이 없다.
  - `폭과 비율`: 1280px에서 `full`은 1280, `wide`는 880, `mid`는 640px. 375px에서 `mobileRatio`가 적용된다. 전체 폭 이미지는 휴대폰에서 조금만 자른다: 과제·목표 4:3, 선택 2·결과 16:10. 접근과 화면 모음은 자르지 않는다 [결정, 2026.12.23].
  - `구조도`: 목업보다 먼저 나온다. 375px에서 그림 폭은 640px, 상자는 옆으로 밀리고 페이지는 넘치지 않는다. 상자에 키보드로 들어갈 수 있고 원본 링크가 있다.
  - `표제`: 띄어쓰기 없는 14자와 4줄 표제가 1280·768·375px에서 화면 안에 들어온다.
  - `영상`: `page.route`로 `clip.webm`을 돌려준다. 화면에 들어오기 전에는 요청이 없고, 들어오면 재생, 벗어나면 멈춘다. 단추를 누르면 멈추고 다시 들어와도 멈춘 채다. 이름은 "영상 멈춤"/"영상 재생"이다. 요청이 실패하면 정지 화면이 보이고 단추는 "영상 재생"이다. `reducedMotion: 'reduce'`에서는 `<video>` 요청이 없다.
  - `다음 프로젝트`: 두 개까지, 자기 자신은 없음, 공개 예정은 링크 없음, 물체 이미지가 없으면 대표색 면.
- [ ] **Step 2: 실패 확인.** `npm run test:e2e:portfolio` → 새 테스트 FAIL
- [ ] **Step 3: 구현한다.** 위쪽은 `detail.html`의 `.c1-hero`/`.c1-shot`(웹앱형), `.c2-hero`(모바일앱형), 아래는 `.story` 이하를 따른다. 시안에 박힌 `--navy`, `--red`는 `--deep` 계열로 바꾼다. 대표색 면 위의 바로 가기 hover 글자도 `--on-deep`이다. 값은 "스타일 기준"이 우선이다. 바로 가기 단추는 실제 링크(`#problem`, `#approach`, `#result`)로 만든다.
- [ ] **Step 4: 통과 확인.** `npm run test:e2e:portfolio` → PASS
- [ ] **Step 5: `verifier`로 캡처를 본다.** 예시 4개의 상세와 목록을 1280·768·375px로 찍어 겹침, 빈칸, 읽기 어려운 글자를 확인한다.
- [ ] **Step 6: 커밋.** `feat: 포트폴리오 상세 화면`

### Task 5: 검색 정보와 공유 이미지

**Files:**
- Create: `src/pages/og/portfolio/[slug].png.ts`
- Modify: `src/lib/og.ts`, `src/lib/urls.ts`, `src/pages/portfolio/[...slug].astro`
- Test: `tests/unit/og.test.ts`, `tests/e2e-portfolio/seo.spec.ts`

**Interfaces:**
- Produces: `OgInput`에 `{ kind: 'project'; color: Hex; lines: string[]; title: string; label: string }` 추가. `projectOgPath(slug: string): string` → `/og/portfolio/<slug>.png`

- [ ] **Step 1: 실패하는 테스트를 쓴다.** 네 색 모두 1200×630 PNG가 나온다. 상세의 `<title>`은 `<제목> | soggiebun`, 설명은 한 줄 설명, `og:image`는 위 주소다. 빵 부스러기 정보는 홈 → 포트폴리오 → 제목. 목록 제목은 `포트폴리오 | soggiebun`. 상세에 `data-pagefind-body`가 없다.
- [ ] **Step 2: 실패 확인.** `npx vitest run tests/unit/og.test.ts` → FAIL
- [ ] **Step 3: 구현한다.** 글의 공유 이미지 배치를 그대로 쓰고 색만 `deep`/`onDeep`, 위 글자는 `SOGGIEBUN · <label>`(플랫폼)로 한다.
- [ ] **Step 4: 통과 확인.** 위 명령과 `npm run test:e2e:portfolio` → PASS
- [ ] **Step 5: 예시 자료로 주소를 확인한다.** 예시는 개발 서버에서만 읽으므로 `npm run test:e2e:portfolio`로 본다: 목록과 공개 4개의 상세가 열리고 `upcoming`은 상세가 없다. `PORTFOLIO_FIXTURES=1 npm run build`는 오류로 멈춘다. 사이트맵과 RSS는 일반 빌드(`npm run test:e2e`)로 확인한다.
- [ ] **Step 6: 커밋.** `feat: 포트폴리오 공유 이미지와 검색 정보`

### Task 6: 목업 도구와 스타일 견본

**Files:**
- Create: `tools/mockup/{package.json,package-lock.json,cli.mjs,README.md}`, `tools/mockup/stage/{index.html,mock.js,scenes.js,worlds.js}`, `tools/mockup/lib/{server,render,clean,encode,finish}.mjs`, `tools/mockup/projects/sample-web/`, `tools/mockup/projects/sample-mobile/`, `tests/unit/mockup-config.test.ts`
- Modify: `.gitignore`(`tools/mockup/.work/`)
- 원본: 시안 때 쓴 `mockup-tool/`. `tools/mockup/`으로 대체돼 지웠다(2026.12.23).

**Interfaces (Produces):** 앱별 세션이 쓰는 규격이다.

```
tools/mockup/projects/<slug>/project.json
  { "kind": "web"|"mobile", "color": "#rrggbb",
    "lifts": { "phone-1": Lift[], … }, "play": { "problem": ["web-1","web-2"], "choice1": ["phone-1","phone-2"] },
    "shots": { "problem": { "type": SceneType, "surface"?: string, "props"?: string[], "shadow"?: string }, … } }
SceneType = "clay"|"material"|"shadow"|"macro"|"exploded"|"reflection"|"lineup"|"object"
tools/mockup/projects/<slug>/screens/{web-1,web-2,phone-1,phone-2,phone-3}.png
  web 1440×900, phone 390×844 화면을 2배 이상으로 캡처
Lift = { kind: 'box'|'dome', x, y, w, h, r?, z, on?, tap?, sample? }   // 좌표는 1440×900 / 390×844 기준
node cli.mjs still <slug> [칸…] [--draft]    // --draft: 절반 크기, 낮은 표본
node cli.mjs video <slug> [칸…]
출력: public/images/portfolio/<slug>/{problem/media/video.mp4,problem/media/image.webp,goals/media/image.webp,…,objectImage.webp}
```

- [ ] **Step 1: 실패하는 테스트를 쓴다.** `worldOf('#22a6aa')`가 대표색 세트와 밝은 세트를 돌려주고, `scenes.js`에 여덟 유형이 모두 있으며, 칸별 출력 비율이 `shotLayout`과 같다. 같은 유형이 이어지거나, 점토 세트가 두 번이거나, 유형이 5가지(목업이 5장보다 적으면 그 장수)보다 적으면 이유를 알리며 실패한다(견본용 `sample-*`은 제외). `project.json`이 잘못되면(없는 화면, 화면 밖 좌표) 빠진 이름을 알려 준다.
- [ ] **Step 2: 실패 확인.** `npx vitest run tests/unit/mockup-config.test.ts` → FAIL
- [ ] **Step 3: 도구를 옮기고 고친다.**
  - 절대 경로와 `../mock/out` 경로를 없애고 `import.meta.dirname` 기준으로 바꾼다. 중간 파일은 `.work/`에 둔다.
  - 장면 이름에서 `p1-`/`p2-`를 떼고 틀별로 나눈다. 장면에 박힌 색은 `worlds.js`의 `worldOf(color: Hex)`에서 받는다. `p1-top`의 빨간 소품 끝도 `accent`로 바꾼다.
  - 기존 장면은 점토 세트(`desk`, `press`, `graph`), 초근접(`macro`), 나란히(`row`, `stage`), 단독 오브제(`lay`, `next`)의 바탕으로 쓴다. 실물 재질, 빛과 그림자, 화면 분해, 반사면은 새로 만든다.
  - 특정 화면 이름에 묶인 예외 두 곳을 자료로 옮긴다: `mock.js`의 `phone-2` 색 추출 → `Lift.sample`, `clean.mjs`의 `p1-desk` 잡음 제거 세기 → 장면의 `denoise`.
  - 서버 포트가 쓰이고 있으면 다른 빈 포트를 고른다.
- [ ] **Step 4: 점토 세트의 바닥색을 맞춘다.** 점토 바닥은 빛을 받아 코드보다 밝거나 어둡게 찍힌다. 네 색마다 점토 세트를 `--draft`로 찍어, 소품과 그림자가 없는 밝은 바닥의 평균색이 대표색과 CIEDE2000 5 이내가 되도록 바닥 재질 색을 조정하고 `worlds.js`에 적는다. 다른 유형은 재질 본래의 색을 살리고 대표색은 소품이나 벽에 쓴다.
- [ ] **Step 5: 통과 확인.** 테스트 PASS. `node cli.mjs still sample-web --draft`가 오류 없이 끝난다.
- [ ] **Step 6: 견본을 만들어 사용자에게 확인받는다.** 예시 화면으로 여덟 유형의 정지 이미지를 하나씩, 네 앱의 대표색이 두 번씩 나오게 만든다. 앱별 재질과 소품을 쓴 실물 재질 컷은 네 앱 모두 만든다. 점토가 아닌 유형의 영상 하나와 구조도 예시 하나도 넣는다. 새 유형이 어색하거나 렌더링이 지나치게 오래 걸리면 숨기지 않고 함께 보고한다. 앱별 색이 실제 상세 위쪽 영역과 함께 보이는 비공개 페이지로 보여 준다. **승인 전에는 앱별 목업을 만들지 않는다.** 바뀐 값은 이 계획의 "스타일 기준"과 `worlds.js`에 함께 반영한다.
- [ ] **Step 7: README를 쓴다.** 캡처 준비, 좌표 재는 법, 명령, 걸리는 시간, 캡처와 카드 이미지를 WebP로 줄이는 법, "스타일 기준" 링크.
- [ ] **Step 8: 커밋.** `feat: 포트폴리오 목업 제작 도구`

### Task 7: 전체 확인과 넘겨주기

- [ ] **Step 1: 전체 검사.** `npm test`, 타입 검사, `npm run build`, `E2E_PORT=4400 npm run test:e2e`, `npm run test:e2e:portfolio` → 모두 PASS
- [ ] **Step 2: 배포해도 바뀌는 것이 없는지 본다.** 프로젝트 0개인 일반 빌드에서 메뉴와 기존 페이지가 전과 같다. 빌드 결과에 `tests/fixtures`의 내용이 없다.
- [ ] **Step 3: 사용자에게 화면을 보여 주고** `main` 병합과 push를 각각 확인받는다.
- [ ] **Step 4: 앱별 세션 4개와 소개 페이지 세션에 알린다.** 병합된 커밋, `ProjectData`, `getProjectCards()`, 목업 도구 규격, 확정된 스타일 기준.

## 앱별 작업으로 넘어가는 순서

Task 1~2가 끝나면 앱별 세션은 글과 구조도를, Task 6의 견본이 승인되면 목업을 만들 수 있다. 첫 앱은 떡집 대목 장부다. 이 앱에서 드러난 틀의 문제를 고친 뒤 나머지 셋을 진행한다.
