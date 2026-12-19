#!/usr/bin/env bash
# 개발 산출물 생성·판정 — 런처 (ADR 0081). 로직은 .harness/commands/dev_docs.py 에 있고 이 파일은
# 프로젝트 루트의 `harness` 를 exec 할 뿐이다 (glossary-check.sh 와 같은 꼴).
#
# 사용법: dev-docs.sh <analyze|build|check|flows-propose|status|test-capture|serve> [--be=…] [--fe=…] [--out=…] [옵션]
#   == ./harness dev-docs …    (Windows: harness.cmd dev-docs …)
#   graph.yaml 노드 dev-docs-check 는 이 런처에 `check` 를 붙여 부른다.
#
# 종료 코드: 0 통과 / 1 판정 실패·거부 / 2 미실행(대상 아님·판정할 재료 없음, 엔진 없음)
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" dev-docs "$@"
