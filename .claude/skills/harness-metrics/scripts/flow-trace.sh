#!/usr/bin/env bash
# Claude Code 세션 기록에서 실행 흐름 trace 를 만든다 — 런처 (ADR h0180, 스펙 0212).
# 로직은 .harness/commands/flow_trace.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (doc-size-check.sh 와 같은 꼴).
#
# 사용법: flow-trace.sh [<프로젝트>] [--task=<한 줄>] [--slug=<작업슬러그>] [--transcript=<jsonl>] [--since=<ISO>] [--out=<파일>]
#   == ./harness flow-trace …    (Windows: harness.cmd flow-trace …)
#   기본 출력은 _workspace/metrics/flows/<YYYYMMDD-HHMM>-<슬러그>.json 이고 flow-report.sh 가 그린다
#
# 종료 코드: 0 trace 를 썼다 / 2 미실행(세션 기록·엔진 없음) / 1 인자 오류. 판정하지 않는다.
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" flow-trace "$@"
