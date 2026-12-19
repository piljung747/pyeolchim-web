#!/usr/bin/env bash
# 게이트 실행 한 건을 지표 장부에 적재한다 (ADR 0022).
#
# 사용법: metrics-log.sh [<프로젝트>] --node=<id> --exit=<rc> [--kind=<종류>] \
#                        [--runner=<이름>] [--report=<json>] [--duration-ms=<n>]
#   --node=<id>        실행된 노드 id (graph.yaml 기준)
#   --exit=<rc>        그 실행의 종료 코드 (0 통과 / 1 실패 / 2 미실행)
#   --kind=<종류>      verifier | mutator (모르면 생략 — unknown 으로 남는다)
#   --runner=<이름>    누가 불렀나 (graph-run | manual …). 기본 manual
#   --report=<json>    판정기 --json 보고서 — pass/fail/skip 을 여기서 읽는다.
#                      없으면 null 로 둔다 (없는 수치를 지어내지 않는다)
#   --duration-ms=<n>  실행 소요 시간 (측정은 호출자 몫이다)
#
# 종료 코드: 0 적재 / 1 인자 오류. **판정하지 않는다** — 이 스크립트는 노드가
# 아니라 실행기가 부르는 기반 도구다 (graph.yaml ignore — ci-gate 와 같은 부류).
#
# 누가 부르나 (ADR h0140 이 ADR 0022 결정 1 을 대체했다):
#   판정기는 이것을 거치지 않고 **스스로** 적재한다 — bash 판정기는 graph-check/lib/gate-ledger.sh 의
#   EXIT trap 으로, 엔진 판정기는 .harness/core/gate_ledger.py 로. 이 스크립트는 스스로 적재하지
#   않는 실행(graph-run 이 돌린 생성기 노드)과 수동 적재를 위한 명령줄 접점이다.
#   줄의 형식은 여기가 아니라 그 셸 라이브러리가 갖는다 — 여기서는 인자를 풀어 넘기기만 한다.
#
# 기록 위치: <프로젝트>/_workspace/metrics/gate-runs.jsonl — 커밋되지 않는다.
# 한 줄 모양: {"ts","node","kind","runner","exit","duration_ms","pass","fail","skip","target"}
#   보고서에 "warn" 수치가 있으면(security-check) "skip" 뒤에 "warn" 이 붙는다 (스펙 0071).
set -uo pipefail

DST="."; NODE=""; KIND="unknown"; RUNNER="manual"; RC=""; REPORT=""; DUR="null"
for a in "$@"; do
  case "$a" in
    --node=*)        NODE="${a#--node=}" ;;
    --kind=*)        KIND="${a#--kind=}" ;;
    --runner=*)      RUNNER="${a#--runner=}" ;;
    --exit=*)        RC="${a#--exit=}" ;;
    --report=*)      REPORT="${a#--report=}" ;;
    --duration-ms=*) DUR="${a#--duration-ms=}" ;;
    -h|--help)       sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
    -*)              echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *)               DST="$a" ;;
  esac
done
[ -n "$NODE" ] || { echo "오류: --node= 가 없다" >&2; exit 1; }
case "$RC" in [0-9]|[0-9][0-9]|[0-9][0-9][0-9]) ;; *) echo "오류: --exit= 가 숫자가 아니다 — '$RC'" >&2; exit 1 ;; esac
case "$DUR" in null|[0-9]*) ;; *) DUR=null ;; esac
# 적재 함수는 셸 라이브러리 것이다. cd 전에 읽는다 — 상대 경로로 불렸을 때 위치를 잃지 않으려는 것
_GL_DIR="${BASH_SOURCE[0]//\\//}"; case "$_GL_DIR" in */*) _GL_DIR="${_GL_DIR%/*}" ;; *) _GL_DIR=. ;; esac
. "$_GL_DIR/../../graph-check/lib/gate-ledger.sh" 2>/dev/null \
  || { echo "오류: 적재 라이브러리가 없다 — graph-check/lib/gate-ledger.sh" >&2; exit 1; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }

# pass/fail/skip — 판정기 보고서(ADR 0011 모양)에서 읽는다. 보고서가 없거나
# 필드가 없으면 null 이다. "pass": 0 과 null 은 다르다 — 전자는 판정했는데 0,
# 후자는 판정 수치가 없는 실행이다 (생성기·엔진 게이트).
PASSV=null; FAILV=null; SKIPV=null; WARNV=""
if [ -n "$REPORT" ] && [ -f "$REPORT" ]; then
  pv=$(grep -o '"pass": *[0-9]*' "$REPORT" | head -1 | grep -o '[0-9]*$')
  fv=$(grep -o '"fail": *[0-9]*' "$REPORT" | head -1 | grep -o '[0-9]*$')
  sv=$(grep -o '"skip": *[0-9]*' "$REPORT" | head -1 | grep -o '[0-9]*$')
  [ -n "$pv" ] && PASSV="$pv"
  [ -n "$fv" ] && FAILV="$fv"
  [ -n "$sv" ] && SKIPV="$sv"
  # warn 은 보고서에 "warn" 수치가 있는 판정기(security-check, 스펙 0071)만 줄에 더한다.
  # 없는 게이트의 줄 모양은 그대로다.
  wv=$(grep -o '"warn": *[0-9]*' "$REPORT" | head -1 | grep -o '[0-9]*$')
  [ -n "$wv" ] && WARNV="$wv"
fi

LEDGER="$GATE_LEDGER_FILE"
mkdir -p "$(dirname "$LEDGER")" 2>/dev/null || { echo "오류: 적재 디렉토리를 만들 수 없다 — $LEDGER" >&2; exit 1; }
gate_ledger_write "$NODE" "$KIND" "$RUNNER" "$RC" "$DUR" "$PASSV" "$FAILV" "$SKIPV" "$WARNV"
echo "  적재  $LEDGER ← $NODE (exit $RC)"
exit 0
