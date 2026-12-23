# Currculator 포트폴리오 상세 페이지 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/portfolio/currculator/`를 근거 있는 글, 구조도 3개, 실제 앱 화면, 목업으로 채운다.

**Architecture:** 글은 공통 틀의 `projects` 컬렉션 파일 하나에 넣는다. 캡처는 가짜 응답을 넣은 Playwright 스크립트로 찍고, 목업은 공통 도구(`tools/mockup/`)로 만든다. 공통 틀의 코드는 고치지 않는다.

**Tech Stack:** YAML, SVG, Playwright(블로그에 이미 있음), 공통 목업 도구

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md`, `docs/superpowers/plans/2026-12-23-portfolio-base.md`의 "스타일 기준"

## Global Constraints

- **선행 조건:** 사용자가 이 계획을 승인했다. 글, 구조도, 캡처(Task 1~3)는 `portfolio/base`(`be1caa9` 이후)를 합쳐서 먼저 시작할 수 있다. 목업(Task 4)은 공통 견본을 사용자가 승인한 뒤에 시작한다.
- 공개(Task 5)는 공통 틀이 `main`에 들어온 뒤에 한다.
- 대표색은 먹색 `#1D1D1F`다(사용자가 정함, 2026.12.23). 앱의 글자색 `--color-ink`와 같은 값이다. 다른 색은 틀이 계산한다: `onDeep` `#FFFFFF`, `pale` `#DBD4D2`.
- `tools/mockup/` 아래 파일은 공통 목업 도구가 `portfolio/base`에 들어온 뒤에 커밋한다. 그전에는 작업 폴더에만 둔다.
- 앱 저장소(로컬 `currculator` 폴더)는 읽기만 한다. 실행이 필요하면 임시 폴더에 복사한다.
- 실제 강의명, 강사명, 책 제목을 캡처에 넣지 않는다. 운영 서비스에는 화면 요청만 보낸다.
- 공통 틀, `/about/` 파일을 고치지 않는다. 4321 포트의 서버를 끄지 않는다.
- `status`는 사용자가 공개를 확인할 때까지 `draft`다. 커밋과 push도 확인받는다. 공개 저장소라 초안도 push하면 보인다.
- 글에 없는 수치를 더하지 않는다. "32%"는 무엇과 비교했는지 설명한 문장 바로 옆에서만 쓴다.
- **읽는 사람은 앱을 써 보지 않았고 코드도 볼 수 없는 채용 담당자다.** 아래 "글쓰기 기준"을 글, 구조도, 캡션, 대체 글에 모두 지킨다.

## Review Focus

1. 책 화면을 배포된 기능으로 오해함: 책의 새 흐름이 나오는 캡션과 본문마다 "배포 전"이 있다. (Task 1, 5)
2. 32%를 사용자 시간 절약으로 오해함: 무엇과 비교했는지, 더 벗어난 강의 2개도 함께 나온다. (Task 1, 5)
3. 캡처에 실제 강의나 오늘 날짜가 섞임: 가짜 제목만 있고 "오늘"은 2026.11.02다. (Task 3)
4. 375px에서 구조도 글자가 작아짐: 그림은 640px을 유지하고 상자 안에서만 밀린다. (Task 2, 5)
5. 웹 화면에서 겹쳐 놓인 휴대폰이 강의·책 선택지나 커서를 가림: 검사에 걸리면 저장하지 않는다. (Task 3)

---

## 사용자가 정한 것 (2026.12.23)

- 만든 이유: 직접 겪은 불편
- 가장 중요한 선택: 추출과 계산을 나눈 구조
- 아쉬운 점: 강의 사이트의 구조 변경을 자동으로 알아채지 못함
- 역할: 1인 개발. AI 활용도 밝힘
- 책 기능까지 싣고, 배포 전이라고 표시
- 큰 글자는 앱 이름, 바로 아래는 "책/강의 목차를 보고, 공부 계획을 짜주는 어플리케이션"
- 크게 보이는 앱 화면은 강의와 책을 고르는 첫 화면
- 책 목차 기능을 과제부터 결과까지 함께 다룸
- 앱의 브랜드 색은 `#0066CC`가 맞지만, 떡집 대목 장부의 파랑과 비슷해 페이지의 대표색은 먹색 `#1D1D1F`로 바꿈
- 코드를 못 보고 앱도 써 보지 않은 채용 담당자가 읽어도 이해되게 쓰기

**글쓰기 기준**

- 무슨 일이 일어나는지 쉬운 말로 먼저 쓰고, 면접관이 찾을 기술 이름은 괄호로 한 번만 붙인다.
- 규칙은 숫자가 든 예시로 설명한다. 앱 화면을 봐야만 아는 말은 쓰지 않는다.
- 파일명, 함수명, 내부 문서 번호는 본문에 쓰지 않는다. 근거로만 이 계획에 남긴다.
- 수치는 무엇을 쟀고 무엇과 비교했는지 함께 쓴다.

**책 기능의 실제 상태** (질문 때 안내를 바로잡은 내용)

| 구분 | 배포 사이트 (`360a330`) | 로컬 branch `feat-3-book-split` |
|---|---|---|
| 책 검색 | 있음 (국립중앙도서관) | 있음 |
| 목차 | 국립중앙도서관에 쪽 정보가 있는 책만 | YES24 목차 추가 |
| 나누기 | 한 쪽을 2분으로 환산 | 쪽수 또는 장·절 개수 |

"배포 전"은 오른쪽 칸의 새 흐름에만 붙인다. 목차 사진 인식(OCR)과 서버 DB는 제안 단계라 싣지 않는다(`docs/ADR.md` ADR-019~021).

## 기본 정보

| 칸 | 값 | 근거 |
|---|---|---|
| `title` / slug | Currculator / `currculator` | README |
| `order` | 2 | 설계의 앱 순서 |
| `kind` / `color` | `web` / `#1D1D1F` | 앱의 `--color-ink`, 사용자가 정함 |
| `platform` | 웹 | README |
| `titleEn` | Currculator (가장 큰 글자) | 공통 결정 2026.12.23 |
| `headline` | `책/강의 목차를 보고,` ⏎ `공부 계획을 짜주는 어플리케이션` (두 번째로 큰 글자) | 사용자가 정함 |
| `summary` | 책/강의 목차를 보고, 공부 계획을 짜주는 어플리케이션 | 사용자가 정함 |
| `deck` | 쓰지 않음. 네 앱 모두 맨 위에는 앱 이름과 표제만 둠. 공통 틀에서 칸이 없어짐(`48c6059`) | 사용자가 정함 |
| `outcome` | 실제 온라인 강의 5개를 시험해 5개 모두 날짜별 계획으로 만듦 | `docs/EVALUATION.md` |
| `role` | 1인 개발 (기획, 설계, 개발) | 커밋 작성자 1명, 사용자 답 |
| `startDate` / `endDate` | 2026-11-02 / 2026-11-05 | 첫 커밋 `6723662`, 마지막 커밋 `d84186b`. 사용자 확인 |
| `tech` | TypeScript, Next.js, React, Tailwind CSS, Vitest, Playwright, GitHub Actions, Vercel | `package.json`, `ci.yml`, ADR-009 |
| `links` | 서비스 `https://currculator.vercel.app`, 저장소 `https://github.com/healtheefart/Currculator` | README, 원격 주소(공개 확인) |
| `heroCaption` | 첫 화면에서 강의나 책을 고르면, 휴대폰 화면처럼 달력에 날짜별 계획이 채워집니다 | Task 3 |

`cardImage`는 비운다. 소개 페이지 카드의 그림은 그쪽 세션이 정한다.

## 구간별 글과 구조도

문장은 `src/content/projects/currculator.yaml`이 기준이다. 여기에는 근거만 남긴다.

| 칸 | 다루는 것 | 근거 |
|---|---|---|
| 과제 | 강의와 책의 분량을 직접 나누던 불편 | 사용자 답, `docs/PRD.md` |
| 목표와 제약 | 강의 흐름을 먼저 완성하고 책으로 넓힘 | ADR-003, 005, 008, 010 |
| 접근 + 구조도 | 읽기와 계산 분리, 정해 둔 페이지에만 접속 | ADR-002, 011, 016, 018, `fetch-page.ts` |
| 선택 1 + 구조도 | 목표에 가장 가까운 곳에서 끊기. 강의와 책이 같은 규칙 | ADR-005, 022, `distributeByTarget` |
| 선택 2 + 구조도 | 쪽 번호가 없는 책: YES24 추가, 개수로 나누기 | `docs/book-api.md`(70권 중 목차 12권, 쪽 번호 1권), ADR-017, 018(문제집 5권), 022 |
| 화면 모음 | 첫 화면, 강의 계획, 책 계획 | Task 3의 캡처 |
| 결과, 확인한 방법 | 강의 5개 측정. 책은 재지 않음 | `docs/EVALUATION.md`, `submission/프롬프트.md`, 커밋 `2534992` |
| 아쉬운 점 | 사이트 구조 변경을 알아채지 못함 | 사용자 답, ADR-003, 007 |

구조도는 `diagrams.py`로 만든다. 공통 기준(폭 880, 글자 16px 이상, 칸 7개 이하, 강조 한 칸)을 따른다.

## 캡처

| 파일 | 화면 | 출처 | 폭 |
|---|---|---|---|
| `web-1` | 첫 화면: 강의와 책 고르기 (크게 보이는 화면) | 개선 시안 `web-ui.mjs` | 1440×900 |
| `web-2` | 강의 계획, 한 주 보드 | 개선 시안 `web-ui.mjs` | 1440×900 |
| `web-3` | 일정 설정. 과제 영상에만 씀 | 개선 시안 `web-ui.mjs` | 1440×900 |
| `phone-1` | 강의 계획, 달력 | 개선 시안 `mobile-ui.mjs` | 390×844 |
| `phone-2` | 책 나누는 방식 | 개선 시안 `mobile-ui.mjs` | 390×844 |
| `phone-3` | 책 계획, 달력 | 개선 시안 `mobile-ui.mjs` | 390×844 |

- **휴대폰 화면은 사용자가 확정한 개선 시안이다(2026.12.23).** `mobile-ui.mjs`로 그리고 `phone-screen.mjs`로 상태 표시줄을 붙인다. 주소창은 넣지 않는다(사용자가 정함. 공통 기준의 예외). 앱 코드에는 적용하지 않았다. "개선 시안"이라는 표시는 넣지 않는다(사용자가 정함). 비교: https://claude.ai/artifact/NMYrDBZiXt3EFsSMkSok2T
- **웹 화면도 사용자가 확정한 개선 UI다(2026.12.23, 배경 "나").** `web-ui.mjs`로 그린다. 둥근 창, 단색 배경 `#E1E5EE`, 마우스 커서가 이미지 안에 들어 있다. 주소창은 없다. 앱에 있는 기능만 그렸지만 주간 보드, 왼쪽 패널, 그날 수업이 뜨는 창은 앱에 없는 모습이다. 비교: https://claude.ai/artifact/5RQ7KB3jMsQ32AfeBBf4t4
- `web-ui.mjs`는 두 벌을 만든다. `page-web-N`은 배경과 둥근 창까지 있는 페이지용, `web-N`은 창 안쪽만 1440×900으로 채운 목업용이다(공통 틀에서 정함). `rects.json`의 좌표는 목업용 기준이다.
- 배율은 웹 2배, 휴대폰 3배다. 시간대 `Asia/Seoul`, 시각은 2026.11.02 09:00으로 고정한다.
- **가짜 강의:** 제목 "백엔드 기초: 요청부터 저장까지", 강사 없음, 섹션 4개(HTTP와 API / 데이터베이스 / 인증과 보안 / 배포와 운영)에 수업 12개씩. 수업 길이(분)는 순서대로:
  `10,12,18,15,11,18,17,11,14,13,11,15, 9,18,15,11,9,16,15,14,16,18,12,11, 14,11,15,52,14,12,15,17,16,11,14,10, 15,9,11,14,16,14,14,18,18,9,17,11`
- 이 값을 규칙대로 미리 계산하면 학습일 17일(11.02~11.24), 범위 밖은 11.13 하루(78분)다. 화면이 이와 다르면 캡처가 잘못된 것이다.
- **가짜 책:** 제목 "백엔드 교과서 (예시)", 저자 "예시 저자", 장 6개와 장마다 절 3개, 시작 쪽 포함(없으면 "배정할 수업이 없어요"가 나온다).

## 목업

유형은 공통 배정표를 그대로 쓴다. 여섯 가지가 넘고, 같은 유형이 이어지지 않으며, 점토 세트는 한 번이다.

| 칸 | 유형 | 화면 | 도드라지게 할 부분 | 캡션 |
|---|---|---|---|---|
| 과제 (영상은 나중) | 점토 세트 | `web-3` → `web-2` | 요일별 시간 칸, "계획 만들기" / 수업 카드와 그날 수업 창 | 요일별 공부 시간을 정하고 단추를 누르면 날짜별 계획이 나옵니다 |
| 목표와 제약 | 실물 재질: 나무 책상, 공책 | `phone-1` | 달력의 날짜 칸 | 없음 |
| 접근 | 빛과 그림자: 창살 | `web-1`, `phone-1` | 강의 카드와 책 카드 | 강의나 책을 고르면 날짜별 계획이 됩니다 |
| 선택 1 (영상은 나중) | 초근접 | `phone-1` | 없음(11월 2일 수업 목록에 초점) | 수업들이 하루 목표에 맞춰 날짜별로 묶입니다 |
| 선택 2 (넣지 않음) | 초근접 | `phone-2` | "쪽수로", "절 단위" | 책을 쪽수로 나눌지 개수로 나눌지 고릅니다. 배포 전 기능입니다 |
| 화면 모음 | 나란히 | `web-1`, `web-2`, `phone-1`~`3` | 화면마다 주요 단추 하나 | 책을 나누는 화면과 책 계획 화면은 배포 전입니다 |
| 결과 (넣지 않음) | 반사면 | `web-2` | 수업 카드와 그날 수업 창 | 수업 48개를 17일로 나눈 예시 계획 |
| 다음 프로젝트 | 단독 오브제 | `web-1` | 없음 | 없음 |

- **영상은 나중 작업으로 미룬다(2026.12.23 사용자 결정, 네 앱 공통).** 지금은 정지 이미지만으로 페이지를 완성한다. 과제의 `play` 설정과 아래 영상 설명은 지우지 않는다. 이미지 캡션은 페이지에 보이지 않는다(네 앱 공통). "배포 전" 안내는 본문에 있다.
- **선택 2와 결과 목업은 넣지 않는다(2026.12.23 사용자 결정).** 선택 2는 글과 구조도, 결과는 글만 둔다. `project.json`의 `shots`에서도 뺐다.
- **모든 칸을 입체 효과 없이 평평하게 찍는다(2026.12.23 사용자 결정, 네 앱 공통).** 표의 "도드라지게 할 부분"은 쓰지 않는다. 칸마다 `pieces`에 화면마다 빈 배열을 적었다.
- **과제 정지 이미지:** `play`의 첫 화면인 `web-3`(일정 설정)만 나온다. 캡션은 "요일마다 다른 공부 시간과 쉬는 날을 정하는 화면입니다"로 쓰고, 표의 캡션은 영상을 넣을 때 쓴다.
- **과제 영상:** "계획 만들기"가 눌리고 → 가라앉고 → 날짜별 수업 카드가 솟는다. 커서는 화면에서 뺀다.
- **선택 1 영상:** 다시 정한다. 처음 안은 달력의 날짜 칸이 차례로 떠올랐다가 모이는 것이었으나, 입체 효과를 모두 빼기로 하면서(2026.12.23) 유형을 초근접으로 바꿨다. 한 장짜리 영상은 화면 분해에서만 되므로 `play.choice1`도 뺐다.

## 공통 틀에 바라는 점

필요했던 두 가지가 목업 도구에 들어가기로 했다(2026.12.23 포트폴리오 세션 답). 더 바라는 점은 없다.

- 칸별 화면 선택: `shots.<칸>.screens`. 목표와 제약에 `phone-1`, 선택 2에 `phone-2`, 과제에 추가 화면 `web-3`을 쓴다. `web-3`도 받는지 견본이 나오면 확인한다.
- 화면 한 장으로 만드는 화면 분해 영상: 선택 1에 쓰려 했으나 초근접으로 바꿔 지금은 쓰지 않는다.

---

## 파일 구조

| 파일 | 맡은 일 |
|---|---|
| `src/content/projects/currculator.yaml` | 글과 기본 정보 |
| `public/images/portfolio/currculator/**` | 구조도, 캡처, 목업 결과 |
| `tools/mockup/projects/currculator/web-ui.mjs`, `mobile-ui.mjs` | 확정한 웹·휴대폰 화면과 좌표 만들기 |
| `tools/mockup/projects/currculator/fake-data.mjs` | 가짜 강의와 책 응답 |
| `tools/mockup/projects/currculator/project.json` | 장면 유형, 화면, 좌표 |
| `tests/unit/portfolio-currculator.test.ts` | 공개 조건과 꼭 있어야 할 표시 검사 |

### Task 1: 글

**Files:** Create `src/content/projects/currculator.yaml`, `tests/unit/portfolio-currculator.test.ts`

**Interfaces:** Consumes `projectSchema`(`src/lib/project-schema.ts`)

- [ ] **Step 1:** `git merge portfolio/base`로 공통 틀을 가져오고(이미 `main`에 들어왔으면 `git merge main`) `npm test`가 통과하는지 본다.
- [ ] **Step 2: 실패하는 테스트를 쓴다.** YAML을 읽어 `projectSchema`로 검사한다.

```ts
it('책의 새 기능은 배포 전이라고 밝힌다', () => {
  expect(data.choice1.body).toContain('아직 배포 전');
  expect(data.gallery.body).toContain('아직 배포 전');
});
it('32%의 비교 대상과 한계를 함께 적는다', () => {
  expect(data.outcome).not.toContain('32%');
  expect(data.result.body).toContain('단순한 규칙도 만들어');
  expect(data.result.body).toContain('5개 중 수업 수가 적은 2개');
});
it('코드 이름과 설명 없는 기술 용어를 쓰지 않는다', () => {
  const text = JSON.stringify(data);
  for (const word of ['buildPlan', 'distributeByTarget', 'robots.txt', 'fixture', 'ADR-', '리다이렉트']) {
    expect(text).not.toContain(word);
  }
});
it('대표색과 틀', () => {
  expect(data.color).toBe('#1D1D1F');
  expect(data.kind).toBe('web');
});
```

- [ ] **Step 3:** `npx vitest run tests/unit/portfolio-currculator.test.ts` → 파일이 없어 FAIL
- [ ] **Step 4:** "기본 정보"와 구간별 글을 채운다. `status: draft`. 이미지 칸은 비운다.
- [ ] **Step 5:** 같은 명령 → PASS
- [ ] **Step 6: 처음 보는 사람 기준으로 읽어 본다.** 새 에이전트에게 화면에 나올 글만 주고(코드, 이 계획, 앱 주소는 주지 않음) 채용 담당자로서 답하게 한다: 무슨 앱인가, 왜 만들었나, 가장 중요한 판단은 무엇인가, 63분을 고르는 이유는, 32%는 무엇의 차이인가, 아직 쓸 수 없는 기능은. 틀린 답과 모르는 말이 나온 문장을 고친다. 고친 문장은 사용자에게 보여 준다.
- [ ] **Step 7:** 커밋 확인을 받은 뒤 `content: Currculator 포트폴리오 글 초안`

### Task 2: 구조도

**Files:** Create `public/images/portfolio/currculator/{approach,choice1,choice2}/diagram/image.svg` · Modify `currculator.yaml`

- [ ] **Step 1:** "구조도" 표대로 SVG 3개를 그린다. `viewBox` 폭은 880, 글꼴은 `SUIT, sans-serif`. 이미지로 불러온 SVG에는 웹 글꼴이 적용되지 않으니 글자를 도형으로 바꿔 저장한다.
- [ ] **Step 2:** YAML에 주소(`/images/portfolio/currculator/approach/diagram/image.svg` 등)와 표의 캡션, 대체 글을 넣는다.
- [ ] **Step 3:** dev 서버를 4410이 아닌 빈 포트에 띄우고 `verifier`에게 1280·375px 확인을 맡긴다. 글자가 칸을 넘지 않고, 375px에서 상자 안에서만 밀리면 PASS. 서버를 끈다.
- [ ] **Step 4:** 사용자에게 그림 3개를 보여 주고 확인받는다. 커밋: `content: Currculator 구조도`

### Task 3: 앱 화면

**Files:** Create `tools/mockup/projects/currculator/{web-ui,mobile-ui,fake-data}.mjs`, `screens/{web-1,web-2,web-3,page-web-1,page-web-2,page-web-3,phone-1,phone-2,phone-3}.png`, `screens/rects.json`, `public/images/portfolio/currculator/screens/{web1,web2,phone1,phone2,phone3}/image.webp` · Modify `currculator.yaml`

배포 사이트를 찍던 처음 방식은 사용자가 개선 UI를 확정하면서 쓰지 않는다. 옛 캡처 스크립트는 지웠다.

- [x] **Step 1:** `fake-data.mjs`로 가짜 강의와 책을 만든다.
- [x] **Step 2:** `node tools/mockup/projects/currculator/web-ui.mjs`로 웹 화면 3장을 페이지용과 목업용으로 만들고 좌표를 남긴다. 넘침, 겹침, 가림 검사에 걸리면 저장하지 않는다.
- [x] **Step 3:** `mobile-ui.mjs`와 `phone-screen.mjs`로 휴대폰 화면 3장을 만든다.
- [x] **Step 4:** WebP로 줄이고 YAML의 `screens`와 대체 글을 맞춘다.
- [ ] **Step 5:** `verifier`로 페이지를 확인한다.
- [ ] **Step 6:** 사용자 확인 뒤 커밋한다. `tools/mockup/`은 목업 도구가 들어온 뒤에 커밋한다.

### Task 4: 목업

**Files:** Create `tools/mockup/projects/currculator/project.json`, `public/images/portfolio/currculator/{problem,goals,approach,choice1,choice2,gallery,result}/media/*`, `objectImage.webp` · Modify `currculator.yaml`

**Interfaces:** Consumes `screens/rects.json`, `node cli.mjs still|video currculator`

- [x] **Step 1:** `project.mjs`로 `project.json`을 만든다. `kind: "web"`, `color: "#1D1D1F"`, `play.problem: ["web-3","web-2"]`, 유형과 `shots.<칸>.screens`는 "목업" 표, 좌표는 `rects.json`.
- [x] **Step 2:** `node cli.mjs check currculator`와 `npx vitest run tests/unit/mockup-config.test.ts` → PASS
- [x] **Step 3:** 공통 틀 세션이 렌더링해도 된다고 알린 뒤 `node cli.mjs still currculator --draft`로 시안을 만들고 사용자에게 보여 준다. **승인 전에는 최종 렌더링을 하지 않는다.**
- [x] **Step 4:** `node cli.mjs still currculator`로 최종본 6장을 만든다. `video`는 돌리지 않는다. 정지 이미지 한 장 250KB, 페이지 전체 3MB 안팎인지 본다. 넘으면 크기를 보고한다.
- [x] **Step 5:** YAML에 이미지, 표의 캡션, 대체 글을 넣는다. `video` 칸은 비운다. 대체 글은 완성된 장면을 보고 "어디에 놓인 어떤 기기에 무슨 화면"인지 한 문장으로 쓴다. 과제 캡션은 "과제 정지 이미지"에 적은 문장을 쓴다.
- [x] **Step 6:** Task 1의 테스트에 `expect(data.gallery.media?.caption).toContain('배포 전')`을 더하고 통과시킨다. 커밋: `content: Currculator 목업`

#### 미룬 작업: 목업 영상

- [ ] 사용자가 다시 시작하자고 하면 `node cli.mjs video currculator`로 과제와 선택 1 영상을 만든다. 영상 하나 1.1MB 안팎인지 본다.
- [ ] YAML의 두 칸에 `video`를 넣고, 과제 대체 글에 "계획 만들기가 눌리고 날짜별 계획으로 바뀐다"를 더한다.
- [ ] 영상 멈춤 단추와 "움직임 줄이기"에서 정지 화면이 나오는지 확인한다.

### Task 5: 전체 확인과 공개

- [x] **Step 1:** 테스트에 "같은 내용을 `status: 'published'`로 바꿔도 `projectSchema`를 통과한다"를 더한다 → PASS. 빈 필수 칸이 있으면 여기서 드러난다.
- [x] **Step 2:** `npm test`, 타입 검사(공통 틀 계획의 명령), `npm run build`, `E2E_PORT=4400 npm run test:e2e` → PASS. `draft`라서 빌드 결과에 `/portfolio/currculator/`가 없어야 한다.
- [x] **Step 3:** `verifier`에게 dev 화면을 1280·768·375px로 맡긴다. 확인할 것: 가로 넘침 없음, 구간 순서, 링크 2개.
- [x] **Step 4:** 사용자에게 로컬 페이지를 보여 주고 글, 특히 만든 이유와 아쉬운 점을 확인받는다.
- [x] **Step 5:** 그 사이 책 기능이 배포됐는지 `https://currculator.vercel.app`에서 확인한다. 배포됐으면 "배포 전" 문구, 캡션, 테스트를 함께 고친다.
- [ ] **Step 6:** 공개(`status: published`), 커밋, `main` 병합, push를 각각 확인받는다. push하면 바로 배포된다.
