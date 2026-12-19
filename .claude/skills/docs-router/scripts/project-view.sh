#!/usr/bin/env bash
# 작업 서비스 기준으로 project.md 의 **뷰**를 뽑아 한 파일로 낸다 — 런처 (ADR 0063).
# 로직은 .harness/commands/project_view.py 에 있고 이 파일은 프로젝트 루트의 `harness` 를
# exec 할 뿐이다 (naming-candidates.sh 와 같은 꼴).
#
# 사용법: project-view.sh [<프로젝트>] --service=<이름> [--keyword=<정규식>] [--with=auth,deploy,design] [--out=<파일>]
#   == ./harness project-view …    (Windows: harness.cmd project-view …)
#   기본 산출: _workspace/01_project_view.md  (docs-navigator 가 이 파일을 통째로 읽고 브리프를 만든다)
#
# 종료 코드: 0 산출 / 2 미실행(project.md·엔진 없음)
# 판정은 하지 않는다 — 산출물은 docs-router §"project.md 를 먼저 읽는다" 의 입력이다. 엔진이 없으면 절 단위 읽기 절차로 간다.
set -uo pipefail

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SELF_DIR/../../../.." && pwd)"
[ -f "$ROOT/harness" ] || { echo "미실행: 엔진 런처가 없다 — $ROOT/harness (하네스 설치본에는 .harness 엔진이 함께 간다)" >&2; exit 2; }

exec bash "$ROOT/harness" project-view "$@"
