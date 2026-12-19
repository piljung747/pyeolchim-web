#!/usr/bin/env bash
# 프론트를 실제로 띄워 **브라우저로** 판정한다 — 라우트 스모크 + 시나리오 실행.
#
# 사용법: e2e-check.sh [<프로젝트>] [--app=<앱>] [--base=<BE URL>] [--port=<FE포트>] [--timeout=90] [--no-build] [--keep]
#                      [--spec=<이름,…>] [--grep=<패턴>] [--no-smoke] [--json=<파일>]
#   --base=<URL>   페어 백엔드 위치 (기본: project.md '페어 백엔드' 절 — contract-check 와 같다)
#   --port=<포트>  검증용 FE 서버 포트 (기본 3311 — dev 서버와 겹치지 않는 전용 포트)
#   --no-build     next build 를 건너뛰고 기존 .next 산출물을 쓴다 (없으면 미실행)
#   --keep         검증 후 FE 서버를 내리지 않는다 (이어서 육안 확인용). 종료는 사용자 몫이다.
#   --json=<파일>  판정 결과를 JSON 으로 (외부 오케스트레이터 접점 — 사람 출력은 그대로).
#                  판정을 끝낸 실행(0/1)에서만 쓴다. 미실행(2)에는 쓰지 않는다.
#   --spec=<이름,…> 시나리오를 e2e/<이름>.spec.ts 파일로 좁힌다 (쉼표로 여럿, e2e/·.spec.ts 생략 가능)
#   --grep=<패턴>  시나리오를 테스트 제목 패턴으로 좁힌다 (Playwright -g)
#   --no-smoke     라우트 스모크를 건너뛴다. 셋 중 하나라도 주면 '일부 실행'으로 표시하고,
#                  범위에 맞는 시나리오가 0건이면 FAIL 이다 (이슈 #193)
#
# 종료 코드: 0 전 판정 통과 / 1 결함 / 2 미실행(배선·브라우저·포트·환경 문제)
#
# 왜 필요한가:
#   fe-check(정적)·contract-check(계약 실측)가 전부 초록불이어도 **화면이 실제로
#   그려지는지는 아무도 판정하지 않았다** — 실측: 완주 세 번(acme·demo·MoviePedia)이
#   전부 "화면 육안 — 브라우저 도구 부재"로 스펙을 `구현됨` 에 못 올렸다 (ADR 0016).
#   하이드레이션 오류·클라이언트 예외·빈 렌더는 빌드가 통과한 채로 브라우저에서만
#   드러난다. 그 판정을 사람이 매번 손으로 열어 보게 두면, 바쁠 때 조용히 건너뛴다.
#
# 무엇을 판정하지 않는가 (판정 못 한 것을 통과로 세지 않는다):
#   - 디자인 일치(피그마 대조) — 이 검사기는 "죽지 않고 그려진다"까지다 (`수동:` 수단이
#     그대로 남는 이유). 대조 재료는 render-shot.sh(같은 번들), 판정은 구현자·오케스트레이터의
#     대조 루프(ADR 0027)와 사람의 최종 육안이다
#   - 동적 세그먼트 라우트(`[id]`) 스모크 — 표본 id 를 지어내지 않는다. SKIP 으로
#     남기고 시나리오 테스트가 그 자리다
#   - 백엔드 부재 시 API 의존 표시 — 네트워크 오류는 SKIP 으로 남긴다 (목 서버를
#     세우지 않는다 — 목은 검증 수단이 아니라 표본이다, MoviePedia 완주 기록)
#
# 판정 재료의 출처 (전부 실물 — 지어내지 않는다):
#   라우트      app/**/page.tsx 실존 파일에서 도출 (fe-check 권한 절과 같은 규칙)
#   시나리오    e2e/*.spec.ts (있는 것만 — 종료 코드 0·errors 0 인 0건이면 스모크만 판정하고 그 사실을
#               남긴다. 테스트가 시작되기 전에 깨진 실행(spec 로드 오류·globalSetup 실패)은 Playwright
#               종료 코드와 보고서 errors 로 읽어 FAIL 이다 — scenario-eval.cjs, 이슈 #445)
#   서버 위치   --base, 없으면 project.md '페어 백엔드' 절 (contract-check 와 같다)
set -uo pipefail

DST="."; APP=""; BASEURL=""; PORT=3311; TIMEOUT=90; DO_BUILD=1; KEEP=0; JSON_OUT=""
SPECS=""; GREP=""; NO_SMOKE=0
for a in "$@"; do
  case "$a" in
    --app=*)     APP="${a#--app=}" ;;
    --base=*)    BASEURL="${a#--base=}" ;;
    --port=*)    PORT="${a#--port=}" ;;
    --timeout=*) TIMEOUT="${a#--timeout=}" ;;
    --no-build)  DO_BUILD=0 ;;
    --keep)      KEEP=1 ;;
    --json=*)    JSON_OUT="${a#--json=}" ;;
    --spec=*)    SPECS="${a#--spec=}" ;;
    --grep=*)    GREP="${a#--grep=}" ;;
    --no-smoke)  NO_SMOKE=1 ;;
    -h|--help)   sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)          echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)           DST="$a" ;;
  esac
done
# --json 경로는 cd 전에 절대경로로 고정한다 — 상대경로면 대상 디렉토리 안에 쓰이는데
# 호출자는 자기 작업 디렉토리 기준으로 그 파일을 찾는다 (contract-check 와 같다).
case "$JSON_OUT" in
  ""|/*|[A-Za-z]:[/\\]*) ;;
  *) JSON_OUT="$(pwd)/$JSON_OUT" ;;
esac
# 게이트 장부 자체 적재 (ADR h0140) — 어떻게 불리든 이 실행이 장부에 한 줄 남는다.
# cd 전에 읽는다(상대 경로로 불렸을 때 스크립트 위치를 잃지 않으려는 것). 라이브러리가 없는
# 부분 설치에서는 적재 없이 판정만 한다.
_GL_DIR="${BASH_SOURCE[0]//\\//}"; case "$_GL_DIR" in */*) _GL_DIR="${_GL_DIR%/*}" ;; *) _GL_DIR=. ;; esac
E2E_SCRIPTS="$(cd "$_GL_DIR" 2>/dev/null && pwd)"   # cd 뒤에도 헬퍼(scenario-eval.cjs)를 찾도록 절대경로로 고정한다
. "$_GL_DIR/../../graph-check/lib/gate-ledger.sh" 2>/dev/null \
  || { gate_ledger_arm() { :; }; gate_ledger_disarm() { :; }; gate_ledger_emit() { :; }; gate_ledger_item() { :; }; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 2; }
gate_ledger_arm e2e-check PASS FAILN SKIPN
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

# 레이아웃 판정 — fe-check 와 같은 기준 (모노레포 / 단일 앱 / src/ 접두)
if [ -d apps ]; then
  # 앱을 고르지 않았으면 project.md 의 `| 기본 앱 | `<앱>` |` 행, 그것도 없으면 앱이 하나일 때만 그 앱이다.
  # 알파벳 첫째 앱을 말없이 고르면 디자인·스토리가 없는 앱을 판정해 미실행으로 끝나거나 엉뚱한 앱이
  # 통과한다 (이슈 #192)
  if [ -z "$APP" ]; then
    APP="$(sed -n 's/^| *기본 앱 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' claude_docs/project.md 2>/dev/null | head -1 | tr -d ' ')"
    if [ -z "$APP" ]; then
      ALLAPPS="$(ls apps 2>/dev/null)"
      if [ "$(printf '%s\n' "$ALLAPPS" | sed '/^$/d' | wc -l)" -eq 1 ]; then APP="$ALLAPPS"
      else
        echo "미실행: 모노레포인데 판정할 앱을 모른다 — 알파벳 첫째 앱을 고르지 않는다 (이슈 #192)." >&2
        echo "        --app=<앱> 으로 지정하거나 claude_docs/project.md 에 '| 기본 앱 | \`<앱>\` |' 행을 둔다. 있는 앱: $(ls apps | tr '\n' ' ')" >&2
        exit 2
      fi
    fi
  fi
  BASE="apps/$APP"
  [ -d "$BASE" ] || { echo "오류: apps/$APP 가 없다. 있는 앱: $(ls apps | tr '\n' ' ')" >&2; exit 2; }
else
  BASE="."; APP="(루트)"
  if [ ! -d services ] && [ -d src ] \
     && { [ -d src/app ] || [ -d src/pages ] || [ -d src/services ]; }; then
    BASE="src"; APP="(루트 — src/ 접두)"
  fi
fi
[ -d "$BASE/services" ] || { echo "미실행: $BASE/services 가 없다 — 이 골격의 프론트 프로젝트가 아니다" >&2; exit 2; }

# ── 실행 범위 (이슈 #193) ─────────────────────────────────────────
#   바뀐 화면만 다시 보려고 Playwright 를 직접 부르면 게이트 지표(gate-runs.jsonl)에 남지
#   않았다. 좁힌 실행은 '일부 실행'으로 표시해 전체 통과와 가른다. 없는 이름은 오타다 —
#   빌드·기동 전에 FAIL 로 끝내야 몇 분을 쓰고 '0건'을 보는 일이 없다.
SPEC_FILES=""; MISSING=""
if [ -n "$SPECS" ]; then
  for n in $(printf '%s' "$SPECS" | tr ',' ' '); do
    n="${n#./}"; n="${n#e2e/}"; n="${n%.ts}"; n="${n%.spec}"
    if [ -f "$BASE/e2e/$n.spec.ts" ]; then SPEC_FILES="$SPEC_FILES e2e/$n.spec.ts"
    else MISSING="$MISSING $n"; fi
  done
  [ -z "$SPEC_FILES$MISSING" ] && MISSING=" (빈 이름)"
fi
SCOPE=""
[ -n "$SPECS" ] && SCOPE="$SCOPE spec=$SPECS"
[ -n "$GREP" ] && SCOPE="$SCOPE grep=$GREP"
[ "$NO_SMOKE" -eq 1 ] && SCOPE="$SCOPE 라우트스모크=생략"
SCOPE="${SCOPE# }"
if [ -n "$MISSING" ]; then
  echo "  FAIL  시나리오 범위에 맞는 spec 파일이 없다 —$MISSING (찾은 곳: $BASE/e2e/<이름>.spec.ts)"
  echo "        있는 spec: $(cd "$BASE/e2e" 2>/dev/null && find . -name '*.spec.ts' | sed 's#^\./##; s#\.spec\.ts$##' | sort | tr '\n' ' ')"
  if [ -n "$JSON_OUT" ]; then
    je() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr -d '\n\r\t'; }
    printf '{\n  "tool": "e2e-check",\n  "target": "%s",\n  "app": "%s",\n  "scope": "%s",\n  "pass": 0,\n  "fail": 1,\n  "skip": 0,\n  "checks": [\n    {"section":"scope","status":"fail","name":"시나리오 범위에 맞는 spec 파일이 없다","detail":"%s"}\n  ],\n  "exit": 1\n}\n' \
      "$(je "$(pwd)")" "$(je "$APP")" "$(je "$SCOPE")" "$(je "${MISSING# }")" > "$JSON_OUT"
  fi
  PASS=0; FAILN=1; SKIPN=0   # 게이트 장부의 수치가 위 보고서와 같게 한다 (수치 초기화가 이 뒤에 있다)
  exit 1
fi

# ── 무조건 스킵 자리표시자 (이슈 #20) ────────────────────────────
#   test.skip(true…)·test.fixme(true…) 는 조건부 스킵(E2E_BACKEND 게이트 — 환경 문제)과
#   성격이 다르다 — **미작성 판정**이다. 실측: 자리표시자 2건이 14슬라이스 동안 미판정인
#   채 게이트가 '117/0 (스킵 2)' 초록이었고, 낡은 스킵 사유 문자열이 오인 보고까지 만들었다.
#   판정 이전(미실행 종료 포함)에도 보이도록 여기서 훑고, 시나리오 절에서 집계에 싣는다.
# --spec 으로 좁혔으면 고른 파일만 본다 — 범위 밖 자리표시자는 이번 판정의 몫이 아니다.
uncond_skips() {
  if [ -n "$SPEC_FILES" ]; then
    (cd "$BASE" && grep -nHE 'test\.(skip|fixme)\(\s*true' $SPEC_FILES 2>/dev/null) | sed "s#^#$BASE/#"
  else
    grep -rnE 'test\.(skip|fixme)\(\s*true' "$BASE/e2e" --include='*.spec.ts' 2>/dev/null
  fi
}
UNCOND="$(uncond_skips)"
if [ -n "$UNCOND" ]; then
  UN=$(printf '%s\n' "$UNCOND" | grep -c .)
  echo "주의: 무조건 스킵 자리표시자 ${UN}건 — 환경 조건이 아니라 미작성 판정이다 (이슈 #20):"
  printf '%s\n' "$UNCOND" | cut -c1-160 | sed 's/^/       /'
fi

command -v node >/dev/null 2>&1 \
  || { echo "미실행: node 가 없다 — 서버 기동·브라우저 구동에 필요하다" >&2; exit 2; }

# ── E2E 배선 확인 ────────────────────────────────────────────────
#   없는 도구를 지시하지 않는다 (ADR 0015 의 선) — Playwright 미배선 프로젝트에서는
#   판정하지 않고 배선 통로를 알려준다. 배선은 /new-fe-project 의 --e2e 옵트인이다.
grep -q '"@playwright/test"' package.json 2>/dev/null || {
  echo "미실행: package.json 에 @playwright/test 가 없다 — E2E 배선이 없는 프로젝트다." >&2
  echo "        신규 프로젝트는 /new-fe-project 의 E2E 옵트인, 기존 프로젝트는" >&2
  echo "        conventions/frontend.md E2E 절의 배선 한 벌(devDep·playwright.config.ts·e2e/)을 얹는다." >&2
  exit 2
}
PW_PKG=""
for c in node_modules/@playwright/test ../../node_modules/@playwright/test; do
  [ -d "$c" ] && PW_PKG="$c" && break
done
[ -n "$PW_PKG" ] || {
  echo "미실행: node_modules 에 @playwright/test 가 없다 — 의존성 설치가 먼저다 (npm install)." >&2
  exit 2
}
NEXT_BIN=""
for c in node_modules/.bin/next ../../node_modules/.bin/next; do
  [ -x "$c" ] && NEXT_BIN="$(cd "$(dirname "$c")" && pwd)/next" && break
done
[ -n "$NEXT_BIN" ] || { echo "미실행: node_modules/.bin/next 가 없다 — npm install 후 재실행한다." >&2; exit 2; }
PW_BIN="$(dirname "$NEXT_BIN")/playwright"
# 브라우저 바이너리 — 미설치면 launch 가 죽는다. 여기서 확인해야 조치가 명령 하나로 좁혀진다.
BROWSER_OK=$(node_script 2>/dev/null <<'JS'
try { const { chromium } = require('@playwright/test');
      console.log(require('fs').existsSync(chromium.executablePath()) ? 'ok' : 'missing'); }
catch (e) { console.log('missing'); }
JS
)
[ "$BROWSER_OK" = "ok" ] || {
  echo "미실행: Playwright 크롬 바이너리가 없다 — 'npx playwright install chromium' 후 재실행한다." >&2
  exit 2
}

# ── 페어 백엔드 감지 ─────────────────────────────────────────────
#   --base > 페어 등록(project.md) 순 — contract-check 와 같은 awk 다. 어느 쪽도 없거나
#   서버가 내려가 있어도 **게이트 전체를 미실행으로 만들지 않는다** — API 없는 화면의
#   렌더링·JS 오류는 백엔드 없이도 판정할 수 있고, API 의존 판정만 SKIP 으로 남긴다.
PM="claude_docs/project.md"
PAIR_PATH=""; BE_SRC="--base"
if [ -z "$BASEURL" ] && [ -f "$PM" ]; then
  BEPORT=$(awk -F'|' '/^## 페어 백엔드/ { s=1 } s && /^\| 게이트웨이 포트 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$PM")
  PAIR_PATH=$(awk -F'|' '/^## 페어 백엔드/ { s=1 } s && /^\| 경로 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$PM")
  if [ -n "${BEPORT:-}" ] && [ "$BEPORT" != "미확인" ]; then
    BASEURL="http://localhost:$BEPORT"; BE_SRC="페어 등록 (project.md — 게이트웨이 $BEPORT)"
  fi
fi
BASEURL="${BASEURL%/}"
BE_MODE=none
if [ -n "$BASEURL" ]; then
  UP=$(node_script "$BASEURL" 2>/dev/null <<'JS'
const ac=new AbortController(); setTimeout(()=>ac.abort(),3000).unref();  // unref — 타이머가 프로세스를 붙잡으면 응답을 받아도 시한까지 기다린다
fetch(process.argv[2] + '/', {signal:ac.signal}).then(()=>console.log('up')).catch(()=>console.log('down'));
JS
)
  [ "$UP" = "up" ] && BE_MODE=live
fi

echo "== 화면 실기동: $(basename "$(pwd)") =="
echo "   앱   : $APP"
echo "   FE   : http://localhost:$PORT ($([ "$DO_BUILD" -eq 1 ] && echo 'next build + start' || echo '--no-build — 기존 산출물 + start'))"
if [ "$BE_MODE" = live ]; then
  echo "   BE   : $BASEURL — 기동 확인 ($BE_SRC). NEXT_PUBLIC_API_BASE_URL 로 빌드해 브라우저가 직접 부른다"
elif [ -n "$BASEURL" ]; then
  echo "   BE   : $BASEURL — 응답 없음. API 의존 판정은 SKIP 으로 남는다"
else
  echo "   BE   : 미등록 (--base 도 페어 등록도 없음). API 의존 판정은 SKIP 으로 남는다"
fi
echo "   기준 : conventions/frontend.md E2E 절 (라우트 스모크 + e2e/*.spec.ts)"
[ -n "$SCOPE" ] && echo "   범위 : 일부 실행 — $SCOPE (전체 통과가 아니다)"
echo

PASS=0; FAILN=0; SKIPN=0; FAILED=""
CUR_SEC="env"; JSON_CHECKS=""
# JSON 이스케이프는 bash 치환으로 한다 — 판정마다 sed·tr 파이프를 띄우면 Windows(Git Bash)에서
# 프로세스 기동 비용이 쌓인다 (graph-check.sh 와 같은 이유). _je 는 결과를 _J 에 담는다.
_je() { local bs='\' q='"'; _J=$1; _J=${_J//"$bs"/"$bs$bs"}; _J=${_J//"$q"/"$bs$q"}
        _J=${_J//$'\n'/}; _J=${_J//$'\r'/}; _J=${_J//$'\t'/}; }
jesc() { _je "$1"; printf '%s' "$_J"; }
jadd() { local s n d; _je "$CUR_SEC"; s=$_J; _je "$2"; n=$_J; _je "${3:-}"; d=$_J
         JSON_CHECKS="$JSON_CHECKS
    {\"section\":\"$s\",\"status\":\"$1\",\"name\":\"$n\",\"detail\":\"$d\"},"; }
ok()  { printf '  PASS  %s\n' "$1"; PASS=$((PASS+1)); jadd pass "$1" ""; }
bad() { gate_ledger_item "${GL_ITEM-$1}" 2>/dev/null; printf '  FAIL  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"
        FAILN=$((FAILN+1)); jadd fail "$1" "${2:-}"; FAILED="$FAILED
    - $1"; }
skip(){ printf '  SKIP  %s\n' "$1"; SKIPN=$((SKIPN+1)); jadd skip "$1" ""; }

write_json() {  # $1 = 종료 코드. 판정을 끝낸 0/1 에서만 부른다
  [ -n "$JSON_OUT" ] || return 0
  {
    printf '{\n  "tool": "e2e-check",\n'
    printf '  "target": "%s",\n  "app": "%s",\n' "$(jesc "$(pwd)")" "$(jesc "$APP")"
    printf '  "base": "http://localhost:%s",\n  "backend": "%s",\n' "$PORT" "$BE_MODE"
    printf '  "scope": "%s",\n' "$(jesc "${SCOPE:-full}")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n' "$PASS" "$FAILN" "$SKIPN"
    printf '  "checks": [%s\n  ],\n' "${JSON_CHECKS%,}"
    printf '  "exit": %d\n}\n' "$1"
  } > "$JSON_OUT"
  echo
  echo "  보고  $JSON_OUT (--json)"
}

# ── 프로세스 제어 (smoke.sh 관용구 — 포트 기준) ───────────────────
port_pids() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -ti "tcp:$port" -sTCP:LISTEN 2>/dev/null
  elif command -v netstat >/dev/null 2>&1; then
    netstat -ano 2>/dev/null | tr -d '\r' \
      | awk -v p="$port" '/LISTEN/ && $2 ~ ("[:.]" p "$") { print $NF }' | sort -u
  fi
}
port_busy() { [ -n "$(port_pids "$1")" ]; }
signal_pid() {
  local pid="$1" mode="$2"
  [ -n "$pid" ] || return 0
  if command -v taskkill >/dev/null 2>&1; then
    if [ "$mode" = hard ]; then taskkill //F //T //PID "$pid" >/dev/null 2>&1
    else taskkill //T //PID "$pid" >/dev/null 2>&1; fi
  else
    if [ "$mode" = hard ]; then kill -KILL "$pid" 2>/dev/null
    else kill -TERM "$pid" 2>/dev/null; fi
  fi
}
stop_port() {
  local port="$1" pid n
  for pid in $(port_pids "$port"); do signal_pid "$pid" soft; done
  n=0; while [ "$n" -lt 12 ]; do port_busy "$port" || return 0; sleep 1; n=$((n+1)); done
  for pid in $(port_pids "$port"); do signal_pid "$pid" hard; done
  n=0; while [ "$n" -lt 5 ]; do port_busy "$port" || return 0; sleep 1; n=$((n+1)); done
}
STARTED=0
cleanup() {
  [ "$KEEP" -eq 1 ] && return 0     # --keep 은 종료 루프 전체를 건너뛴다
  [ "$STARTED" -eq 1 ] && stop_port "$PORT"
  rm -f "${ROUTES_F:-}" 2>/dev/null
  return 0
}
# 적재가 맨 앞이어야 $? 가 이 스크립트의 종료 코드다. 신호 처리는 종전 그대로 cleanup 만 한다
trap 'gate_ledger_emit; cleanup' EXIT
trap cleanup INT TERM

# 남의 프로세스를 죽이지 않는다 — 이미 점유된 포트는 우리가 정리할 대상이 아니다.
if port_busy "$PORT"; then
  echo "미실행: 포트 $PORT 가 이미 사용 중이다 — --port= 로 다른 포트를 주거나 그 프로세스를 정리한 뒤 재실행한다." >&2
  exit 2
fi

LOGDIR="$PWD/_workspace/e2e"
rm -rf "$LOGDIR"; mkdir -p "$LOGDIR"

# ── FE 빌드 + 기동 ───────────────────────────────────────────────
#   프로덕션 산출물(build + start)로 판정한다 — dev 서버는 오버레이·지연 컴파일이
#   끼어 판정이 흔들린다. API 는 브라우저가 NEXT_PUBLIC_API_BASE_URL 로 직접 부른다
#   (ADR 0078). 이 값은 빌드에 고정되므로 빌드 전에 내보낸다. BE 가 살아 있으면 그 주소를,
#   없으면 연결이 거부되는 주소를 준다 — 비우면 스캐폴딩의 next.config 가 빌드를 멈추고,
#   거부되는 주소의 호출 실패는 네트워크 부류라 판정 보류(SKIP)로 남는다.
#   브라우저가 다른 출처(이 FE 포트)에서 부르므로 BE 의 CORS 허용 출처에 http://localhost:$PORT 가
#   있어야 한다 — 게이트웨이·서비스 CORS 의 local 기본값에 3311 이 들어 있는 이유다.
if [ "$BE_MODE" = live ]; then
  export NEXT_PUBLIC_API_BASE_URL="$BASEURL"
else
  export NEXT_PUBLIC_API_BASE_URL="${BASEURL:-http://127.0.0.1:9}"
fi
if [ "$DO_BUILD" -eq 1 ]; then
  echo "-- 빌드 (next build) --"
  if ( cd "$BASE" && "$NEXT_BIN" build ) > "$LOGDIR/build.log" 2>&1; then
    echo "  완료  next build (로그: ${LOGDIR#"$PWD"/}/build.log)"
  else
    CUR_SEC="build"
    bad "next build 실패 — E2E 이전에 빌드가 깨졌다" "$(tail -5 "$LOGDIR/build.log" | tr '\n' ' ' | cut -c1-200)"
    echo
    echo "== 결과: 통과 $PASS / 실패 $FAILN / 건너뜀 $SKIPN =="
    write_json 1
    exit 1
  fi
else
  BUILD_ID=""
  for c in "$BASE/.next/BUILD_ID" ".next/BUILD_ID"; do [ -f "$c" ] && BUILD_ID="$c" && break; done
  [ -n "$BUILD_ID" ] || { echo "미실행: --no-build 인데 .next 산출물이 없다 — 먼저 빌드한다." >&2; exit 2; }
  echo "-- 빌드 건너뜀 (--no-build — 기존 .next 재사용) --"
  [ "$BE_MODE" = live ] && echo "  주의  기존 빌드의 NEXT_PUBLIC_API_BASE_URL 이 이 백엔드($BASEURL)인지는 보장하지 않는다"
fi
echo

( cd "$BASE" && "$NEXT_BIN" start --port "$PORT" ) < /dev/null > "$LOGDIR/next.log" 2>&1 &
STARTED=1
waited=0
while [ "$waited" -lt "$TIMEOUT" ]; do
  UP=$(node_script "http://localhost:$PORT" 2>/dev/null <<'JS'
const ac=new AbortController(); setTimeout(()=>ac.abort(),2000).unref();  // unref — 타이머가 프로세스를 붙잡으면 응답을 받아도 시한까지 기다린다
fetch(process.argv[2] + '/', {signal:ac.signal}).then(()=>console.log('up')).catch(()=>console.log('down'));
JS
)
  [ "$UP" = "up" ] && break
  grep -qE 'EADDRINUSE|Error:|Cannot find module' "$LOGDIR/next.log" 2>/dev/null && break
  sleep 2; waited=$((waited + 2))
done
if [ "$UP" != "up" ]; then
  echo "미실행: FE 서버가 ${TIMEOUT}초 안에 뜨지 않았다 — 로그: ${LOGDIR#"$PWD"/}/next.log" >&2
  tail -10 "$LOGDIR/next.log" >&2 2>/dev/null
  exit 2
fi
echo "FE 서버 준비 완료 (${waited}초, http://localhost:$PORT)"
echo

# ── 라우트 스모크 ────────────────────────────────────────────────
#   라우트를 하드코딩하지 않고 app/**/page.tsx 실물에서 도출한다 (smoke.sh 의
#   /v1/examples 하드코딩이 만든 "판정 2건만 남은 채 exit 0" — 같은 사고를 막는다).
#   (…) 라우트 그룹은 URL 에 없다. 동적 세그먼트([id])는 표본을 지어내지 않고 SKIP.
CUR_SEC="route-smoke"
echo "-- 라우트 스모크 (전 정적 라우트 × 헤드리스 크롬) --"
if [ "$NO_SMOKE" -eq 1 ]; then
  skip "라우트 스모크 생략 (--no-smoke) — 다른 화면의 렌더 오류는 이번 실행에서 판정하지 않았다"
else
ROUTES_F=$(mktemp)
find "$BASE/app" -name 'page.tsx' -not -path '*/node_modules/*' 2>/dev/null | while IFS= read -r p; do
  r=${p#"$BASE/app"}; r=${r%/page.tsx}
  r=$(printf '%s' "$r" | sed -E 's#/\([^)]*\)##g')
  printf '%s\n' "${r:-/}"
done | sort -u > "$ROUTES_F"

STATIC_F=$(mktemp); DYN=""
while IFS= read -r r; do
  case "$r" in
    *\[*) DYN="$DYN $r" ;;
    *)    printf '%s\n' "$r" >> "$STATIC_F" ;;
  esac
done < "$ROUTES_F"
mv "$STATIC_F" "$ROUTES_F"

for d in $DYN; do
  skip "GET $d — 동적 세그먼트. 표본 id 를 지어내지 않는다 (시나리오 테스트가 이 자리다)"
done

if [ ! -s "$ROUTES_F" ]; then
  skip "정적 라우트 0건 — app/ 에 page.tsx 가 없거나 전부 동적이다"
else
  # 드라이버는 mktemp(/tmp)가 아니라 **대상 프로젝트 안**($LOGDIR)에 둔다 — node 의
  # require 는 cwd 가 아니라 스크립트 파일 위치에서 모듈을 찾으므로, /tmp 에 두면
  # @playwright/test 를 구조적으로 못 찾는다 (MoviePedia 첫 실사용이 적발.
  # contract-check 의 mktemp 판정기는 내장 모듈만 써서 같은 패턴이 무사했다).
  # .cjs 는 package.json 의 "type" 과 무관하게 CommonJS 로 강제한다.
  DRIVER="$LOGDIR/driver.cjs"
  cat > "$DRIVER" <<'NODEEOF'
// argv: routesFile baseURL — 라우트마다 헤드리스 크롬으로 열고 관측치를 KEY 행으로 낸다.
// 판정은 셸이 한다 (판정과 문구 분리 — contract-check 와 같은 구조).
const fs = require('fs');
const { chromium } = require('@playwright/test');
const [routesFile, baseURL] = process.argv.slice(2);
const routes = fs.readFileSync(routesFile, 'utf8').split('\n').filter(Boolean);
// 네트워크 부류(백엔드 부재로 나는 것)와 JS 결함을 가른다 — 전자는 BE 없는 실행에서
// SKIP 재료고, 후자는 어느 모드에서든 결함이다.
const NETRE = /Failed to load resource|net::ERR|NetworkError|fetch failed|ECONNREFUSED|status of (404|5\d\d)/i;
(async () => {
  let browser;
  try { browser = await chromium.launch(); }
  catch (e) {
    console.log('LAUNCH=FAIL');
    console.log('LAUNCHMSG=' + String(e.message).split('\n')[0].slice(0, 200));
    return;
  }
  console.log('LAUNCH=OK');
  const ctx = await browser.newContext();
  for (const r of routes) {
    const page = await ctx.newPage();
    let jsErr = 0, netErr = 0, firstMsg = '';
    const note = (m) => { if (!firstMsg) firstMsg = m.replace(/\|/g, '/').slice(0, 180); };
    page.on('pageerror', (e) => { jsErr++; note('pageerror: ' + String(e.message).split('\n')[0]); });
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      if (NETRE.test(t)) { netErr++; note('net: ' + t); }
      else { jsErr++; note('console: ' + t); }
    });
    let status = 0, bodyLen = 0;
    try {
      const res = await page.goto(baseURL + r, { waitUntil: 'load', timeout: 20000 });
      status = res ? res.status() : 0;
      await page.waitForTimeout(800);   // 하이드레이션·첫 fetch 정착
      bodyLen = await page.evaluate(() => (document.body ? document.body.innerText.trim().length : 0));
    } catch (e) { note('goto: ' + String(e.message).split('\n')[0]); }
    console.log(['R', r, status, jsErr, netErr, bodyLen].join('|'));
    if (firstMsg) console.log('M|' + r + '|' + firstMsg);
    await page.close();
  }
  await browser.close();
})();
NODEEOF
  SMOKE_OUT=$(node "$DRIVER" "$ROUTES_F" "http://localhost:$PORT" 2>"$LOGDIR/driver.err")
  printf '%s\n' "$SMOKE_OUT" > "$LOGDIR/route-smoke.txt"
  if ! printf '%s\n' "$SMOKE_OUT" | grep -q '^LAUNCH=OK'; then
    LMSG=$(printf '%s\n' "$SMOKE_OUT" | sed -n 's/^LAUNCHMSG=//p')
    # launch 이전에 죽으면(모듈 해석 실패 등) stdout 이 비므로 stderr 가 유일한 단서다
    [ -n "$LMSG" ] || LMSG=$(head -3 "$LOGDIR/driver.err" 2>/dev/null | tr '\n' ' ' | cut -c1-200)
    echo "미실행: 브라우저 기동 실패 — ${LMSG:-사유 불명 (_workspace/e2e/driver.err)}" >&2
    echo "        'npx playwright install chromium' 확인 후 재실행한다." >&2
    exit 2
  fi
  while IFS='|' read -r tag r status jserr neterr bodylen; do
    [ "$tag" = "R" ] || continue
    msg=$(printf '%s\n' "$SMOKE_OUT" | grep "^M|$r|" | head -1 | cut -d'|' -f3-)
    if [ "$status" = "0" ]; then
      GL_ITEM="라우트 응답 없음/로드 실패" bad "GET $r — 응답 없음/로드 실패" "${msg:-로그: _workspace/e2e/route-smoke.txt}"
    elif [ "$jserr" -gt 0 ]; then
      GL_ITEM="라우트 JS/콘솔 오류" bad "GET $r — JS/콘솔 오류 $jserr 건 (HTTP $status)" "${msg:-}"
    elif [ "$status" -ge 500 ] || [ "$status" = "404" ]; then
      GL_ITEM="라우트 HTTP 오류" bad "GET $r — HTTP $status" "라우트는 page.tsx 실물에서 도출했다 — 서버 로그(_workspace/e2e/next.log) 확인"
    elif [ "$neterr" -gt 0 ]; then
      if [ "$BE_MODE" = live ]; then
        GL_ITEM="라우트의 API 호출 실패" bad "GET $r — API 호출 실패 $neterr 건 (백엔드 기동 상태)" "${msg:-} · NEXT_PUBLIC_API_BASE_URL 과 백엔드 라우트·CORS 허용 출처를 확인한다"
      else
        skip "GET $r — 렌더는 죽지 않았으나 API 호출 실패 $neterr 건 (백엔드 부재 — 판정 보류)"
      fi
    elif [ "${bodylen:-0}" -eq 0 ]; then
      GL_ITEM="라우트 렌더 결과가 비어 있다" bad "GET $r — HTTP $status 인데 렌더 결과가 비어 있다" "body 텍스트 0자 — 클라이언트 렌더가 죽었는지 확인"
    else
      ok "GET $r — HTTP $status · JS 오류 0 · 렌더 확인 (${bodylen}자)"
    fi
  done <<EOF
$SMOKE_OUT
EOF
fi
fi  # --no-smoke

# ── 죽은 쿠키 스모크 ─────────────────────────────────────────────
#   '쿠키는 있는데 서버 세션이 죽은' 상태 — 라우트 스모크(쿠키 없음)와 시나리오(정상
#   세션)가 못 보는 제3의 상태다. middleware 1차 판정(쿠키 유무)과 세션 종료 절차가
#   어긋나면 무한 새로고침이 되는데(이슈 #4 실측: 8초에 전체 페이지 이동 87회), 그
#   상태로 다른 게이트 전부가 초록이었다. 쿠키명은 middleware 실물이 읽는 것에서
#   도출한다 — 지어내지 않는다 (middleware 가 안 읽는 쿠키는 1차 판정을 못 깨운다).
#   백엔드가 살아 있으면 스테일 값에 실서버가 진짜 401 을 주고, 없으면 네트워크 실패
#   상태다 — 어느 쪽이든 루프 유무는 관측된다 (401 스텁을 세우지 않는다 — 목 금지 규약).
echo
CUR_SEC="stale-cookie"
echo "-- 죽은 쿠키 스모크 (middleware 가 읽는 쿠키에 스테일 값 × 랜딩 진입) --"
MW=""
for c in "$BASE/middleware.ts" "$BASE/src/middleware.ts"; do [ -f "$c" ] && MW="$c" && break; done
if [ -z "$MW" ]; then
  skip "middleware.ts 없음 — 쿠키 1차 판정이 없는 프로젝트다 (쿠키 세션 아님 — 판정 대상 아님)"
else
  CK=$(grep -oE "cookies\.(get|has)\(\s*['\"][^'\"]+['\"]" "$MW" \
        | sed -E "s/.*['\"]([^'\"]+)['\"]\$/\1/" | sort -u | paste -sd, -)
  if [ -z "$CK" ]; then
    skip "middleware.ts 가 읽는 쿠키명을 실물에서 못 찾았다 (리터럴 아님) — 지어내지 않는다. 판정 보류"
  else
    STALE_DRV="$LOGDIR/stale.cjs"
    cat > "$STALE_DRV" <<'NODEEOF'
// argv: baseURL namesCsv — 스테일 쿠키를 심고 랜딩(/)을 연 뒤 8초간 메인 프레임
// 이동(framenavigated)을 센다. 판정은 셸이 한다 (라우트 스모크와 같은 구조).
const { chromium } = require('@playwright/test');
const [baseURL, namesCsv] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  await ctx.addCookies(namesCsv.split(',').map((n) => ({ name: n, value: 'stale-e2e-check', url: baseURL })));
  const page = await ctx.newPage();
  let nav = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) nav++; });
  try { await page.goto(baseURL + '/', { waitUntil: 'load', timeout: 20000 }); } catch (e) {}
  await page.waitForTimeout(8000);
  console.log('NAV=' + nav);
  console.log('END=' + page.url().replace(baseURL, ''));
  await browser.close();
})();
NODEEOF
    SOUT=$(node "$STALE_DRV" "http://localhost:$PORT" "$CK" 2>>"$LOGDIR/driver.err")
    NAV=$(printf '%s\n' "$SOUT" | sed -n 's/^NAV=//p')
    ENDU=$(printf '%s\n' "$SOUT" | sed -n 's/^END=//p')
    BE_NOTE=""
    [ "$BE_MODE" = live ] || BE_NOTE=" · 백엔드 부재 — 401 이 아니라 네트워크 실패 상태로 판정"
    if [ -z "$NAV" ]; then
      bad "죽은 쿠키 스모크 — 관측 실패" "드라이버가 이동 수를 내지 못했다 (_workspace/e2e/driver.err)"
    elif [ "$NAV" -gt 8 ]; then
      GL_ITEM="죽은 쿠키로 랜딩 진입 시 무한 새로고침 루프" bad "죽은 쿠키($CK)로 랜딩 진입 — 8초에 이동 ${NAV}회 (무한 새로고침 루프)" \
          "세션 종료 절차 확인 — 쿠키 만료는 BE 응답의 Set-Cookie, 이동은 소프트 내비게이션 (conventions/frontend.md 인증 경계 절, ADR 0034·0043)"
    else
      ok "죽은 쿠키($CK)로 랜딩 진입 — 이동 ${NAV}회에 수렴 (종착: ${ENDU:-/})$BE_NOTE"
    fi
  fi
fi

# ── 시나리오 (e2e/*.spec.ts) ─────────────────────────────────────
#   있는 것만 돌린다 — 0건은 결함이 아니라 "스모크만 판정했다"는 사실이다.
#   BE 의존 시나리오는 규약의 test.skip(process.env.E2E_BACKEND !== 'live', …) 이
#   가른다 — 검사기가 목을 세워 대신 채우지 않는다.
echo
CUR_SEC="scenario"
echo "-- 시나리오 (e2e/*.spec.ts) --"
# 무조건 스킵을 파일:줄과 함께 분리 집계한다 (이슈 #20) — 조건부 스킵(아래 SS)과 섞이면
# '환경 문제'로 오독된다. 통과로 세지 않고, JSON 보고서에도 한 건씩 남긴다.
if [ -n "$UNCOND" ]; then
  while IFS= read -r u; do
    [ -n "$u" ] || continue
    skip "무조건 스킵 자리표시자 — $(printf '%s' "$u" | cut -c1-140) (미작성 판정 — 통과로 세지 않는다)"
  done <<EOF
$UNCOND
EOF
fi
SPEC_N=$(find "$BASE/e2e" -name '*.spec.ts' -not -path '*/node_modules/*' 2>/dev/null | wc -l | tr -d ' ')
[ -n "$SPEC_FILES" ] && SPEC_N=$(printf '%s\n' $SPEC_FILES | grep -c .)
if [ "${SPEC_N:-0}" -eq 0 ] && [ -n "$GREP" ]; then
  GL_ITEM="시나리오 범위에 맞는 테스트가 0건이다" bad "시나리오 범위에 맞는 테스트가 0건이다 — e2e/*.spec.ts 가 없다 (grep=$GREP)" "범위를 좁힌 실행의 0건은 통과가 아니다 (이슈 #193)"
elif [ "${SPEC_N:-0}" -eq 0 ]; then
  skip "시나리오 0건 — e2e/*.spec.ts 를 만들면 함께 판정된다 (conventions/frontend.md E2E 절)"
else
  # 종료 코드를 버리지 않는다 — spec 로드 오류·globalSetup 실패는 테스트가 시작되기 전에 깨져
  # 집계가 0/0/0 이 되지만 Playwright 는 종료 코드 1 과 보고서 errors 로 그 사실을 알린다 (이슈 #445)
  PW_RC=0
  ( cd "$BASE" && E2E_BASE_URL="http://localhost:$PORT" E2E_BACKEND="$BE_MODE" \
      "$PW_BIN" test --reporter=json $SPEC_FILES ${GREP:+-g "$GREP"} ) > "$LOGDIR/playwright.json" 2>"$LOGDIR/playwright.err" || PW_RC=$?
  SCOPED=0; [ -n "$SPECS$GREP" ] && SCOPED=1
  EVAL=$(node "$E2E_SCRIPTS/scenario-eval.cjs" "$LOGDIR/playwright.json" "$PW_RC" "$SCOPED" 2>/dev/null)
  SP=$(printf '%s\n' "$EVAL" | sed -n 's/^P=//p')
  SF=$(printf '%s\n' "$EVAL" | sed -n 's/^F=//p')
  SS=$(printf '%s\n' "$EVAL" | sed -n 's/^S=//p')
  SNAMES=$(printf '%s\n' "$EVAL" | sed -n 's/^NAMES=//p')
  SERRN=$(printf '%s\n' "$EVAL" | sed -n 's/^ERRN=//p')
  SERRMSG=$(printf '%s\n' "$EVAL" | sed -n 's/^ERRMSG=//p')
  SVERDICT=$(printf '%s\n' "$EVAL" | sed -n 's/^VERDICT=//p')
  if [ "$SP" = "ERR" ] || [ -z "$SP" ]; then
    # SKIP 이 아니라 FAIL — 시나리오가 실재하는데 결과를 판독하지 못한 것은
    # "판정 대상 아님"이 아니라 깨진 실행이다. SKIP 으로 두면 시나리오를 깨뜨리는
    # 것이 기존 FAIL 을 지우는 우회로가 된다 (fe-check 권한 규칙 판독 실패와 같은 선).
    bad "시나리오 결과를 판독하지 못했다 — 실행이 깨졌다" \
        "로그: _workspace/e2e/playwright.err · 판정 불가는 통과가 아니다"
  else
    [ "${SF:-0}" -gt 0 ] && GL_ITEM="시나리오 실패" bad "시나리오 실패 $SF 건" "$SNAMES · 상세: _workspace/e2e/playwright.json"
    [ "${SP:-0}" -gt 0 ] && ok "시나리오 $SP 건 통과 (spec $SPEC_N 파일)"
    [ "${SS:-0}" -gt 0 ] && skip "시나리오 $SS 건 건너뜀 — test.skip 조건 (백엔드 부재 등). 통과로 세지 않는다"
    case "$SVERDICT" in
      errors)
        # 테스트가 시작되기 전에 깨진 실행 — spec 하나의 로드 오류도 정상 spec 의 테스트까지 0건으로 만든다
        GL_ITEM="시나리오 실행이 시작 전에 깨졌다" bad "시나리오 실행이 시작 전에 깨졌다 — 보고서 errors ${SERRN}건 (Playwright 종료 코드 ${PW_RC})${SERRMSG:+: $SERRMSG}" \
            "spec 로드 오류·globalSetup 실패 부류다. 집계 0건은 통과가 아니다 · 상세: _workspace/e2e/playwright.json (이슈 #445)" ;;
      exitcode)
        GL_ITEM="시나리오 실행이 비정상 종료했다" bad "Playwright 종료 코드 ${PW_RC} 인데 실패한 테스트가 0건이다 — 실행이 깨졌다" \
            "집계에 잡히지 않은 실패다 · 로그: _workspace/e2e/playwright.err · 상세: _workspace/e2e/playwright.json (이슈 #445)" ;;
      scope0)
        GL_ITEM="시나리오 범위에 맞는 테스트가 0건이다" bad "시나리오 범위에 맞는 테스트가 0건이다 — ${SCOPE}" "패턴·이름 오타를 확인한다. 범위를 좁힌 실행의 0건은 통과가 아니다 (이슈 #193)" ;;
      zero)
        # 종료 코드 0 · errors 0 일 때만 남는 SKIP 이다 — 시나리오가 있는데 하나도 돌지 않은 사실을 숨기지 않는다
        skip "시나리오 파일은 있으나 실행된 테스트 0건" ;;
    esac
  fi
fi

# ── 결과 ──────────────────────────────────────────────────────────
echo
echo "== 결과: 통과 $PASS / 실패 $FAILN / 건너뜀 $SKIPN =="
[ -n "$SCOPE" ] && echo "범위: 일부 실행 — $SCOPE. 전체 통과가 아니다 — 머지 전 게이트는 범위 없이 돌린다"
[ "$KEEP" -eq 1 ] && echo "서버 유지 (--keep) — http://localhost:$PORT 를 육안 확인 후 직접 내린다"
if [ "$FAILN" -gt 0 ]; then
  echo "실패 항목:$FAILED"
  echo
  echo "전부 tsc·빌드·fe-check 가 통과한 채로 브라우저에서만 드러나는 부류다."
  write_json 1
  exit 1
fi
# 전부 SKIP 이면 통과가 아니다 — 판정이 한 건도 완료되지 않은 것은 미실행이다
# (contract-check 와 같은 규약. 미실행을 통과로 세지 않는다).
if [ "$PASS" -eq 0 ]; then
  echo "판정이 한 건도 완료되지 않았다 — 전부 건너뜀 (사유는 위). 통과로 세지 않는다."
  exit 2
fi
echo "판정한 것은 전부 통과했다."
echo
echo "주의: '죽지 않고 그려진다'까지의 판정이다. 디자인 일치(피그마 대조)와 업무"
echo "      규칙의 값 검증은 판정하지 않았다 — 디자인은 render-shot.sh 대조 루프(ADR 0027)"
echo "      + 사람 육안, 업무 규칙은 백엔드 테스트 몫이다"
write_json 0
exit 0
