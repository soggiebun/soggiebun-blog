---
name: check
description: 테스트·타입검사·e2e·캡처를 verifier에서 돌려 짧게 보고
context: fork
agent: verifier
argument-hint: [full] [캡처 경로 selector]
---

인자: $ARGUMENTS

## 범위 정하기

- 인자에 `full`이 있으면 범위는 full이다. 전체 build와 e2e를 돌린다.
- 없으면 범위는 basic이다.

## basic의 관련 spec 고르기

1. `git diff --name-only`로 바뀐 파일을 본다.
2. 바뀐 컴포넌트·페이지 이름(예: `SeriesNav`, `index`, `PostLayout`)을 `tests/e2e/*.spec.ts`에서 grep해 관련 spec을 고른다.
3. 찾지 못하면 `tests/e2e/smoke.spec.ts`를 쓴다.

## 캡처

- 인자에 경로와 selector가 있으면 캡처한다. 경로는 앞 슬래시 없이 쓰고(`posts/a/`), 홈이면 생략한다.
- 없으면 캡처하지 않는다.

## 실행과 보고

verifier 절차대로 `범위: <basic|full>, 관련 spec: <파일들>, 캡처: <path> <selector>, 의도: <인자에서 읽은 한 줄 또는 없음>`을 입력으로 보고 실행한다.
verifier의 반환 형식(결과·실패·화면·파일)을 그대로 돌려준다. 다른 말은 덧붙이지 않는다.
