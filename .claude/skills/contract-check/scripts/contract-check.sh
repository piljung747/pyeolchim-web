#!/usr/bin/env bash
# 프론트가 소비하는 계약(응답 모양)을 **실서버 호출로** 판정한다.
#
# 사용법: contract-check.sh [<프로젝트>] [--app=<앱>] [--base=<URL>] [--token=<JWT>] [--domain=<이름>] [--sample=<도메인>:<값>] [--sample=<도메인>.<키>:?<쿼리>] [--plan] [--json=<파일>]
#   --base=<URL>    실호출 대상 (기본: project.md '페어 백엔드' 절의 게이트웨이 포트)
#   --token=<JWT>   인증이 걸린 게이트웨이 경유 시 Authorization: Bearer 로 전달
#   --domain=<이름> services/<이름> 하나만 판정 (부분 재실행)
#   --sample=<도메인>:<값>  표본 명시 (반복 가능, ADR 0039 — 판정기는 표본을 지어내지 않는다).
#                  값이 `?` 로 시작하면 목록 쿼리 표본(도메인의 첫 GET 에 붙는다: movie:?q=아바타),
#                  아니면 단건 id 표본(DETAIL 경로에 넣어 실측: auth:42)
#   --sample=<도메인>.<키>:?<쿼리>  호출별 쿼리 표본 — constants 키 하나의 GET 에만 붙는다
#                  (banner.ADMIN_DISPLAY_ORDER:?placement=FULL_POPUP). 쓰이지 않으면 미실행(2)
#   --plan          서버 없이 도출 결과(키·경로·봉투·응답 타입)만 출력하고 0 으로 끝낸다
#   --json=<파일>  판정 결과를 JSON 으로 (외부 오케스트레이터 접점 — 사람 출력은 그대로).
#                  판정을 끝낸 실행(0/1)에서만 쓴다. 미실행(2)·--plan 에는 쓰지 않는다 —
#                  판정하지 않은 실행의 "통과 0 실패 0" 은 통과로 오독된다.
#
# 종료 코드: 0 전 판정 통과 / 1 계약 불일치 / 2 미실행(서버·등록·환경 문제)
#
# 왜 필요한가:
#   types.ts 는 손으로 쓴 선언이라 tsc·빌드·fe-check 가 전부 통과해도 서버가
#   실제로 그 모양을 주는지는 아무도 판정하지 않았다 — 실측: FE 선언 5필드 중
#   3필드가 어긋난 채(couponId·couponName·discountRate ↔ id·name·discountPercent)
#   모든 자동 수단이 초록불이었다 (크로스 스택 E2E). 그 실호출 확인이 지금까지
#   전부 수동 curl 이었다. link-backend 가 경로를 등록하고, 이 검사기가 그 경로의
#   실서버와 선언을 기계 대조한다 — "계약은 실호출로만" 의 기계화다.
#
# 무엇을 판정하지 않는가 (판정 못 한 것을 통과로 세지 않는다):
#   - 값 규칙(범위·포맷·필수 검증) — 표본 1건의 필드 유무·원시 타입만 본다
#   - 변이 경로(POST/PUT/DELETE) — 검사기는 서버 상태를 바꾸지 않는다. GET 만 친다
#   - 함수형 키(DETAIL(id) 류)의 GET 은 목록으로 치지 않는다 — 단건은 표본 id 로만 친다
#   - 2단계 넘게 겹친 type 별칭·교차/유니언 타입 — 못 풀면 SKIP 이다 (오탐보다 스킵)
#   - 인라인 객체 필드(`ranges: { … }`)의 안쪽 필드 — 객체인지만 본다 (이슈 #191)
#   - 배열 필드의 안쪽 — 실측이 배열인지만 본다(null 은 판정 불가). 원소는 1단계만 대조하고,
#     원소 안의 배열 필드는 배열 여부만 본다. 빈 배열의 원소는 보지 못한다 (이슈 #446)
#   - 최상위 유니언·교차로 선언한 배열(`X[] | null`·`string | string[]`) — 배열이라 단정하지 않으니
#     배열 여부도 판정하지 않는다
#
# 판정 재료의 출처 (전부 실물 — 지어내지 않는다):
#   연산       index.ts 의 실호출 httpClient.get<ApiResponse<…>>(API.키) 전부 — 키가
#              문자열 상수인 것마다 한 번 (이슈 #18·#142). 각 호출이 (키·봉투·타입)의 짝이다
#   경로       services/<도메인>/constants.ts 의 그 키 (단건은 DETAIL 함수 템플릿)
#   응답 타입   그 호출의 제네릭. 이름이 type 별칭이면 types.ts 에서 따라간다 —
#              `= PaginatedData<Y>` 는 paginated·Y, `= Y[]` 는 flat·Y, `= Y` 는 Y 의 모양 (2단계까지)
#   선언 필드   types.ts 의 해당 인터페이스 (자기 파일 우선, 없으면 services/*/types.ts)
#   서버 위치   --base, 없으면 project.md '페어 백엔드' 절 (link-backend 가 쓴 것)
set -uo pipefail

DST="."; APP=""; BASEURL=""; TOKEN=""; ONLY=""; JSON_OUT=""; PLAN=0; SAMPLES=()
for a in "$@"; do
  case "$a" in
    --app=*)    APP="${a#--app=}" ;;
    --base=*)   BASEURL="${a#--base=}" ;;
    --token=*)  TOKEN="${a#--token=}" ;;
    --domain=*) ONLY="${a#--domain=}" ;;
    --sample=*) s="${a#--sample=}"
                case "$s" in
                  *:?*) ;;
                  *) echo "오류: --sample 형식은 <도메인>:<값> 또는 <도메인>.<키>:?<쿼리> 다 — $a" >&2; exit 2 ;;
                esac
                # 키 지정은 그 키의 목록 GET 에 붙는 쿼리만 뜻이 있다 — 단건 id 는 DETAIL 하나뿐이라 도메인 지정으로 충분하다
                case "${s%%:*}" in
                  *.*) k="${s%%:*}"; k="${k#*.}"
                       printf '%s' "$k" | grep -qE '^[A-Z0-9_]+$' \
                         || { echo "오류: --sample 키는 constants 의 상수 이름(대문자)이다 — $a" >&2; exit 2; }
                       case "${s#*:}" in
                         \?*) ;;
                         *) echo "오류: 키 지정 표본은 쿼리(?…)만 받는다 — $a (단건 id 는 --sample=<도메인>:<id>)" >&2; exit 2 ;;
                       esac ;;
                esac
                SAMPLES+=("$s") ;;
    --plan)     PLAN=1 ;;
    --json=*)   JSON_OUT="${a#--json=}" ;;
    -h|--help)  sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)         echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)          DST="$a" ;;
  esac
done

# 도메인의 표본 값을 찾는다 (없으면 빈 문자열). 값에 `:` 가 있어도 첫 `:` 만 구분자다.
# 키 지정(<도메인>.<키>) 표본은 sample_for 가 아니라 keyed_sample_for 가 읽는다.
sample_for() {
  local d="$1" s
  for s in ${SAMPLES[@]+"${SAMPLES[@]}"}; do
    [ "${s%%:*}" = "$d" ] && { printf '%s' "${s#*:}"; return 0; }
  done
  return 0
}
keyed_sample_for() {
  local d="$1" k="$2" s
  for s in ${SAMPLES[@]+"${SAMPLES[@]}"}; do
    [ "${s%%:*}" = "$d.$k" ] && { printf '%s' "${s#*:}"; return 0; }
  done
  return 0
}
# --json 경로는 cd 전에 절대경로로 고정한다 — 상대경로면 대상 디렉토리 안에 쓰이는데
# 호출자는 자기 작업 디렉토리 기준으로 그 파일을 찾는다.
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
gate_ledger_arm contract-check PASS FAILN SKIPN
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
[ "$PLAN" -eq 1 ] || command -v node >/dev/null 2>&1 \
  || { echo "미실행: node 가 없다 — 실호출·JSON 판정에 필요하다" >&2; exit 2; }

# --sample 도메인 검증 — 없는 도메인 지정을 조용히 무시하면 호출자는 판정됐다고
# 믿는다 (ADR 0039 결정 3). 오타·낡은 지정은 여기서 미실행으로 끝낸다.
for s in ${SAMPLES[@]+"${SAMPLES[@]}"}; do
  d="${s%%:*}"; d="${d%%.*}"
  [ -d "$BASE/services/$d" ] \
    || { echo "미실행: --sample 도메인이 없다 — services/$d (있는 도메인: $(ls "$BASE/services" 2>/dev/null | tr '\n' ' '))" >&2; exit 2; }
  case "${s%%:*}" in
    *.*) k="${s%%:*}"; k="${k#*.}"
         grep -qE "(^|[^A-Za-z0-9_])$k: *'" "$BASE/services/$d/constants.ts" 2>/dev/null \
           || { echo "미실행: --sample 키가 services/$d/constants.ts 의 문자열 상수가 아니다 — $k" >&2; exit 2; } ;;
  esac
done

# ── 서버 위치 결정 ───────────────────────────────────────────────
#   --base > 페어 등록(project.md) 순. 어느 쪽도 없으면 추측하지 않고 미실행 —
#   틀린 서버에 대고 내린 판정은 판정이 아니다. --plan 은 서버를 치지 않는다.
PM="claude_docs/project.md"
PAIR_REPO=""; PAIR_PATH=""; SRC="--base"
if [ -z "$BASEURL" ] && [ "$PLAN" -eq 0 ]; then
  if [ -f "$PM" ]; then
    PORT=$(awk -F'|' '/^## 페어 백엔드/ { s=1 } s && /^\| 게이트웨이 포트 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$PM")
    PAIR_REPO=$(awk -F'|' '/^## 페어 백엔드/ { s=1 } s && /^\| 저장소 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$PM")
    PAIR_PATH=$(awk -F'|' '/^## 페어 백엔드/ { s=1 } s && /^\| 경로 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$PM")
    if [ -n "$PORT" ] && [ "$PORT" != "미확인" ]; then
      BASEURL="http://localhost:$PORT"; SRC="페어 등록 (project.md — 게이트웨이 $PORT)"
    fi
  fi
  if [ -z "$BASEURL" ]; then
    echo "미실행: 실호출 대상을 모른다 — 페어 백엔드 미등록이거나 포트가 미확인이다." >&2
    echo "        /link-backend <백엔드-경로> 로 등록하거나 --base=http://localhost:<포트> 를 준다." >&2
    exit 2
  fi
fi
BASEURL="${BASEURL%/}"

# ── 판정기 (node) ────────────────────────────────────────────────
#   fetch·JSON 파싱·인터페이스 파싱을 한 프로세스에서 한다. 셸에서 JSON 을
#   흉내내지 않는다 — fe-check 권한 절과 같은 이유로 node 가 FE 쪽 전제다 (ADR 0006).
JUDGE_BASE=$(mktemp); JUDGE="$JUDGE_BASE.js"
trap 'gate_ledger_emit; rm -f "$JUDGE" "$JUDGE_BASE"' EXIT
cat > "$JUDGE" <<'NODEEOF'
// argv: typesFile itemType url shape(flat|paginated|object) [token]
//   url 이 `-` 면 서버를 치지 않고 원소 타입 해석만 출력한다 (--plan)
// env: CC_SERVICES = services 디렉토리 — 배열 필드 원소 타입을 공유 types.ts 에서도 찾는다
//      CC_IDKEY    = 단건 경로 템플릿의 변수 이름 — 표본 id 는 이 이름의 필드에서만 뽑는다
// 출력은 KEY=VALUE 행 — 셸이 판정 문구를 조립한다.
const fs = require('fs');
const path = require('path');
const [typesFile, itemType, url, shape, token] = process.argv.slice(2);

// 선언 필드 파싱 — export interface <itemType> { … } 블록의 `이름?: 타입;` 행.
// 주석 행(`*`·`//`)은 필드 패턴에 안 걸린다. 이 파서가 인터페이스를 못 찾으면
// 판정하지 않는다 — 절반만 파싱한 선언으로 내린 판정은 오탐 제조기다.
// 필드는 블록의 최상위(중괄호 깊이 0)에서만 읽는다. 인라인 객체 필드(`ranges: { … };`)는 그 이름
// 하나로 세고 타입을 `{…}`(객체인지만 본다)로 둔다. 안쪽 행을 최상위로 읽으면 실서버와 일치하는
// 응답이 '선언 필드가 없다' 로 FAIL 한다 (이슈 #191)
function parseFields(body) {
  const out = [];
  let depth = 0;
  for (const line of body.split('\n')) {
    const t = line.trim();
    if (t.startsWith('*') || t.startsWith('/*') || t.startsWith('//')) continue;
    const code = line.replace(/\/\/.*$/, '');
    if (depth === 0) {
      const f = code.match(/^\s*([A-Za-z_$][\w$]*)(\?)?:\s*([^;]+);/);
      const o = code.match(/^\s*([A-Za-z_$][\w$]*)(\?)?:\s*\{\s*$/);
      if (f) out.push({ name: f[1], optional: !!f[2], type: f[3].trim().startsWith('{') ? '{…}' : f[3].trim() });
      else if (o) out.push({ name: o[1], optional: !!o[2], type: '{…}' });
    }
    for (const ch of code) { if (ch === '{') depth++; else if (ch === '}') depth--; }
  }
  return out;
}
const src = fs.readFileSync(typesFile, 'utf8');
const m = src.match(new RegExp('export interface ' + itemType + '\\s*\\{([\\s\\S]*?)\\n\\}'));
if (!m) { console.log('STATUS=NOTYPE'); process.exit(0); }
const decl = parseFields(m[1]);
if (!decl.length) { console.log('STATUS=NOTYPE'); process.exit(0); }

// 배열 필드(`X[]`·`Array<X>`)의 원소 선언 — 1단계만 본다(원소의 배열 필드는 다시 풀지 않는다).
// 원소가 원시 타입이면 typeof 만, interface 로 풀리면(별칭 2단계 포함) 필드까지, 못 풀면 키만이다.
// 응답 객체 안의 목록(`{ placementList: X[] }`)은 키 존재만 보면 행 모양 어긋남이 통과한다 (이슈 #142 후속).
const typeSrcs = [src];
try {
  const dir = process.env.CC_SERVICES;
  if (dir) for (const d of fs.readdirSync(dir)) {
    const f = path.join(dir, d, 'types.ts');
    if (fs.existsSync(f) && path.resolve(f) !== path.resolve(typesFile)) typeSrcs.push(fs.readFileSync(f, 'utf8'));
  }
} catch {}
const PRIM = { string: 'string', number: 'number', boolean: 'boolean' };
// 배열 선언(`X[]`·`Array<X>`·`readonly X[]`·`ReadonlyArray<X>`)인가. 최상위의 `|`·`&` 가 있으면
// (`string | string[]`·`X[] | null`) 배열이라 단정할 수 없으므로 판정하지 않는다 (이슈 #446)
function isArrayDecl(t) {
  let depth = 0;
  for (const ch of t) {
    if ('<([{'.includes(ch)) depth++;
    else if ('>)]}'.includes(ch)) depth--;
    else if ((ch === '|' || ch === '&') && depth === 0) return false;
  }
  return /\[\]$/.test(t) || /^(Readonly)?Array<[\s\S]+>$/.test(t);
}
// 배열로 선언했는데 실측이 null 도 배열도 아니면 어긋남 문구를, 아니면 빈 문자열을 낸다
function arrayMismatch(label, declType, v) {
  if (v === null || !isArrayDecl(declType) || Array.isArray(v)) return '';
  return label + '(선언 배열 ≠ 실측 ' + typeof v + ')';
}
function parseIface(name) {
  for (const s of typeSrcs) {
    const im = s.match(new RegExp('export interface ' + name + '\\s*\\{([\\s\\S]*?)\\n\\}'));
    if (!im) continue;
    const fields = parseFields(im[1]);
    return fields.length ? fields : null;
  }
  return null;
}
function resolveElem(name, depth) {
  if (PRIM[name]) return { prim: name };
  const fields = parseIface(name);
  if (fields) return { fields };
  if (depth <= 0) return null;
  for (const s of typeSrcs) {
    const am = s.match(new RegExp('^export type ' + name + ' *= *([A-Za-z0-9_]+) *;', 'm'));
    if (am) return resolveElem(am[1], depth - 1);
  }
  return null;
}
const elems = [];
for (const d of decl) {
  const am = d.type.match(/^([A-Za-z0-9_]+)\[\]$/) || d.type.match(/^Array<([A-Za-z0-9_]+)>$/);
  if (!am) continue;
  const r = resolveElem(am[1], 2);
  if (r) elems.push({ field: d.name, elem: am[1], ...r });
}
if (url === '-') {
  console.log('ELEMPLAN=' + elems.map(e => e.field + '[]→' + (e.prim || e.elem + ' ' + e.fields.length + '필드')).join(', '));
  process.exit(0);
}

(async () => {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 5000);
  let res;
  try { res = await fetch(url, { headers, signal: ac.signal }); }
  catch (e) { console.log('STATUS=NETERR'); console.log('NOTE=' + (e.cause?.code || e.message)); return; }
  finally { clearTimeout(timer); }
  if (!res.ok) {
    console.log('STATUS=HTTP' + res.status);
    // 봉투의 code·message 를 그대로 옮긴다 — 404 가 라우트 없음인지 데이터 없음인지는 사람이
    // 이것을 보고 가른다. 게이트웨이는 라우트 없음도 봉투로 감싸 code 만으로는 가를 수 없다 (이슈 #179)
    try {
      const eb = await res.json();
      if (eb && typeof eb === 'object' && ('code' in eb || 'message' in eb))
        console.log('NOTE=code=' + (eb.code ?? '') + ' message=' + String(eb.message ?? '').replace(/\s+/g, ' ').slice(0, 120));
    } catch {}
    return;
  }
  let body;
  try { body = await res.json(); } catch { console.log('STATUS=NOTJSON'); return; }
  if (typeof body !== 'object' || body === null || !('data' in body)) {
    console.log('STATUS=NOENVELOPE');
    console.log('NOTE=' + Object.keys(body || {}).slice(0, 6).join(','));
    return;
  }
  const data = body.data;
  let sample, actual;
  // `list` 배열을 가진 객체는 선언이 객체({ list: X[] })면 객체로 본다 — 도메인의 GET 을
  // 전부 치게 되면서 페이지 없는 목록 객체가 봉투 불일치로 오탐될 자리가 생겼다 (이슈 #142)
  if (Array.isArray(data)) { actual = 'flat'; sample = data[0]; }
  else if (data && typeof data === 'object' && Array.isArray(data.list) && shape !== 'object') { actual = 'paginated'; sample = data.list[0]; }
  else if (data && typeof data === 'object') { actual = 'object'; sample = data; }
  else { actual = 'unknown'; }
  if (actual !== shape) { console.log('STATUS=SHAPE'); console.log('SHAPE_ACTUAL=' + actual); return; }
  if (sample === undefined) { console.log('STATUS=EMPTY'); return; }

  const keys = Object.keys(sample);
  const prim = { string: 'string', number: 'number', boolean: 'boolean' };
  const missing = [], typediff = [], optmiss = [];
  for (const d of decl) {
    if (!keys.includes(d.name)) { (d.optional ? optmiss : missing).push(d.name); continue; }
    const v = sample[d.name];
    // null 은 타입 판정 불가 — 어긋남으로도 일치로도 세지 않는다
    if (v !== null && prim[d.type] && typeof v !== prim[d.type])
      typediff.push(d.name + '(선언 ' + d.type + ' ≠ 실측 ' + typeof v + ')');
    else if (v !== null && d.type === '{…}' && (typeof v !== 'object' || Array.isArray(v)))
      typediff.push(d.name + '(선언 객체 ≠ 실측 ' + (Array.isArray(v) ? 'array' : typeof v) + ')');
    else { const am = arrayMismatch(d.name, d.type, v); if (am) typediff.push(am); }
  }
  // 원소 대조 — 실측 배열의 첫 원소만 본다. 빈 배열은 원소 대조만 건너뛴다(판정 실패 아님)
  const elemOk = [], elemEmpty = [];
  for (const e of elems) {
    const arr = sample[e.field];
    if (!Array.isArray(arr)) continue;   // 배열이 아닌 값은 위 필드 대조가 이미 typediff 로 올렸다 (null 만 판정 불가)
    if (!arr.length) { elemEmpty.push(e.field); continue; }
    const el = arr[0];
    if (el === null) continue;
    if (e.prim) {
      if (typeof el !== e.prim) typediff.push(e.field + '[](선언 ' + e.prim + ' ≠ 실측 ' + typeof el + ')');
      else elemOk.push(e.field + '[] 원소 ' + e.prim);
      continue;
    }
    if (typeof el !== 'object') { typediff.push(e.field + '[](선언 ' + e.elem + ' ≠ 실측 ' + typeof el + ')'); continue; }
    const ek = Object.keys(el);
    let bad = false;
    for (const f of e.fields) {
      if (!ek.includes(f.name)) {
        if (f.optional) optmiss.push(e.field + '[].' + f.name); else { missing.push(e.field + '[].' + f.name); bad = true; }
        continue;
      }
      const v = el[f.name];
      if (v !== null && PRIM[f.type] && typeof v !== PRIM[f.type]) {
        typediff.push(e.field + '[].' + f.name + '(선언 ' + f.type + ' ≠ 실측 ' + typeof v + ')'); bad = true;
      } else if (v !== null && f.type === '{…}' && (typeof v !== 'object' || Array.isArray(v))) {
        typediff.push(e.field + '[].' + f.name + '(선언 객체 ≠ 실측 ' + (Array.isArray(v) ? 'array' : typeof v) + ')'); bad = true;
      } else {
        // 원소 안의 배열 필드: 안쪽 원소는 다시 풀지 않고 배열인지만 본다 (이슈 #446)
        const am = arrayMismatch(e.field + '[].' + f.name, f.type, v);
        if (am) { typediff.push(am); bad = true; }
      }
    }
    if (!bad) elemOk.push(e.field + '[] 원소 ' + e.fields.length + '필드');
  }
  const extra = keys.filter(k => !decl.some(d => d.name === k));
  console.log('ELEMOK=' + elemOk.join(', '));
  console.log('ELEMEMPTY=' + elemEmpty.join(' '));
  console.log('STATUS=' + (missing.length || typediff.length ? 'MISMATCH' : 'OK'));
  console.log('DECLARED=' + decl.length);
  console.log('MISSING=' + missing.join(' '));
  console.log('TYPEDIFF=' + typediff.join(' '));
  console.log('OPTMISS=' + optmiss.join(' '));
  console.log('EXTRA=' + extra.slice(0, 8).join(' '));
  // 단건 판정용 표본 id — 단건 경로 변수와 이름이 같은 필드에서만 뽑는다. 아무 *Id 필드나 집으면
  // 다른 자원의 id(예: 협의 상세에 매물 listingId)로 단건을 쳐서 404 를 오판한다 (이슈 #179)
  const idKey = process.env.CC_IDKEY;
  if (idKey && keys.includes(idKey) && (typeof sample[idKey] === 'number' || typeof sample[idKey] === 'string'))
    console.log('SID=' + sample[idKey]);
})();
NODEEOF

# ── 서버 도달 확인 ───────────────────────────────────────────────
#   내려가 있으면 도메인마다 같은 실패를 반복하지 않고 한 번에 미실행으로 끝낸다.
#   HTTP 응답이면(404 라도) 서버는 떠 있는 것이다 — 판정은 도메인별로 한다.
UP=up
[ "$PLAN" -eq 1 ] || UP=$(node_script "$BASEURL" 2>/dev/null <<'JS'
const ac=new AbortController(); setTimeout(()=>ac.abort(),3000).unref();  // unref — 타이머가 프로세스를 붙잡으면 응답을 받아도 시한까지 기다린다
fetch(process.argv[2] + '/', {signal:ac.signal}).then(()=>console.log('up')).catch(()=>console.log('down'));
JS
)
if [ "$UP" != "up" ]; then
  echo "미실행: $BASEURL 에 연결할 수 없다 — 백엔드가 떠 있어야 실측할 수 있다." >&2
  if [ -n "$PAIR_PATH" ]; then
    echo "        페어 백엔드: $PAIR_PATH — 그쪽에서 gradlew bootRun (또는 /smoke) 후 재실행한다." >&2
  fi
  exit 2
fi

echo "== 계약 실측: $(basename "$(pwd)") =="
echo "   앱   : $APP"
if [ "$PLAN" -eq 1 ]; then echo "   대상 : (--plan — 서버를 치지 않는다)"
else echo "   대상 : $BASEURL  ($SRC)"; fi
[ -n "$PAIR_REPO" ] && echo "   페어 : $PAIR_REPO"
echo "   기준 : services/*/types.ts 선언 ↔ 실서버 응답 (표본 1건 · GET 만)"
echo

PASS=0; FAILN=0; SKIPN=0; FAILED=""
# --json 축적 — fe-check / spec-check / smoke 와 같은 모양이라 외부 오케스트레이터가
# 판정기 다섯을 한 파서로 읽는다. **사람 출력은 바뀌지 않는다.**
CUR_SEC="contract"; JSON_CHECKS=""
# JSON 이스케이프는 bash 치환으로 한다 — 판정마다 sed·tr 파이프를 띄우면 Windows(Git Bash)에서
# 프로세스 기동 비용이 쌓인다 (graph-check.sh 와 같은 이유). _je 는 결과를 _J 에 담는다.
_je() { local bs='\' q='"'; _J=$1; _J=${_J//"$bs"/"$bs$bs"}; _J=${_J//"$q"/"$bs$q"}
        _J=${_J//$'\n'/}; _J=${_J//$'\r'/}; _J=${_J//$'\t'/}; }
jesc() { _je "$1"; printf '%s' "$_J"; }
jadd() { local s n d; _je "$CUR_SEC"; s=$_J; _je "$2"; n=$_J; _je "${3:-}"; d=$_J
         JSON_CHECKS="$JSON_CHECKS
    {\"section\":\"$s\",\"status\":\"$1\",\"name\":\"$n\",\"detail\":\"$d\"},"; }
write_json() {  # $1 = 종료 코드. 판정을 끝낸 0/1 에서만 부른다
  [ -n "$JSON_OUT" ] || return 0
  {
    printf '{\n  "tool": "contract-check",\n'
    printf '  "target": "%s",\n  "base": "%s",\n' "$(jesc "$(pwd)")" "$(jesc "$BASEURL")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n' "$PASS" "$FAILN" "$SKIPN"
    printf '  "checks": [%s\n  ],\n' "${JSON_CHECKS%,}"
    printf '  "exit": %d\n}\n' "$1"
  } > "$JSON_OUT"
  echo
  echo "  보고  $JSON_OUT (--json)"
}
ok()  { printf '  PASS  %s\n' "$1"; PASS=$((PASS+1)); jadd pass "$1" ""; }
bad() { gate_ledger_item "${GL_ITEM-$1}" 2>/dev/null; printf '  FAIL  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"
        jadd fail "$1" "${2:-}"
        FAILN=$((FAILN+1)); FAILED="$FAILED
    - $1"; }
skip(){ printf '  SKIP  %s\n' "$1"; SKIPN=$((SKIPN+1)); jadd skip "$1" ""; }

# node 판정 결과($1)를 도메인($2)·경로($3)·연산명($4)으로 사람 문구로 옮긴다.
# 판정 문구는 조치가 실행 가능해야 한다 — "틀렸다"가 아니라 "무엇이 어떻게" 를 적는다.
report() {
  local out="$1" dom="$2" path="$3" op="$4" qhint="${5:-$2}" st
  st=$(printf '%s\n' "$out" | sed -n 's/^STATUS=//p')
  case "$st" in
    OK)
      local ex eo ee; ex=$(printf '%s\n' "$out" | sed -n 's/^EXTRA=//p')
      eo=$(printf '%s\n' "$out" | sed -n 's/^ELEMOK=//p'); ee=$(printf '%s\n' "$out" | sed -n 's/^ELEMEMPTY=//p')
      ok "$dom $op — 선언 $(printf '%s\n' "$out" | sed -n 's/^DECLARED=//p')필드${eo:+ (+ $eo)} 전부 실측 일치 ($path)"
      [ -n "$ee" ] && skip "$dom $op 원소 — 빈 배열이라 원소 대조 불가: $ee ($path). 행이 있는 데이터로 재실행"
      [ -n "$ex" ] && printf '        참고: 서버가 더 주는 필드 — %s (선언 안 함 = 의존 안 함, 결함 아님)\n' "$ex" ;;
    MISMATCH)
      local mi td
      mi=$(printf '%s\n' "$out" | sed -n 's/^MISSING=//p')
      td=$(printf '%s\n' "$out" | sed -n 's/^TYPEDIFF=//p')
      [ -n "$mi" ] && GL_ITEM="선언 필드가 실서버 응답에 없다" bad "$dom $op — 선언 필드가 실서버 응답에 없다: $mi" \
        "서버가 주는 키: $(printf '%s\n' "$out" | sed -n 's/^EXTRA=//p') · types.ts 선언을 실측 응답에 맞춘다 (경로 $path)"
      [ -n "$td" ] && GL_ITEM="필드 타입이 실측과 다르다" bad "$dom $op — 필드 타입이 실측과 다르다: $td" "경로 $path" ;;
    SHAPE)
      local sa; sa=$(printf '%s\n' "$out" | sed -n 's/^SHAPE_ACTUAL=//p')
      case "$sa" in
        paginated) GL_ITEM="봉투 불일치: 선언은 평평한 배열, 서버는 PaginatedData" bad "$dom $op — 봉투 불일치: 선언은 평평한 배열, 서버는 PaginatedData{list,pagination}" \
                       "--paginated 로 재생성하거나 서비스 함수를 봉투형으로 고친다 ($path)" ;;
        flat)      GL_ITEM="봉투 불일치: 선언은 PaginatedData, 서버는 평평한 배열" bad "$dom $op — 봉투 불일치: 선언은 PaginatedData, 서버는 평평한 배열" "$path" ;;
        *)         GL_ITEM="data 모양이 선언과 다르다" bad "$dom $op — data 모양이 선언과 다르다 (실측: $sa)" "$path" ;;
      esac ;;
    EMPTY)      skip "$dom $op — 표본 0건이라 필드 대조 불가 ($path). 데이터 1건 이상 만든 뒤 재실행" ;;
    NOTYPE)     local nt; nt=$(printf '%s\n' "$out" | sed -n 's/^NOTE=//p')
                skip "$dom $op — types.ts 에서 응답 인터페이스를 찾지 못했다${nt:+ ($nt)}. 수동 확인 필요" ;;
    HTTP401|HTTP403)
      skip "$dom $op — 인증 차단(${st#HTTP}). --token=<JWT> 를 주거나 --base 로 서비스 포트를 직접 친다" ;;
    HTTP404)
      local nf; nf=$(printf '%s\n' "$out" | sed -n 's/^NOTE=//p')
      case "$op" in
        단건*) GL_ITEM="단건 경로가 404 를 반환했다" bad "$dom $op — $path 가 404 를 반환했다${nf:+ (서버: $nf)}" \
                   "라우트 미등록·경로 오류이거나 표본 id 의 데이터가 없다 — 서버 code·message 로 가른다. 데이터 없음이면 실재하는 id 를 --sample=$dom:<id> 로 준다" ;;
        *)     GL_ITEM="경로가 실서버에 없다 (404)" bad "$dom $op — $path 가 실서버에 없다 (404)${nf:+ (서버: $nf)}" \
                   "게이트웨이 라우트 미등록이거나 경로가 틀렸다 — 백엔드 project.md §5·라우트를 확인한다" ;;
      esac ;;
    HTTP400)    skip "$dom $op — 서버가 400 을 반환 ($path). 필수 파라미터가 있는 목록(검색 등)은 파라미터 없이 표본을 얻을 수 없다 — 쿼리를 알면 --sample=$qhint:?<쿼리> 로 명시한다 (ADR 0039)" ;;
    HTTP*)      skip "$dom $op — 서버가 ${st#HTTP} 를 반환 ($path). 계약 판정 불가 — 서버 상태 확인" ;;
    NOTJSON)    GL_ITEM="응답이 JSON 이 아니다" bad "$dom $op — 응답이 JSON 이 아니다 ($path)" "프록시·에러 페이지가 끼었는지 확인" ;;
    NOENVELOPE) GL_ITEM="응답에 data 봉투가 없다" bad "$dom $op — 응답에 data 봉투가 없다 ($path)" \
                    "최상위 키: $(printf '%s\n' "$out" | sed -n 's/^NOTE=//p') · ApiResponse{code,message,data} 전제가 깨졌다" ;;
    NETERR)     skip "$dom $op — 호출 실패: $(printf '%s\n' "$out" | sed -n 's/^NOTE=//p') ($path)" ;;
    *)          skip "$dom $op — 판정 불능 (내부 오류: $st)" ;;
  esac
}

# ── 응답 타입 해석 ───────────────────────────────────────────────
#   제네릭 이름이 type 별칭이면 types.ts 에서 따라간다 (이슈 #142 — 목록 응답을
#   `export type XListResponse = PaginatedData<X>` 로 두는 설계가 실재하고, 별칭을 못 풀면
#   그 도메인의 목록·단건이 전부 NOTYPE SKIP 이 된다). 풀 수 있는 모양은 셋뿐이다 —
#   `= PaginatedData<Y>`·`= Y[]`(`Array<Y>`)·`= Y`. 그 밖(교차·유니언·제네릭 인터페이스·
#   2단계 초과)은 못 푼 것으로 남겨 SKIP 한다 — 반쯤 푼 타입으로 내린 판정은 오탐이다.
#   출력: `<shape>|<item>|<types 파일>` (못 풀면 빈 출력)

# 선언을 담은 types.ts — 자기 파일 우선, 없으면 services/*/types.ts 전체 (공유 행 모양)
decl_file() {  # $1 = grep -E 패턴  $2 = 도메인 디렉토리
  if grep -qE "$1" "$2/types.ts" 2>/dev/null; then printf '%s' "$2/types.ts"; return 0; fi
  grep -lE "$1" "$BASE"/services/*/types.ts 2>/dev/null | head -1
}
resolve_name() {  # $1 = 이름  $2 = 도메인 디렉토리  $3 = 남은 별칭 깊이
  local name="$1" svc="$2" depth="$3" f rhs inner r hd
  f=$(decl_file "^export interface $name[^A-Za-z0-9_]" "$svc")
  if [ -n "$f" ]; then
    # 판정기는 `export interface X {` 본문만 읽는다 — `extends` 는 상속 필드를 못 보므로
    # `extends PaginatedData<Y>`(목록 + 덧붙인 필드)만 Y 의 목록으로 풀고 나머지는 못 푼 것으로 둔다
    hd=$(grep -E "^export interface $name[^A-Za-z0-9_]" "$f" | head -1)
    case "$hd" in
      *" extends "*)
        [ "$depth" -gt 0 ] || return 0
        inner=$(printf '%s' "$hd" | sed -nE 's/.* extends PaginatedData<([A-Za-z0-9_]+)> *\{.*/\1/p')
        [ -n "$inner" ] || return 0
        r=$(resolve_name "$inner" "$svc" $((depth-1)))
        case "$r" in object\|*) printf 'paginated|%s' "${r#object|}" ;; esac
        return 0 ;;
    esac
    printf 'object|%s|%s' "$name" "$f"; return 0
  fi
  [ "$depth" -gt 0 ] || return 0
  f=$(decl_file "^export type $name *=" "$svc")
  [ -n "$f" ] || return 0
  rhs=$(grep -E "^export type $name *=" "$f" | head -1 | sed -E "s/^export type $name *= *//; s/[[:space:];]*\$//")
  if inner=$(printf '%s' "$rhs" | sed -nE 's/^PaginatedData<([A-Za-z0-9_]+)>$/\1/p') && [ -n "$inner" ]; then
    r=$(resolve_name "$inner" "$svc" $((depth-1)))
    case "$r" in object\|*) printf 'paginated|%s' "${r#object|}" ;; esac
  elif inner=$(printf '%s' "$rhs" | sed -nE 's/^([A-Za-z0-9_]+)\[\]$/\1/p; s/^Array<([A-Za-z0-9_]+)>$/\1/p') && [ -n "$inner" ]; then
    r=$(resolve_name "$inner" "$svc" $((depth-1)))
    case "$r" in object\|*) printf 'flat|%s' "${r#object|}" ;; esac
  elif printf '%s' "$rhs" | grep -qE '^[A-Za-z0-9_]+$'; then
    resolve_name "$rhs" "$svc" $((depth-1))
  fi
  return 0
}
# 호출 제네릭(ApiResponse<…> 안쪽) → shape|item|file
resolve_generic() {  # $1 = 제네릭 원문  $2 = 도메인 디렉토리
  local g="$1" svc="$2" inner r
  if inner=$(printf '%s' "$g" | sed -nE 's/^PaginatedData<([A-Za-z0-9_]+)>$/\1/p') && [ -n "$inner" ]; then
    r=$(resolve_name "$inner" "$svc" 2)
    case "$r" in object\|*) printf 'paginated|%s' "${r#object|}" ;; esac
  elif inner=$(printf '%s' "$g" | sed -nE 's/^([A-Za-z0-9_]+)\[\]$/\1/p') && [ -n "$inner" ]; then
    r=$(resolve_name "$inner" "$svc" 2)
    case "$r" in object\|*) printf 'flat|%s' "${r#object|}" ;; esac
  else
    resolve_name "$g" "$svc" 2
  fi
  return 0
}

# 경로는 **백엔드 경로**여야 한다. BFF 는 금지됐지만(ADR 0043) 금지 이전 저장소는
# constants.ts 에 두 벌이 있다 —
# 브라우저→BFF `{도메인}_API`(`/api/v1/...`)와 BFF→백엔드 `{도메인}_BACKEND_API`(`/v1/...`).
# 첫 매치를 집으면 BFF 경로를 게이트웨이에 쳐서 전 도메인이 404 로 오탐된다
# (moviepedia2 실측 — `wishlist`·`movie` 목록이 실서버에 "없다"고 판정됐다).
# 그래서 `_BACKEND_API` 블록을 먼저 보고, 없으면 `/api` 접두를 떼되 `app/api/` 가 실재할 때만 뗀다.
strip_bff() {
  case "$1" in /api/*) if [ -d "$BASE/app/api" ]; then printf '%s' "${1#/api}"; return 0; fi ;; esac
  printf '%s' "$1"
}
const_path() {  # $1 = 키  $2 = constants.ts  — 문자열 상수 키만 (함수형 키는 빈 출력)
  local p
  p=$(printf '%s\n' "$BE_BLOCK" | grep -oE "(^|[^A-Za-z0-9_])$1: *'[^']*'" | head -1 | sed "s/.*'\(.*\)'/\1/")
  [ -n "$p" ] || p=$(grep -oE "(^|[^A-Za-z0-9_])$1: *'[^']*'" "$2" | head -1 | sed "s/.*'\(.*\)'/\1/")
  p=$(strip_bff "$p")
  case "$p" in /*) printf '%s' "$p" ;; esac
}
detail_prefix() {  # $1 = 키 정규식  $2 = constants.ts — `키: (…) => \`접두${…}\`` 의 접두
  local p
  p=$(printf '%s\n' "$BE_BLOCK" | grep -oE "$1:.*=> *\`[^\`]*\`" | head -1 \
      | sed -E 's/.*`([^`$]*)\$\{[^}]*\}`.*/\1/')
  [ -n "$p" ] || p=$(grep -oE "$1:.*=> *\`[^\`]*\`" "$2" | head -1 \
      | sed -E 's/.*`([^`$]*)\$\{[^}]*\}`.*/\1/')
  p=$(strip_bff "$p")
  # id 하나로 끝나는 템플릿만 받는다 — `/a/${x}/b/${y}` 의 앞 접두에 id 하나를 붙이면 엉뚱한
  # 라우트(상위 자원 단건)를 쳐서 불일치로 오탐된다. sed 가 못 잡으면 grep 원문이 남으니 버린다
  case "$p" in /*) printf '%s' "$p" ;; esac
}
detail_param() {  # $1 = 키 정규식  $2 = constants.ts — 같은 템플릿의 `${…}` 안 변수 이름
  local t
  t=$(printf '%s\n' "$BE_BLOCK" | grep -oE "$1:.*=> *\`[^\`]*\`" | head -1)
  [ -n "$t" ] || t=$(grep -oE "$1:.*=> *\`[^\`]*\`" "$2" | head -1)
  # `${encodeURIComponent(id)}` 처럼 감싼 호출이면 마지막 식별자(인자)를 쓴다
  printf '%s' "$t" | sed -nE 's/.*\$\{([^}]*)\}.*/\1/p' | grep -oE '[A-Za-z_][A-Za-z0-9_]*' | tail -1
}

# 판정 하나 — --plan 이면 도출 결과만 적는다
judge() {  # $1 = shape|item|file  $2 = URL  $3 = 기대 모양(목록은 해석 결과, 단건은 object)
  local r="$1" url="$2" want="$3"
  if [ -z "$r" ] || [ "${r%%|*}" != "$want" ]; then printf 'STATUS=NOTYPE\n'; return 0; fi
  local rest="${r#*|}"
  CC_SERVICES="$BASE/services" CC_IDKEY="$DETAIL_PARAM" node "$JUDGE" "${rest#*|}" "${rest%%|*}" "$url" "$want" "$TOKEN" 2>/dev/null
}
plan_line() {  # $1 = 도메인 연산명  $2 = 경로  $3 = shape|item|file  $4 = 제네릭 원문(못 풀었을 때 안내)
  if [ -n "$3" ]; then
    local rest="${3#*|}" el=""
    command -v node >/dev/null 2>&1 && el=$(CC_SERVICES="$BASE/services" node "$JUDGE" "${rest#*|}" "${rest%%|*}" - "${3%%|*}" 2>/dev/null \
      | sed -n 's/^ELEMPLAN=//p')
    printf '  계획  %s — GET %s → %s %s%s (%s)\n' "$1" "$2" "${3%%|*}" "${rest%%|*}" "${el:+ [원소: $el]}" "${rest#*|}"
  else
    printf '  계획  %s — GET %s → 응답 타입 미해결 (%s) — 실행하면 SKIP\n' "$1" "$2" "$4"
  fi
}

JUDGED=0; USED_KEYED=" "; DONE_DOMS=" "; DETAIL_PARAM=""
for svc in "$BASE"/services/*/; do
  CUR_SEC="$(basename "$svc")"
  dom=$(basename "$svc")
  [ -n "$ONLY" ] && [ "$dom" != "$ONLY" ] && continue
  [ -f "$svc/constants.ts" ] && [ -f "$svc/index.ts" ] && [ -f "$svc/types.ts" ] || continue
  svc="${svc%/}"
  DONE_DOMS="$DONE_DOMS$dom "

  BE_BLOCK=$(awk '/_BACKEND_API[[:space:]]*=[[:space:]]*\{/{f=1} f{print} /\}[[:space:]]*as[[:space:]]+const/{if(f){exit}}' "$svc/constants.ts")
  SAMPLE_VAL=$(sample_for "$dom")

  # ── 연산 도출 ── index.ts 의 실호출 `httpClient.get<ApiResponse<…>>(API.키` 전부.
  #   한 호출식에서 (키·봉투·타입)을 함께 읽으므로 짝이 어긋날 자리가 없고, 표본을 지어내는
  #   것도 아니다 (ADR 0039 의 옵트인과 별개 축). 키가 문자열 상수로 실재하는 호출만 —
  #   DETAIL 류 함수 상수는 경로 조회에서 걸러진다. 같은 키는 한 번만 친다.
  #   도메인당 첫 호출만 보던 때는 지면·노출 순서 같은 두 번째 목록이 판정되지 않았다 (이슈 #142).
  #   공백·줄바꿈을 지운 본문에서 찾는다 — 포매터가 긴 제네릭 호출을 `get<…>(` 와 `API.키,` 두
  #   줄로 나누면 줄 단위 일치에서 빠져 그 키의 표본이 미실행(2)이 됐다 (이슈 #153).
  IDX_FLAT=$(tr -d ' \t\r\n' < "$svc/index.ts")
  OPS=(); SEEN=" "
  while IFS= read -r call; do
    [ -n "$call" ] || continue
    key="${call##*.}"
    case "$SEEN" in *" $key "*) continue ;; esac
    path=$(const_path "$key" "$svc/constants.ts")
    [ -n "$path" ] || continue
    SEEN="$SEEN$key "
    gen=$(printf '%s' "$call" | sed -E 's/^httpClient\.get<ApiResponse<(.*)>>\([A-Za-z0-9_]+\.[A-Z0-9_]+$/\1/')
    OPS+=("$key	$path	$gen	$(resolve_generic "$gen" "$svc")")
  done <<CALLEOF
$(printf '%s\n' "$IDX_FLAT" | grep -oE 'httpClient\.get<ApiResponse<(PaginatedData<[A-Za-z0-9_]+>>|[A-Za-z0-9_]+(\[\])?>)>\([A-Za-z0-9_]+\.[A-Z0-9_]+')
CALLEOF

  # 실호출 정규식에 안 걸리는 목록(키가 상수 참조가 아닌 호출 등)은 종전의 파일 단위 도출로 잡는다 —
  # LIST 경로가 이미 실호출로 잡혔으면 두 번 치지 않는다.
  LIST_PATH=$(printf '%s\n' "$BE_BLOCK" | grep -oE "LIST: *'[^']*'" | head -1 | sed "s/.*'\(.*\)'/\1/")
  [ -n "$LIST_PATH" ] || LIST_PATH=$(grep -oE "LIST: *'[^']*'" "$svc/constants.ts" | head -1 | sed "s/.*'\(.*\)'/\1/")
  LIST_PATH=$(strip_bff "$LIST_PATH")
  ITEM_PG=$(grep -oE 'ApiResponse<PaginatedData<[A-Za-z0-9_]+' "$svc/index.ts" | head -1 | sed 's/.*<//')
  ITEM_FLAT=$(grep -oE 'ApiResponse<[A-Za-z0-9_]+\[\]>' "$svc/index.ts" | head -1 | sed -E 's/ApiResponse<([A-Za-z0-9_]+).*/\1/')
  LEGACY_GEN=""
  if [ -n "$ITEM_PG" ]; then LEGACY_GEN="PaginatedData<$ITEM_PG>"
  elif [ -n "$ITEM_FLAT" ]; then LEGACY_GEN="$ITEM_FLAT[]"; fi
  case "$LIST_PATH" in
    /*) if [ -n "$LEGACY_GEN" ]; then
          covered=0
          for op in ${OPS[@]+"${OPS[@]}"}; do
            p="${op#*	}"; p="${p%%	*}"
            [ "$p" = "$LIST_PATH" ] && covered=1
          done
          [ "$covered" -eq 1 ] || OPS=("	$LIST_PATH	$LEGACY_GEN	$(resolve_generic "$LEGACY_GEN" "$svc")" ${OPS[@]+"${OPS[@]}"})
        fi ;;
  esac

  # ── 단건 도출 ── DETAIL 함수 키의 실호출 `get<ApiResponse<T>>(API.…DETAIL…(` 에서 (경로·타입)을
  #   짝으로 읽는다. 목록 타입을 단건에 빌려 쓰면 목록 응답이 별칭일 때 단건까지 NOTYPE 이 된다
  #   (이슈 #142 — --sample=<도메인>:<id> 가 exit 2). 실호출이 없으면 종전 도출을 그대로 쓴다.
  DETAIL_PREFIX=$(detail_prefix '(DETAIL|[Dd]etail)' "$svc/constants.ts")
  DETAIL_PARAM=$(detail_param '(DETAIL|[Dd]etail)' "$svc/constants.ts")
  DCALL=$(printf '%s\n' "$IDX_FLAT" | grep -oE 'httpClient\.get<ApiResponse<[A-Za-z0-9_]+>>\([A-Za-z0-9_]+\.[A-Z0-9_]*DETAIL[A-Z0-9_]*\(' | head -1)
  D_RES=""; D_SRC=""; D_GEN=""; D_NOPREFIX=""
  if [ -n "$DCALL" ]; then
    D_GEN=$(printf '%s' "$DCALL" | sed -E 's/^httpClient\.get<ApiResponse<([A-Za-z0-9_]+)>>.*/\1/')
    dkey=$(printf '%s' "$DCALL" | sed -E 's/.*\.([A-Z0-9_]+)\($/\1/')
    # 단건 호출의 키로 경로를 짝지운다 — 못 풀면(다중 id 템플릿) 다른 DETAIL 키를 빌리지 않는다
    DETAIL_PREFIX=$(detail_prefix "(^|[^A-Za-z0-9_])$dkey" "$svc/constants.ts")
    DETAIL_PARAM=$(detail_param "(^|[^A-Za-z0-9_])$dkey" "$svc/constants.ts")
    [ -n "$DETAIL_PREFIX" ] || D_NOPREFIX="$dkey"
    D_RES=$(resolve_generic "$D_GEN" "$svc"); D_SRC=call
  fi

  if [ "${#OPS[@]}" -eq 0 ]; then
    case "$SAMPLE_VAL" in
      ""|\?*)
        skip "$dom — list 연산도 index.ts 실호출 표본도 도출하지 못했다. 표본을 얻을 수 없어 실측 불가 (알려진 단건이 있으면 --sample=$dom:<id> — ADR 0039)"
        continue ;;
    esac
    if [ -z "$DETAIL_PREFIX" ]; then
      skip "$dom — --sample id 는 있으나 DETAIL 경로를 constants.ts 에서 도출하지 못했다. 수동 확인"
      continue
    fi
    # 단건 id 표본 — 응답 타입은 DETAIL 문맥 제네릭에서만 도출한다. 파일 아무 데서나
    # 첫 제네릭을 집으면 오탐 제조기다 (ADR 0039 결정 2 — 오탐보다 스킵).
    if [ -z "$D_SRC" ]; then
      D_GEN=$(grep -B3 -A3 'DETAIL' "$svc/index.ts" 2>/dev/null \
              | grep -oE 'ApiResponse<[A-Za-z0-9_]+>' | head -1 | sed -E 's/ApiResponse<([A-Za-z0-9_]+)>/\1/')
      [ -n "$D_GEN" ] && D_RES=$(resolve_generic "$D_GEN" "$svc")
    fi
    if [ -z "$D_GEN" ]; then
      skip "$dom — --sample id 는 있으나 DETAIL 응답 타입을 index.ts 에서 도출하지 못했다 (오탐보다 스킵 — ADR 0039). 수동 확인"
      continue
    fi
    JUDGED=$((JUDGED+1))
    if [ "$PLAN" -eq 1 ]; then plan_line "$dom 단건(표본 명시)" "$DETAIL_PREFIX$SAMPLE_VAL" "$D_RES" "$D_GEN"; continue; fi
    DOUT=$(judge "$D_RES" "$BASEURL$DETAIL_PREFIX$SAMPLE_VAL" object)
    [ -n "$D_RES" ] || DOUT="$DOUT
NOTE=$D_GEN"
    report "$DOUT" "$dom" "$DETAIL_PREFIX{--sample}" "단건(표본 명시)"
    continue
  fi

  # ── 목록 판정 ── 연산마다 한 번. 도메인 쿼리 표본(<도메인>:?…)은 첫 연산에, 키 지정
  #   표본(<도메인>.<키>:?…)은 그 키의 연산에 붙는다 (필수 파라미터 400 부류 — ADR 0039 결정 1).
  SID=""; SID_ITEM=""; SIDM=""; FIRST_ITEM_RES=""; i=0
  D_ITEM=""; [ -n "$D_RES" ] && { D_ITEM="${D_RES#*|}"; D_ITEM="${D_ITEM%%|*}"; }
  for op in "${OPS[@]}"; do
    key="${op%%	*}"; rest="${op#*	}"
    path="${rest%%	*}"; rest="${rest#*	}"
    gen="${rest%%	*}"; res="${rest#*	}"
    if [ -z "$key" ] || [ "$key" = "LIST" ]; then lbl="목록"; else lbl="실호출($key)"; fi
    url="$BASEURL$path"; qhint="$dom"
    [ "$i" -eq 0 ] || qhint="$dom.$key"
    kq=""; [ -n "$key" ] && kq=$(keyed_sample_for "$dom" "$key")
    if [ -n "$kq" ]; then url="$url$kq"; USED_KEYED="$USED_KEYED$dom.$key "
    elif [ "$i" -eq 0 ]; then case "$SAMPLE_VAL" in \?*) url="$url$SAMPLE_VAL" ;; esac; fi
    [ "$i" -eq 0 ] && FIRST_ITEM_RES="$res"
    i=$((i+1))
    JUDGED=$((JUDGED+1))
    if [ "$PLAN" -eq 1 ]; then plan_line "$dom $lbl" "${url#"$BASEURL"}" "$res" "$gen"; continue; fi
    OUT=$(judge "$res" "$url" "${res%%|*}")
    [ -n "$res" ] || OUT="$OUT
NOTE=제네릭 $gen — 별칭은 2단계까지만 푼다"
    report "$OUT" "$dom" "$path" "$lbl" "$qhint"
    s=$(printf '%s\n' "$OUT" | sed -n 's/^SID=//p')
    if [ -n "$s" ]; then
      it="${res#*|}"; it="${it%%|*}"
      [ -z "$SID" ] && { SID="$s"; SID_ITEM="$res"; }
      [ -z "$SIDM" ] && [ -n "$D_ITEM" ] && [ "$it" = "$D_ITEM" ] && SIDM="$s"
    fi
  done

  # ── 단건 판정 ── 호출자의 --sample id 가 있으면 그것으로 친다 — 사람이 알려 준 실재 id 를
  #   목록에서 뽑은 값으로 덮으면 지정한 표본이 무시된다 (이슈 #179). 없으면 목록 표본의 id 로
  #   치고, 단건 타입과 같은 행 모양을 주는 목록의 id 가 우선이다 (ADR 0039).
  if [ -z "$DETAIL_PREFIX" ]; then
    [ -n "$D_NOPREFIX" ] && skip "$dom 단건 — $D_NOPREFIX 경로가 id 하나로 끝나는 템플릿이 아니다 (표본 id 하나로 칠 수 없다). 수동 확인"
    continue
  fi
  [ -n "$SIDM" ] && SID="$SIDM"
  SID_LBL="{id}"
  case "$SAMPLE_VAL" in
    ""|\?*) ;;
    *) SID="$SAMPLE_VAL"; SID_LBL="{--sample}"; [ -n "$SID_ITEM" ] || SID_ITEM="$FIRST_ITEM_RES" ;;
  esac
  # 단건 실호출이 없으면 종전대로 목록 행 타입을 단건에 쓴다
  if [ -z "$D_SRC" ]; then
    D_RES=""; [ -n "$SID_ITEM" ] && D_RES="object|${SID_ITEM#*|}"
    D_GEN="(목록 행 타입)"
  fi
  if [ "$PLAN" -eq 1 ]; then plan_line "$dom 단건" "$DETAIL_PREFIX{id}" "$D_RES" "$D_GEN"; continue; fi
  if [ -n "$SID" ]; then
    DOUT=$(judge "$D_RES" "$BASEURL$DETAIL_PREFIX$SID" object)
    [ -n "$D_RES" ] && [ "${D_RES%%|*}" = object ] || DOUT="$DOUT
NOTE=제네릭 $D_GEN"
    report "$DOUT" "$dom" "$DETAIL_PREFIX$SID_LBL" "단건"
  else
    skip "$dom 단건 — 목록 표본에 단건 경로 변수(${DETAIL_PARAM:-?})와 같은 이름의 필드가 없어 id 를 얻지 못했다. 실측 불가 (알려진 id 가 있으면 --sample=$dom:<id> — ADR 0039)"
  fi
done

# 키 지정 표본이 쓰이지 않았으면 미실행 — 지정한 표본이 소진되지 않은 실행을 통과로
# 세지 않는다 (ADR 0039 결정 3). 그 키의 GET 실호출이 index.ts 에 없을 때 생긴다.
for s in ${SAMPLES[@]+"${SAMPLES[@]}"}; do
  case "${s%%:*}" in *.*) ;; *) continue ;; esac
  d="${s%%:*}"; d="${d%%.*}"
  case "$DONE_DOMS" in *" $d "*) ;; *) continue ;; esac
  case "$USED_KEYED" in *" ${s%%:*} "*) ;; *)
    echo "미실행: --sample=${s%%:*} 가 쓰이지 않았다 — services/$d/index.ts 에 그 키의 httpClient.get<ApiResponse<…>> 실호출이 없다" >&2
    exit 2 ;;
  esac
done

if [ "$PLAN" -eq 1 ]; then
  echo
  echo "계획만 출력했다 (--plan) — 서버를 치지 않았다. 판정하려면 --plan 을 빼고 실행한다."
  gate_ledger_disarm   # 계획 출력은 판정이 아니다
  exit 0
fi


if [ "$JUDGED" -eq 0 ]; then
  if [ -n "$ONLY" ]; then
    echo "미실행: services/$ONLY 를 판정하지 못했다 — 없거나 list 연산이 없다. 있는 도메인: $(ls "$BASE/services" 2>/dev/null | tr '\n' ' ')" >&2
  else
    echo "미실행: 판정할 도메인이 없다 — services/ 에 list 연산을 가진 도메인이 없다" >&2
  fi
  exit 2
fi

echo
echo "== 결과: 통과 $PASS / 실패 $FAILN / 건너뜀 $SKIPN =="
if [ "$FAILN" -gt 0 ]; then
  echo "실패 항목:$FAILED"
  echo
  echo "전부 tsc·빌드·fe-check 가 통과한 채로 틀리는 부류다 — 선언을 실측 응답에"
  echo "맞춘 뒤 contracts.md 소비 행(읽는 필드·비고)도 함께 갱신한다."
  write_json 1
  exit 1
fi
# 전부 SKIP 이면 통과가 아니다 — 실측이 한 건도 완료되지 않은 것은 "판정이
# 실행되지 않았다"(exit 2) 다. 미실행을 통과로 세지 않는다 (전 도구 공통 규약).
if [ "$PASS" -eq 0 ]; then
  echo "실측이 한 건도 완료되지 않았다 — 전부 건너뜀 (사유는 위). 통과로 세지 않는다."
  exit 2
fi
echo "판정한 것은 전부 통과했다."
echo
echo "주의: 표본 1건의 필드 유무·원시 타입 판정이다. 값 규칙(범위·포맷)과"
echo "      변이 경로(POST/PUT/DELETE)는 판정하지 않았다 — 그쪽은 백엔드 테스트·실사용 몫이다."
write_json 0
exit 0
