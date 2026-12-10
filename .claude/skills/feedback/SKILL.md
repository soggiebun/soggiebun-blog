---
name: feedback
description: Orca Design Feedback이나 한 줄 디자인 요청을 받아 범위 정리 → (시안) → 적용 → 검증까지 진행. 커밋하지 않음
---

디자인 피드백 한 건 이상을 처리한다. 요청: $ARGUMENTS

탭 이름은 아래 네 지점에서만 바꾼다(메인 세션에서 실행).
`powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/set-title.ps1 -Summary "<요약>"`

## 1. 입력 받기

Orca Design Feedback 블록을 붙여넣었거나 한 줄 요청이다. 인자가 비어 있으면 무엇을 고칠지 묻는다.
받으면 바로 탭 이름을 `<요약> 수정 중`으로 바꾼다.

## 2. 범위와 대상 파일 정리

항목별로 범위(이 요소만인지, 사이트 전체인지)와 대상 파일을 정리한다. 범위가 애매하면 묻는다.

## 3. 시안 방식 정하기

모양을 골라야 하는 항목이면 방식을 정하고 한 줄로 알린다. 고를 필요가 없는 단순 수정이면 4단계를 건너뛴다.

- 대상 컴포넌트 파일이 이미 있으면 local(로컬 미리보기)
- 새 레이아웃이면 artifact

## 4. 시안 만들기

`design-researcher` 에이전트를 부른다. 입력은 자유 텍스트다.
`방식: local|artifact, 대상: <컴포넌트/영역>, 요구: <피드백 원문>, 레퍼런스 필요: yes|no`

돌아온 `보기:` 주소(local은 `http://localhost:<port>/variants/<name>/`)와 A/B/C 한 줄 요지를 사용자에게 전한다.
탭 이름을 `시안 선택 대기`로 바꾸고 선택을 기다린다.

고른 뒤 정리한다.
- local이면 `src/pages/variants/<name>.astro`를 지운다.
- 반환의 `서버:` 줄이 `새로 띄움 PID <n>`일 때만 그 PID를 끈다. `재사용`이면 사용자의 서버이니 그대로 둔다. 4321의 다른 프로세스는 절대 끄지 않는다.
- PID 규칙: 띄운 직후 netstat LISTENING으로 Windows PID를 얻는다(`$!`나 task id를 PID로 쓰지 않는다). 끌 때는 `taskkill //PID <pid> //T //F`(Git Bash, 트리째). 자기가 띄운 PID만 끈다.

## 5. 적용

고른 안(또는 단순 수정)을 실제 파일에 적용하고, 관련 테스트의 기대값을 고친다.

## 6. 검증

탭 이름을 `검증 중`으로 바꾸고 `verifier` 에이전트를 basic 범위로 부른다.
입력 예: `범위: basic, 관련 spec: <바뀐 이름으로 grep한 tests/e2e/*.spec.ts, 없으면 smoke.spec.ts>, 캡처: <path> <바뀐 요소 selector>, 의도: <한 줄>`
캡처 path는 앞 슬래시 없이(`posts/a/`) 쓰고 홈이면 생략한다.
메인은 PNG를 읽지 않는다. verifier의 판단만 믿는다. FAIL이거나 화면이 어긋나면 5단계로 돌아가 고친다.

## 7. 마무리

바꾼 내용과 verifier 결과를 짧게 요약한다. 탭 이름을 `완료 · 커밋 대기`로 바꾼다. 커밋은 하지 않는다(`/commit`이 한다).
