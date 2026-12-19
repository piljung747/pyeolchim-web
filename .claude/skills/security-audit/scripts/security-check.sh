#!/usr/bin/env bash
# Spring Boot·Next.js 애플리케이션 보안 검사 게이트 — 런처 (ADR 0082, 스펙 0068).
# 로직은 .harness/commands/security_check.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (glossary-check.sh 와 같은 꼴).
#
# 사용법: security-check.sh [<프로젝트>] [--mode=changed|full|dependency|verify[,…]] [--base=<ref>]
#                           [--out=<디렉토리>] [--triage=<파일>] [--registry] [--json=<파일>]
#   == ./harness security-check …    (Windows: harness.cmd security-check …)
#
# 종료 코드: 0 PASS·WARN / 1 FAIL / 2 미실행(도구 없음·도구 실패·지원 스택 없음, 엔진 없음).
# 미실행은 통과로 세지 않는다.
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" security-check "$@"
