#!/usr/bin/env bash
# 용어사전에서 **이번 변경이 더하거나 고친 행**의 비고를 판정한다 — 런처 (ADR 0073).
# 로직은 .harness/commands/glossary_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (naming-candidates.sh 와 같은 꼴).
#
# 사용법: glossary-check.sh [<프로젝트>] [--base=<ref>|--all] [--glossary=<파일>] [--json=<파일>]
#   == ./harness glossary-check …    (Windows: harness.cmd glossary-check …)
#   (기본) 미커밋 변경 행 · --base 는 merge-base 판본 대비 · --all 은 전체 행(래칫 없음 — 정리 대상 세기)
#
# 종료 코드: 0 통과 / 1 결함(비고 상한 초과·경위 서술·빈 칸) / 2 미실행(용어사전·기준 판본·바뀐 행 없음, 엔진 없음)
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" glossary-check "$@"
