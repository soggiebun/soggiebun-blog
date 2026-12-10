---
name: commit
description: 변경을 주제별로 나눠 한국어 Conventional 커밋
disable-model-invocation: true
---

변경을 주제별로 나눠 커밋한다.

## 절차

1. `src/pages/variants/`가 남아 있으면 먼저 지운다.
2. `verifier` 에이전트를 full 범위로 부른다(`범위: full, 의도: 커밋 전 전체 검사`). FAIL이면 멈추고 실패 내용을 보고한다.
3. `git status`와 `git diff --stat`으로 전체를 보고, 묶음 판단에 필요한 파일만 `git diff <파일>`로 본다. 주제별 묶음을 만들고, 묶음마다 파일 목록과 메시지 초안을 표로 보여 준 뒤 확인을 받는다. 한 파일에 여러 주제가 섞여 나누기 어려우면 한 묶음으로 보여 주고 확인받는다.
4. 확인받은 묶음마다 `git add <파일>`을 하고 커밋한다. `git add -A`, `git add .`, `git commit -a`는 쓰지 않는다. 묶음 밖 파일은 stage하지 않는다.
5. `.claude/handoff.md`가 있으면 지운다.
6. 탭 이름을 바꾼다. `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/set-title.ps1 -Summary "완료 · 다음 작업 대기"`
7. "push하면 바로 배포돼요. push할까요?"를 따로 묻는다. 답을 받기 전에는 push하지 않는다.

## 커밋 메시지 형식

`type: 한국어 설명` 형식이다(type은 feat, fix, docs, refactor, test, chore 등). 본문 끝에 빈 줄을 두고 아래 줄을 붙인다.

```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```
