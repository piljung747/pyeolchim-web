---
description: 게이트 실행 지표 대시보드 렌더 — _workspace/metrics/gate-runs.jsonl 적재분을 자기완결 HTML 스냅샷으로 (적재는 /graph-run 경유 실행이 쌓는다, metrics-report.sh)
argument-hint: [<프로젝트>] [--out=<파일>] [--jsonl=<파일>]
disable-model-invocation: true
---

`harness-metrics` 스킬의 대시보드 렌더를 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 인자 해석**

| 위치 | 값 | 없으면 |
|---|---|---|
| 1번째 | 대상 프로젝트 경로 | 현재 작업 디렉토리 |
| `--out=` | 출력 HTML 경로 | `_workspace/metrics/dashboard.html` |
| `--jsonl=` | 적재 파일 경로 | `_workspace/metrics/gate-runs.jsonl` |

**2. 실행**

```bash
bash .claude/skills/harness-metrics/scripts/metrics-report.sh . [--out=…]
```

**3. 보고** — 스크립트 출력을 그대로 옮긴다. 적재 건수 0 이면 그렇게 보고한다. 적재는 `/graph-run` 경유 실행이 쌓는다. 지어내지 않는다.

## 주의

- **지표는 게이트가 아니다.** 이 보고서는 판정하지 않는다. 통과율 기준으로 무엇을 차단하지 않는다 (ADR 0022).
- **적재 통로는 `/graph-run` 이다.** 판정기 직접 실행은 기록되지 않는다. 이 경계는 의도한 것이다.
- **갱신은 재생성이다.** 적재가 쌓인 뒤 다시 돌리면 같은 파일에 덮어쓴다.
- 적재분(`_workspace/metrics/`)은 커밋하지 않는다. `_workspace/` 규칙을 그대로 따른다.
