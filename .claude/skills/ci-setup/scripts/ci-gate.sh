#!/usr/bin/env bash
# CI 게이트 진입점 — graph.yaml 의 판정기를 이 스택 기준으로 순차 실행한다 (ADR 0019).
#
# 사용법: ci-gate.sh [<프로젝트>] [--live] [--base=<ref>] [--report-dir=<디렉토리>]
#   --live            실기동 판정기(live: yes — smoke·e2e-check·contract-check)까지
#                     돌린다. 서버·브라우저·페어 백엔드가 있는 환경에서만 옵트인한다.
#   --base=<ref>      변경 기준 (PR base). BE `harness check` 와, graph.yaml 에서
#                     `base: yes` 인 셸 판정기(spec-check — 변경분 구현 진입 판정, ADR 0051)
#                     에 넘긴다. CI 클린 체크아웃에는 미커밋 변경이 없어 이것 없이는
#                     check 가 공허 통과하고, spec-check 는 변경분 판정을 하지 않는다.
#   --report-dir=<d>  판정기별 JSON 보고서를 이 디렉토리에 남긴다 — CI 아티팩트용.
#                     CI 로직이 파싱하는 계약이 아니다. 사람이 본다 (ADR 0019 결정 4).
#
# 종료 코드: 0 통과 / 1 실패 있음 / 2 미실행
#   판정기의 미실행(exit 2)은 SKIP 으로 보고하고 실패로 세지 않는다. 다만 다음 둘은
#   전체가 미실행(2)이다. 통과가 아무것도 보장하지 않는 상태를 통과로 만들지 않는다.
#   - 판정기가 하나도 판정되지 않았다.
#   - --live 로 켰는데 이 스택의 실기동 판정기가 하나도 판정되지 않았다 (ADR h0147).
#   요약 줄은 건너뜀을 둘로 가른다: 판정기가 2 를 낸 "미실행" 과, --live 없이 돌아
#   실기동 판정기를 돌리지 않은 "옵트인 전" 이다.
#
# 이 스크립트는 노드가 아니다 (graph.yaml ignore — graph-run 과 같은 부류: 노드를
# 부르는 것이지 노드가 아니다). 워크플로 파일은 이 한 줄만 부른다 — 판정기 목록의
# SSOT 는 graph.yaml 이라 하네스 갱신만으로 게이트 구성이 따라온다. 여기에 목록을
# 적으면 그 순간 이중 장부다.
set -uo pipefail

DST="."; LIVE_OPT=0; BASE=""; REPORT_DIR=""
for a in "$@"; do
  case "$a" in
    --live)          LIVE_OPT=1 ;;
    --base=*)        BASE="${a#--base=}" ;;
    --report-dir=*)  REPORT_DIR="${a#--report-dir=}" ;;
    -h|--help)       sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)              echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)               DST="$a" ;;
  esac
done
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 2; }

DEF=".claude/skills/graph-check/graph.yaml"
LIB=".claude/skills/graph-check/lib/graph-parse.sh"
for f in "$DEF" "$LIB"; do
  [ -f "$f" ] || { echo "미실행: $f 가 없다 — 하네스가 설치된 프로젝트가 아니다" >&2; exit 2; }
done
. "$LIB"
TSV=$(graph_parse "$DEF")
[ -n "$TSV" ] || { echo "미실행: 정의에 노드가 없다 — 형식이 어긋났을 수 있다" >&2; exit 2; }

# 스택 판정 — graph-check 와 같은 기준 (다른 스택 판정기는 애초에 배포되지 않았다)
STACK=$(graph_stack)
[ "$STACK" = unknown ] && { echo "미실행: 스택을 판정할 수 없다 (BE·FE·모바일·기획 근거가 모두 없다)" >&2; exit 2; }

[ -n "$REPORT_DIR" ] && mkdir -p "$REPORT_DIR"

echo "== CI 게이트: $(basename "$(pwd)") =="
echo "   스택 : $STACK"
echo "   Tier : $([ "$LIVE_OPT" = 1 ] && echo '1+2 (실기동 포함)' || echo '1 (정적 — 실기동은 --live 옵트인)')"
[ -n "$BASE" ] && echo "   기준 : $BASE...HEAD (harness check · base: yes 판정기에 --base)"
echo

# 건너뜀은 둘로 센다 (ADR h0147): UNRUNN 은 판정기가 2 를 낸 미실행, OPTINN 은 --live 없이
# 돌아 실기동 판정기를 돌리지 않은 옵트인 전이다. LIVE* 는 --live 일 때 실기동 판정기만 센다.
RAN=0; FAILN=0; UNRUNN=0; OPTINN=0; FAILED=""; UNRUN_IDS=""
LIVE_TOTAL=0; LIVE_RAN=0; LIVE_UNRUN_IDS=""
while IFS=$'\t' read -r ID KIND STACKV SCRIPT JSONV GATE RUNTIME LIVEV BASEV CMDV; do
  [ "$KIND" = verifier ] || continue
  # both 는 코드 스택(백엔드·프론트·모바일), all 은 기획까지 네 스택 모두다 (ADR 0086 결정 7)
  case "$STACKV" in
    all) ;;
    both) [ "$STACK" != planning ] || continue ;;
    *) [ "$STACKV" = "$STACK" ] || continue ;;
  esac
  if [ "$LIVEV" = yes ] && [ "$LIVE_OPT" = 0 ]; then
    echo "  SKIP  $ID — 실기동 판정기 (--live 옵트인. 통과로 세지 않는다)"
    OPTINN=$((OPTINN+1)); continue
  fi
  [ "$LIVEV" = yes ] && LIVE_TOTAL=$((LIVE_TOTAL+1))
  [ "$RUNTIME" = "-" ] && RUNTIME=shell
  echo "-- $ID --"
  # 서브 명령의 stdin 을 끊는다 — 이 while 은 heredoc 을 읽는 중이라
  # 자식이 stdin 을 읽으면 다음 판정기 행을 먹는다.
  if [ "$RUNTIME" = engine ]; then
    # 서브커맨드는 노드 id 가 아니라 graph.yaml 의 command 가 정한다. 전에는 엔진 노드를 전부
    # `check --strict` 로 불러 rn-design 이 check 로 돌았다 (ADR h0145 · 이슈 #442).
    # 커맨드마다 다른 인자(`--strict`·`--base`·`--json` 모양)는 graph_engine_exec 가 가른다.
    if [ -z "$CMDV" ] || [ "$CMDV" = "-" ]; then
      echo "  FAIL  $ID — 엔진 노드에 command 필드가 없다 (graph-check 로 정의를 대조한다)"
      FAILN=$((FAILN+1)); FAILED="$FAILED $ID"; echo; continue
    fi
    # `check` 는 작업 디렉터리가 대상이라 대상 인자를 받지 않는다. 그 밖의 엔진 판정기는 `.` 를 준다
    ETGT="."; [ "$CMDV" = check ] && ETGT=""
    if [ -n "$REPORT_DIR" ]; then
      graph_engine_exec "$CMDV" "$SCRIPT" "$BASE" "$REPORT_DIR/$ID.json" ${ETGT:+"$ETGT"} < /dev/null; RC=$?
      echo "        (보고서: $REPORT_DIR/$ID.json)"
    else
      graph_engine_exec "$CMDV" "$SCRIPT" "$BASE" "" ${ETGT:+"$ETGT"} < /dev/null; RC=$?
    fi
  else
    if [ ! -e "$SCRIPT" ]; then
      echo "  FAIL  $ID — 선언된 스크립트가 없다: $SCRIPT (graph-check 로 정의를 대조한다)"
      FAILN=$((FAILN+1)); FAILED="$FAILED $ID"; echo; continue
    fi
    # base: yes 노드에만 변경 기준을 넘긴다 — 목록은 graph.yaml 이 갖는다 (ADR 0051).
    SARGS=(.); [ "$BASEV" = yes ] && [ -n "$BASE" ] && SARGS+=(--base="$BASE")
    if [ -n "$REPORT_DIR" ]; then
      bash "$SCRIPT" "${SARGS[@]}" --json="$REPORT_DIR/$ID.json" < /dev/null; RC=$?
    else
      bash "$SCRIPT" "${SARGS[@]}" < /dev/null; RC=$?
    fi
  fi
  case "$RC" in
    0) echo "  PASS  $ID"; RAN=$((RAN+1)) ;;
    2) echo "  SKIP  $ID — 미실행 (exit 2). 통과로 세지 않는다"; UNRUNN=$((UNRUNN+1)); UNRUN_IDS="$UNRUN_IDS $ID"
       [ "$LIVEV" = yes ] && LIVE_UNRUN_IDS="$LIVE_UNRUN_IDS $ID" ;;
    *) echo "  FAIL  $ID (exit $RC)"; RAN=$((RAN+1)); FAILN=$((FAILN+1)); FAILED="$FAILED $ID" ;;
  esac
  [ "$LIVEV" = yes ] && [ "$RC" != 2 ] && LIVE_RAN=$((LIVE_RAN+1))
  echo
done <<EOF
$TSV
EOF

echo "== 결과: 판정 $RAN / 실패 $FAILN / 미실행 $UNRUNN / 옵트인 전 $OPTINN =="
[ "$UNRUNN" -gt 0 ] && echo "미실행 판정기:$UNRUN_IDS"
if [ "$FAILN" -gt 0 ]; then
  echo "실패:$FAILED"
  echo "상세는 위 판정기 출력$([ -n "$REPORT_DIR" ] && echo " 과 $REPORT_DIR/ 보고서")에 있다."
  exit 1
fi
if [ "$RAN" -eq 0 ]; then
  echo "미실행: 판정기가 하나도 돌지 않았다 — 이 결과는 아무것도 보장하지 않으므로 통과가 아니다."
  echo "        SKIP 사유를 해소한 뒤 다시 돌린다."
  exit 2
fi
if [ "$LIVE_OPT" = 0 ]; then
  echo "통과 (Tier 1 — 실기동 판정(smoke·e2e-check·contract-check)은 포함되지 않았다)."
  exit 0
fi
# --live 는 실기동 환경이 있다는 선언이다. 그런데 실기동 판정기가 하나도 판정되지 않았으면
# Tier 2 를 보장한 것이 없으므로 미실행이다 (ADR h0147 — ADR 0019 의 미실행 규율을 좁게 개정).
# 이 스택에 실기동 판정기가 아예 없으면(LIVE_TOTAL 0) 판정할 것이 없었던 것이라 미실행과 가른다.
if [ "$LIVE_TOTAL" -eq 0 ]; then
  echo "통과 (Tier 1 — 이 스택($STACK)에는 실기동 판정기가 없어 --live 로 더한 판정이 없다)."
  exit 0
fi
if [ "$LIVE_RAN" -eq 0 ]; then
  echo "미실행: --live 로 켠 실기동 판정기 ${LIVE_TOTAL}개가 하나도 판정되지 않았다:$LIVE_UNRUN_IDS"
  echo "        정적 판정은 통과했지만 Tier 2 를 보장한 것이 없으므로 통과가 아니다. 실기동 환경을 확인한다."
  exit 2
fi
if [ "$LIVE_RAN" -lt "$LIVE_TOTAL" ]; then
  echo "통과 (Tier 1+2 — 실기동 판정기 ${LIVE_TOTAL}개 중 $((LIVE_TOTAL-LIVE_RAN))개는 미실행:$LIVE_UNRUN_IDS)."
else
  echo "통과 (Tier 1+2)."
fi
exit 0
