#!/usr/bin/env bash
# 제안 이름마다 용어사전에서 **후보 행**을 뽑아 한 파일로 낸다 — 런처 (ADR 0062).
# 로직은 .harness/commands/naming_candidates.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (spec-check.sh 와 같은 꼴).
#
# 사용법: naming-candidates.sh [<프로젝트>] --names=<파일> [--out=<파일>] [--glossary=<파일>]
#   == ./harness naming-candidates …    (Windows: harness.cmd naming-candidates …)
#   names 파일: 한 줄에 `이름` 하나와 문맥 — 예) `memberInformation` — 회원 조회 응답 필드
#   기본 산출: _workspace/02_naming_candidates.md  (naming-guardian 이 이 파일을 통째로 읽는다)
#
# 종료 코드: 0 산출 / 1 이름 없음 / 2 미실행(용어사전·이름 파일·엔진 없음)
# 판정은 하지 않는다 — 산출물은 naming-check §1 의 입력이다. 엔진이 없으면 §1-b~1-d 의 grep 절차로 간다.
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" naming-candidates "$@"
