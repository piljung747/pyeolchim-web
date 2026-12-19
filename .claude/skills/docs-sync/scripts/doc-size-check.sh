#!/usr/bin/env bash
# 매 실행 읽히는 문서(실행 문서·등록형 SSOT)의 파일 크기와 행 길이를 상한과 대조해 경고한다 — 런처 (ADR 0084).
# 로직은 .harness/commands/doc_size_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (prose-check.sh 와 같은 꼴).
#
# 사용법: doc-size-check.sh [<프로젝트>] [--files=<a.md,b.md>] [--json=<파일>]
#   == ./harness doc-size-check …    (Windows: harness.cmd doc-size-check …)
#   실행 문서(SKILL.md·에이전트·conventions·AGENTS.md) 48KB · 등록형 SSOT(glossary·contracts·project·context) 256KB · 행 2KB
#
# 종료 코드: 0 판정함(경고가 있어도 0 — 막지 않는다) / 2 미실행(판정할 문서 없음, 대상 없음, 엔진 없음)
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" doc-size-check "$@"
