#!/usr/bin/env bash
# 프론트 프로젝트를 빌드하고 계층·계약 규약을 기계적으로 판정한다 — 런처.
# 로직은 .harness/commands/fe_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (ADR 0033 이관 순서 4 · 스펙 0012).
#
# 사용법: fe-check.sh [<프로젝트>] [--app=<앱>] [--no-build] [--json=<파일>]
#   == ./harness fe-check …    (Windows: harness.cmd fe-check …)
#
# 종료 코드: 0 통과 / 1 결함 / 2 미실행(환경 문제·엔진 없음)
#   `1` 과 `2` 를 구분한다. 빌드 도구가 없는 것은 결함이 아니다.
#
# 엔진은 양 스택 설치본에 함께 간다 (ADR 0033 이 0006 을 대체) — 이 파일 옆이 아니라
# 프로젝트 루트에 있다. **bash 없는 환경에서 이 게이트가 통째로 죽던 것**이 이관의
# 동기다(2026-08-30 실측): 그런 환경에서는 이 런처 대신 `harness.cmd fe-check` 를 쓴다.
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" fe-check "$@"
