#!/usr/bin/env bash
# 스토리북을 빌드해 **스토리마다 브라우저로 열어** 판정한다.
#
# 사용법: story-check.sh [<프로젝트>] [--app=<앱>] [--port=<포트>] [--title=<접두>] [--no-build] [--json=<파일>]
#   --port=<포트>  판정용 정적 서버 포트 (기본 6008 — storybook dev 의 6006 과 겹치지 않는 전용 포트)
#   --title=<접두> 제목 접두로 좁힌다 (`Components/` · `Views/Admins`). 반복 확인용이고 기본은 전량이다
#   --no-build     storybook build 를 건너뛰고 기존 산출물을 쓴다 (없으면 미실행)
#   --json=<파일>  판정 결과를 JSON 으로 (외부 오케스트레이터 접점 — 사람 출력은 그대로)
#
# 종료 코드: 0 전 판정 통과 / 1 결함 / 2 미실행(배선·브라우저·포트·환경 문제)
#
# 왜 필요한가:
#   **스토리는 죽어 있어도 모든 게이트가 초록이다.** `tsc` 는 타입만 보고 `storybook build` 는
#   번들만 만든다 — 스토리를 실행하지 않는다. 실측(2026-09-23 · 프론트 대상 한 곳): CSF3 meta 에
#   `component` 도 `render` 도 없어 **스토리 7건이 열자마자 에러 화면**이었는데, 슬라이스 0005
#   이후 `tsc`·`build-storybook`·`fe-check` 가 전부 통과한 채로 아무도 몰랐다. 사람이 6006 을
#   띄워 하나씩 눌러 보는 것이 유일한 발견 수단이면, 바쁠 때 조용히 건너뛴다.
#
#   같은 실측에서 **폰트가 404 로 통째 빠진 것**도 함께 드러났다 — 모든 스토리가 폴백 글꼴로
#   그려져 자간·줄높이가 시안과 달랐다. 디자인 시스템을 눈으로 보는 도구가 다른 글꼴로
#   그리면 그 도구는 거짓말을 한다.
#
# 무엇을 판정하지 않는가 (판정 못 한 것을 통과로 세지 않는다):
#   - **네트워크 404·5xx 를 결함으로 세지 않는다.** 스토리가 API 를 부르는 것은 흔히 의도다 —
#     실패 분기(`목록을 불러오지 못했습니다`)를 보여 주려고 클라이언트만 주고 서버는 안 물린
#     스토리가 실재한다(실측 대상의 심층실사 체크리스트 뷰). 그것을 빨간불로 세면
#     **멀쩡한 의도를 되돌리는 변경**을 부른다. 건수만 세어 보고에 남기고 판정은 하지 않는다
#   - 디자인 일치(피그마 대조) — 이 게이트는 "죽지 않고 그려진다"까지다. 대조는 `design-check`
#     와 사람의 최종 육안이다 (ADR 0027)
#   - 상호작용 — 누르고 입력한 뒤의 상태는 정지 렌더로 증명되지 않는다. 그 자리는 `e2e-check` 다
#   - 스토리가 **있어야 하는데 없는 것** — 누락은 이 게이트가 아니라 규약 판정(`conventions/frontend.md`
#     스토리 절)과 리뷰가 본다. 없는 파일은 여기서 열 수 없다
#
# 판정 재료의 출처 (전부 실물 — 지어내지 않는다):
#   스토리 목록  빌드 산출물의 `index.json` (스토리북이 낸 것 — 파일을 파싱하지 않는다)
#   렌더 결과    헤드리스 크롬이 연 `iframe.html?id=<id>` 의 DOM
set -uo pipefail

DST="."; APP=""; PORT=6008; TITLE=""; DO_BUILD=1; JSON_OUT=""
for a in "$@"; do
  case "$a" in
    --app=*)   APP="${a#--app=}" ;;
    --port=*)  PORT="${a#--port=}" ;;
    --title=*) TITLE="${a#--title=}" ;;
    --no-build) DO_BUILD=0 ;;
    --json=*)  JSON_OUT="${a#--json=}" ;;
    -h|--help) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)         DST="$a" ;;
  esac
done
# --json 경로는 cd 전에 절대경로로 고정한다 — 상대경로면 대상 디렉토리 안에 쓰이는데
# 호출자는 자기 작업 디렉토리 기준으로 그 파일을 찾는다 (e2e-check 와 같다).
case "$JSON_OUT" in
  ""|/*|[A-Za-z]:[/\\]*) ;;
  *) JSON_OUT="$(pwd)/$JSON_OUT" ;;
esac
# 게이트 장부 자체 적재 (ADR h0140) — 어떻게 불리든 이 실행이 장부에 한 줄 남는다.
# cd 전에 읽는다(상대 경로로 불렸을 때 스크립트 위치를 잃지 않으려는 것). 라이브러리가 없는
# 부분 설치에서는 적재 없이 판정만 한다.
_GL_DIR="${BASH_SOURCE[0]//\\//}"; case "$_GL_DIR" in */*) _GL_DIR="${_GL_DIR%/*}" ;; *) _GL_DIR=. ;; esac
. "$_GL_DIR/../../graph-check/lib/gate-ledger.sh" 2>/dev/null \
  || { gate_ledger_arm() { :; }; gate_ledger_disarm() { :; }; gate_ledger_emit() { :; }; gate_ledger_item() { :; }; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 2; }
gate_ledger_arm story-check PASS FAILN SKIPN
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

# 레이아웃 판정 — fe-check·e2e-check 와 같은 기준 (모노레포 / 단일 앱 / src/ 접두)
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

command -v node >/dev/null 2>&1 \
  || { echo "미실행: node 가 없다 — 빌드·서버·브라우저 구동에 필요하다" >&2; exit 2; }

# ── 스토리북 배선 확인 ───────────────────────────────────────────
#   없는 도구를 지시하지 않는다 (ADR 0015 의 선). 스토리북은 **옵트인**이라
#   미배선이 결함이 아니다 — 판정하지 않고 그 사실만 남긴다.
grep -q '"storybook"' package.json 2>/dev/null || {
  echo "미실행: package.json 에 storybook 이 없다 — 스토리북 미배선 프로젝트다." >&2
  echo "        배선은 별도 결정이다 (conventions/frontend.md 스토리 절 — 없는 도구를 지시하지 않는다)." >&2
  exit 2
}
SB_CONF=""
for c in .storybook/main.ts .storybook/main.js .storybook/main.mjs \
         "$BASE/.storybook/main.ts" "$BASE/.storybook/main.js"; do
  [ -f "$c" ] && SB_CONF="$c" && break
done
[ -n "$SB_CONF" ] || { echo "미실행: .storybook/main.* 이 없다 — 설정 없이 빌드할 수 없다." >&2; exit 2; }

for c in node_modules/@playwright/test ../../node_modules/@playwright/test; do
  [ -d "$c" ] && PW_OK=1 && break
done
[ "${PW_OK:-0}" = "1" ] || {
  echo "미실행: node_modules 에 @playwright/test 가 없다 — 브라우저로 여는 게이트라 필요하다 (npm install)." >&2
  exit 2
}
SB_BIN=""
for c in node_modules/.bin/storybook ../../node_modules/.bin/storybook; do
  [ -x "$c" ] && SB_BIN="$(cd "$(dirname "$c")" && pwd)/storybook" && break
done
[ -n "$SB_BIN" ] || { echo "미실행: node_modules/.bin/storybook 이 없다 — npm install 후 재실행한다." >&2; exit 2; }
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

echo "== 스토리 실기동: $(basename "$(pwd)") =="
echo "   앱   : $APP"
echo "   설정 : $SB_CONF"
echo "   기준 : conventions/frontend.md 스토리 절 (렌더 · JS 오류)"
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

NETN=0     # 네트워크 실패 건수 — 세기만 하고 판정하지 않는다 (머리주석)

write_json() {  # $1 = 종료 코드. 판정을 끝낸 0/1 에서만 부른다
  [ -n "$JSON_OUT" ] || return 0
  {
    printf '{\n  "tool": "story-check",\n'
    printf '  "target": "%s",\n  "app": "%s",\n' "$(jesc "$(pwd)")" "$(jesc "$APP")"
    printf '  "title": "%s",\n' "$(jesc "${TITLE:-(전량)}")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n  "net": %d,\n' "$PASS" "$FAILN" "$SKIPN" "$NETN"
    printf '  "checks": [%s\n  ],\n' "${JSON_CHECKS%,}"
    printf '  "exit": %d\n}\n' "$1"
  } > "$JSON_OUT"
  echo
  echo "  보고  $JSON_OUT (--json)"
}

# ── 포트 ─────────────────────────────────────────────────────────
#   서버는 드라이버 안에서 돌고 드라이버가 끝나면 함께 죽는다 — 남의 프로세스를
#   죽이지 않으므로 여기서는 **비어 있는지만** 본다 (e2e-check 와 같은 선).
port_busy() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    [ -n "$(lsof -ti "tcp:$port" -sTCP:LISTEN 2>/dev/null)" ]
  elif command -v netstat >/dev/null 2>&1; then
    netstat -ano 2>/dev/null | tr -d '\r' \
      | awk -v p="$port" '/LISTEN/ && $2 ~ ("[:.]" p "$") { print $NF }' | grep -q .
  else
    return 1
  fi
}
if port_busy "$PORT"; then
  echo "미실행: 포트 $PORT 가 이미 사용 중이다 — --port= 로 다른 포트를 주거나 그 프로세스를 정리한 뒤 재실행한다." >&2
  exit 2
fi

LOGDIR="$PWD/_workspace/story"
STATIC="$LOGDIR/static"

# ── 빌드 ─────────────────────────────────────────────────────────
#   산출물을 `_workspace/` 아래에 낸다 — 대상 저장소의 `storybook-static/` 을 덮지 않는다
#   (사람이 배포용으로 만든 것이 있을 수 있고, 게이트가 그것을 지우면 안 된다).
CUR_SEC="build"
if [ "$DO_BUILD" -eq 1 ]; then
  rm -rf "$LOGDIR"; mkdir -p "$LOGDIR"
  echo "-- 빌드 (storybook build) --"
  if ( cd "$BASE" && "$SB_BIN" build --output-dir "$STATIC" --quiet ) > "$LOGDIR/build.log" 2>&1; then
    echo "  완료  storybook build (로그: _workspace/story/build.log)"
  else
    bad "storybook build 실패 — 스토리 판정 이전에 빌드가 깨졌다" \
        "$(tail -5 "$LOGDIR/build.log" | tr '\n' ' ' | cut -c1-200)"
    echo
    echo "== 결과: 통과 $PASS / 실패 $FAILN / 건너뜀 $SKIPN =="
    write_json 1
    exit 1
  fi
else
  mkdir -p "$LOGDIR"
  FOUND=""
  for c in "$STATIC" "$BASE/storybook-static" storybook-static; do
    [ -f "$c/index.json" ] && FOUND="$c" && break
  done
  [ -n "$FOUND" ] || {
    echo "미실행: --no-build 인데 빌드 산출물이 없다 (index.json 없음) — 먼저 빌드한다." >&2
    exit 2
  }
  STATIC="$(cd "$FOUND" && pwd)"
  echo "-- 빌드 건너뜀 (--no-build) — 산출물: ${STATIC#"$PWD"/} --"
fi
echo

# ── 스토리 실기동 ────────────────────────────────────────────────
#   드라이버는 mktemp(/tmp)가 아니라 **대상 프로젝트 안**($LOGDIR)에 둔다 — node 의
#   require 는 스크립트 파일 위치에서 모듈을 찾으므로 /tmp 에 두면 @playwright/test 를
#   구조적으로 못 찾는다 (e2e-check 가 실측으로 적발한 자리).
#   .cjs 는 package.json 의 "type" 과 무관하게 CommonJS 로 강제한다.
CUR_SEC="story"
echo "-- 스토리 (index.json × 헤드리스 크롬) --"
DRIVER="$LOGDIR/driver.cjs"
cat > "$DRIVER" <<'NODEEOF'
// argv: staticDir port titlePrefix
// 산출물을 그대로 서빙하고 스토리마다 iframe 을 열어 **관측치**를 KEY 행으로 낸다.
// 판정은 셸이 한다 (판정과 문구 분리 — e2e-check·contract-check 와 같은 구조).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const [staticDirArg, portArg, titlePrefix] = process.argv.slice(2);
const PORT = Number(portArg);
// **구분자를 먼저 통일한다.** MSYS bash 가 인자를 `D:/…`(슬래시)로 변환해 넘기는데
// path.join 은 `D:\…`(역슬래시)를 돌려주므로, 날것으로 비교하면 **탈출 검사가 늘 참**이
// 되어 정상 경로까지 404 가 된다 — 실측(2026-09-23 첫 실사용): 334 스토리 전부
// `네트워크 실패 1 · 렌더 0자` 였고 "스토리가 전멸했다" 로 읽혔다. 두 쪽 다 resolve 한다.
const ROOT = path.resolve(staticDirArg);

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.map': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.ico': 'image/x-icon', '.txt': 'text/plain', '.wasm': 'application/wasm',
};

// 네트워크 부류와 JS 결함을 가른다 — 전자는 **판정하지 않는다**(스토리가 API 를 부르는
// 것은 흔히 의도다). 후자는 어느 경우에도 결함이다.
const NETRE = /Failed to load resource|net::ERR|NetworkError|fetch failed|ECONNREFUSED|status of (4\d\d|5\d\d)/i;

const server = http.createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(String(req.url).split('?')[0]);
    // 산출물 밖으로 나가는 경로를 막는다 — `..` 가 섞이면 404 로 끝낸다.
    const full = path.resolve(ROOT, '.' + (rel === '/' ? '/index.html' : rel));
    if (full !== ROOT && !full.startsWith(ROOT + path.sep)) { res.writeHead(404); res.end('nf'); return; }
    const body = fs.readFileSync(full);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('nf'); }
});

(async () => {
  let index;
  try { index = JSON.parse(fs.readFileSync(path.join(ROOT, 'index.json'), 'utf8')); }
  catch (e) { console.log('INDEX=FAIL'); console.log('INDEXMSG=' + String(e.message).slice(0, 200)); return; }

  const all = Object.values(index.entries || {}).filter((e) => e.type === 'story');
  const targets = titlePrefix ? all.filter((e) => String(e.title).startsWith(titlePrefix)) : all;
  console.log('TOTAL=' + all.length);
  console.log('TARGET=' + targets.length);
  if (targets.length === 0) { console.log('LAUNCH=SKIP'); return; }

  await new Promise((r) => server.listen(PORT, r));

  let browser;
  try { browser = await chromium.launch(); }
  catch (e) {
    console.log('LAUNCH=FAIL');
    console.log('LAUNCHMSG=' + String(e.message).split('\n')[0].slice(0, 200));
    server.close();
    return;
  }
  console.log('LAUNCH=OK');

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  for (const story of targets) {
    const page = await ctx.newPage();
    let jsErr = 0, netErr = 0, firstMsg = '';
    const note = (m) => { if (!firstMsg) firstMsg = String(m).replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 180); };
    page.on('pageerror', (e) => { jsErr++; note('pageerror: ' + String(e.message).split('\n')[0]); });
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      if (NETRE.test(t)) { netErr++; return; }
      jsErr++; note('console: ' + t);
    });

    let len = 0, sbErr = '';
    try {
      await page.goto(`http://localhost:${PORT}/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story`,
        { waitUntil: 'load', timeout: 25000 });
      await page.waitForTimeout(500);   // 마운트·첫 이펙트 정착
      const info = await page.evaluate(() => {
        const root = document.querySelector('#storybook-root') || document.querySelector('#root');
        const errEl = document.querySelector('#error-message, .sb-show-errordisplay #error-message');
        // 포털(다이얼로그·배너·툴팁)은 루트 밖으로 나간다 — body 도 함께 본다.
        // body 는 스토리북 자체 마크업을 조금 들고 있으므로 임계값을 둔다.
        const rootLen = root ? root.innerHTML.trim().length : 0;
        const bodyLen = document.body ? document.body.innerHTML.trim().length : 0;
        return { len: Math.max(rootLen, bodyLen > 400 ? bodyLen : 0),
                 err: errEl ? errEl.textContent.replace(/\s+/g, ' ').trim().slice(0, 180) : '' };
      });
      len = info.len; sbErr = info.err.replace(/\|/g, '/');
    } catch (e) { note('goto: ' + String(e.message).split('\n')[0]); }

    console.log(['S', story.id, jsErr, netErr, len].join('|'));
    if (sbErr) console.log('E|' + story.id + '|' + sbErr);
    if (firstMsg) console.log('M|' + story.id + '|' + firstMsg);
    await page.close();
  }
  await browser.close();
  server.close();
})();
NODEEOF

OUT=$(node "$DRIVER" "$STATIC" "$PORT" "$TITLE" 2>"$LOGDIR/driver.err")
printf '%s\n' "$OUT" > "$LOGDIR/story-render.txt"

if printf '%s\n' "$OUT" | grep -q '^INDEX=FAIL'; then
  IMSG=$(printf '%s\n' "$OUT" | sed -n 's/^INDEXMSG=//p')
  echo "미실행: 빌드 산출물의 index.json 을 읽지 못했다 — ${IMSG:-사유 불명}" >&2
  exit 2
fi
TOTAL=$(printf '%s\n' "$OUT" | sed -n 's/^TOTAL=//p' | head -1)
TARGETN=$(printf '%s\n' "$OUT" | sed -n 's/^TARGET=//p' | head -1)

if [ "${TOTAL:-0}" = "0" ]; then
  echo "미실행: 스토리가 0건이다 — 열 것이 없다. (배선만 있고 스토리를 아직 만들지 않은 상태다)" >&2
  exit 2
fi
if [ "${TARGETN:-0}" = "0" ]; then
  echo "미실행: --title=$TITLE 에 해당하는 스토리가 없다 (전체 $TOTAL 건)." >&2
  exit 2
fi
if ! printf '%s\n' "$OUT" | grep -q '^LAUNCH=OK'; then
  LMSG=$(printf '%s\n' "$OUT" | sed -n 's/^LAUNCHMSG=//p')
  # launch 이전에 죽으면(모듈 해석 실패 등) stdout 이 비므로 stderr 가 유일한 단서다
  [ -n "$LMSG" ] || LMSG=$(head -3 "$LOGDIR/driver.err" 2>/dev/null | tr '\n' ' ' | cut -c1-200)
  echo "미실행: 브라우저 기동 실패 — ${LMSG:-사유 불명 (_workspace/story/driver.err)}" >&2
  echo "        'npx playwright install chromium' 확인 후 재실행한다." >&2
  exit 2
fi

while IFS='|' read -r tag id jserr neterr len; do
  [ "$tag" = "S" ] || continue
  sbmsg=$(printf '%s\n' "$OUT" | grep "^E|$id|" | head -1 | cut -d'|' -f3-)
  msg=$(printf '%s\n' "$OUT" | grep "^M|$id|" | head -1 | cut -d'|' -f3-)
  NETN=$((NETN + ${neterr:-0}))
  if [ -n "$sbmsg" ]; then
    GL_ITEM="스토리북이 렌더를 거부했다" bad "$id — 스토리북이 렌더를 거부했다" "$sbmsg"
  elif [ "${jserr:-0}" -gt 0 ]; then
    GL_ITEM="스토리 JS/콘솔 오류" bad "$id — JS/콘솔 오류 $jserr 건" "${msg:-로그: _workspace/story/story-render.txt}"
  elif [ "${len:-0}" -eq 0 ]; then
    GL_ITEM="스토리 렌더 결과가 비어 있다" bad "$id — 렌더 결과가 비어 있다" "CSF3 meta 에 component·render 가 있는지부터 본다 (이 부류의 대표 원인이다)"
  elif [ "${neterr:-0}" -gt 0 ]; then
    ok "$id — 렌더 확인 (${len}자) · 네트워크 실패 ${neterr}건 (판정하지 않는다)"
  else
    ok "$id — 렌더 확인 (${len}자)"
  fi
done <<EOF
$OUT
EOF

echo
echo "== 결과: 통과 $PASS / 실패 $FAILN / 건너뜀 $SKIPN =="
[ "$TARGETN" = "$TOTAL" ] || echo "   대상 $TARGETN / 전체 $TOTAL (--title=$TITLE)"
if [ "$NETN" -gt 0 ]; then
  echo "   네트워크 실패 $NETN 건 — **판정하지 않았다.** 스토리가 실패 분기를 보여 주려고"
  echo "   서버를 일부러 안 물린 경우가 있다. 의도가 아니면 스토리 쪽에서 판단한다"
fi
if [ "$FAILN" -gt 0 ]; then
  echo "실패 항목:$FAILED"
  echo
  echo "전부 tsc·storybook build 가 통과한 채로 **브라우저에서만** 드러나는 부류다."
  write_json 1
  exit 1
fi
echo "판정한 것은 전부 통과했다."
echo
echo "주의: 렌더 통과 ≠ 시안 일치. 이 게이트는 '죽지 않고 그려진다'까지다 —"
echo "      디자인 대조는 design-check 와 사람의 육안이고, 상호작용은 e2e-check 다."
write_json 0
exit 0
