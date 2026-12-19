#!/usr/bin/env bash
# Figma 대조를 **했는가**를 판정한다 — 일치하는가는 판정하지 않는다 (ADR 0031).
#
# 사용법: design-check.sh [<프로젝트>] [--app=<앱>] [--ref-dir=<경로>] [--render-dir=<경로>] [--route=<라우트,…>] [--json=<파일>]
#   --app=<앱>            모노레포(apps/*)에서 판정할 앱 (기본: 디자인 소스 절의 `대상 앱` → project.md `기본 앱` → 앱이 하나면 그 앱)
#   --ref-dir=<경로>      Figma 참조 PNG 위치 (기본 _workspace/design-ref)
#   --render-dir=<경로>   렌더 스크린샷 위치 (기본 _workspace/render)
#   --json=<파일>         판정 결과를 JSON 으로 (0/1 에서만 쓴다. 미실행(2)에는 쓰지 않는다)
#   --route=<라우트,…>    화면↔노드 표에서 그 라우트의 행만 판정한다 (반복·쉼표 가능, 동적 구간 이름은 무관).
#                         '일부 판정'으로 표시하고 라우트 커버리지 경고는 내지 않는다. 표에 없는 라우트는 FAIL (이슈 #170)
#
# 모노레포(apps/*)에서 디자인 소스는 앱 하나의 것이다 — 절의 `| 대상 앱 | <앱> |` 행이 그 앱을
# 정한다. 구현 화면(`app/**/page.tsx`)·토큰 파일·에셋은 그 앱 아래에서 찾고, `--app` 이 대상 앱과
# 다르면 판정 밖(2)이다. 루트 `app/` 만 보던 때는 디자인이 없는 앱(back-office)의 작업에도
# 다른 앱(front-office)의 등록 라우트 전부가 참조 부재 FAIL 로 나왔다 (이슈 #144).
#
# 종료 코드: 0 전 판정 통과 / 1 결함 / 2 미실행(`## 디자인 소스` 절이 없다 — 판정 대상 없음)
#
# 옵트인이다. `claude_docs/project.md` 에 `## 디자인 소스` 절이 없으면 **미실행(2)** 이다 —
# 디자인 소스가 없는 프로젝트에 상시 빨간불을 켜지 않는다 (`code-connect-check` 와 같은 선).
#
# 판정 (전부 파일 실존·PNG 헤더의 숫자 비교 — 픽셀을 보지 않는다):
#   N  노드 id 가 형식(`12-34`·`12:34`)이다 — `S-04` 같은 화면 번호는 노드가 아니다.
#      link-design 은 거부하지만 손으로 넣은 행은 그 관문을 지나지 않는다
#   R  등록된 라우트마다 참조 PNG `design-ref/{슬러그}.png` 가 실존한다 (이름이 슬러그가 아닌
#      후보가 있으면 mv 를 안내한다 — 이름이 어긋나면 render-shot 이 못 찾아 대조가 조용히 빠진다)
#   P  참조 파일이 실제 PNG 다 (시그니처) — 확장자만 png 인 것을 거른다
#   V  렌더 `render/{슬러그}@{W}x{H}.png` 가 있고, 그 **WxH 가 참조 PNG 크기와 같다**.
#      다르면 프레임과 다른 viewport 로 찍은 것이거나 참조가 프레임 export 가 아니다
#      (실측: 참조가 Figma 웹앱 브라우저 통짜 스크린샷 1920 폭, 렌더는 추측 viewport 375x812)
#   F  `프레임` 열이 등록돼 있으면 참조 PNG 크기가 그 값과 같다 — 등록이 있을 때만 판정한다
#   C  참조·렌더가 둘 다 있으면 `.compare.png` 가 있다 — 없으면 붙여 본 적이 없다
#   S  렌더가 화면 소스보다 새것이다 — 그 라우트 디렉토리 파일이 렌더 이후 바뀌었으면
#      낡은 재료다 (이슈 #55: 직전 슬라이스의 참조·렌더가 그대로면 이번 슬라이스를
#      판정하지 않고 PASS 했다 — '대조했는가'가 아니라 '언젠가 대조한 적 있는가'였다)
#   W  태블릿·모바일 — 행 안의 `T `노드` WxH` · `M `노드` WxH` 표기가 있으면, PC 참조명에서 끝의
#      `__desktop` 을 떼고 `__tablet`·`__mobile` 을 붙인 참조에 P·F·V·C·S 를 따로 돌린다(PC FAIL 과
#      무관). 렌더는 `render-shot.sh --route=<라우트>@<WxH>#<폭별 참조명>`. 참조가 없으면 'T·M 미대조'
#      경고다 — PC 한 장만 대조하던 때 T·M 간격 차이 세 곳이 게이트를 통과했다 (스펙 0026 · 이슈 #180)
#   T  토큰 파일(`app/globals.css` 등)에서 **선언 블록 밖의 규칙 본문**에 색 리터럴이 없다.
#      규격이 화면 CSS 로 흩어지면 화면마다 값이 갈린다 (실측: 0건 vs 166건)
#
# **아직 만들지 않은 화면은 판정하지 않는다.** 등록은 디자인 전체를 미리 적는 것이 정상이고
# (실측: 15 화면 등록 / 6 화면 구현), 구현되지 않은 화면까지 빨간불로 세면 게이트가 상시 빨강이
# 돼 통째로 무시된다 (ADR 0019 가 Tier 를 가른 자리). 판정 대상은 `app/**/page.tsx` 가 있는
# 라우트뿐이다 — 화면이 생기는 순간 자동으로 판정 대상이 된다.
#
# 라우트가 쿼리 상태로 갈리면(`/search` 와 `/search?q=`) 슬러그가 같아 참조가 하나만 붙는다.
# 그때는 행 어디든 백틱으로 참조 파일명을 적으면(`` `search-results.png` ``) 그것을 쓴다 —
# render-shot 의 `--route=…#<이름>` 과 같은 이름을 적는다.
#
# 경고로만 남기는 것 (판정하지 않는다 — 오탐이 쌓인 게이트는 통째로 무시된다, ADR 0019):
#   - 라우트 커버리지: `app/**/page.tsx` 중 화면↔노드 표에 없는 것. 만드는 중일 수 있다
#   - 에셋: 에셋 고정 위치가 비어 있는데 아이콘 라이브러리가 의존성에 있다 (아이콘 교체 의심)
#
# 판정하지 않는 것:
#   - **일치 여부(픽셀 diff)** — 두 이미지를 읽는 것은 LLM(라운드)·사람(최종)이다 (ADR 0016·0027).
#     기준 이미지 보관·허용 오차 정책이 없는 채로 기계화하면 폰트·안티앨리어싱으로 거짓 FAIL 이 난다
#   - Figma 원본이 바뀌었는가 — 네트워크·MCP 밖이다. `design-ref/` 는 휘발이고 1-0b 재실행이 덮는다
#   - **토큰의 값이 Figma 와 같은가**(T) — 선언 안에 있는지만 본다. 값이 맞는지는 MCP 실측이고,
#     shadcn 기본 팔레트를 그대로 둔 채 선언만 채워도 이 판정은 통과한다 (감사 F10 의 자리다)
set -uo pipefail

DST="."; REFDIR="_workspace/design-ref"; RENDIR="_workspace/render"; JSON_OUT=""; APP=""; RFILTER=""
for a in "$@"; do
  case "$a" in
    --app=*)        APP="${a#--app=}" ;;
    --ref-dir=*)    REFDIR="${a#--ref-dir=}" ;;
    --render-dir=*) RENDIR="${a#--render-dir=}" ;;
    --json=*)       JSON_OUT="${a#--json=}" ;;
    --route=*)      RFILTER="$RFILTER,${a#--route=}" ;;
    -h|--help)      sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)             echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)              DST="$a" ;;
  esac
done

# 게이트 장부 자체 적재 (ADR h0140) — 어떻게 불리든 이 실행이 장부에 한 줄 남는다.
# cd 전에 읽는다(상대 경로로 불렸을 때 스크립트 위치를 잃지 않으려는 것). 라이브러리가 없는
# 부분 설치에서는 적재 없이 판정만 한다.
_GL_DIR="${BASH_SOURCE[0]//\\//}"; case "$_GL_DIR" in */*) _GL_DIR="${_GL_DIR%/*}" ;; *) _GL_DIR=. ;; esac
. "$_GL_DIR/../../graph-check/lib/gate-ledger.sh" 2>/dev/null \
  || { gate_ledger_arm() { :; }; gate_ledger_disarm() { :; }; gate_ledger_emit() { :; }; gate_ledger_item() { :; }; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 2; }
gate_ledger_arm design-check PASS FAILN SKIPN
PM="claude_docs/project.md"
[ -f "$PM" ] || { echo "미실행: $PM 이 없다 — 하네스가 설치된 프로젝트가 아니다" >&2; exit 2; }
grep -q '^## 디자인 소스' "$PM" || {
  echo "미실행: $PM 에 '## 디자인 소스' 절이 없다 — 판정 대상이 없다." >&2
  echo "        등록은 /link-design 이다 (ADR 0021). 등록 전까지 디자인 대조는 판정 밖이다." >&2
  exit 2
}

PASS=0; FAILN=0; SKIPN=0; FAILED=""; JSON_CHECKS=""; CUR_SEC="design"; NOFRAME=""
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
skip(){ printf '  WARN  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"
        SKIPN=$((SKIPN+1)); jadd skip "$1" "${2:-}"; }
write_json() {
  [ -n "$JSON_OUT" ] || return 0
  { printf '{\n  "tool": "design-check",\n  "target": "%s",\n' "$(jesc "$(pwd)")"
    printf '  "scope": "%s",\n' "$(jesc "${SCOPE:-full}")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n' "$PASS" "$FAILN" "$SKIPN"
    printf '  "checks": [%s\n  ],\n  "exit": %d\n}\n' "${JSON_CHECKS%,}" "$1"
  } > "$JSON_OUT"; echo; echo "  보고  $JSON_OUT (--json)"
}

# 슬러그 — render-shot.sh 의 규칙과 **같아야 한다**. 어긋나면 참조를 영영 못 찾는다.
slugify() {
  case "$1" in /) printf 'root'; return ;; esac
  printf '%s' "${1#/}" | tr '/' '-' | sed 's/[^A-Za-z0-9_.-]/_/g'
}

# PNG IHDR — 시그니처 8바이트 뒤 오프셋 16 에 width(4) height(4), big-endian.
# 의존성을 늘리지 않는다 (od 는 coreutils — Git Bash 에도 있다).
png_dim() {
  f="$1"
  [ -f "$f" ] || return 0
  sig="$(od -An -tx1 -N8 "$f" 2>/dev/null | tr -d ' \n')"
  [ "$sig" = "89504e470d0a1a0a" ] || return 0
  set -- $(od -An -tu1 -j16 -N8 "$f" 2>/dev/null)
  [ $# -eq 8 ] || return 0
  printf '%sx%s' "$(( $1*16777216 + $2*65536 + $3*256 + $4 ))" "$(( $5*16777216 + $6*65536 + $7*256 + $8 ))"
}

# ── 절 파싱 ──────────────────────────────────────────────────────
# 화면↔노드 표의 행에서 라우트·노드를 뽑고, 어느 열이든 WxH 가 있으면 프레임으로 읽는다
# (열 구성이 3열/4열로 갈려도 같은 규칙으로 읽힌다).
SEC="$(awk '/^## 디자인 소스$/ { s=1; next } s && /^## / { s=0 } s { print }' "$PM")"
ASSETS="$(printf '%s\n' "$SEC" | sed -n 's/^| *에셋 고정 위치 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' | head -1 | sed 's#/*$##' | tr -d ' ')"
TARGET_APP="$(printf '%s\n' "$SEC" | sed -n 's/^| *대상 앱 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' | head -1 | tr -d ' ')"
ROWS="$(printf '%s\n' "$SEC" \
  | awk '/^### 화면 ↔ 노드/ { s=1; next } s && /^### / { s=0 } s && /^\|/ { print }' \
  | grep -v '^| *라우트' | grep -v '^|[ :-]*|[ :-]*|')"

# 앱 루트 — 모노레포면 디자인 소스가 속한 앱 하나다. 앱을 모르면 판정하지 않는다:
# 아무 앱이나 고르면 디자인 없는 앱에 빨간불이 켜지거나 같은 라우트(/login)를 다른 앱의
# 참조와 대조한다 (이슈 #144).
AR="."
if [ -d apps ]; then
  if [ -n "$TARGET_APP" ] && [ -n "$APP" ] && [ "$APP" != "$TARGET_APP" ]; then
    echo "미실행: 디자인 소스는 $TARGET_APP 의 것이다 — $APP 는 디자인 대조 판정 밖이다." >&2
    exit 2
  fi
  [ -n "$APP" ] || APP="$TARGET_APP"
  # 대상 앱이 없으면 project.md 의 `기본 앱`, 그것도 없으면 앱이 하나일 때만 그 앱이다 (이슈 #192 —
  # 대상 앱 행이 생기기 전(#144)에 등록한 프로젝트는 --app 없이는 늘 미실행이었다)
  [ -n "$APP" ] || APP="$(sed -n 's/^| *기본 앱 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' "$PM" | head -1 | tr -d ' ')"
  if [ -z "$APP" ] && [ "$(ls apps 2>/dev/null | sed '/^$/d' | wc -l)" -eq 1 ]; then APP="$(ls apps)"; fi
  if [ -z "$APP" ]; then
    echo "미실행: 모노레포인데 디자인 소스가 어느 앱의 것인지 모른다 — 판정할 앱을 고르지 않는다." >&2
    echo "        /link-design … --app=<앱> 으로 '대상 앱' 을 등록하거나, project.md 에 '| 기본 앱 | \`<앱>\` |' 행을 두거나, --app=<앱> 으로 지정한다. 있는 앱: $(ls apps 2>/dev/null | tr '\n' ' ')" >&2
    exit 2
  fi
  [ -d "apps/$APP" ] || { echo "미실행: apps/$APP 가 없다. 있는 앱: $(ls apps 2>/dev/null | tr '\n' ' ')" >&2; exit 2; }
  AR="apps/$APP"
elif [ -n "$APP" ]; then
  echo "미실행: --app=$APP 를 받았지만 apps/ 가 없다 — 단일 앱 프로젝트는 --app 없이 판정한다." >&2
  exit 2
fi
inapp() { if [ "$AR" = "." ]; then printf '%s' "$1"; else printf '%s/%s' "$AR" "$1"; fi; }

# 구현된 라우트 — `app/**/page.tsx` 가 있는 것만 판정 대상이다. 라우트 그룹 `(main)` 은 URL 에
# 없으므로 지우고, 동적 구간 `[id]`·`[movieId]` 는 이름이 등록과 갈리므로 `[]` 로 정규화한다.
norm_route() { printf '%s' "$1" | sed -e 's#\[[^]/]*\]#[]#g' -e 's#?.*$##' -e 's#/$##'; }
BUILT=""; BUILTMAP=""
APPDIR="$(inapp app)"
if [ -d "$APPDIR" ]; then
  for p in $(find "$APPDIR" -name 'page.tsx' -not -path '*/node_modules/*' 2>/dev/null | sort); do
    r="$(printf '%s' "${p#"$APPDIR"}" | sed -e 's#/page\.tsx$##' -e 's#/([^/]*)##g')"
    [ -n "$r" ] || r="/"
    BUILT="$BUILT
$(norm_route "$r")"
    BUILTMAP="$BUILTMAP
$(norm_route "$r")|$p"
  done
fi

# 판정 범위 (이슈 #170) — 라우트 하나만 다시 보려고 판정기를 우회하지 않게 한다
RFILTER="$(printf '%s' "${RFILTER#,}" | tr ',' '\n' | sed '/^$/d')"
RWANT=""; SCOPE=""
if [ -n "$RFILTER" ]; then
  RWANT="$(printf '%s\n' "$RFILTER" | while IFS= read -r x; do norm_route "$x"; echo; done | sed '/^$/d' | sort -u)"
  SCOPE="route=$(printf '%s\n' "$RFILTER" | paste -sd, -)"
fi
RHIT=""

echo "== 디자인 대조 판정: $(basename "$(pwd)") =="
[ "$AR" = "." ] || echo "   앱   : $APP"
[ -n "$SCOPE" ] && echo "   범위 : 일부 판정 — $SCOPE (전체 판정이 아니다)"
echo "   기준 : conventions/frontend.md Figma 재현 규칙 절 (ADR 0027) — '대조했는가'만 판정한다"
echo "   참조 : $REFDIR/{슬러그}.png   렌더 : $RENDIR/{슬러그}@{WxH}.png"
echo

# 재료가 `_workspace_prev/` 에만 있으면 팀 Phase 0 회전이 옮긴 것이다 — 이번 작업의 결함이 아니라
# 누적 인벤토리를 잃은 것이라 다시 만들라는 안내는 틀린 처방이다 (mnalist-demo-web 실측).
rotated() {
  case "$1" in _workspace/*) [ -f "_workspace_prev/${1#_workspace/}" ] && printf '%s' "_workspace_prev/${1#_workspace/}" ;; esac
}
rotated_hint() {
  printf '%s' "_workspace_prev/${1#_workspace/} 에 있다 — 새 실행 회전이 옮겼다. cp -rnp _workspace_prev/${1#_workspace/}/. $1/ 로 되돌리고 다시 판정한다 (-n: 이번 실행 재료를 덮지 않는다. -p: 수정 시각을 지켜야 S 판정이 낡은 렌더를 잡는다)"
}

# 참조 한 장의 판정 P·F·V·C·S — PC 와 태블릿·모바일(T·M)이 같은 판정을 탄다 (스펙 0026).
# $1 라우트  $2 표시 접두(PC 는 빈 값, 폭이면 ' [T]' 처럼)  $3 참조 경로  $4 등록 프레임(없으면 빈 값)
# $5 슬러그(렌더·비교 파일명)  $6 render-shot 의 #이름 접미(PC 는 빈 값 — 종전 안내 문구 유지)
judge_ref() {
  jr_route="$1"; jr_tag="$2"; jr_ref="$3"; jr_frame="$4"; jr_slug="$5"; jr_hash="$6"
  # P — 진짜 PNG 인가
  jr_dim="$(png_dim "$jr_ref")"
  if [ -z "$jr_dim" ]; then
    GL_ITEM="참조가 PNG 가 아니다" bad "$jr_route$jr_tag — 참조가 PNG 가 아니다: $jr_ref" "확장자만 png 다. Figma 프레임 export 로 다시 만든다"
    return
  fi
  # F — 등록된 프레임 크기와 대조 (등록이 있을 때만)
  if [ -n "$jr_frame" ] && [ "$jr_frame" != "$jr_dim" ]; then
    GL_ITEM="참조 크기가 등록 프레임과 다르다" bad "$jr_route$jr_tag — 참조 크기가 등록 프레임과 다르다 (참조 $jr_dim ≠ 프레임 $jr_frame)" "프레임 export 가 아니거나(캔버스·패널이 함께 찍혔다) 등록 값이 낡았다"
    return
  fi
  # V — 렌더가 같은 크기로 있는가
  jr_shot="render-shot.sh --route=$jr_route@$jr_dim$jr_hash"
  jr_ren="$RENDIR/$jr_slug@$jr_dim.png"
  if [ ! -f "$jr_ren" ]; then
    jr_other="$(ls "$RENDIR" 2>/dev/null | grep -E "^$jr_slug@[0-9]+x[0-9]+\.png$" | head -1)"
    if [ -n "$jr_other" ]; then
      jr_odim="$(printf '%s' "$jr_other" | sed -n 's/^.*@\([0-9]*x[0-9]*\)\.png$/\1/p')"
      GL_ITEM="렌더 viewport 가 참조와 다르다" bad "$jr_route$jr_tag — 렌더 viewport 가 참조와 다르다 (렌더 $jr_odim ≠ 참조 $jr_dim)" "프레임과 다른 viewport 의 렌더는 대조 재료가 아니라 다른 화면이다 — $jr_shot"
    elif [ -n "$(rotated "$jr_ren")" ]; then
      GL_ITEM="렌더 스크린샷이 없다" bad "$jr_route$jr_tag — 렌더 스크린샷이 없다: $jr_ren" "$(rotated_hint "$RENDIR")"
    else
      GL_ITEM="렌더 스크린샷이 없다" bad "$jr_route$jr_tag — 렌더 스크린샷이 없다: $jr_ren" "서버를 띄우고 $jr_shot 로 만든다 (viewport = 참조 프레임 크기)"
    fi
    return
  fi
  # C — 붙여 본 적이 있는가
  jr_cmp="$RENDIR/$jr_slug@$jr_dim.compare.png"
  if [ ! -f "$jr_cmp" ]; then
    GL_ITEM="비교 이미지가 없다" bad "$jr_route$jr_tag — 비교 이미지가 없다: $jr_cmp" "참조·렌더가 둘 다 있는데 나란히 붙인 적이 없다 — render-shot.sh 를 --ref-dir=$REFDIR 로 다시 돌린다"
    return
  fi
  # S — 신선도 (이슈 #55): 화면 소스가 렌더 이후 바뀌었으면 낡은 재료다. 직전 슬라이스의
  # 재료가 그대로 있으면 이번 슬라이스를 판정하지 않고 PASS 하던 자리 — 그 PASS 는
  # '대조했다'가 아니라 '언젠가 대조한 적 있다'다.
  jr_pgf="$(printf '%s\n' "$BUILTMAP" | awk -F'|' -v r="$(norm_route "$jr_route")" '$1==r {print $2; exit}')"
  if [ -n "$jr_pgf" ]; then
    jr_stale="$(find "$(dirname "$jr_pgf")" -maxdepth 1 -type f -newer "$jr_ren" 2>/dev/null | head -1)"
    if [ -n "$jr_stale" ]; then
      GL_ITEM="렌더가 화면 소스보다 낡았다" bad "$jr_route$jr_tag — 렌더가 화면 소스보다 낡았다: $jr_stale 가 렌더 이후 바뀌었다" "이번 변경을 대조한 적이 없다 — $jr_shot 로 다시 찍고 비교를 갱신한다 (이슈 #55)"
      return
    fi
  fi
  ok "$jr_route$jr_tag — 참조·렌더·비교 이미지 한 벌 ($7 @$jr_dim)"
}

# 행의 폭 표기 — `T `노드` WxH` · `M `노드` WxH` 의 첫 것 (스펙 0026). 출력 "노드|WxH"(크기 없으면 빈 값)
width_mark() {  # $1 = 행  $2 = T|M
  wm="$(printf '%s' "$1" | grep -oE "(^|[^A-Za-z0-9_])$2 \`[^\`]+\`( [0-9]{3,5}x[0-9]{3,5})?" | head -1)"
  [ -n "$wm" ] || return 0
  printf '%s|%s' "$(printf '%s' "$wm" | sed -n 's/.*`\([^`]*\)`.*/\1/p')" "$(printf '%s' "$wm" | grep -oE '[0-9]{3,5}x[0-9]{3,5}$')"
}
ROWN=0; TMMISS=""
while IFS= read -r line; do
  [ -n "$line" ] || continue
  ROUTE="$(printf '%s' "$line" | awk -F'|' '{print $2}' | tr -d ' `')"
  NODE="$(printf '%s' "$line"  | awk -F'|' '{print $3}' | tr -d ' `')"
  # 프레임 크기 — 100 이상의 두 수만 viewport 로 읽는다 (비고의 '2x3' 같은 비율을 거른다)
  FRAME="$(printf '%s' "$line" | grep -oE '[0-9]{3,5}x[0-9]{3,5}' | head -1)"
  # 참조 파일명 override — 행 어디든 백틱으로 적은 `*.png` (쿼리 상태로 슬러그가 겹칠 때)
  REFNAME="$(printf '%s' "$line" | grep -oE '`[A-Za-z0-9_.-]+\.png`' | head -1 | tr -d '`')"
  case "$ROUTE" in /*) ;; *) continue ;; esac
  ROWN=$((ROWN+1))
  if [ -n "$RWANT" ]; then
    printf '%s\n' "$RWANT" | grep -qxF "$(norm_route "$ROUTE")" || continue
    RHIT="$RHIT
$(norm_route "$ROUTE")"
  fi
  CUR_SEC="$ROUTE"
  SLUG="$(slugify "$ROUTE")"
  [ -n "$REFNAME" ] && SLUG="${REFNAME%.png}"
  REF="$REFDIR/$SLUG.png"

  # 아직 만들지 않은 화면은 판정하지 않는다 — 등록은 디자인 전체를 미리 적는 것이 정상이다
  if [ -n "$BUILT" ] && ! printf '%s\n' "$BUILT" | grep -qxF "$(norm_route "$ROUTE")"; then
    skip "$ROUTE — 화면 미구현 (app/**/page.tsx 없음)" "등록만 돼 있다. 화면이 생기면 자동으로 판정 대상이 된다"
    continue
  fi

  # N — 노드 id 형식
  if [ -z "$NODE" ] || [ "$NODE" = "-" ] || printf '%s' "$NODE" | grep -qE '미등록|미확인|TBD|TODO'; then
    skip "$ROUTE — 노드 미등록 ($NODE)" "그 화면의 Figma 프레임을 아직 모른다. 화면은 이미 있으므로 /link-design --map=$ROUTE=<노드id> 로 등록하고 참조를 고정한다"
    continue
  elif ! printf '%s' "$NODE" | grep -qE '^[0-9]+[-:][0-9]+$'; then
    GL_ITEM="노드 id 형식이 아니다" bad "$ROUTE — 노드 id 형식이 아니다: $NODE" "노드는 '12-34' 또는 '12:34' 다. 화면 번호(S-04)는 MCP 가 못 찾는다 — 틀린 등록이다"
    continue
  fi

  # 프레임 크기 미등록 수집 (이슈 #55) — 등록이 없으면 상류 프레임이 바뀌어도 F 판정이
  # 잡을 기준이 없다. 판정까지 간 구현 화면만 모아 경고 하나로 낸다.
  [ -n "$FRAME" ] || NOFRAME="$NOFRAME $ROUTE"

  # R — 참조 실존. 없어도 아래 T·M 판정은 돈다 (스펙 0026)
  if [ ! -f "$REF" ]; then
    CAND="$(ls "$REFDIR" 2>/dev/null | grep -iF "$(printf '%s' "$NODE" | tr ':' '-')" | head -1)"
    [ -n "$CAND" ] || CAND="$(ls "$REFDIR" 2>/dev/null | grep -iF "$SLUG" | grep -vE '__(tablet|mobile)\.png$' | head -1)"
    if [ -n "$CAND" ]; then
      GL_ITEM="참조 이름이 슬러그가 아니다" bad "$ROUTE — 참조 이름이 슬러그가 아니다: $CAND" "render-shot 은 '$SLUG.png' 만 찾는다 — mv '$REFDIR/$CAND' '$REF'"
    elif [ -n "$(rotated "$REF")" ]; then
      GL_ITEM="참조 PNG 가 없다" bad "$ROUTE — 참조 PNG 가 없다: $REF" "$(rotated_hint "$REFDIR")"
    else
      GL_ITEM="참조 PNG 가 없다" bad "$ROUTE — 참조 PNG 가 없다: $REF" "Figma 프레임($NODE)을 PNG 로 export 해 그 자리에 둔다 (오케스트레이터 1-0b 또는 사람 Export). 없으면 대조할 상대가 없다"
    fi
  else
    judge_ref "$ROUTE" "" "$REF" "$FRAME" "$SLUG" "" "$NODE"
  fi

  # T·M — 행에 표기가 있으면 폭별 참조를 PC 와 따로 판정한다 (스펙 0026). PC 가 FAIL 이어도 돈다.
  # 폭별 참조명은 PC 참조명에서 `__desktop` 을 떼고 `__tablet`·`__mobile` 을 붙인 것이다.
  WBASE="${SLUG%__desktop}"
  for W in T M; do
    MK="$(width_mark "$line" "$W")"
    [ -n "$MK" ] || continue
    WNODE="${MK%%|*}"; WFRAME="${MK#*|}"
    case "$W" in T) WSUF=tablet ;; M) WSUF=mobile ;; esac
    if ! printf '%s' "$WNODE" | grep -qE '^[0-9]+[-:][0-9]+$'; then
      GL_ITEM="노드 id 형식이 아니다" bad "$ROUTE [$W] — 노드 id 형식이 아니다: $WNODE" "노드는 '12-34' 또는 '12:34' 다. 화면 번호(S-04)는 MCP 가 못 찾는다 — 틀린 등록이다"
      continue
    fi
    WSLUG="${WBASE}__$WSUF"
    if [ -f "$REFDIR/$WSLUG.png" ]; then
      judge_ref "$ROUTE" " [$W]" "$REFDIR/$WSLUG.png" "$WFRAME" "$WSLUG" "#$WSLUG" "$WNODE"
    else
      TMMISS="$TMMISS $ROUTE[$W]"
    fi
  done
done <<EOF
$ROWS
EOF

if [ "$ROWN" -eq 0 ]; then
  echo "미실행: '### 화면 ↔ 노드' 에 등록된 라우트가 없다 — 판정 대상이 없다." >&2
  echo "        /link-design --map=/login=38-837 처럼 화면을 등록한 뒤 판정한다." >&2
  exit 2
fi

# 표에 없는 라우트는 오타다 — 판정 0건을 통과로 남기지 않는다 (이슈 #170)
if [ -n "$RWANT" ]; then
  CUR_SEC="scope"
  # for 로 돌리면 `[]` 가 glob 으로 읽힐 수 있다 — 행 단위로 읽는다
  RMISS="$(printf '%s\n' "$RWANT" | while IFS= read -r r; do printf '%s\n' "$RHIT" | grep -qxF "$r" || printf ' %s' "$r"; done)"
  [ -n "$RMISS" ] && GL_ITEM="화면↔노드 표에 없는 라우트를 골랐다" bad "화면↔노드 표에 없는 라우트를 골랐다:$RMISS" "라우트 오타를 확인한다 — 표의 라우트 열과 같은 값이어야 한다(동적 구간 이름·쿼리는 무관)"
fi

# ── 경고 T·M: 폭별 참조 부재 (스펙 0026) ─────────────────────────
CUR_SEC="tm-ref"
[ -n "$TMMISS" ] && skip "T·M 미대조 — 행에 태블릿·모바일 노드가 있는데 참조 PNG 가 없다:$TMMISS" "그 폭은 대조되지 않았다 — PC 참조명의 __desktop 을 __tablet·__mobile 로 바꾼 이름으로 $REFDIR/ 에 export 하면 PC 와 같은 판정을 받는다"

# ── 경고 0: 프레임 크기 미등록 (이슈 #55) ────────────────────────
CUR_SEC="frame-reg"
[ -n "$NOFRAME" ] && skip "프레임 크기 미등록:$NOFRAME" "화면↔노드 행 어디든 WxH(예 375x780)를 적으면 상류 프레임 변경(낡은 참조)을 F 판정이 잡는다 — 등록이 없으면 참조가 낡아도 크기만 맞으면 통과다"

# ── 경고 1: 라우트 커버리지 ──────────────────────────────────────
CUR_SEC="coverage"
# 범위를 좁힌 판정에서 나머지 화면의 미등록은 이번 판정의 몫이 아니다
if [ -n "$BUILT" ] && [ -z "$RWANT" ]; then
  REG="$(printf '%s\n' "$ROWS" | awk -F'|' '{print $2}' | tr -d ' `' | while IFS= read -r x; do [ -n "$x" ] && norm_route "$x" && echo; done)"
  MISS=""
  for r in $(printf '%s\n' "$BUILT" | sed '/^$/d' | sort -u); do
    printf '%s\n' "$REG" | grep -qxF "$r" || MISS="$MISS $r"
  done
  [ -n "$MISS" ] && skip "화면은 있는데 화면↔노드에 없다:$MISS" "그 화면들은 이 판정 밖이다 — 대조 대상이면 /link-design --map= 로 등록한다"
fi

# ── 경고 2: 에셋 고정 ────────────────────────────────────────────
CUR_SEC="assets"
if [ -n "$ASSETS" ] && [ "$AR" != "." ] && [ ! -d "$ASSETS" ]; then ASSETS="$(inapp "$ASSETS")"; fi
if [ -n "$ASSETS" ]; then
  if [ ! -d "$ASSETS" ] || [ -z "$(ls -A "$ASSETS" 2>/dev/null)" ]; then
    LIB="$(cat "$(inapp package.json)" package.json 2>/dev/null | grep -oE '"(lucide-react|react-icons|@heroicons/react|@tabler/icons-react)"' | tr -d '"' | sort -u | tr '\n' ' ')"
    [ -n "$LIB" ] && skip "에셋 고정 위치가 비어 있는데 아이콘 라이브러리가 있다: $LIB" \
      "$ASSETS/ 가 비었다 — Figma 아이콘을 라이브러리 아이콘으로 바꾸지 않았는지 본다 (icon 교체는 창의적 해석 금지 목록이다). 에셋 URL 은 만료되니 받아서 고정한다 (ADR 0021)"
  fi
fi

# ── 판정 T: 토큰 ────────────────────────────────────────────────
# `conventions/frontend.md` Figma 재현 규칙 절이 "같은 값의 토큰이 있으면 토큰으로 표기한다"를
# 못 박았는데 판정기가 없었다. 실측 대비가 갈랐다 — 한쪽은 색 리터럴이 전부 `@theme` 안(0건),
# 다른 쪽은 규칙 본문에 166건이 흩어져 화면마다 회색이 달랐다.
#
# **토큰 파일 "밖"을 세지 않는다.** 실측에서 그 규칙은 양쪽으로 틀렸다: 문제가 된 리터럴은
# 오히려 토큰 파일 **안**의 규칙 본문에 있었고(`.tab-bar{background:#171717f5}`), 토큰 파일 밖의
# 리터럴은 Figma 실측 그라디언트 12장·SVG 아이콘 fill 처럼 **정당한 것**이었다. 그래서 보는 것은
# 토큰 파일 안에서 **선언 블록(`@theme`·`:root`·`.dark`·`@utility` 등) 밖의 규칙 본문**이다.
CUR_SEC="tokens"
TOKCSS=""
for c in app/globals.css src/app/globals.css styles/globals.css app/global.css src/styles/globals.css; do
  c="$(inapp "$c")"
  [ -f "$c" ] && TOKCSS="$c" && break
done
if [ -z "$TOKCSS" ]; then
  skip "토큰 파일을 찾지 못했다" "$(inapp app/globals.css)·$(inapp src/app/globals.css)·$(inapp styles/globals.css) 중 어느 것도 없다 — 이 프로젝트의 토큰 자리를 모른다"
else
  AWKF="$(mktemp 2>/dev/null || echo "${TMPDIR:-/tmp}/design-check.$$.awk")"
  cat > "$AWKF" <<'AWKEOF'
# CSS 를 문자 단위로 훑어 토큰 선언 블록 밖의 규칙 본문만 낸다 — 한 줄에 규칙이 여러 개
# 붙어 있어도(손으로 minify 한 CSS) 선택자 경계를 잃지 않는다. 주석은 건너뛴다.
{ buf = buf $0 "\n" }
END {
  n = length(buf); depth = 0; istok = 0; sel = ""; body = ""; inc = 0; cur = ""
  for (i = 1; i <= n; i++) {
    c = substr(buf, i, 1); d = substr(buf, i, 2)
    if (inc) { if (d == "*/") { inc = 0; i++ }; continue }
    if (d == "/*") { inc = 1; i++; continue }
    if (c == "{") {
      depth++
      if (depth == 1) {
        s = sel; gsub(/[\n\t]/, " ", s); gsub(/  +/, " ", s); gsub(/^ +| +$/, "", s)
        istok = (s ~ /@theme|:root|\.dark|\[data-theme|@utility|@custom-variant|@font-face|@keyframes/) ? 1 : 0
        cur = s
      }
      sel = ""; continue
    }
    if (c == "}") {
      if (depth == 1 && !istok && body != "") print cur "\t" body
      if (depth == 1) { body = ""; istok = 0 }
      depth--; if (depth < 0) depth = 0
      sel = ""; continue
    }
    if (depth == 0) sel = sel c
    else if (!istok) body = body c
  }
}
AWKEOF
  HITS="$(awk -f "$AWKF" "$TOKCSS" 2>/dev/null | awk -F'\t' '{ s=$2
      while (match(s, /#[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]+|rgba?\([^)]*\)|oklch\([^)]*\)|hsla?\([^)]*\)/)) {
        print $1 " ← " substr(s, RSTART, RLENGTH); s = substr(s, RSTART+RLENGTH) } }')"
  rm -f "$AWKF"
  HN="$(printf '%s' "$HITS" | grep -c . 2>/dev/null)"
  if [ "${HN:-0}" -gt 0 ]; then
    GL_ITEM="토큰 선언 밖의 규칙 본문에 색 리터럴" bad "$TOKCSS — 토큰 선언 밖의 규칙 본문에 색 리터럴 ${HN}건" \
      "값이 화면 CSS 에 흩어지면 화면마다 회색이 갈린다. Figma 값은 @theme/:root 토큰으로 선언하고 규칙은 그 토큰을 참조한다 (conventions/frontend.md Figma 재현 규칙 절)"
    printf '%s\n' "$HITS" | head -10 | sed 's/^/          /'
    [ "$HN" -gt 10 ] && printf '          … 그리고 %d건 더\n' "$((HN-10))"
  else
    ok "$TOKCSS — 색 리터럴이 전부 토큰 선언 안에 있다"
  fi
fi

echo
echo "== 결과: 통과 $PASS / 실패 $FAILN / 경고 $SKIPN =="
[ -n "$SCOPE" ] && echo "범위: 일부 판정 — $SCOPE. 전체 판정이 아니다 — 머지 전 게이트는 범위 없이 돌린다"
if [ "$FAILN" -gt 0 ]; then
  echo "실패 항목:$FAILED"
  echo
  echo "이 판정은 '대조했는가'다. 전부 통과해도 **일치한다는 뜻이 아니다** — 비교 이미지를 읽는 것은"
  echo "사람·LLM 이다 (ADR 0016·0027)."
  write_json 1; exit 1
fi
[ "$PASS" -eq 0 ] && { echo "판정이 한 건도 완료되지 않았다 — 통과로 세지 않는다."; exit 2; }
echo "판정한 화면은 전부 대조 재료가 갖춰졌다."
echo
echo "주의: **일치 여부는 판정하지 않았다.** $RENDIR/{슬러그}@{WxH}.compare.png 를 읽어 차이를"
echo "      layout → container → position → spacing → typography → color/border/shadow → icon/image"
echo "      → pixel 순으로 본다. 최종 판정은 사람이다 (ADR 0016)."
write_json 0
exit 0
