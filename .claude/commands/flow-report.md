---
description: 에이전트·게이트 흐름 분석 대시보드 렌더 — _workspace/metrics/flows/*.json trace(오케스트레이터가 Phase 3 에서 기록)를 흐름도+에이전트별 집계(시간·Token·성공/실패·Retry·Gate Failure 원인)로 (flow-report.sh)
argument-hint: [<프로젝트>] [--out=<파일>] [--flows=<디렉토리>]
disable-model-invocation: true
---

`harness-metrics` 스킬의 실행 흐름 대시보드 렌더를 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 인자 해석**

| 위치 | 값 | 없으면 |
|---|---|---|
| 1번째 | 대상 프로젝트 경로 | 현재 작업 디렉토리 |
| `--out=` | 출력 HTML 경로 | `_workspace/metrics/flow.html` |
| `--flows=` | trace 디렉토리 | `_workspace/metrics/flows` |

**2. 실행**

```bash
bash .claude/skills/harness-metrics/scripts/flow-report.sh . [--out=…]
```

**3. 보고** — 스크립트 출력을 그대로 옮긴다. trace 0건이면 그렇게 보고한다. trace 는 오케스트레이터가 실행 종료 시(Phase 3 종합) `harness flow-trace` 로 세션 기록에서 만든다 (ADR h0180). 지어내지 않는다.

## 주의

- **기록은 오케스트레이터가 부르는 `harness flow-trace` 가 세션 기록에서 만든다** (ADR h0180). 세션 기록이 없는 Cursor 만 손으로 쓴다. 형식 SSOT 는 `.claude/skills/harness-metrics/assets/flow-trace.template.json` 이다. **Retry 는 같은 name 의 attempt 증가**고, 모르는 값(시간·토큰)은 null(표시 `–`)이다 (ADR 0024).
- **게이트 지표(ADR 0022)와 이중 장부가 아니다**. 게이트 지표는 게이트 한 건마다 자동으로 남는 사실이고, trace 는 한 실행 안의 순서·인과다. 단독 에이전트 호출·수동 게이트 실행은 trace 대상이 아니다.
- **판정하지 않는다** (렌더 0 / 오류 1). 깨진 JSON 은 페이지를 죽이지 않고 건너뜀으로 표시된다.
- trace(`_workspace/metrics/flows/`)는 커밋하지 않는다. `_workspace/` 규칙을 그대로 따른다.
