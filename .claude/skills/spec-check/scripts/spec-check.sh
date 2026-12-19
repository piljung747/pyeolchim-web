#!/usr/bin/env bash
# 스펙(claude_docs/specs/NNNN-*.md)이 **판정 가능한 상태인지**를 기계로 본다 — 런처.
# 로직은 .harness/commands/spec_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (ADR 0033 이관 순서 1 · 스펙 0011).
#
# 사용법: spec-check.sh [<프로젝트>] [--spec=NNNN] [--pair=<페어 저장소>] [--json=<파일>]
#                       [--ready] [--base=<ref>]   (구현 진입 판정 — ADR 0051)
#   == ./harness spec-check …    (Windows: harness.cmd spec-check …)
#
# 종료 코드: 0 전 판정 통과 / 1 스펙 결함 / 2 미실행(스펙 없음·경로 없음·엔진 없음)
#
# 엔진은 이제 **양 스택** 설치본에 함께 간다 (ADR 0033 이 0006 을 대체) — 이 파일 옆이
# 아니라 프로젝트 루트에 있다. bash 없는 환경에서 이 판정이 통째로 미실행이던 것이
# 이관의 동기다: 그런 환경에서는 이 런처 대신 `harness.cmd spec-check` 를 쓴다.
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" spec-check "$@"
