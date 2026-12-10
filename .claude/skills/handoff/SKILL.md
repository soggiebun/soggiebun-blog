---
name: handoff
description: 컨텍스트가 차오를 때 인계 메모를 .claude/handoff.md에 남기고 /clear를 안내
---

컨텍스트가 차올라서 새 세션으로 이어가야 할 때 쓴다.

## 절차

1. `.claude/handoff.md`를 30줄 이내로 쓴다. 줄 머리말은 정확히 아래 여섯 개다. 새 세션의 SessionStart가 `목표:` 줄을 읽으니 첫 줄에 둔다.

```
목표: <한 줄>
다음 첫 행동: <새 세션이 바로 할 일 한 가지>
끝난 것: <항목들>
남은 것: <항목들>
건드린 파일: <경로들>
정한 결정: <결정과 이유>
```

   항목이 여러 개면 머리말 아래에 `- `로 이어 쓴다. 전체가 30줄을 넘기지 않는다. 새 세션은 앞 6줄만 보니 다음 첫 행동이 그 안에 들어가게 쓴다.
   작업을 포기하면 `.claude/handoff.md`를 지운다.
2. 탭 이름을 바꾼다. `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/set-title.ps1 -Summary "인계 준비됨"`
3. 마지막으로 사용자에게 "이제 `/clear` 후 '이어서 해줘'라고 하시면 돼요"라고 안내한다.
