#!/usr/bin/env bash
# Markdown 에서 **이번 변경이 고친 문단**을 문장 규약(conventions/prose.md)으로 판정한다 — 런처 (ADR 0077).
# 로직은 .harness/commands/prose_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (glossary-check.sh 와 같은 꼴).
#
# 사용법: prose-check.sh [<프로젝트>] [--base=<ref>|--all] [--files=<a.md,b.md>] [--preserve] [--json=<파일>]
#   == ./harness prose-check …    (Windows: harness.cmd prose-check …)
#   (기본) 미커밋 변경 + 새 파일 · --base 는 merge-base 판본 대비 · --preserve 는 가독성만 고친 편집의 보존 대조
#
# 종료 코드: 0 통과 / 1 결함(한 문장 엠대시 둘 이상, --preserve 의 보존 대상 변경) / 2 미실행(바뀐 문서 없음, git 아님, 엔진 없음)
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" prose-check "$@"
