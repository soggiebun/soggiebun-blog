# soggiebun-blog

Astro 블로그. 한국어로 답한다.

## 명령

- `npm test`: 단위 테스트(vitest)
- `npx tsc --noEmit`: 타입 검사. `astro check`는 실행 중 멈추니 쓰지 않는다.
- `npm run build`: 빌드 + pagefind 색인
- e2e (빌드 후 preview를 직접 띄운다)
  - 4321이 비어 있으면 `npm run test:e2e`
  - 점유돼 있으면 `$env:E2E_PORT=4400; npm run test:e2e` (PowerShell) 또는 `E2E_PORT=4400 npm run test:e2e` (Bash)
- dev 서버는 `http://127.0.0.1:4321`. 확인이 끝나면 바로 끈다(메모리 부족 이력).
  - 이미 이 프로젝트 dev 서버가 떠 있으면 재사용한다. 내가 띄운 것만 끈다.
  - 포트를 점유한 프로세스는 묻지 않고 종료하지 않는다.
- 캡처: `node scripts/shot.mjs <baseUrl> [path] [--selector <css>] [--widths 375,1280]`
  - path는 앞 슬래시 없이(`posts/a/`) 쓴다. Git Bash가 `/`로 시작하는 인자를 경로로 바꾼다. 생략하면 홈.
  - 결과는 `test-results/shots/`

## 배포

- main에 push하면 Cloudflare Workers Builds가 `blog.soggiebun.com`에 자동 배포한다. push가 곧 배포다.

## GitHub

- 이 저장소는 `soggiebun` 계정이다.
- `gh`를 쓰기 전에 `$env:GH_TOKEN = (gh auth token --user soggiebun)`을 실행한다.

## 선호 규칙

- 날짜는 항상 `yyyy.mm.dd`이고 `src/lib/format.ts`를 거친다.
- hover에 노란 형광펜 효과를 쓰지 않는다.
- "제거해/바꿔"의 범위가 애매하면 사이트 전체인지 먼저 확인한다.
- 시안은 눈으로 볼 수 있게 보여 준다(로컬 미리보기 또는 아티팩트). 레퍼런스 링크만 주지 않는다.
- 고를 필요가 없는 선택지는 늘어놓지 않는다.
- 커밋 메시지는 `type: 한국어 설명` 형식이다. 커밋과 push는 요청이나 확인이 있을 때만 한다.
- 이 저장소의 문서는 짧고 쉬운 한국어, 불릿 위주로 쓴다.

## 세션 운영

- 작업 한 건 = 세션 하나. 끝나면 `/commit` → `/clear`
- 컨텍스트가 40% 안팎(statusline ⚠)이면 `/handoff` → `/clear`
- 메인 세션은 캡처 PNG를 직접 읽지 않는다. 확인은 `verifier`에게 맡긴다.
- "이어서 해줘"를 받으면 `.claude/handoff.md` 전체를 읽는다.
- 상태가 바뀌면(시작·선택 대기·검증·완료) Bash 도구로(권한 허용 규칙이 Bash 기준) `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/set-title.ps1 -Summary "<요약>"`을 실행한다. 서브에이전트는 이 명령을 실행하지 않는다.
- 디자인 시안은 기존 컴포넌트 수정이면 로컬 미리보기(`/variants/<name>/`), 새 레이아웃이면 아티팩트로 만든다. 둘 다 `design-researcher`가 맡는다.

## 건드리지 않을 것

- `soggiebun-character-image/`
- `.superpowers/`
- `.claude/settings.local.json`

Keystatic·콘텐츠 함정은 `.claude/rules/content.md`에 있다(해당 파일을 다룰 때 로드된다).
