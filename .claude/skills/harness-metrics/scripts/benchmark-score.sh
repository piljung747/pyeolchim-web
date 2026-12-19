#!/usr/bin/env bash
# 벤치마크 Run 의 overall_score 를 게이트 사실에서 결정론적으로 계산해 채운다 (ADR 0037).
# escaped_defects(스펙 0016)는 산식에 넣지 않는다 — 사후 소급 기록이라 넣으면 Score 가
# 시간에 따라 변해 결정론이 깨진다. 표시는 렌더러(benchmark-report.sh) 몫이다.
#
# 사용법: benchmark-score.sh [<프로젝트>] [--cases=<디렉토리>] [<Run파일>...]
#   인자 없이        : 장부 claude_docs/benchmarks + benchmarks/cases 의 */runs/*.json 전부
#   --cases=<디렉토리>: 그 장부 디렉토리의 */runs/*.json 만
#   <Run파일>         : 지정한 Run 파일만 (case.json 을 주면 그 케이스의 runs/ 전부)
# 장부는 케이스 디렉토리 + Run 파일 하나씩이다 (ADR 0059). 옛 자리 _workspace/metrics/benchmarks 에
# 단일 파일 케이스가 남아 있으면 읽지 않고 경고한다 — benchmark-ledger.sh migrate 로 옮긴다.
#
# 공식: round(100 × pass / (pass + fail)) — 게이트 6종 중 pass·fail 만 분모다.
#   unrun(판정 안 됨)은 분모에서 제외한다 — null≠0 (없는 수치를 지어내지 않는다).
#   판정된 게이트가 0개면 overall_score 는 null 을 유지한다.
#   판정된 게이트 수(pass + fail)를 judged_gates 로 함께 적는다. unrun 을 분모에서 빼므로 게이트를
#   덜 돌린 Run 도 같은 점수가 나온다. 점수 옆에 판정 범위를 보이는 재료다 (스펙 0211).
# Score 의 SSOT 는 이 공식이다 — 수기로 적힌 값도 공식 값으로 덮는다. 가중치(첫 실행
# 통과 보너스·개입 감점)는 없다 — 근거 표본이 서면 그때다 (ADR 0037 미확정).
#
# 종료 코드: 0 채점(대상 0건 포함) / 1 오류(깨진 JSON·node 부재 — 파일은 바꾸지 않는다).
# 채점기는 노드가 아니다 — 판정하지 않는다 (지표는 게이트가 아니다, ADR 0022).
set -uo pipefail

DST="."; CASES_DIR=""; FILES=()
for a in "$@"; do
  case "$a" in
    --cases=*) CASES_DIR="${a#--cases=}" ;;
    -h|--help) sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *.json)    FILES+=("$a") ;;
    *)         DST="$a" ;;
  esac
done
case "$CASES_DIR" in ""|/*|[A-Za-z]:[/\\]*) ;; *) CASES_DIR="$(pwd)/$CASES_DIR" ;; esac
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }
# 여러 줄 스크립트는 `node -e` 인자로 넘기지 않는다. Windows 의 Volta node shim 이 여러 줄 인자를
# 잘라 스크립트가 중간에서 끊긴다 (#177). stdin 으로 받은 본문을 파일로 쓴 뒤 실행하고, require 가
# 대상 프로젝트의 node_modules 를 찾도록 파일은 현재 디렉토리의 _workspace/ 에 둔다.
node_script() {
  mkdir -p _workspace || return 1
  local f="$PWD/_workspace/.node-script.$$.$RANDOM.cjs" rc
  cat > "$f" || return 1
  node "$f" "$@"; rc=$?
  rm -f "$f"; return $rc
}

command -v node >/dev/null 2>&1 || { echo "오류: node 가 없다 — 채점은 JSON 갱신이라 node 가 필요하다" >&2; exit 1; }

# 대상 수집 — 파일 지정 > --cases > 기본 두 장부(대상 claude_docs/benchmarks · 하네스 원본 benchmarks/cases, ADR 0059)
shopt -s nullglob
if [ ${#FILES[@]} -eq 0 ]; then
  if [ -n "$CASES_DIR" ]; then FILES=("$CASES_DIR"/*/runs/*.json)
  else FILES=(claude_docs/benchmarks/*/runs/*.json benchmarks/cases/*/runs/*.json); fi
else
  EXP=()
  for f in "${FILES[@]}"; do
    if [ "$(basename "$f")" = "case.json" ]; then EXP+=("$(dirname "$f")"/runs/*.json); else EXP+=("$f"); fi
  done
  FILES=("${EXP[@]+"${EXP[@]}"}")
fi
LEGACY=(_workspace/metrics/benchmarks/*.json)
shopt -u nullglob

echo "== 벤치마크 채점 (ADR 0037) =="
if [ ${#LEGACY[@]} -gt 0 ]; then
  echo "   경고: 옛 자리 _workspace/metrics/benchmarks 에 케이스 ${#LEGACY[@]}건이 남아 있다 — 채점하지 않는다."
  echo "         옮기기: bash .claude/skills/harness-metrics/scripts/benchmark-ledger.sh migrate .  (ADR 0059)"
fi
if [ ${#FILES[@]} -eq 0 ]; then
  echo "   대상 Run 이 없다 — Run 은 오케스트레이터 Phase 3 이 benchmark-ledger.sh new 로 남긴다."
  exit 0
fi

RC=0
for f in "${FILES[@]}"; do
  [ -f "$f" ] || { echo "  오류  $f — 파일 없음"; RC=1; continue; }
  OUT=$(node_script "$f" 2>&1 <<'JS'
const fs = require("fs");
const file = process.argv[2];
const r = JSON.parse(fs.readFileSync(file, "utf8"));
if (r === null || typeof r !== "object" || Array.isArray(r) || Array.isArray(r.runs))
  throw new Error("Run 파일이 아니다 — 옛 단일 파일 케이스면 benchmark-ledger.sh migrate 로 옮긴다");
const GATES = ["build","test","contract_check","convention_check","regression_check","machine_gate"];
const res = r.results || {};
let pass = 0, fail = 0;
for (const g of GATES) {
  if (res[g] === "pass") pass++;
  else if (res[g] === "fail") fail++;
}
const score = (pass + fail) === 0 ? null : Math.round(100 * pass / (pass + fail));
const judged = pass + fail;
if (r.overall_score !== score || r.judged_gates !== judged) {
  // judged_gates 는 overall_score 바로 뒤에 둔다 — 두 값은 함께 읽는다
  const out = {};
  for (const k of Object.keys(r)) {
    if (k === "judged_gates") continue;
    out[k] = k === "overall_score" ? score : r[k];
    if (k === "overall_score") out.judged_gates = judged;
  }
  if (!("overall_score" in out)) { out.overall_score = score; out.judged_gates = judged; }
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
}
console.log("  → " + (score === null ? "null (판정된 게이트 0개)" : score)
  + "  (pass " + pass + " · fail " + fail + " · 미판정 " + (GATES.length - pass - fail) + ")");
JS
) || { echo "  오류  $f — 깨진 JSON 이거나 Run 파일이 아니다 (파일은 바꾸지 않았다)"; RC=1; continue; }
  echo "  $f"
  echo "$OUT"
done
exit $RC
