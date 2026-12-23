#!/usr/bin/env bash
# 정의된 그래프를 실행한다 — 노드 하나와 **그 뒤에 서는 판정기들**.
#
# 사용법: graph-run.sh <노드-id> [--project=<경로>] [--plan] [--json=<파일>] [-- <노드 인자...>]
#   --project=<경로> 대상 저장소 (기본 현재 폴더). `--` 앞에 둔다
#   --plan          실행하지 않고 무엇이 어떤 순서로 도는지만 출력
#   --json=<파일>   결과를 JSON 으로 (판정기 계약과 같은 모양 — ADR 0011)
#   --             이 뒤의 인자는 **노드 스크립트에 그대로** 넘긴다
#
# 종료 코드: 0 체인 전부 통과 / 1 실패(어느 단계에서 멈췄는지 보고) / 2 미실행
#
# 왜 있는가:
#   정의(graph.yaml)가 "무엇을 만든 뒤 무엇으로 판정하는가" 를 담는데, 그걸 사람이
#   매번 손으로 이어 쳤다. 실행기는 그 체인을 대신 돈다 (ADR 0013).
#
# **git 에는 쓰지 않는다** (ADR 0004 그대로). 커밋·브랜치·머지·스태시 없음 —
#   실행기가 그 경계를 지우면 사람이 diff 를 보는 자리가 사라진다.
#
# 무엇을 하지 않는가:
#   - 재시도·체크포인트·병렬 (정책의 근거가 없다 — 지어낸 규칙을 넣지 않는다)
#   - LLM 노드 대행 (`script: -` 는 사람·에이전트의 자리다. 만나면 거부한다)
#   - 게이트 실패 후 자동 되돌리기 (무엇을 되돌릴지는 판단이다. 생성기는 git 으로 되돌린다)
set -uo pipefail

# `--` 뒤 인자는 **배열**로 든다 — 문자열로 이어 붙이면 확장할 때 공백에서 다시 쪼개져
# 호출자가 올바르게 인용한 경로(`project with space`)가 두 인자로 깨진다 (이슈 #99).
NODE=""; PROJ="."; PLAN=0; JSON_OUT=""; PASSTHRU=()
SEEN_DASHDASH=0
for a in "$@"; do
  if [ "$SEEN_DASHDASH" = 1 ]; then PASSTHRU+=("$a"); continue; fi
  case "$a" in
    --)           SEEN_DASHDASH=1 ;;
    --plan)       PLAN=1 ;;
    --project=*)  PROJ="${a#--project=}" ;;
    --json=*)     JSON_OUT="${a#--json=}" ;;
    -h|--help)    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)           echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)            if [ -z "$NODE" ]; then NODE="$a"; else PASSTHRU+=("$a"); fi ;;
  esac
done
case "$JSON_OUT" in
  ""|/*|[A-Za-z]:[/\\]*) ;;
  *) JSON_OUT="$(pwd)/$JSON_OUT" ;;
esac
if [ -z "$NODE" ]; then
  echo "오류: 실행할 노드를 지정한다 — graph-run.sh <노드-id>" >&2
  echo "      노드 목록은 claude_docs 가 아니라 정의에 있다: .claude/skills/graph-check/graph.yaml" >&2
  exit 2
fi
cd "$PROJ" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $PROJ" >&2; exit 2; }
# 이전 실행의 보고서를 이번 결과로 오인하지 않게, 실행하는 호출은 먼저 지운다 (이슈 #226).
# 이번 실행이 보고서를 못 쓰고 끝나면 그 경로에는 아무것도 없다. --plan 은 쓰지 않는다.
[ "$PLAN" = 0 ] && [ -n "$JSON_OUT" ] && rm -f -- "$JSON_OUT" 2>/dev/null

DEF=".claude/skills/graph-check/graph.yaml"
LIB=".claude/skills/graph-check/lib/graph-parse.sh"
CHECKER=".claude/skills/graph-check/scripts/graph-check.sh"
for f in "$DEF" "$LIB"; do
  [ -f "$f" ] || { echo "미실행: $f 가 없다 — 그래프 정의가 설치되지 않았다" >&2; exit 2; }
done
. "$LIB"

# ── 지표 적재 (ADR 0022 · h0140) ─────────────────────────────────
#   **판정기는 스스로 적재한다** (ADR h0140) — 실행기는 자신이 불렀다는 것만 환경변수로
#   알리고, 판정기 줄의 runner 가 graph-run 으로 남는다. 실행기가 직접 적재하는 것은
#   스스로 적재하지 않는 생성기 노드뿐이다.
#   **적재 실패는 체인에 영향을 주지 않는다** (지표는 게이트가 아니다 — 기록이
#   판정을 흔들면 관측이 대상을 바꾸는 것이다). 스킬이 없는 설치본이면 건너뛴다.
export HARNESS_GATE_RUNNER=graph-run
METRICS=".claude/skills/harness-metrics/scripts/metrics-log.sh"
mlog() {  # mlog <노드> <종류> <exit> <소요초> [<보고서>]
  [ -f "$METRICS" ] || return 0
  bash "$METRICS" . --node="$1" --kind="$2" --runner=graph-run --exit="$3" \
    --duration-ms="$(( $4 * 1000 ))" ${5:+--report="$5"} >/dev/null 2>&1 || true
}

PASS=0; FAILN=0; SKIPN=0; FAILED=""
CUR_SEC="run"; JSON_CHECKS=""
# JSON 이스케이프는 bash 치환으로 한다 — 판정마다 sed·tr 파이프를 띄우면 Windows(Git Bash)에서
# 프로세스 기동 비용이 쌓인다 (graph-check.sh 와 같은 이유). _je 는 결과를 _J 에 담는다.
_je() { local bs='\' q='"'; _J=$1; _J=${_J//"$bs"/"$bs$bs"}; _J=${_J//"$q"/"$bs$q"}
        _J=${_J//$'\n'/}; _J=${_J//$'\r'/}; _J=${_J//$'\t'/}; }
jesc() { _je "$1"; printf '%s' "$_J"; }
jadd() { local s n d; _je "$CUR_SEC"; s=$_J; _je "$2"; n=$_J; _je "${3:-}"; d=$_J
         JSON_CHECKS="$JSON_CHECKS
    {\"section\":\"$s\",\"status\":\"$1\",\"name\":\"$n\",\"detail\":\"$d\"},"; }
ok()   { printf '  PASS  %s\n' "$1"; PASS=$((PASS+1)); jadd pass "$1" "${2:-}"; }
bad()  { printf '  FAIL  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"
         FAILN=$((FAILN+1)); jadd fail "$1" "${2:-}"; FAILED="$FAILED
    - $1"; }
skip() { printf '  SKIP  %s\n' "$1"; SKIPN=$((SKIPN+1)); jadd skip "$1" ""; }

write_json() {  # $1 = 종료 코드. 실행을 시작한 경우(0/1/미검증 2)에만 부른다
  [ -n "$JSON_OUT" ] || return 0
  # 상위 디렉토리는 만들고, 임시 파일에 다 쓴 뒤 mv 로 바꾼다 — 쓰다 멈춘 부분 JSON 이
  # 요청한 경로에 남지 않게 한다. 저장에 실패하면 '보고' 안내를 내지 않고 실패를
  # 알린다 (이슈 #226 — 리다이렉션이 실패해도 안내와 exit 0 이 나가 소비자가 성공
  # 신호와 보고서 부재를 함께 받았다). 경로가 디렉토리면 mv 가 그 안으로 옮겨 성공처럼
  # 보이므로 먼저 거른다.
  local tmp="$JSON_OUT.tmp.$$"
  if [ ! -d "$JSON_OUT" ] && mkdir -p -- "$(dirname -- "$JSON_OUT")" 2>/dev/null && {
    printf '{\n  "tool": "graph-run",\n'
    printf '  "target": "%s",\n  "node": "%s",\n' "$(jesc "$(pwd)")" "$(jesc "$NODE")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n' "$PASS" "$FAILN" "$SKIPN"
    printf '  "steps": [%s\n  ],\n' "${JSON_CHECKS%,}"
    printf '  "exit": %d\n}\n' "$1"
  } > "$tmp" 2>/dev/null && mv -f -- "$tmp" "$JSON_OUT" 2>/dev/null; then
    echo
    echo "  보고  $JSON_OUT (--json)"
    return 0
  fi
  rm -f -- "$tmp" 2>/dev/null
  echo "미실행: --json 보고서를 저장하지 못했다 — $JSON_OUT (체인 판정 exit $1)" >&2
  return 1
}

finish() {  # $1 = 체인 판정 종료 코드. 보고서를 쓰고 그 결과까지 반영해 끝낸다
  write_json "$1" && exit "$1"
  # 요청한 보고서가 없는 통과는 통과가 아니다 — 미실행(2)으로 낮춘다. 실패(1)·미검증(2)은
  # 원래 판정을 그대로 둔다 (판정이 보고서 저장 실패에 묻히지 않게).
  [ "$1" -eq 0 ] && exit 2
  exit "$1"
}

TSV=$(graph_parse "$DEF")
ROW=$(graph_row "$TSV" "$NODE")
if [ -z "$ROW" ]; then
  echo "미실행: '$NODE' 는 정의에 없는 노드다." >&2
  echo "        있는 노드: $(printf '%s\n' "$TSV" | cut -f1 | tr '\n' ' ')" >&2
  exit 2
fi
KIND=$(printf '%s' "$ROW" | cut -f2)
STACKV=$(printf '%s' "$ROW" | cut -f3)
SCRIPT=$(printf '%s' "$ROW" | cut -f4)
GATE=$(printf '%s' "$ROW" | cut -f6)
[ "$GATE" = "-" ] && GATE=""
CMD=$(printf '%s' "$ROW" | cut -f10)
[ "$CMD" = "-" ] && CMD=""

# LLM 노드는 실행하지 않는다 — 판단이 절차로 둔갑하지 않게.
if [ "$KIND" = llm ]; then
  echo "미실행: '$NODE' 는 판단 노드다 (kind: llm) — 실행기가 대신하지 않는다." >&2
  echo "        사람 또는 에이전트가 수행한다. 산출물은 _workspace/NN_*.md 다." >&2
  exit 2
fi

# 조언 노드도 실행하지 않는다 — 이 실행기는 종료 코드로 통과·실패를 세는데
# 조언 노드에는 그 상태가 없다. 실행하는 순간 지표와 게이트 집계에 섞인다 (ADR 0047).
if [ "$KIND" = advisor ]; then
  echo "미실행: '$NODE' 는 조언 노드다 (kind: advisor) — 판정하지 않으므로 게이트 실행기가 돌리지 않는다." >&2
  echo "        부르는 것은 워크플로이거나 사람이다. 스크립트를 직접 실행한다: $SCRIPT" >&2
  exit 2
fi
[ -x "$SCRIPT" ] || [ -f "$SCRIPT" ] || {
  echo "미실행: '$NODE' 의 스크립트가 없다 — $SCRIPT" >&2
  echo "        이 스택에 배포되지 않는 노드일 수 있다 (stack: $STACKV)." >&2
  exit 2; }
# 엔진 노드는 서브커맨드를 graph.yaml 의 command 로 받는다 — 없으면 어느 커맨드를 부를지
# 알 수 없다. 노드 id 로 짐작해 돌리지 않는다 (ADR h0145 · 이슈 #442).
if [ "$SCRIPT" = harness ] && [ -z "$CMD" ]; then
  echo "미실행: '$NODE' 는 엔진 노드인데 command 필드가 없다 — graph.yaml 에 \`command: <엔진 커맨드>\` 를 적는다." >&2
  exit 2
fi

# 판정기 노드는 게이트 자리(`bash $gscript .`)와 같이 대상 인자를 채워 부른다 — 대상을
# 안 채우면 대상 필수 판정기(smoke)가 usage 만 내고 미실행(2)으로 끝난다 (이슈 #43).
# 사용자가 `--` 뒤에 대상을 직접 줬으면(첫 토큰이 옵션이 아니다) 겹쳐 넣지 않는다.
# 엔진 `check` 는 대상을 인자로 받지 않으므로(작업 디렉터리가 대상이다) 채우지 않는다.
NODE_TGT=""
if [ "$KIND" = verifier ] && { [ "$SCRIPT" != harness ] || [ "$CMD" != check ]; }; then
  case "${PASSTHRU[0]:-}" in ""|-*) NODE_TGT="." ;; esac
fi
# 채운 `.` 는 판정기의 `--project`/`-C` 보다 앞선다 (스펙 0153). 그래서 `--` 뒤에 온 --project 는
# 말없이 무시되고 엉뚱한 저장소를 판정한다 — 실행 전에 거부하고 옳은 자리를 알린다 (이슈 #483).
if [ -n "$NODE_TGT" ]; then
  for a in ${PASSTHRU[@]+"${PASSTHRU[@]}"}; do
    case "$a" in
      --project|--project=*|-C|-C?*)
        echo "오류: 대상 저장소(--project)는 \`--\` 앞에 둔다 — 뒤에 두면 노드가 무시한다: $a" >&2
        echo "      graph-run.sh $NODE --project=<경로> -- <노드 인자...>" >&2
        exit 2 ;;
    esac
  done
fi

echo "== 그래프 실행: $NODE =="
echo "   대상 : $(pwd)"
echo "   체인 : $NODE$([ -n "$GATE" ] && printf ' → %s' "$(printf '%s' "$GATE" | tr -d ' ' | tr ',' ' ')")"
# 사람 출력은 인자를 붙여 보여준다 — 실행에 쓰는 것은 배열이고 이 문자열이 아니다.
PT_SHOW=""
[ ${#PASSTHRU[@]} -gt 0 ] && PT_SHOW=" ${PASSTHRU[*]}"
[ -n "$PT_SHOW" ] && echo "   인자 :$PT_SHOW"
echo

# ── 계획 ──────────────────────────────────────────────────────────
if [ "$PLAN" = 1 ]; then
  echo "-- 계획 (실행하지 않는다) --"
  printf '  1. %-16s %s%s\n' "$NODE" "$SCRIPT${CMD:+ $CMD}" "$PT_SHOW"
  n=1
  for g in $(printf '%s' "$GATE" | tr ',' ' '); do
    n=$((n + 1))
    grow=$(graph_row "$TSV" "$g")
    gscript=$(printf '%s' "$grow" | cut -f4)
    gcmd=$(printf '%s' "$grow" | cut -f10)
    [ "$gcmd" = "-" ] && gcmd=""
    printf '  %d. %-16s %s\n' "$n" "$g" "${gscript:-(정의에 없음)}${gcmd:+ $gcmd}"
  done
  echo
  echo "게이트가 미실행(2)을 내면 체인은 **미검증**으로 끝난다 — 통과가 아니다."
  echo "git 에는 쓰지 않는다 — 커밋·머지는 사람이 한다 (ADR 0004)."
  exit 0
fi

# ── 실행 전 정의 검사 ─────────────────────────────────────────────
#   없는 스크립트를 부르며 절반쯤 진행하는 것이 가장 나쁘다 (ADR 0013).
if [ -f "$CHECKER" ]; then
  # 이 사전 검사는 체인의 일부가 아니다 — 장부에 남기면 graph-check 노드를 돌릴 때 줄이 둘이 된다
  if HARNESS_GATE_LEDGER=off bash "$CHECKER" . > /tmp/graph-run-check.$$ 2>&1; then
    ok "정의 검사 (graph-check)"
  else
    bad "정의 검사 (graph-check)" "정의와 실물이 어긋났다 — 고친 뒤 다시 실행한다"
    sed 's/^/        /' /tmp/graph-run-check.$$ | grep -E 'FAIL|결과' | head -5
    rm -f /tmp/graph-run-check.$$
    finish 1
  fi
  rm -f /tmp/graph-run-check.$$
else
  skip "정의 검사 — graph-check 가 없다"
fi

# 작업 트리가 더러우면 알린다 (막지는 않는다 — 개발 중에는 정상 상태다).
# 판정기(harness check)가 미커밋 변경을 판정하므로, 이 실행의 결과와 기존 변경이
# 섞이면 보고서를 읽는 쪽이 무엇이 이번 것인지 구분하지 못한다.
if git rev-parse --is-inside-work-tree > /dev/null 2>&1; then
  DIRTY=$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')
  [ "$DIRTY" -gt 0 ] && skip "작업 트리에 미커밋 변경 $DIRTY 건 — 이번 실행의 결과와 섞인다 (막지 않는다)"
fi

# ── 노드 실행 ─────────────────────────────────────────────────────
CUR_SEC="$NODE"
echo "-- $NODE ($KIND) --"
T0=$(date +%s)
# 엔진 노드(script: harness)는 graph.yaml 의 `command:` 서브커맨드로 부른다 — 노드 id 와
# 무관하게 `check` 를 고정으로 부르던 것이 rn-design 을 check 로 돌렸다 (ADR h0145 ·
# 이슈 #442). 커맨드마다 다른 인자(`check` 의 `--strict`)는 graph_engine_exec 가 가른다.
# `check` 는 `--strict` 로 부른다 — 표시 모드는 컴파일·변경 추적을 못 해도 0 을 내서 체인이
# 미실행을 통과로 셌다. ci-gate 와 같은 판정 강도다 (이슈 #224).
# 사용자가 `--` 로 넘긴 `--no-build` 는 명시적 옵트아웃이라 그대로 0 이다.
# `${PASSTHRU[@]+...}` 는 빈 배열이 `set -u` 에서 죽지 않게 하는 것이다 (bash 3.2 대응).
if [ "$SCRIPT" = harness ]; then
  graph_engine_exec "$CMD" "$SCRIPT" "" "" ${NODE_TGT:+"$NODE_TGT"} ${PASSTHRU[@]+"${PASSTHRU[@]}"}
else bash "$SCRIPT" ${NODE_TGT:+"$NODE_TGT"} ${PASSTHRU[@]+"${PASSTHRU[@]}"}; fi
RC=$?
# 판정기 노드는 스스로 적재했다. 생성기 노드만 여기서 적재한다 (ADR h0140)
[ "$KIND" = verifier ] || mlog "$NODE" "$KIND" "$RC" $(( $(date +%s) - T0 ))
case "$RC" in
  0) ok "$NODE 실행 (exit 0)" ;;
  2) skip "$NODE 미실행 (exit 2)"
     echo
     echo "== 결과: 미검증 =="
     echo "노드가 미실행(2)으로 끝났다 — 게이트를 돌리지 않았다. 통과가 아니다."
     finish 2 ;;
  *) bad "$NODE 실행 실패 (exit $RC)" "체인을 여기서 멈춘다 — 뒤 게이트는 돌리지 않았다"
     echo
     echo "== 결과: 실패 =="
     finish 1 ;;
esac

# ── 게이트 연쇄 ───────────────────────────────────────────────────
UNVERIFIED=0
for g in $(printf '%s' "$GATE" | tr ',' ' '); do
  CUR_SEC="$g"
  grow=$(graph_row "$TSV" "$g")
  if [ -z "$grow" ]; then bad "$g — 정의에 없는 게이트"; break; fi
  gscript=$(printf '%s' "$grow" | cut -f4)
  gstack=$(printf '%s' "$grow" | cut -f3)
  gcmd=$(printf '%s' "$grow" | cut -f10)
  [ "$gcmd" = "-" ] && gcmd=""
  if [ ! -e "$gscript" ]; then
    skip "$g — 이 스택에 없다 (stack: $gstack)"
    UNVERIFIED=1
    continue
  fi
  echo
  echo "-- $g (게이트) --"
  # 게이트는 판정기다 — 스스로 적재한다 (ADR h0140)
  # 게이트도 노드와 같이 command 로 부른다. command 가 없는 엔진 게이트는 어느 커맨드인지
  # 알 수 없으니 판정하지 않고 미실행으로 센다 (graph-check 가 정의의 누락을 먼저 잡는다)
  if [ "$gscript" = harness ] && [ -z "$gcmd" ]; then
    echo "미실행: 엔진 게이트 '$g' 에 command 필드가 없다 (ADR h0145)" >&2
    GRC=2
  elif [ "$gscript" = harness ]; then
    # 엔진 `check` 는 작업 디렉터리가 대상이라 대상 인자를 받지 않는다
    gtgt="."; [ "$gcmd" = check ] && gtgt=""
    graph_engine_exec "$gcmd" "$gscript" "" "" ${gtgt:+"$gtgt"}
    GRC=$?
  else
    bash "$gscript" .
    GRC=$?
  fi
  case "$GRC" in
    0) ok "$g 통과" ;;
    2) skip "$g 미실행 (exit 2)"; UNVERIFIED=1 ;;
    *) bad "$g 실패 (exit $GRC)" "체인을 여기서 멈춘다"
       echo
       echo "== 결과: 실패 =="
       echo "생성은 됐는데 판정이 실패했다 — 변경은 워킹 트리에 남아 있다."
       echo "되돌리려면 git 을 쓴다 (실행기는 git 에 쓰지 않는다)."
       finish 1 ;;
  esac
done

echo
if [ "$FAILN" -gt 0 ]; then
  echo "== 결과: 실패 $FAILN ==$FAILED"
  finish 1
fi
if [ "$UNVERIFIED" = 1 ]; then
  echo "== 결과: 미검증 (통과 $PASS / 건너뜀 $SKIPN) =="
  echo "노드는 돌았지만 게이트 일부가 판정되지 않았다 — **통과로 세지 않는다.**"
  echo "건너뛴 사유는 위에 있다. 그 판정이 필요하면 사유를 해소한 뒤 다시 돌린다."
  finish 2
fi
echo "== 결과: 통과 (실행 1 + 게이트 $((PASS - 2)) ) =="
echo "변경은 워킹 트리에 있다 — 커밋·머지는 사람이 한다 (ADR 0004)."
finish 0
