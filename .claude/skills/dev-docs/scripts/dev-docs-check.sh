#!/usr/bin/env bash
# 개발 산출물 정합성 판정기 — graph.yaml 노드 dev-docs-check 의 런처 (스펙 0048 · ADR 0081).
# graph-run·ci-gate 는 판정기에 대상 경로를 첫 인자로 넘긴다. 동작 이름을 먼저 받는 dev-docs.sh 로는 그 계약이
# 성립하지 않아 판정기 전용 런처를 따로 둔다. 로직은 .harness/commands/dev_docs.py 의 check 다.
#
# 사용법: dev-docs-check.sh [<백엔드 저장소>] [--fe=<프론트>] [--json=<파일>] [--no-mermaid-check]
#   --fe 를 생략하면 지난 build 가 메타데이터에 남긴 프론트 상대 경로를 쓴다
#
# 종료 코드: 0 판정 통과 / 1 판정 실패 / 2 미실행(산출물 디렉토리 없음·엔진 없음·판정할 재료 없음)
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

TARGET="."
ARGS=()
for a in "$@"; do
  case "$a" in
    --*) ARGS+=("$a") ;;
    *) TARGET="$a" ;;
  esac
done

exec bash "$ROOT/harness" dev-docs check --be="$TARGET" ${ARGS[@]+"${ARGS[@]}"}
