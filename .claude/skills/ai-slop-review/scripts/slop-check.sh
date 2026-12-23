#!/usr/bin/env bash
# 산출물 문서의 관용 표현·같은 문장의 반복·숨은 문자를 세어 경고한다 — 런처 (스펙 0233 · ADR h0185).
# 로직은 .harness/commands/slop_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (doc-size-check.sh 와 같은 꼴).
#
# 사용법: slop-check.sh [<프로젝트>] [--files=<a.md,b.md>] [--changed] [--base=<ref>] [--all] [--json=<파일>]
#   == ./harness slop-check …    (Windows: harness.cmd slop-check …)
#   기본은 HEAD 대비 바뀐 문서의 바뀐 문단이고, --files 는 지정한 파일 전체를 본다
#
#         slop-check.sh [<프로젝트>] --mode | --verdict=<판정 JSON>   (스펙 0234. --verdict 는 CRITICAL 발견이면 1)
#
# 종료 코드: 0 판정함(경고가 있어도 0 — 막지 않는다) / 2 미실행(판정할 문서 없음, slop_review.mode off, 엔진 없음)
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" slop-check "$@"
