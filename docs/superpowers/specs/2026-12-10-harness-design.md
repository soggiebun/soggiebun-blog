# soggiebun-blog 하네스와 개선 루프 설계

작성일: 2026-12-10

## 배경

블로그를 혼자 계속 개선하는데, 지난 13개 Claude Code 세션에서 같은 문제와 절차가 되풀이됐다.

- **4321 포트 충돌이 가장 자주 났다.**
  - 다른 세션이나 옛 worktree가 띄운 서버 때문에 e2e가 실패했다.
  - 그 서버 때문에 favicon이 바뀌지 않은 것처럼 보이기도 했다.
  - 우회법(`E2E_PORT=4400`)은 `playwright.config.ts` 주석에만 있었다.
- **세션마다 같은 사실을 다시 알아냈다.**
  - gh 계정은 `soggiebun`이어야 한다.
  - `astro check`는 실행 중 멈춘다.
  - 캡처 스크립트를 매번 새로 만들었다.
  - 프로젝트 `CLAUDE.md`는 없었다.
- **디자인 수정은 매번 같은 흐름이었다.** 피드백 → (레퍼런스·시안 → 선택) → 적용 → 테스트·캡처 → 커밋.
- **컨텍스트가 빨리 찼다.**
  - 한 디자인 세션은 최고 약 197k 토큰까지 찼다.
  - 메인 세션이 캡처 PNG를 37장 읽었는데, 이것만 약 60k 이상이었다.
  - 시안 HTML 작성과 아티팩트 guide·캔버스 타입 결과도 세션당 15~30k를 차지했다.
- **세션 4개가 같은 폴더를 동시에 고쳤다.** 그래서 커밋되지 않은 26개 파일이 섞였다.

## 사용자 결정

- 세션은 **한 번에 하나씩** 돌린다.
- 하네스 범위는 다음과 같다.
  - 규칙 문서와 짧은 명령
  - 세션 시작 hook
  - 서브에이전트 2개
- 메인 세션 컨텍스트가 **50%를 넘지 않게** 한다.
- 메인 세션(조정자)의 Orca 탭 이름은 **`조정자 : (현재 상태 요약)`**으로 한다.
- 디자인 시안은 상황에 따라 두 가지를 쓴다.
  - 기존 컴포넌트를 고칠 때는 **로컬 미리보기**
  - 새 레이아웃을 구상할 때는 **아티팩트**

## 목표, 비목표, 하면 안 되는 것

**목표**
- 새 세션이 같은 함정을 다시 겪지 않는다.
- 개선 한 건을 "던지기 → 적용 → 확인 → 커밋 → `/clear`"의 짧은 루프로 끝낸다.
- 메인 세션에는 판단과 대화만 남기고, 부피가 큰 일은 서브에이전트에 맡긴다.

**비목표**
- 병렬 세션용 worktree나 포트를 자동으로 나누지 않는다.
- 파일을 고칠 때마다 테스트하는 hook을 두지 않는다.
- 출력을 줄이는 PostToolUse hook을 두지 않는다. verifier가 같은 역할을 한다.
- 배포 점검 명령, 글 작성 skill, Workflow/ultracode는 쓰지 않는다.

**하면 안 되는 것**
- 커밋과 push를 사용자 확인 없이 하지 않는다.
- 포트를 점유한 프로세스를 묻지 않고 종료하지 않는다.
- 메인 세션이 테스트 로그 전체나 캡처 이미지를 받지 않는다. 꼭 필요한 경우 요소만 자른 캡처 한 장은 예외다.

## 검토한 접근

| 안 | 내용 | 판단 |
|---|---|---|
| A | `CLAUDE.md`와 권한 목록만 | 절차를 매번 말로 시켜야 해서 탈락 |
| **B** | A에 짧은 명령, 세션 시작 hook, 서브에이전트 2개를 더함 | **선택**: 반복 흐름과 잦은 실패를 직접 덜어 줌 |
| C | B에 수정할 때마다 도는 테스트 hook, 배포 점검, Workflow를 더함 | 혼자 하나씩 하는 블로그에는 과하고 대기·토큰 비용이 큼 |

## 설계

### 1. `CLAUDE.md` (루트, 100줄 이하)

**명령**
- `npm test`: 단위 테스트
- `npx tsc --noEmit`: 타입 검사. `astro check`는 쓰지 않는다.
- `npm run build`
- e2e
  - 4321이 비어 있으면 `npm run test:e2e`
  - 점유돼 있으면 `$env:E2E_PORT=4400; npm run test:e2e`
- dev 서버는 `http://127.0.0.1:4321`. 확인이 끝나면 바로 끈다. 메모리 부족 이력이 있다.

**배포**
- main에 push하면 Cloudflare Workers Builds가 `blog.soggiebun.com`에 자동 배포한다. push가 곧 배포다.

**GitHub**
- 이 저장소는 `soggiebun` 계정이다.
- `gh`를 쓰기 전에 `$env:GH_TOKEN = (gh auth token --user soggiebun)`을 실행한다.

**선호 규칙**
- 날짜는 항상 `yyyy.mm.dd`이고, `src/lib/format.ts`를 거친다.
- hover에 노란 형광펜 효과를 쓰지 않는다.
- "제거해/바꿔"의 범위가 애매하면 사이트 전체인지 먼저 확인한다.
- 시안은 눈으로 볼 수 있게 보여 준다(로컬 미리보기 또는 아티팩트). 레퍼런스 링크만 주지 않는다.
- 고를 필요가 없는 선택지는 늘어놓지 않는다.
- 커밋 메시지는 `type: 한국어 설명` 형식이다. 커밋과 push는 요청이나 확인이 있을 때만 한다.

**세션 운영**
- 8번(세션 수명 관리)과 9번(Orca 탭 이름) 규칙을 요약해 둔다.
- 메인 세션은 캡처 PNG를 직접 읽지 않는다.

**건드리지 않을 것**
- `soggiebun-character-image/`
- `.superpowers/`
- `.claude/settings.local.json`

### 2. 경로 한정 규칙: `.claude/rules/content.md`

- frontmatter: `paths: ["src/content/**", "keystatic.config.tsx", "src/lib/schema.ts"]`
- 해당 파일을 다룰 때만 로드된다. 내용은 Keystatic·콘텐츠 함정이다.
  - `trailingSlash: 'always'`는 Keystatic을 404로 만든다.
  - `<TranslatorNote>`는 여러 줄 형식으로 쓴다.
  - Cloudflare 어댑터는 build·preview에서만 켠다.
  - pagefind는 `dist/client`를 쓴다.
  - 원문 정보가 없는 번역 글은 발행 빌드가 실패한다.
  - 이미지는 `public/images/posts/<slug>/`에 둔다.
  - OG 테스트는 느리다.

### 3. 짧은 명령 (`.claude/skills/<이름>/SKILL.md`)

모든 skill 본문은 한국어로 쓴다. 상태가 바뀌는 지점에서 탭 이름 갱신(9번)을 부른다. 단, 지점은 시작·선택 대기·검증·완료 네 곳으로 제한한다.

**`/feedback`** (메인에서 실행)

1. 입력을 받는다. Orca Design Feedback 블록을 붙여넣거나 한 줄로 요청한다.
2. 항목별로 범위(이 요소만인지, 사이트 전체인지)와 대상 파일을 정리한다. 범위가 애매하면 묻는다.
3. 모양을 골라야 하는 항목이면 시안 방식을 정하고 한 줄로 알린다.
   - 기존 컴포넌트 수정 → 로컬 미리보기
   - 새 레이아웃 → 아티팩트
4. `design-researcher`를 부르고, 돌아온 주소를 사용자에게 전한다. 선택을 기다린다.
5. 고른 안을 적용하고, 관련 테스트의 기대값을 고친다.
6. `verifier`로 확인한다. 범위는 `/check`의 기본 범위다.
7. 결과를 요약하고 끝낸다. 커밋은 하지 않는다.

**`/check`** (`context: fork`, `agent: verifier`)

- 기본 범위: `npm test`, `npx tsc --noEmit`, 관련 e2e spec, `scripts/shot.mjs` 캡처(바뀐 요소, 375·1280)
- 인자로 `full`을 주면 전체 build와 e2e를 돌린다.
- 결과는 고정 형식으로 돌려준다(4번 verifier 참고).

**`/commit`**

1. `git status`와 `git diff`로 변경을 주제별로 묶는다.
2. 커밋 전에 전체 검사(`/check full`)를 한 번 돌린다.
3. 묶음과 메시지 초안을 보여 주고 확인을 받은 뒤 나눠 커밋한다.
4. `.claude/handoff.md`가 있으면 지운다.
5. push는 따로 묻는다.

**`/handoff`**

- `.claude/handoff.md`에 30줄 이내로 쓴다. 항목은 목표, 끝난 것, 남은 것, 건드린 파일, 정한 결정, 다음 첫 행동이다.
- 이어서 사용자에게 `/clear`를 안내한다.

### 4. 서브에이전트 (`.claude/agents/`)

두 에이전트 모두 탭 제목을 바꾸지 않는다. 보고는 한국어로, 정해진 형식으로만 한다.

**`verifier.md`**
- 설정: `model: haiku`, `background: false`, tools는 Bash, Read, Glob, Grep
- 하는 일
  - 4321 점유를 확인해 포트를 고른다.
  - 테스트, 타입 검사, e2e, 캡처를 실행한다.
  - 캡처는 직접 보고, 의도대로 보이는지 판단한다.
- 반환 형식
  - `PASS` 또는 `FAIL`
  - 실패한 테스트 이름과 핵심 줄(최대 20줄)
  - 캡처 판단 한 줄과 파일 경로

**`design-researcher.md`**
- tools: WebSearch, WebFetch, Read, Write, Edit, Bash, `mcp__claude-artifacts__*`
- 하는 일: 필요하면 레퍼런스를 찾고, 시안 2~3개를 만든다.
- 로컬 미리보기 방식
  - dev 전용 임시 페이지 `src/pages/_variants/<name>.astro`에 실제 컴포넌트를 import해서 A/B/C를 나란히 렌더링한다.
  - dev 서버를 띄운다.
  - 반환: 볼 주소와 시안별 한 줄 요지
- 아티팩트 방식
  - guide를 읽는다.
  - `.claude/mockup/base.css`(블로그 토큰·폰트)를 재사용해 한 페이지에 A/B/C를 나란히 담은 HTML을 쓴다.
  - `publish_files`로 올린다. 디자인 캔버스 타입은 쓰지 않는다.
  - 수정 요청은 `edit_version`으로 처리한다.
  - 반환: 아티팩트 URL과 시안별 한 줄 요지(레퍼런스 URL 포함)

**`_variants` 처리**
- 커밋하지 않는다. `.gitignore`에 추가한다.
- 고른 안을 반영한 뒤 페이지를 지우고 dev 서버를 끈다.
- production 빌드에 나오지 않게 한다. 방식은 빌더가 정한다.

### 5. 캡처 스크립트: `scripts/shot.mjs`

- 사용법: `node scripts/shot.mjs <baseUrl> <path> [--selector <css>] [--widths 375,1280]`
- 결과는 `test-results/shots/`에 저장한다(gitignore 대상).
- 프로젝트 안에 있으므로 `@playwright/test`를 그대로 불러올 수 있다.

### 6. 세션 시작 hook

**`.claude/hooks/session-start.ps1`**
- 등록: `SessionStart`, matcher `startup|clear|compact`
- 출력은 15줄 이하로 한다.
  1. 브랜치, 커밋되지 않은 파일 수, 최근 커밋 3개
  2. 4321을 LISTEN 중인 프로세스의 PID, 명령줄, 작업 폴더(종료하지 않음)
  3. `.claude/handoff.md`가 있으면 그 내용
- 탭 이름을 정한다.
  - handoff가 있으면 그 "목표" 줄을 쓴다.
  - 없으면 `조정자 : 새 작업 대기`로 둔다.
- 항상 exit 0으로 끝낸다.

### 7. 설정

**`.claude/settings.json`** (저장소에 커밋)
- hooks: SessionStart(6번)
- statusline: 컨텍스트 사용량(`context_window.used_percentage`)을 표시한다.
- `env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE = "50"`: 안전장치다. 기본은 `/clear` 습관이다.
- 권한 허용 목록
  - `npm test`, `npm run build`, `npm run test:e2e`
  - `npx vitest run`, `npx playwright test`, `npx tsc --noEmit`
  - `node scripts/shot.mjs`, set-title 스크립트
  - `git status`, `git diff`, `git log`
  - 프로세스 종료, `git push`, `wrangler`는 계속 묻게 둔다.

**`.gitignore`**
- `.claude/` 전체 대신 `.claude/worktrees/`, `.claude/settings.local.json`, `.claude/handoff.md`만 제외한다.
- `src/pages/_variants/`를 추가한다.

**옛 worktree `.claude/worktrees/feat-blog-with-seo`**
- main에 병합된 것을 확인하고, 사용자 확인을 받은 뒤 제거한다.

### 8. 세션 수명 관리

- **작업 한 건 = 세션 하나.** 진행 상태는 git, `handoff.md`, 계획 파일에 남긴다.
- **시작**: `claude`를 실행하면 CLAUDE.md, rules, 메모리가 로드되고 SessionStart hook이 현재 상태를 넣는다.
- **한 건이 끝나면**: `/commit` → `/clear`. `/clear`는 새 세션과 같다.
- **도중에 차오르면** (40% 안팎): `/handoff` → `/clear` → "이어서 해줘"
- **되돌아가기**: `claude --continue`나 `/resume`은 꼭 필요할 때만 쓴다.
- **큰 기능**: brainstorming → 설계 → 계획 → `superpowers:subagent-driven-development`. 계획 파일의 체크박스가 인계 문서다. Task 묶음마다 `/clear`한다.

### 9. Orca 탭 이름

**`.claude/hooks/set-title.ps1 "<요약>"`**
- `ORCA_TERMINAL_HANDLE`이 있으면 `orca terminal rename --terminal $env:ORCA_TERMINAL_HANDLE --title "조정자 : <요약>"`을 실행한다.
- 없으면 `orca chat rename --name "조정자 : <요약>"`을 시도한다.
- 요약은 25자 안팎으로 자른다.
- Orca 밖이거나 실패해도 조용히 exit 0으로 끝낸다.

**언제 부르나**
- 메인 세션만 부른다. 시점은 시작(작업 내용), 선택 대기, 검증 중, 완료 네 곳이다.

**확인한 사실** (Orca 1.4.263)
- 사용자 지정 탭 제목은 Claude Code가 자동으로 붙이는 제목보다 우선한다.
- 제목을 비우면 자동 제목으로 돌아간다.

## 개선 루프

1. 아이디어나 불편한 점을 Orca 피드백 또는 한 줄로 던진다 → `/feedback`
2. 골라야 할 것이 있으면 시안을 보고 고른다.
3. 적용과 `verifier` 확인은 자동으로 진행된다.
4. `/commit` → (확인 후) push → 자동 배포
5. `/clear` → 다음 건

## 첫 실행 작업

하네스를 만든 뒤, 지금 섞여 있는 26개 파일을 `/commit`으로 주제별로 나눠 커밋한다.
- 주제: hover 제거, 날짜 형식, 시리즈 띠, 대표 글 썸네일, 태그라인 복원, `.gitignore`
- 같은 파일을 두 세션이 고친 곳(`LeadPost`, `SiteHeader`)은 나누거나 함께 묶는다. 사용자 확인을 받는다.

## 빌더에게 남긴 것

- skill과 에이전트 본문의 구체적인 문구
- `_variants` production 제외 방식
- statusline 스크립트 구현. jq가 없을 수 있으므로 PowerShell이나 node로 짠다.
- `shot.mjs`의 세부 옵션

## 검증

- **세션 시작 출력**
  - 4321이 비어 있을 때와 dev 서버를 켰을 때 둘 다 본다.
  - handoff가 있을 때와 없을 때 둘 다 본다.
- **Orca 탭 이름**
  - 새 세션에서는 `조정자 : 새 작업 대기`로 보인다.
  - `/feedback`을 진행하면 단계마다 바뀐다.
  - Orca 밖 터미널에서는 오류가 나지 않는다.
- **`/check`**
  - 결과는 PASS/FAIL 형식으로 온다.
  - `/context`로 보면 메인 사용량이 짧은 보고만큼만 는다.
  - 4321이 점유돼 있으면 4400으로 돌아간다.
- **`/feedback`**: 작은 요청으로 적용 → 확인 → 커밋 없이 끝나는지 본다. 로컬 미리보기 주소가 열리는지, 정리 후 `_variants`가 남지 않는지도 본다.
- **statusline**: 사용량 %가 보인다.
- **`/handoff` → `/clear`**: 이어서 작업할 수 있다.
- **`git status`**
  - `.claude/settings.json`, `skills`, `agents`, `hooks`, `rules`는 추적된다.
  - `worktrees`, `settings.local.json`, `handoff.md`는 무시된다.
