---
description: 벤치마크 케이스 상세 대시보드 렌더 — 커밋 장부 claude_docs/benchmarks/<케이스id>/(case.json + Run 파일)를 케이스 목록+상세(요청·Mode·Model·Score·토큰·게이트별 결과·Run별 비교)로 (형식 SSOT 는 템플릿, benchmark-report.sh)
argument-hint: [<프로젝트>] [--out=<파일>] [--cases=<디렉토리>]
disable-model-invocation: true
---

`harness-metrics` 스킬의 벤치마크 대시보드 렌더를 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 인자 해석**

| 위치 | 값 | 없으면 |
|---|---|---|
| 1번째 | 대상 프로젝트 경로 | 현재 작업 디렉토리 |
| `--out=` | 출력 HTML 경로 | `_workspace/metrics/benchmark.html` |
| `--cases=` | 장부 디렉토리 | 두 장부 병합 — `claude_docs/benchmarks`(대상) + `benchmarks/cases`(하네스 원본의 과제 은행, ADR 0059) |

**2. 실행**

```bash
bash .claude/skills/harness-metrics/scripts/benchmark-report.sh . [--out=…]
```

**3. 보고** — 스크립트 출력을 그대로 옮긴다. 케이스 0건이면 그렇게 보고한다. 케이스는 `benchmark-ledger.sh new` 로 자리를 만들어 사람(또는 실행을 감독한 에이전트)이 채운다. 지어내지 않는다. 옛 자리 경고가 나오면 `benchmark-ledger.sh migrate .` 를 안내한다.

## 주의

- **형식의 SSOT 는 템플릿 둘이다**: `.claude/skills/harness-metrics/assets/benchmark-case.template.json`(케이스 메타)·`benchmark-run.template.json`(Run). 손으로 복사하지 않고 `bash .claude/skills/harness-metrics/scripts/benchmark-ledger.sh new . --slug=<작업슬러그>` 로 만든다. **모르는 값은 null** 로 두고, 렌더러가 `–` 로 표시한다 (ADR 0023·0059).
- **렌더러는 값을 채우지 않는다.** 토큰·사람 개입은 기계 통로가 없는 값이라 아는 주체가 적는다. **`overall_score` 는 채점기가 채운다**: `bash .claude/skills/harness-metrics/scripts/benchmark-score.sh .` (게이트 사실의 결정론 파생, ADR 0037).
- **판정하지 않는다** (렌더 0 / 오류 1). 깨진 JSON 은 페이지를 죽이지 않고 건너뜀으로 표시된다.
- 장부(`claude_docs/benchmarks/`)는 **커밋한다**. 팀원의 Run 이 git 으로 모이는 곳이기 때문이다. Run 하나가 파일 하나라 같은 케이스를 여러 사람이 돌려도 충돌하지 않는다. 커밋은 사람이 한다 (ADR 0004·0059). 과제 은행 승격은 하네스 저장소 `benchmarks/cases/` 로의 **복사**다.
