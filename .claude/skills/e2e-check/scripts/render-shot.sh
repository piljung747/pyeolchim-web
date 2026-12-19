#!/usr/bin/env bash
# 떠 있는 FE 서버의 라우트를 **Figma 프레임과 같은 viewport** 로 열어 스크린샷을 남긴다 —
# Figma 재현 대조(ADR 0027)의 렌더 쪽 재료. 판정기가 아니라 재료 생성기다.
#
# 사용법: render-shot.sh [<프로젝트>] --route=<경로>@<WxH>[#<이름>] [--route=…] [--viewport=<WxH>]
#                        [--base=http://localhost:3000] [--out=_workspace/render] [--ref-dir=_workspace/design-ref] [--wait=800] [--full]
#                        [--cookie=NAME=VALUE]… [--storage-state=<파일>] [--app=<앱>]
#                        [--motion] [--local-storage=KEY=VALUE]… [--hide=<CSS 셀렉터>]… [--screen-height=<H>]
#                        [--settle] [--layout] [--diff-images] [--mask=<CSS 셀렉터>]… [--component=<CSS 셀렉터>] [--save-state=<파일>]
#   --app=<앱>                모노레포(apps/*)에서 찍을 앱. 저장소 루트에서 돌린다 — 기본은 디자인 소스의
#                             `대상 앱` → project.md `기본 앱` → 앱이 하나면 그 앱. 산출·참조는 루트 _workspace/ (이슈 #192)
#   --route=/movies@1440x900  라우트와 viewport. 쉼표로 여러 개. viewport 는 Figma 프레임 크기다
#                             (`12_design_spec.md` 의 화면↔노드↔프레임 표) — **기본값이 없다**
#   --route=…#<이름>          그 라우트의 슬러그를 <이름> 으로 덮는다. 같은 라우트가 상태로 갈릴 때
#                             쓴다 — `/search` 와 `/search?q=…` 는 슬러그가 겹쳐 참조가 한 장만
#                             붙는다(실측: S-07 이 그 이유로 대조 미실행으로 끝났다). 산출·참조·비교
#                             이름이 모두 <이름> 을 따른다:
#                             --route='/search?q=인터스텔라@375x866#search-results'
#   --viewport=<WxH>          `--route` 에 `@` 가 없을 때 쓰는 공통 viewport
#   --base=<URL>              떠 있는 FE 서버 (기본 http://localhost:3000 — dev 서버. e2e-check --keep 이면 3311)
#   --out=<디렉토리>          산출 위치 (기본 _workspace/render). 파일명 {슬러그}@{WxH}.png
#   --ref-dir=<디렉토리>      Figma 참조 PNG 위치 (기본 _workspace/design-ref). `{슬러그}.png` 가 있으면
#                             **나란히 붙인 비교 이미지** {슬러그}@{WxH}.compare.png 와 크기 일치 여부를 함께 낸다.
#                             폭이 같고 높이 차이가 64px 이하면 차이 위치 힌트 {슬러그}@{WxH}.hints/ (regions.json + 원본 배율 크롭)도
#                             낸다 (높이가 다르면 구역별 세로 오프셋을 맞춘다. 리사이즈하지 않는다) —
#                             긴 프레임의 비교 이미지는 읽을 때 축소되므로 읽을 곳을 고르는 재료다. 판정이 아니다 (스펙 0035)
#   --wait=<ms>               로드 후 정착 대기 (기본 800 — 하이드레이션·첫 fetch)
#   --full                    viewport 가 아니라 **전체 페이지**를 찍는다 (기본은 viewport 컷)
#   --no-full                 기본값이라 no-op — 옛 호출 호환으로만 받는다
#   --cookie=NAME=VALUE       세션 쿠키를 실어 연다 (반복 가능) — 인증 뒤 화면용 (이슈 #16)
#   --storage-state=<파일>    Playwright storageState JSON 을 실어 연다 — 인증 뒤 화면용 (이슈 #16).
#                             첫 라우트만 파일에서 싣고 이후는 직전 라우트의 갱신 상태를 이어받는다
#                             (리프레시 토큰 회전 — 이슈 #168). --cookie 도 같다. 파일은 고치지 않는다
#   --motion                  애니메이션을 켠 채 찍는다. 기본은 reducedMotion: 'reduce' 다 — Figma 프레임은
#                             애니메이션이 끝난 정지 화면이라 진입 페이드 도중을 찍으면 다른 그림이다 (이슈 #170)
#   --local-storage=KEY=VALUE 페이지 스크립트보다 먼저 localStorage 에 넣는다 (반복 가능) — '오늘 그만 보기'
#                             같은 숨김 키로 앱이 전면 팝업을 그리지 않게 한다 (이슈 #170)
#   --hide=<CSS 셀렉터>       찍기 직전에 그 요소를 감춘다 (반복 가능) — 숨김 키가 없는 팝업용. 아무것도
#                             가리지 않으면 경고만 낸다. 팝업이 건 스크롤 잠금·배경 상태는 되돌리지 않는다
#   --screen-height=<H>       프레임이 H 보다 긴 라우트를 실제 화면 높이 H 로 열어 전체 페이지를 찍는다. 프레임 높이를
#                             viewport 로 쓰면 100dvh·100vh 요소가 프레임 높이만큼 늘어난다. 파일명은 @<WxH> 그대로다.
#                             position:fixed 요소는 화면 높이 기준 자리에 찍힌다
#   아래 옵션은 반응형 실행기(responsive-check.sh)가 쓴다. 없으면 산출이 지금과 같다 (스펙 0037):
#   --settle                  찍기 전에 네트워크 정착과 웹폰트·이미지 로딩을 기다린다 (각 최대 8초)
#   --layout                  {슬러그}@{WxH}.layout.json(DOM·CSS 측정)과 페이지 중간까지 스크롤한 {슬러그}@{WxH}.scrolled.png 를 낸다.
#                             스크롤해야 나타나는 고정 요소를 맨 위 캡처만 보고 누락으로 적지 않게 한다
#   --diff-images             폭이 같으면 {슬러그}@{WxH}.overlay.png 와 .diff.png 를 낸다. 일치율은 내지 않는다
#   --mask=<CSS 셀렉터>       동적 요소를 회색으로 가려 찍고 그 좌표를 측정 파일과 difference 에 반영한다 (반복 가능)
#   --component=<CSS 셀렉터>  측정 범위를 그 요소로 좁히고 {슬러그}@{WxH}.component.png 를 낸다
#   --save-state=<파일>       마지막 세션 상태를 파일로 남긴다 — 다음 실행이 회전된 토큰을 이어받는다 (이슈 #168)
#   --full 이면 찍기 전에 끝까지 스크롤했다가 맨 위로 돌아온다 — 화면에 들어올 때 나타나는(In View) 요소가
#   아래쪽에 투명하게 남지 않게 한다 (이슈 #170). viewport 컷은 첫 화면만 찍으므로 스크롤하지 않는다
#
# 종료 코드: 0 전 라우트 저장 / 1 일부 라우트 실패(로드 실패·JS 오류·리다이렉트 — 그 화면은 대조 대상이 아니라 결함) / 2 미실행
#   참조 없음·크기 불일치는 종료 코드에 넣지 않는다 — 대조 재료의 상태지 렌더의 결함이 아니다. 출력에 남긴다.
#   **최종 경로가 요청 라우트와 다르면 실패다** (이슈 #16) — 세션 없이 인증 뒤 화면을 찍으면 미들웨어가
#   되돌린 랜딩이 그 슬러그로 저장돼, 엉뚱한 화면끼리의 대조가 성공으로 남는다. 잘못된 그림은 재료가 아니다.
#
# 왜 필요한가:
#   "구현 완료"가 Figma 와 대조된 적 없이 선언됐다 — tsc·fe-check·e2e-check 전부 초록불인
#   채로 radius·간격·헤더 높이가 Figma 와 달랐다 (moviepedia2 실측). 대조하려면 **같은
#   viewport** 의 렌더 이미지가 있어야 하고, 그 viewport 를 손으로 맞추는 일은 매번 생략된다.
#
# 무엇을 하지 않는가:
#   - 대조(픽셀 diff)·판정 — 두 이미지를 읽는 구현자·design-comparer 가 비교하고, 최종은 사람이다 (ADR 0016·0027).
#     힌트는 차이 위치만 낸다: 일치율을 내지 않고 종료 코드에 넣지 않는다 (스펙 0035)
#   - 서버 기동 — 떠 있는 서버에 붙는다. 없으면 미실행(2) + 안내 (남의 포트를 만지지 않는다)
#   - viewport 추측 — 없으면 미실행(2). 추측한 viewport 의 스크린샷은 대조 재료가 아니다
#   - 전체 페이지 캡처를 기본으로 두는 것 — Figma 프레임은 **고정 높이**라 대조 상대는 viewport
#     컷이다. 전체 페이지로 찍으면 `position:fixed` 요소(탭바·헤더)가 프레임 밖 좌표에 박혀
#     다른 그림이 된다 (실측: 375x812 fullPage 캡처에서 하단 고정 탭바가 이미지 중앙에 찍혔고,
#     그 이미지로 "일치" 판정이 났다). 필요하면 --full 로 켠다
#   - Figma 참조 이미지 — 그쪽은 오케스트레이터가 1-0b 에서 `_workspace/design-ref/` 에 고정한다
#
# 알아둘 것: dev 서버(next dev)는 좌하단에 Next 개발 배지("N")가 함께 찍힌다 (실측). 대조에서 그
#   배지는 무시한다 — 깨끗한 렌더가 필요하면 `e2e-check --keep`(프로덕션 산출물, 3311)에 붙는다.
#   `next dev` 는 대상의 AGENTS.md 에 자기 블록을 덧붙이기도 한다 — 이 스크립트의 변경이 아니다.
set -uo pipefail

HINTS_LIB="$(cd "$(dirname "$0")" && pwd)/render-hints.cjs"
DST="."; APP=""; NS_DIR="_workspace"; PKGDIR="."; ROUTES=""; VIEWPORT=""; BASEURL="http://localhost:3000"; OUT="_workspace/render"; REFDIR="_workspace/design-ref"; WAIT=800; FULL=0
COOKIES=""; STATE=""; MOTION=0; LSTORE=""; HIDES=""; SCREENH=""
SETTLE=0; LAYOUT=0; DIFFIMG=0; MASKS=""; COMPONENT=""; SAVESTATE=""
for a in "$@"; do
  case "$a" in
    --app=*)      APP="${a#--app=}" ;;
    --route=*)    ROUTES="$ROUTES,${a#--route=}" ;;
    --viewport=*) VIEWPORT="${a#--viewport=}" ;;
    --base=*)     BASEURL="${a#--base=}" ;;
    --out=*)      OUT="${a#--out=}" ;;
    --ref-dir=*)  REFDIR="${a#--ref-dir=}" ;;
    --wait=*)     WAIT="${a#--wait=}" ;;
    --full)       FULL=1 ;;
    --no-full)    FULL=0 ;;
    --cookie=*)   c="${a#--cookie=}"
                  case "$c" in
                    ?*=*) COOKIES="$COOKIES
$c" ;;
                    *) echo "미실행: --cookie 형식이 아니다 — NAME=VALUE. 받은 값: $c" >&2; exit 2 ;;
                  esac ;;
    --storage-state=*) STATE="${a#--storage-state=}" ;;
    --motion)     MOTION=1 ;;
    --local-storage=*) l="${a#--local-storage=}"
                  case "$l" in
                    ?*=*) LSTORE="$LSTORE
$l" ;;
                    *) echo "미실행: --local-storage 형식이 아니다 — KEY=VALUE. 받은 값: $l" >&2; exit 2 ;;
                  esac ;;
    --hide=*)     h="${a#--hide=}"
                  [ -n "$h" ] || { echo "미실행: --hide 에 CSS 셀렉터가 없다" >&2; exit 2; }
                  HIDES="$HIDES
$h" ;;
    --screen-height=*) SCREENH="${a#--screen-height=}"
                  printf '%s' "$SCREENH" | grep -qE '^[1-9][0-9]*$' || { echo "미실행: --screen-height 는 양의 정수다. 받은 값: $SCREENH" >&2; exit 2; } ;;
    --settle)     SETTLE=1 ;;
    --layout)     LAYOUT=1 ;;
    --diff-images) DIFFIMG=1 ;;
    --mask=*)     m="${a#--mask=}"
                  [ -n "$m" ] || { echo "미실행: --mask 에 CSS 셀렉터가 없다" >&2; exit 2; }
                  MASKS="$MASKS
$m" ;;
    --component=*) COMPONENT="${a#--component=}" ;;
    --save-state=*) SAVESTATE="${a#--save-state=}" ;;
    -h|--help)    sed -n '2,54p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)           echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)            DST="$a" ;;
  esac
done
# storage-state 는 호출자 작업 디렉토리 기준이다 — cd 전에 절대경로로 고정하고 실존을 본다
# (없는 파일을 조용히 넘기면 세션 없이 찍힌 그림이 재료가 된다 — 이 스크립트가 막으려는 그 사고다)
if [ -n "$STATE" ]; then
  case "$STATE" in /*|[A-Za-z]:[/\\]*) ;; *) STATE="$(pwd)/$STATE" ;; esac
  [ -f "$STATE" ] || { echo "미실행: --storage-state 파일이 없다 — $STATE" >&2; exit 2; }
fi
if [ -n "$SAVESTATE" ]; then
  case "$SAVESTATE" in /*|[A-Za-z]:[/\\]*) ;; *) SAVESTATE="$(pwd)/$SAVESTATE" ;; esac
fi
ROUTES="${ROUTES#,}"
[ -n "$ROUTES" ] || { echo "미실행: --route=<경로>@<WxH> 가 없다 — 어느 화면을 어느 viewport 로 찍을지는 지어내지 않는다." >&2; exit 2; }
if [ -n "$VIEWPORT" ] && ! printf '%s' "$VIEWPORT" | grep -qE '^[0-9]+x[0-9]+$'; then
  echo "미실행: --viewport 형식이 아니다 — <W>x<H> (예: 1440x900). 받은 값: $VIEWPORT" >&2; exit 2
fi

# 라우트@viewport 를 확정한다 — viewport 없는 라우트는 미실행이다 (기본값을 두지 않는다:
# Figma 프레임 크기와 다른 viewport 의 렌더는 대조 재료가 아니라 다른 화면이다)
SPECS=""
IFS=',' read -ra RARR <<< "$ROUTES"
for item in "${RARR[@]}"; do
  [ -n "$item" ] || continue
  # #이름 — 슬러그 override. 라우트의 `#` 는 프래그먼트라 서버에 가지 않으므로 구분자로 쓴다
  nm=""
  case "$item" in *#*) nm="${item##*#}"; item="${item%#*}" ;; esac
  if [ -n "$nm" ] && ! printf '%s' "$nm" | grep -qE '^[A-Za-z0-9_.-]+$'; then
    echo "미실행: --route 의 #이름 형식이 아니다 — 영숫자·_-. 만 쓴다. 받은 값: $nm" >&2; exit 2
  fi
  r="${item%%@*}"; v=""
  case "$item" in *@*) v="${item#*@}" ;; esac
  [ -n "$v" ] || v="$VIEWPORT"
  [ -n "$v" ] || { echo "미실행: '$r' 의 viewport 가 없다 — --route=$r@<WxH> 또는 --viewport=<WxH>. 크기는 12_design_spec.md 의 프레임 표에서 온다." >&2; exit 2; }
  printf '%s' "$v" | grep -qE '^[0-9]+x[0-9]+$' || { echo "미실행: '$r' 의 viewport 형식이 아니다 — <W>x<H>. 받은 값: $v" >&2; exit 2; }
  case "$r" in /*) ;; *) echo "미실행: 라우트는 / 로 시작한다 — 받은 값: $r" >&2; exit 2 ;; esac
  SPECS="$SPECS
$r|$v|$nm"
done

case "$OUT" in
  /*|[A-Za-z]:[/\\]*) ;;
  *) OUT_REL="$OUT" ;;
esac
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 2; }
# 여러 줄 스크립트는 `node -e` 인자로 넘기지 않는다. Windows 의 Volta node shim 이 여러 줄 인자를
# 잘라 스크립트가 중간에서 끊긴다 (#177). stdin 으로 받은 본문을 파일로 쓴 뒤 실행하고, require 가
# 대상 프로젝트의 node_modules 를 찾도록 파일은 현재 디렉토리의 _workspace/ 에 둔다.
node_script() {
  mkdir -p "$NS_DIR" || return 1
  local f="$PWD/$NS_DIR/.node-script.$$.$RANDOM.cjs" rc
  cat > "$f" || return 1
  node "$f" "$@"; rc=$?
  rm -f "$f"; return $rc
}

# 레이아웃·배선 확인 — e2e-check 와 같은 경계 (없는 도구를 지시하지 않는다, ADR 0015)
# 모노레포는 저장소 루트에서 돌리고 앱을 고른다: --app → 디자인 소스의 `대상 앱` → project.md `기본 앱`
# → 앱이 하나면 그 앱. Playwright 는 그 앱에서 찾고, 산출·참조 기본 위치는 루트 `_workspace/` 라
# design-check 가 보는 자리와 같다. 앱 디렉토리를 대상으로 넘기던 예전 호출도 그대로 돈다 (이슈 #192)
if [ -d apps ]; then
  if [ -z "$APP" ]; then
    APP="$(awk '/^## 디자인 소스$/ { s=1; next } s && /^## / { s=0 } s { print }' claude_docs/project.md 2>/dev/null \
      | sed -n 's/^| *대상 앱 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' | head -1 | tr -d ' ')"
    [ -n "$APP" ] || APP="$(sed -n 's/^| *기본 앱 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' claude_docs/project.md 2>/dev/null | head -1 | tr -d ' ')"
    if [ -z "$APP" ] && [ "$(ls apps 2>/dev/null | sed '/^$/d' | wc -l)" -eq 1 ]; then APP="$(ls apps)"; fi
    if [ -z "$APP" ]; then
      echo "미실행: 모노레포인데 찍을 앱을 모른다 — 알파벳 첫째 앱을 고르지 않는다 (이슈 #192)." >&2
      echo "        --app=<앱> 으로 지정하거나 project.md 에 '| 기본 앱 | \`<앱>\` |' 행을 둔다. 있는 앱: $(ls apps | tr '\n' ' ')" >&2
      exit 2
    fi
  fi
  [ -d "apps/$APP" ] || { echo "미실행: apps/$APP 가 없다. 있는 앱: $(ls apps 2>/dev/null | tr '\n' ' ')" >&2; exit 2; }
  BASE="apps/$APP"; PKGDIR="$BASE"; NS_DIR="$BASE/_workspace"
elif [ -n "$APP" ]; then
  echo "미실행: --app=$APP 를 받았지만 apps/ 가 없다 — 단일 앱 프로젝트는 --app 없이 찍는다." >&2; exit 2
elif [ ! -d services ] && [ -d src ] && { [ -d src/app ] || [ -d src/services ]; }; then BASE="src"
else BASE="."; fi
[ -d "$BASE/services" ] || { echo "미실행: $BASE/services 가 없다 — 이 골격의 프론트 프로젝트가 아니다" >&2; exit 2; }
command -v node >/dev/null 2>&1 || { echo "미실행: node 가 없다 — 브라우저 구동에 필요하다" >&2; exit 2; }
grep -q '"@playwright/test"' "$PKGDIR/package.json" 2>/dev/null || {
  echo "미실행: package.json 에 @playwright/test 가 없다 — E2E 배선이 없는 프로젝트다 (스크린샷도 같은 배선을 쓴다)." >&2
  echo "        신규 프로젝트는 /new-fe-project 의 E2E 옵트인, 기존 프로젝트는 conventions/frontend.md E2E 절의 배선 한 벌." >&2
  echo "        배선 전까지 대조는 사람이 브라우저를 같은 viewport 로 열어 한다 — '대조 미실행'이 아니라 '수동 대조'로 적는다." >&2
  exit 2
}
PW_PKG=""
for c in "$PKGDIR/node_modules/@playwright/test" node_modules/@playwright/test ../../node_modules/@playwright/test; do [ -d "$c" ] && PW_PKG="$c" && break; done
[ -n "$PW_PKG" ] || { echo "미실행: node_modules 에 @playwright/test 가 없다 — 의존성 설치가 먼저다 (npm install)." >&2; exit 2; }
BROWSER_OK=$(node_script 2>/dev/null <<'JS'
try { const { chromium } = require('@playwright/test');
      console.log(require('fs').existsSync(chromium.executablePath()) ? 'ok' : 'missing'); }
catch (e) { console.log('missing'); }
JS
)
[ "$BROWSER_OK" = "ok" ] || { echo "미실행: Playwright 크롬 바이너리가 없다 — 'npx playwright install chromium' 후 재실행한다." >&2; exit 2; }

# 서버 — 띄우지 않는다. 없으면 어디서 띄울지만 알려준다
BASEURL="${BASEURL%/}"
UP=$(node_script "$BASEURL" 2>/dev/null <<'JS'
const ac=new AbortController(); setTimeout(()=>ac.abort(),3000).unref();  // unref — 타이머가 프로세스를 붙잡으면 응답을 받아도 시한까지 기다린다
fetch(process.argv[2] + '/', {signal:ac.signal}).then(()=>console.log('up')).catch(()=>console.log('down'));
JS
)
[ "$UP" = "up" ] || {
  echo "미실행: $BASEURL 에 응답하는 FE 서버가 없다 — 이 스크립트는 서버를 띄우지 않는다." >&2
  echo "        dev 서버(npm run dev, 기본 3000)나 'e2e-check --keep'(3311, --base=http://localhost:3311) 을 띄운 뒤 재실행한다." >&2
  exit 2
}

mkdir -p "$OUT" || { echo "오류: 산출 디렉토리를 만들 수 없다 — $OUT" >&2; exit 2; }
OUT_ABS="$(cd "$OUT" && pwd)"
REF_ABS=""; [ -d "$REFDIR" ] && REF_ABS="$(cd "$REFDIR" && pwd)"
# 드라이버는 --out 이 어디든 **대상 프로젝트 안**(_workspace/)에 둔다 — node 의 require 는
# 스크립트 파일 위치에서 모듈을 찾으므로 프로젝트 밖(/tmp·다른 --out)에 두면 @playwright/test 를
# 못 찾는다 (e2e-check 와 같은 이유 — 첫 실측에서 --out=프로젝트 밖으로 바로 재현됐다).
mkdir -p "$NS_DIR"
DRIVER="$PWD/$NS_DIR/.render-shot.$$.driver.cjs"
ERRF="$PWD/$NS_DIR/.render-shot.$$.driver.err"
cat > "$DRIVER" <<'NODEEOF'
// argv: baseURL outDir waitMs full(1/0) specsFile refDir stateFile cookieFile optsFile — specsFile 의 각 행 "route|WxH|이름" 마다 지정 viewport 로 열어 PNG 를 저장한다.
// 세 번째 칸(이름)이 있으면 슬러그 대신 그것을 쓴다 — 같은 라우트가 쿼리로 갈릴 때 참조가 겹치지 않게 한다.
// 라우트를 argv 로 주지 않는 이유: Git Bash(MSYS)가 '/login' 같은 인자를 'C:/Program Files/Git/login' 으로
// 경로 변환해 node 에 넘긴다 (실측). 파일 경로 하나만 넘기면 변환돼도 그 파일이다.
// stateFile(Playwright storageState)·cookieFile(행마다 NAME=VALUE)은 세션 주입 통로다 (이슈 #16).
// 세션은 첫 라우트에만 파일에서 싣고, 이후 라우트는 직전 컨텍스트의 storageState 를 이어받는다 —
// 리프레시 토큰을 쓸 때마다 회전시키는 앱에서 같은 파일을 매번 실으면 둘째 라우트부터 폐기된
// 토큰으로 401 → 로그인 화면이 찍힌다 (이슈 #168). 파일 자체는 고치지 않는다.
// 관측치를 행으로 낸다 — 판정은 셸이 한다. 둘째 칸 i 는 specsFile 의 행 번호다: 같은 라우트를
// viewport 여럿으로 찍으면 라우트로는 행을 가를 수 없다 (이슈 #169 — 전부 첫 라우트 값으로 찍혔다):
//   S|i|route|WxH|file|status|jsErr           렌더 결과
//   R|i|route|finalPath                        최종 경로가 요청 라우트와 다르다 — 리다이렉트 (이슈 #16)
//   C|i|route|refWxrefH|renWxrenH|compareFile  참조가 있어 나란히 붙였다 (크기 비교는 셸)
//   G|i|route|kept|total|omittedCrops|hintDir  차이 힌트를 만들었다. 0건이어도 이 행이다
//   E|i|route|reason                           차이 힌트를 만들지 못했다. 종료 코드에 넣지 않는다
//   A|i|route|refH|renH|bandCount              높이가 달라 구역별 세로 오프셋을 맞춰 힌트를 만들었다
//   V|i|route|element|before|after             화면 높이 단위 요소가 긴 viewport 에서 늘어났다
//   N|i|route|refFile                          참조 없음 — 대조 재료가 반쪽이다
//   M|i|route|message                          로드·JS 오류 첫 줄, 또는 compose: 비교 이미지 실패
//   H|i|route|selector                         --hide 셀렉터가 아무것도 가리지 않았다
//   L|i|route|layoutFile                       DOM·CSS 측정을 남겼다 (--layout)
//   P|i|route|reason                           측정이나 overlay·difference 를 만들지 못했다. 종료 코드에 넣지 않는다
//   D|i|route|overlayFile|diffFile|note        overlay·difference 를 만들었다 (--diff-images)
// optsFile 행: 'motion' (애니메이션 유지) · 'L|KEY=VALUE' (localStorage) · 'H|셀렉터' (감출 요소) — 이슈 #170 · 'S|높이' (화면 높이)
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const [baseURL, outDir, waitMs, full, specsFile, refDir, stateFile, cookieFile, optsFile, hintsLib] = process.argv.slice(2);
const hintsApi = require(hintsLib);
const opts = (optsFile && fs.existsSync(optsFile)) ? fs.readFileSync(optsFile, 'utf8').split('\n').filter(Boolean) : [];
const motion = opts.includes('motion');
const lsItems = opts.filter((l) => l.startsWith('L|')).map((l) => { const kv = l.slice(2), j = kv.indexOf('='); return [kv.slice(0, j), kv.slice(j + 1)]; });
const hides = opts.filter((l) => l.startsWith('H|')).map((l) => l.slice(2));
const screenH = Number((opts.find((l) => l.startsWith('S|')) || 'S|0').slice(2));
const settle = opts.includes('settle'), layoutOn = opts.includes('layout'), diffOn = opts.includes('diff');
const masks = opts.filter((l) => l.startsWith('K|')).map((l) => l.slice(2));
const scope = (opts.find((l) => l.startsWith('C|')) || 'C|').slice(2);
const saveState = (opts.find((l) => l.startsWith('W|')) || 'W|').slice(2);
const layoutApi = layoutOn ? require(path.join(path.dirname(hintsLib), 'responsive-layout.cjs')) : null;
const specs = fs.readFileSync(specsFile, 'utf8').split('\n').filter(Boolean);
const cookies = (cookieFile && fs.existsSync(cookieFile))
  ? fs.readFileSync(cookieFile, 'utf8').split('\n').filter(Boolean).map((l) => {
      const i = l.indexOf('=');
      return { name: l.slice(0, i), value: l.slice(i + 1), url: baseURL };
    })
  : [];
const slug = (r) => (r === '/' ? 'root' : r.replace(/^\//, '').replace(/\//g, '-').replace(/[^A-Za-z0-9_.-]/g, '_'));
const dataUri = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
// 참조와 렌더를 한 장에 나란히 — 사람의 최종 육안과 LLM 라운드 판단이 같은 그림을 본다.
// 원본 크기 그대로(축소 없음) — 축소하면 1px 차이가 사라진다. 이미지는 data URI 로 박는다
// (about:blank 페이지에서 file:// 이미지는 막힌다).
async function compose(browser, refFile, renFile, outFile, vp) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#e5e7eb;font:12px/1.4 system-ui,sans-serif;color:#111}
    .wrap{display:inline-flex;gap:24px;padding:16px;align-items:flex-start}
    .col{display:flex;flex-direction:column;gap:6px}.col b{white-space:nowrap}
    img{display:block;outline:1px solid #9ca3af;background:#fff}</style></head><body><div class="wrap">
    <div class="col"><b>Figma 참조</b><img id="a" src="${dataUri(refFile)}"></div>
    <div class="col"><b>렌더 @${vp}</b><img id="b" src="${dataUri(renFile)}"></div></div></body></html>`;
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  const d = await page.evaluate(() => {
    const a = document.getElementById('a'), b = document.getElementById('b');
    return { aw: a.naturalWidth, ah: a.naturalHeight, bw: b.naturalWidth, bh: b.naturalHeight };
  });
  await page.setViewportSize({ width: Math.min(d.aw + d.bw + 16 * 2 + 24, 16000), height: Math.min(Math.max(d.ah, d.bh) + 16 * 2 + 24, 16000) });
  await page.screenshot({ path: outFile, fullPage: true });
  await ctx.close();
  return d;
}
// 차이 위치 힌트 — 재료일 뿐이라 실패해도 렌더 판정을 흔들지 않는다 (스펙 0035).
// 디코딩을 브라우저에 맡겨 대상 프로젝트에 이미지 라이브러리 의존성을 늘리지 않는다.
async function hints(browser, refFile, renFile, hintDir) {
  const P = hintsApi.PARAMS;
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  try {
    const page = await ctx.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8">');
    await page.addScriptTag({ content: ['computeRegions', 'alignRows', 'alignedCanvas'].map((n) => `window.${n}=${hintsApi[n].toString()};`).join('') });
    const res = await page.evaluate(async ({ refUri, renUri, P }) => {
      const load = (src) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => no(new Error('이미지 디코딩 실패')); m.src = src; });
      const [a, b] = await Promise.all([load(refUri), load(renUri)]);
      window.imgA = a; window.imgB = b;
      const w = a.naturalWidth, h = a.naturalHeight, rh = b.naturalHeight;
      const pixels = (m, mh) => { const c = document.createElement('canvas'); c.width = w; c.height = mh; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0); return g.getImageData(0, 0, w, mh).data; };
      const pa = pixels(a, h);
      let alignment = null;
      if (rh !== h) {
        const al = window.alignRows(pa, pixels(b, rh), w, h, rh, P);
        window.imgB = window.alignedCanvas(b, w, h, al.bands);
        alignment = { refHeight: h, renderHeight: rh, offsets: al.bands, unusedRenderRows: al.unusedRenderRows };
      }
      return { w, h, alignment, regions: window.computeRegions(pa, pixels(window.imgB, h), w, h, P) };
    }, { refUri: dataUri(refFile), renUri: dataUri(renFile), P });
    const plan = hintsApi.planCrops(res.regions, res.w, res.h, P);
    fs.mkdirSync(hintDir, { recursive: true });
    for (const r of plan.regions) {
      for (const c of r.crops) {
        const uri = await page.evaluate(({ c, sep }) => {
          const t = document.createElement('canvas'); t.width = c.w; t.height = c.h * 2 + sep;
          const g = t.getContext('2d');
          g.fillStyle = '#ff00ff'; g.fillRect(0, 0, t.width, t.height);
          g.drawImage(window.imgA, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h);
          g.drawImage(window.imgB, c.x, c.y, c.w, c.h, 0, c.h + sep, c.w, c.h);
          return t.toDataURL('image/png');
        }, { c, sep: P.sep });
        fs.writeFileSync(path.join(hintDir, c.file), Buffer.from(uri.split(',')[1], 'base64'));
      }
    }
    fs.writeFileSync(path.join(hintDir, 'regions.json'), JSON.stringify({
      frame: { w: res.w, h: res.h }, layout: 'reference-top-render-bottom', alignment: res.alignment, total: plan.total, omittedCrops: plan.omittedCrops, regions: plan.regions, others: plan.others,
    }, null, 2));
    return { kept: plan.regions.length, total: plan.total, omitted: plan.omittedCrops, alignment: res.alignment };
  } finally { await ctx.close(); }
}
// 사람이 겹쳐 보는 재료다. 높이 차이가 작으면 힌트와 같은 구역 오프셋을 쓰고, 크면 왼쪽 위 기준으로 겹치고 그 사실을 적는다
async function diffImages(browser, refFile, renFile, overlayFile, diffFile, maskRects) {
  const P = hintsApi.PARAMS;
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  try {
    const page = await ctx.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8">');
    await page.addScriptTag({ content: ['alignRows', 'alignedCanvas'].map((n) => `window.${n}=${hintsApi[n].toString()};`).join('') });
    const res = await page.evaluate(async ({ refUri, renUri, P, maskRects }) => {
      const load = (src) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => no(new Error('이미지 디코딩 실패')); m.src = src; });
      const [a, b] = await Promise.all([load(refUri), load(renUri)]);
      const w = a.naturalWidth, h = a.naturalHeight, rh = b.naturalHeight;
      const pixels = (m, mh) => { const c = document.createElement('canvas'); c.width = w; c.height = mh; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0); return g.getImageData(0, 0, w, mh).data; };
      let top = b, note = '';
      if (rh !== h && Math.abs(rh - h) <= P.maxHeightDelta) { top = window.alignedCanvas(b, w, h, window.alignRows(pixels(a, h), pixels(b, rh), w, h, rh, P).bands); note = `높이 ${h}·${rh}: 구역 오프셋을 맞췄다`; }
      else if (rh !== h) note = `높이 ${h}·${rh}: 왼쪽 위 기준으로 겹쳤다. 아래쪽은 밀렸을 수 있다`;
      const H = top === b ? Math.max(h, rh) : h;
      const draw = (mode, alpha) => {
        const t = document.createElement('canvas'); t.width = w; t.height = H;
        const g = t.getContext('2d');
        g.fillStyle = mode === 'difference' ? '#000' : '#fff'; g.fillRect(0, 0, w, H);
        g.drawImage(top, 0, 0);
        g.globalCompositeOperation = mode; g.globalAlpha = alpha;
        g.drawImage(a, 0, 0);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = mode === 'difference' ? '#000' : '#808080';
        for (const r of maskRects) g.fillRect(r.x, r.y, r.w, r.h);
        return t.toDataURL('image/png');
      };
      return { overlay: draw('source-over', 0.5), diff: draw('difference', 1), note };
    }, { refUri: dataUri(refFile), renUri: dataUri(renFile), P, maskRects });
    fs.writeFileSync(overlayFile, Buffer.from(res.overlay.split(',')[1], 'base64'));
    fs.writeFileSync(diffFile, Buffer.from(res.diff.split(',')[1], 'base64'));
    return res.note;
  } finally { await ctx.close(); }
}
(async () => {
  let browser;
  try { browser = await chromium.launch(); }
  catch (e) { console.log('LAUNCH=FAIL'); console.log('LAUNCHMSG=' + String(e.message).split('\n')[0].slice(0, 200)); return; }
  console.log('LAUNCH=OK');
  const session = Boolean(stateFile) || cookies.length > 0;
  let carried = null;
  for (const [i, spec] of specs.entries()) {
    const [route, vp, name] = spec.split('|');
    const base = name ? name : slug(route);
    const [w, h] = vp.split('x').map(Number);
    // 프레임이 화면보다 길면 화면 높이로 열어 전체 페이지를 찍는다 — 100dvh 가 프레임 높이로 늘어나지 않는다
    const onScreen = screenH > 0 && h > screenH;
    const fullShot = full === '1' || onScreen;
    const ctxOpts = { viewport: { width: w, height: onScreen ? screenH : h }, deviceScaleFactor: 1, reducedMotion: motion ? 'no-preference' : 'reduce' };
    if (carried) ctxOpts.storageState = carried;
    else if (stateFile) ctxOpts.storageState = stateFile;
    const ctx = await browser.newContext(ctxOpts);
    // 이어받은 상태에는 쿠키가 이미 들어 있다 — 다시 실으면 회전된 값을 원래 값으로 되돌린다
    if (!carried && cookies.length) await ctx.addCookies(cookies);
    // 앱 스크립트보다 먼저 돈다 — 팝업을 그릴지 정하는 첫 렌더가 이미 숨김 키를 본다.
    // about:blank 같은 문서에서는 localStorage 가 막혀 던지므로 삼킨다.
    if (lsItems.length) {
      await ctx.addInitScript((items) => {
        for (const [k, v] of items) { try { window.localStorage.setItem(k, v); } catch (e) { /* 저장소 없는 문서 */ } }
      }, lsItems);
    }
    const page = await ctx.newPage();
    let jsErr = 0, status = 0, first = '', saved = false, maskRects = [];
    page.on('pageerror', (e) => { jsErr++; if (!first) first = String(e.message).split('\n')[0].slice(0, 160); });
    const file = path.join(outDir, `${base}@${vp}.png`);
    try {
      const res = await page.goto(baseURL + route, { waitUntil: 'load', timeout: 30000 });
      status = res ? res.status() : 0;
      await page.waitForTimeout(Number(waitMs));
      if (fullShot) {
        // 화면에 들어올 때 나타나는 요소를 깨운다 — 한 화면씩 내려가 끝까지 갔다가 맨 위로 돌아온다
        await page.evaluate(async () => {
          const step = Math.max(window.innerHeight, 1);
          for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 150));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(300);
      }
      if (settle) {
        // 목록을 나중에 받는 화면이 빈 채로 찍히지 않게 한다. 폴링이 있으면 시간 초과로 넘어간다
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
        await page.evaluate(async () => {
          const pending = [...document.images].filter((m) => !m.complete).map((m) => new Promise((r) => { m.addEventListener('load', r, { once: true }); m.addEventListener('error', r, { once: true }); }));
          await Promise.race([Promise.all([document.fonts ? document.fonts.ready : null, ...pending]), new Promise((r) => setTimeout(r, 8000))]);
        }).catch(() => {});
      }
      for (const sel of hides) {
        const n = await page.evaluate((q) => {
          const els = document.querySelectorAll(q);
          els.forEach((el) => el.style.setProperty('display', 'none', 'important'));
          return els.length;
        }, sel).catch(() => 0);
        if (!n) console.log(['H', i, route, sel.replace(/\|/g, '/')].join('|'));
      }
      if (masks.length) {
        maskRects = await page.evaluate((qs) => qs.flatMap((q) => [...document.querySelectorAll(q)].map((e) => { const r = e.getBoundingClientRect(); return { selector: q, x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; })), masks).catch(() => []);
        const hit = new Set(maskRects.map((r) => r.selector));
        for (const q of masks) if (!hit.has(q)) console.log(['H', i, route, q.replace(/\|/g, '/')].join('|'));
      }
      await page.screenshot({ path: file, fullPage: fullShot, ...(masks.length ? { mask: masks.map((q) => page.locator(q)), maskColor: '#808080' } : {}) });
      saved = true;
      // 찍은 뒤에 재므로 그림은 바뀌지 않는다. 경고일 뿐이라 실패해도 렌더 판정에 넣지 않는다
      if (!onScreen && h > 1200) {
        const stretched = await page.evaluate(() => {
          const vh = window.innerHeight, found = [];
          for (const el of document.querySelectorAll('body *')) {
            const cs = getComputedStyle(el);
            if (parseFloat(cs.minHeight) !== vh && parseFloat(cs.height) !== vh) continue;
            const before = el.getBoundingClientRect().height, s = el.style, mh = s.minHeight, hh = s.height;
            s.minHeight = '0'; s.height = 'auto';
            const after = el.getBoundingClientRect().height;
            s.minHeight = mh; s.height = hh;
            if (before - after >= 100) found.push({ el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), before: Math.round(before), after: Math.round(after) });
            if (found.length >= 3) break;
          }
          return found;
        }).catch(() => []);
        for (const v of stretched) console.log(['V', i, route, String(v.el).replace(/\|/g, '/'), v.before, v.after].join('|'));
      }
      if (layoutOn) {
        try {
          const raw = await page.evaluate(layoutApi.collectLayout, { scope });
          raw.masked = maskRects;
          raw.fixedOnScroll = [];
          raw.bottomCover = [];
          if (!raw.scopeMissing && scope) await page.locator(scope).first().screenshot({ path: path.join(outDir, `${base}@${vp}.component.png`) }).catch((e) => console.log(['P', i, route, 'component: ' + String(e.message).split('\n')[0].slice(0, 120).replace(/\|/g, '/')].join('|')));
          if (!raw.scopeMissing && raw.scrollHeight > raw.viewport.height + 8) {
            await page.evaluate((y) => window.scrollTo(0, y), Math.floor((raw.scrollHeight - raw.viewport.height) / 2));
            await page.waitForTimeout(500);
            raw.fixedOnScroll = await page.evaluate(layoutApi.collectFixed);
            await page.screenshot({ path: path.join(outDir, `${base}@${vp}.scrolled.png`) });
            await page.evaluate((y) => window.scrollTo(0, y), raw.scrollHeight);
            await page.waitForTimeout(300);
            raw.bottomCover = await page.evaluate(layoutApi.collectBottomCover);
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          const lf = path.join(outDir, `${base}@${vp}.layout.json`);
          fs.writeFileSync(lf, JSON.stringify(raw, null, 1));
          console.log(['L', i, route, lf.replace(/\|/g, '/')].join('|'));
        } catch (e) { console.log(['P', i, route, 'layout: ' + String(e.message).split('\n')[0].slice(0, 160).replace(/\|/g, '/')].join('|')); }
      }
    } catch (e) { if (!first) first = 'goto: ' + String(e.message).split('\n')[0].slice(0, 160); }
    console.log(['S', i, route, vp, file.replace(/\|/g, '/'), status, jsErr].join('|'));
    // 최종 경로 ≠ 요청 라우트 — 미들웨어·클라이언트 라우터가 다른 화면으로 되돌렸다 (이슈 #16).
    // pathname 만 비교한다 — 쿼리·프래그먼트는 같은 화면의 상태다.
    if (saved) {
      try {
        const fin = new URL(page.url()).pathname;
        const want = route.split('?')[0] || '/';
        const norm = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
        if (norm(fin) !== norm(want)) console.log(['R', i, route, fin.replace(/\|/g, '/')].join('|'));
      } catch (e) { /* URL 파싱 실패 — 리다이렉트 판정 불가, 렌더 자체는 유효하다 */ }
    }
    if (first) console.log(['M', i, route, first.replace(/\|/g, '/')].join('|'));
    if (session) {
      try { carried = await ctx.storageState(); }
      catch (e) { /* 상태를 못 읽으면 다음 라우트는 직전에 이어받은 상태(없으면 파일)로 연다 */ }
    }
    await ctx.close();
    if (saved && refDir) {
      const refFile = path.join(refDir, `${base}.png`);
      if (fs.existsSync(refFile)) {
        const cmp = path.join(outDir, `${base}@${vp}.compare.png`);
        try {
          const d = await compose(browser, refFile, file, cmp, vp);
          console.log(['C', i, route, `${d.aw}x${d.ah}`, `${d.bw}x${d.bh}`, cmp.replace(/\|/g, '/')].join('|'));
          const hintDir = path.join(outDir, `${base}@${vp}.hints`);
          // 이전 실행의 크롭을 지금 렌더의 힌트로 오독하지 않게 먼저 지운다
          fs.rmSync(hintDir, { recursive: true, force: true });
          if (d.aw === d.bw && Math.abs(d.ah - d.bh) <= hintsApi.PARAMS.maxHeightDelta) {
            try {
              const g = await hints(browser, refFile, file, hintDir);
              console.log(['G', i, route, g.kept, g.total, g.omitted, hintDir.replace(/\|/g, '/')].join('|'));
              if (g.alignment) console.log(['A', i, route, g.alignment.refHeight, g.alignment.renderHeight, g.alignment.offsets.length].join('|'));
            } catch (e) { console.log(['E', i, route, String(e.message).split('\n')[0].slice(0, 160).replace(/\|/g, '/')].join('|')); }
          } else {
            console.log(['E', i, route, `폭이 다르거나 높이 차이가 ${hintsApi.PARAMS.maxHeightDelta}px 를 넘어 만들지 않는다 (리사이즈해 비교하지 않는다)`].join('|'));
          }
          if (diffOn) {
            if (d.aw !== d.bw) console.log(['P', i, route, `overlay·difference: 폭이 달라 만들지 않는다 (참조 ${d.aw} · 렌더 ${d.bw})`].join('|'));
            else {
              const ov = path.join(outDir, `${base}@${vp}.overlay.png`), df = path.join(outDir, `${base}@${vp}.diff.png`);
              try {
                const note = await diffImages(browser, refFile, file, ov, df, maskRects);
                console.log(['D', i, route, ov.replace(/\|/g, '/'), df.replace(/\|/g, '/'), note.replace(/\|/g, '/')].join('|'));
              } catch (e) { console.log(['P', i, route, 'overlay·difference: ' + String(e.message).split('\n')[0].slice(0, 160).replace(/\|/g, '/')].join('|')); }
            }
          }
        } catch (e) { console.log(['M', i, route, 'compose: ' + String(e.message).split('\n')[0].slice(0, 160).replace(/\|/g, '/')].join('|')); }
      } else {
        console.log(['N', i, route, refFile.replace(/\|/g, '/')].join('|'));
      }
    }
  }
  await browser.close();
  if (saveState && carried) fs.writeFileSync(saveState, JSON.stringify(carried));
})();
NODEEOF

echo "== 렌더 스크린샷: $(basename "$(pwd)") =="
echo "   서버 : $BASEURL"
echo "   산출 : ${OUT_REL:-$OUT_ABS}/ ($([ "$FULL" -eq 1 ] && echo '전체 페이지 — --full' || echo 'viewport 컷 = Figma 프레임'))"
if [ -n "$REF_ABS" ]; then echo "   참조 : $REFDIR/ — {슬러그}.png 가 있으면 나란히 붙인 .compare.png 를 함께 낸다"
else echo "   참조 : $REFDIR/ 없음 — 비교 이미지는 만들지 않는다 (오케스트레이터 1-0b 가 고정하는 자리)"; fi
echo "   기준 : conventions/frontend.md Figma 재현 규칙 절 (ADR 0027) — viewport = Figma 프레임 크기"
LSN=$(printf '%s\n' "$LSTORE" | grep -c .); HDN=$(printf '%s\n' "$HIDES" | grep -c .)
echo "   모션 : $([ "$MOTION" -eq 1 ] && echo '애니메이션 유지 — --motion' || echo 'reducedMotion=reduce (기본 — 애니메이션을 켜려면 --motion)')$([ "$FULL" -eq 1 ] && echo ' · 끝까지 스크롤 후 맨 위에서 찍는다')"
[ -n "$SCREENH" ] && echo "   화면 : 프레임이 ${SCREENH}px 보다 길면 그 높이로 열어 전체 페이지를 찍는다 (--screen-height)"
[ "$LSN" -gt 0 ] || [ "$HDN" -gt 0 ] && echo "   팝업 : localStorage ${LSN}건 · 감출 셀렉터 ${HDN}건"
echo

SPECF="$PWD/$NS_DIR/.render-shot.$$.routes"
printf '%s\n' "$SPECS" | sed '/^$/d' > "$SPECF"
# 쿠키도 파일로 넘긴다 — 라우트와 같은 이유(MSYS 인자 변환)에 더해 값이 argv·ps 에 남지 않는다
COOKF=""
if [ -n "$COOKIES" ]; then
  COOKF="$PWD/$NS_DIR/.render-shot.$$.cookies"
  printf '%s\n' "$COOKIES" | sed '/^$/d' > "$COOKF"
fi
# 모션·팝업 옵션도 파일로 넘긴다 — 셀렉터·값이 MSYS 인자 변환을 타지 않게 한다 (이슈 #170)
OPTF="$PWD/$NS_DIR/.render-shot.$$.opts"
{
  [ "$MOTION" -eq 1 ] && echo motion
  printf '%s\n' "$LSTORE" | sed '/^$/d; s/^/L|/'
  printf '%s\n' "$HIDES" | sed '/^$/d; s/^/H|/'
  [ -n "$SCREENH" ] && echo "S|$SCREENH"
  [ "$SETTLE" -eq 1 ] && echo settle
  [ "$LAYOUT" -eq 1 ] && echo layout
  [ "$DIFFIMG" -eq 1 ] && echo diff
  printf '%s\n' "$MASKS" | sed '/^$/d; s/^/K|/'
  [ -n "$COMPONENT" ] && echo "C|$COMPONENT"
  [ -n "$SAVESTATE" ] && echo "W|$SAVESTATE"
} > "$OPTF"
RAW=$(node "$DRIVER" "$BASEURL" "$OUT_ABS" "$WAIT" "$FULL" "$SPECF" "$REF_ABS" "$STATE" "$COOKF" "$OPTF" "$HINTS_LIB" 2>"$ERRF")
rm -f "$DRIVER" "$SPECF" "$OPTF" ${COOKF:+"$COOKF"}
if ! printf '%s\n' "$RAW" | grep -q '^LAUNCH=OK'; then
  LMSG=$(printf '%s\n' "$RAW" | sed -n 's/^LAUNCHMSG=//p')
  [ -n "$LMSG" ] || LMSG=$(grep -m1 -iE 'error' "$ERRF" 2>/dev/null | cut -c1-200)
  echo "미실행: 브라우저 기동 실패 — ${LMSG:-사유 불명 ($ERRF)}" >&2
  exit 2
fi
rm -f "$ERRF"

OKN=0; BADN=0; CMPN=0; NOREF=0
# 딸린 행(R·C·N·M)은 S 행의 번호 i 로 찾는다 — 라우트로 찾으면 같은 라우트의 다른 viewport 행을
# 집는다 (이슈 #169). 라우트를 grep 패턴에 넣지 않으므로 `?`·`.` 이 든 라우트도 안전하다.
while IFS='|' read -r tag i r v file status jserr; do
  [ "$tag" = "S" ] || continue
  msg=$(printf '%s\n' "$RAW" | grep "^M|$i|" | grep -v "^M|$i|[^|]*|compose: " | head -1 | cut -d'|' -f4-)
  rline=$(printf '%s\n' "$RAW" | grep "^R|$i|" | head -1)
  if [ "$status" = "0" ] || [ ! -f "$file" ]; then
    printf '  FAIL  %s @%s — 로드 실패 (%s)\n' "$r" "$v" "${msg:-응답 없음}"; BADN=$((BADN+1))
  elif [ "${jserr:-0}" -gt 0 ]; then
    printf '  FAIL  %s @%s — JS 오류 %s 건, 이미지는 남겼다 (%s) — 대조 전에 결함부터 고친다\n' "$r" "$v" "$jserr" "${msg:-}"; BADN=$((BADN+1))
  elif [ "$status" -ge 400 ]; then
    printf '  FAIL  %s @%s — HTTP %s (이미지: %s)\n' "$r" "$v" "$status" "$file"; BADN=$((BADN+1))
  elif [ -n "$rline" ]; then
    # 요청 라우트가 아니라 되돌려진 화면이 찍혔다 (이슈 #16) — 그 그림을 이 슬러그의
    # 재료로 남기면 엉뚱한 화면끼리의 대조가 성공으로 선언된다. 이미지는 남긴다 (진단용).
    printf '  FAIL  %s @%s — 리다이렉트: 최종 경로 %s (요청 라우트의 그림이 아니다 — 인증 뒤 화면이면 --cookie= 또는 --storage-state= 로 세션을 싣는다. 이미지: %s)\n' \
      "$r" "$v" "$(printf '%s' "$rline" | cut -d'|' -f4-)" "$file"; BADN=$((BADN+1))
  else
    printf '  SAVED %s @%s → %s\n' "$r" "$v" "$file"; OKN=$((OKN+1))
  fi
  # 참조 대조 재료 — 같은 렌더(i)의 C(붙임)/N(참조 없음) 행
  cline=$(printf '%s\n' "$RAW" | grep "^C|$i|" | head -1)
  nline=$(printf '%s\n' "$RAW" | grep "^N|$i|" | head -1)
  if [ -n "$cline" ]; then
    rdim=$(printf '%s' "$cline" | cut -d'|' -f4); ndim=$(printf '%s' "$cline" | cut -d'|' -f5); cfile=$(printf '%s' "$cline" | cut -d'|' -f6-)
    if [ "$rdim" = "$ndim" ]; then
      printf '        COMPARE 크기 일치 %s — %s\n' "$rdim" "$cfile"
    else
      printf '        COMPARE 크기 불일치 참조 %s ≠ 렌더 %s — %s (전체 layout·container 부터 본다)\n' "$rdim" "$ndim" "$cfile"
    fi
    CMPN=$((CMPN+1))
  elif [ -n "$nline" ]; then
    printf '        참조 없음 %s — 대조 불가. 오케스트레이터 1-0b(또는 사람 Export)가 그 파일을 고정한다\n' "$(printf '%s' "$nline" | cut -d'|' -f4-)"
    NOREF=$((NOREF+1))
  fi
  # 차이 힌트 — 재료의 상태라 종료 코드에 넣지 않는다 (스펙 0035)
  gline=$(printf '%s\n' "$RAW" | grep "^G|$i|" | head -1)
  eline=$(printf '%s\n' "$RAW" | grep "^E|$i|" | head -1)
  if [ -n "$gline" ]; then
    gkept=$(printf '%s' "$gline" | cut -d'|' -f4); gtotal=$(printf '%s' "$gline" | cut -d'|' -f5); gomit=$(printf '%s' "$gline" | cut -d'|' -f6); gdir=$(printf '%s' "$gline" | cut -d'|' -f7-)
    if [ "$gtotal" -eq 0 ]; then
      printf '        HINTS 힌트 영역 0건 — 일치를 뜻하지 않는다. 허용 오차 안의 차이는 표시되지 않으므로 비교 이미지도 읽는다 (%s)\n' "$gdir"
    else
      printf '        HINTS 영역 %s/%s건 — %s (크롭은 참조 위·렌더 아래, 읽을 곳을 고르는 재료이고 판정이 아니다)\n' "$gkept" "$gtotal" "$gdir"
      [ "$gomit" -eq 0 ] || printf '        주의  크롭 %s장을 상한으로 뺐다 — regions.json 의 좌표로 비교 이미지를 함께 본다\n' "$gomit"
    fi
  elif [ -n "$eline" ]; then
    printf '        HINTS 없음 — %s\n' "$(printf '%s' "$eline" | cut -d'|' -f4-)"
  fi
  aline=$(printf '%s\n' "$RAW" | grep "^A|$i|" | head -1)
  [ -n "$aline" ] && printf '        HINTS 높이 차이 참조 %s · 렌더 %s — 구역 %s곳의 세로 오프셋을 맞춰 계산했다. 좌표는 참조 기준이고 오프셋은 regions.json 의 alignment 에 있다 (리사이즈 없음)\n' \
    "$(printf '%s' "$aline" | cut -d'|' -f4)" "$(printf '%s' "$aline" | cut -d'|' -f5)" "$(printf '%s' "$aline" | cut -d'|' -f6)"
  printf '%s\n' "$RAW" | grep "^V|$i|" | while IFS='|' read -r _ _ _ vel vfrom vto; do
    printf '        주의  %s 가 화면 높이 단위로 %spx 까지 늘어났다 (내용 기준 %spx) — 프레임이 화면보다 길면 --screen-height=<화면 높이> 로 찍는다\n' "$vel" "$vfrom" "$vto"
  done
  printf '%s\n' "$RAW" | grep "^H|$i|" | cut -d'|' -f4- | while IFS= read -r hs; do
    printf '        주의  --hide=%s 가 아무것도 가리지 않았다 — 셀렉터를 확인한다 (팝업이 남았으면 그 그림은 대조 재료가 아니다)\n' "$hs"
  done
  lline=$(printf '%s\n' "$RAW" | grep "^L|$i|" | head -1)
  [ -n "$lline" ] && printf '        LAYOUT %s\n' "$(printf '%s' "$lline" | cut -d'|' -f4-)"
  dline=$(printf '%s\n' "$RAW" | grep "^D|$i|" | head -1)
  [ -n "$dline" ] && printf '        DIFF %s %s\n' "$(printf '%s' "$dline" | cut -d'|' -f4)" "$(printf '%s' "$dline" | cut -d'|' -f6-)"
  printf '%s\n' "$RAW" | grep "^P|$i|" | cut -d'|' -f4- | while IFS= read -r pm; do printf '        주의  %s\n' "$pm"; done
  cm=$(printf '%s\n' "$RAW" | grep "^M|$i|[^|]*|compose: " | head -1 | cut -d'|' -f4-)
  [ -n "$cm" ] && printf '        비교 이미지 실패 — %s\n' "$cm"
done <<EOF
$RAW
EOF

echo
echo "== 결과: 저장 $OKN / 실패 $BADN / 비교 이미지 ${CMPN:-0} / 참조 없음 ${NOREF:-0} =="
echo "다음: .compare.png(있으면) 또는 렌더 PNG 와 $REFDIR/{슬러그}.png 를 나란히 읽고 .hints/ 크롭을 원본 배율로 읽어 비교한다 — 차이는"
echo "      layout → container → position → spacing → typography → color/border/shadow → icon/image → pixel"
echo "      순으로 고치고 다시 찍는다. 이 스크립트는 판정하지 않는다 (최종 판정은 사람 — ADR 0016·0027)."
[ "$BADN" -eq 0 ] && exit 0
exit 1
