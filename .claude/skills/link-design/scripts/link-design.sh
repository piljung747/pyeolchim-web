#!/usr/bin/env bash
# 프론트 프로젝트에 **디자인 소스(화면설계서)**를 등록한다.
#
# 사용법: link-design.sh <프론트-프로젝트> <피그마-URL|문서-경로> [옵션]
#   --map=<라우트>=<노드id>[,...]   화면 ↔ 노드 매핑 (예: /movies=12-34,/login=8-2)
#   --assets=<경로>                 에셋 고정 위치 (기본 public/design)
#   --app=<앱>                      모노레포(apps/*)에서 이 디자인이 속한 앱 (`대상 앱` 행)
#   --dry-run                       변경 없이 기록할 절만 출력
#
# 왜 필요한가:
#   하네스에서 피그마는 **끝에서 대조하는 수단으로만** 존재했다 — 스펙의
#   `수동: 피그마 … 와 대조`, ADR 0016 의 판정 경계. 앞에서 참조할 자리가 없어
#   "어느 피그마인가"를 세션마다 사람이 구두로 다시 알려줘야 했다. 페어 백엔드는
#   link-backend 가 절을 upsert 하는데 디자인은 그 대응물이 없었다 (ADR 0021).
#
# 등록이 대체하지 않는 것:
#   **규격 확정.** 소스를 아는 것과 토큰·간격·타이포·상태 변형을 확정한 것은 다르다.
#   추출은 메인/오케스트레이터 단계에서 하고 **확정 텍스트로 하달한다** — 로스터
#   서브에이전트는 도구 목록이 고정이라 MCP 를 못 부른다 (ADR 0021 결정 2).
#
# 규격을 파일로 복제하지 않는 이유:
#   추출본은 원본이 바뀌면 조용히 낡는다 — link-backend 가 백엔드 §5 를 복사하지
#   않는 이유와 같다. 만료돼 못 쓰게 되는 **에셋만** 예외로 바이트 고정한다.
#
# 이식성: sed -i 를 쓰지 않는다 (GNU/BSD 문법 불일치). 임시파일 + mv.
set -euo pipefail

usage() { sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }

FRONT=""; SRCREF=""; MAP=""; ASSETS="public/design"; DRY=0; APP=""
for a in "$@"; do
  case "$a" in
    --app=*)    APP="${a#--app=}" ;;
    --map=*)    MAP="${a#--map=}" ;;
    --assets=*) ASSETS="${a#--assets=}" ;;
    --dry-run)  DRY=1 ;;
    -h|--help)  usage ;;
    -*)         echo "오류: 알 수 없는 옵션 — $a"; exit 1 ;;
    *)          if   [ -z "$FRONT" ];  then FRONT="$a"
                elif [ -z "$SRCREF" ]; then SRCREF="$a"
                else echo "오류: 인자가 너무 많다 — $a"; exit 1; fi ;;
  esac
done
[ -n "$FRONT" ] && [ -n "$SRCREF" ] || usage

cd "$FRONT" || { echo "오류: 프론트 프로젝트 디렉토리 없음 — $FRONT"; exit 1; }
PM="claude_docs/project.md"
[ -f "$PM" ] || { echo "오류: $FRONT 에 claude_docs/project.md 가 없다 — 하네스가 설치된 프론트 프로젝트가 대상이다"; exit 1; }

# ── 대상 앱 ─────────────────────────────────────────────────────
#   모노레포에서 디자인 소스는 앱 하나의 것이다. 기록이 없으면 design-check 가 어느 앱의
#   화면을 대조할지 몰라 디자인 없는 앱에까지 참조 부재 FAIL 을 냈다 (이슈 #144).
#   재실행은 기존 값을 보존하고, 앱이 여럿인데 값이 없으면 고르지 않고 멈춘다.
TARGET_APP=""
if [ -d apps ]; then
  TARGET_APP="$APP"
  if [ -z "$TARGET_APP" ] && grep -q '^## 디자인 소스' "$PM"; then
    TARGET_APP="$(awk '/^## 디자인 소스$/ { s=1; next } s && /^## / { s=0 } s { print }' "$PM" \
      | sed -n 's/^| *대상 앱 *| *`\{0,1\}\([^`|]*\)`\{0,1\} *|.*/\1/p' | head -1 | tr -d ' ')"
  fi
  if [ -z "$TARGET_APP" ]; then
    set -- $(ls apps 2>/dev/null)
    if [ $# -eq 1 ]; then TARGET_APP="$1"
    else echo "오류: 모노레포다 — --app=<앱> 으로 이 디자인이 속한 앱을 지정한다. 있는 앱: $*"; exit 1; fi
  fi
  [ -d "apps/$TARGET_APP" ] || { echo "오류: apps/$TARGET_APP 가 없다. 있는 앱: $(ls apps 2>/dev/null | tr '\n' ' ')"; exit 1; }
elif [ -n "$APP" ]; then
  echo "오류: --app=$APP 를 받았지만 apps/ 가 없다 — 단일 앱 프로젝트는 --app 없이 등록한다"; exit 1
fi

# ── 소스 판별 ────────────────────────────────────────────────────
#   틀린 등록은 미등록보다 나쁘다 — 등록된 곳을 믿고 규격을 읽으러 갔는데
#   엉뚱한 파일이면 '미확인' 이 아니라 '틀린 확인' 이 된다 (link-backend 와 같은 선).
TOOL=""; FILEKEY="-"; URLNODE=""; ABS_WARN=0
case "$SRCREF" in
  http://*|https://*)
    case "$SRCREF" in
      *figma.com/*) TOOL="Figma" ;;
      *)            TOOL="URL (피그마 아님)" ;;
    esac
    # 파일 키 — figma.com/{design|file|board|proto|slides}/<KEY>/…
    # 구분자를 # 로 둔다. s|…| 로 두면 \| 가 교대가 아니라 **이스케이프된 구분자**로
    # 먹혀 매칭이 통째로 실패한다 — 스크래치 실측이 잡았다(파일 키가 늘 '-' 로 나왔다).
    FILEKEY="$(printf '%s\n' "$SRCREF" \
      | sed -n 's#.*figma\.com/\(design\|file\|board\|proto\|slides\)/\([A-Za-z0-9]\{1,\}\).*#\2#p')"
    [ -n "$FILEKEY" ] || FILEKEY="-"
    # URL 에 node-id 가 붙어 있으면 기본 노드로 기록한다 (사람이 프레임을 열어 복사한 링크)
    URLNODE="$(printf '%s\n' "$SRCREF" | sed -n 's#.*[?&]node-id=\([0-9]\{1,\}[-:][0-9]\{1,\}\).*#\1#p')"
    ;;
  *)
    TOOL="문서"
    [ -e "$SRCREF" ] || { echo "오류: 디자인 문서 경로가 없다 — $SRCREF (프론트 루트 기준으로 해석했다)"; exit 1; }
    case "$SRCREF" in /*|[A-Za-z]:[\/]*) ABS_WARN=1 ;; esac
    ;;
esac

# ── 매핑 검증 ────────────────────────────────────────────────────
#   지어낸 노드는 없느니만 못하다. 형식이 어긋나면 등록 자체를 거부한다.
MAPF="$(mktemp)"; SECF="$(mktemp)"; OLDROWS=""; EXTRA=""
trap 'rm -f "$MAPF" "$SECF" "$OLDROWS" "$EXTRA"' EXIT
MAPN=0
if [ -n "$MAP" ]; then
  OLDIFS="$IFS"; IFS=','
  for pair in $MAP; do
    IFS="$OLDIFS"
    [ -n "$pair" ] || continue
    route="${pair%%=*}"; node="${pair#*=}"
    [ "$route" != "$pair" ] || { echo "오류: --map 항목이 <라우트>=<노드id> 모양이 아니다 — $pair"; exit 1; }
    case "$route" in
      /*) : ;;
      *)  echo "오류: 라우트는 / 로 시작한다 — $route"; exit 1 ;;
    esac
    # 숫자{-|:}숫자 만 받는다. 구분자 없는 `12` 나 프레임 이름(`Search`)을 통과시키면
    # 등록은 성공하는데 MCP 호출이 그 노드를 못 찾는다 — '틀린 등록' 부류다.
    NODE_OK=1
    case "$node" in
      *[!0-9:-]*|""|[!0-9]*|*[!0-9]) NODE_OK=0 ;;
      *-*|*:*)                       : ;;
      *)                             NODE_OK=0 ;;
    esac
    [ "$NODE_OK" -eq 1 ] || { echo "오류: 노드 id 는 12-34 (또는 12:34) 모양이다 — $node"; exit 1; }
    printf '| `%s` | `%s` | |\n' "$route" "$node" >> "$MAPF"
    MAPN=$((MAPN + 1))
    IFS=','
  done
  IFS="$OLDIFS"
fi
if [ "$MAPN" -eq 0 ]; then
  if [ -n "$URLNODE" ]; then
    printf '| *(라우트 미지정)* | `%s` | URL 의 node-id — 화면이 정해지면 `--map` 으로 다시 등록한다 |\n' "$URLNODE" >> "$MAPF"
  else
    printf '| *(미등록)* | - | 화면 작업 시 `/link-design … --map=/경로=노드id` 재실행으로 등록한다 |\n' >> "$MAPF"
  fi
fi

# ── 기존 절 보존분 추출 (병합) ─────────────────────────────────────
#   재실행이 절을 **통째로** 교체하면, 사람이·curator 가 손으로 넣은 화면↔노드 행과
#   추가 소절(`### 공통 컴포넌트 ↔ 노드` 같은)이 조용히 사라진다 — moviepedia2 0016 실측.
#   메타(도구·파일·키·에셋·등록일)는 교체하되, **매핑 행은 라우트 기준 upsert** 하고
#   화면↔노드 표 뒤의 추가 소절은 그대로 살린다 (link-backend 의 행 upsert 와 같은 선).
OLDROWS="$(mktemp)"; EXTRA="$(mktemp)"
if grep -q '^## 디자인 소스' "$PM"; then
  awk '/^## 디자인 소스$/ { s=1; next }
       s && /^## /        { s=0 }
       !s                 { next }
       /^\| `\//          { print }' "$PM" > "$OLDROWS"
  awk '/^## 디자인 소스$/ { s=1; next }
       s && /^## /        { s=0 }
       !s                 { next }
       /^### / && $0 !~ /^### 화면 ↔ 노드/ { x=1 }
       /^규격\(토큰/       { x=0 }
       x                  { print }' "$PM" > "$EXTRA"
  # 새 --map 에 있는 라우트는 새 행이 이긴다. 나머지 기존 행(비고 포함)은 보존.
  if [ -s "$OLDROWS" ]; then
    while IFS= read -r row; do
      r="$(printf '%s\n' "$row" | sed -n 's/^| `\([^`]*\)`.*/\1/p')"
      [ -n "$r" ] || continue
      grep -qF "| \`$r\` |" "$MAPF" 2>/dev/null && continue
      printf '%s\n' "$row" >> "$MAPF"; MAPN=$((MAPN + 1))
    done < "$OLDROWS"
    # 보존된 실행이 있으면 자리표시자 행은 뺀다
    if [ "$MAPN" -gt 0 ]; then
      grep -v '^| \*(' "$MAPF" > "$MAPF.t" && mv "$MAPF.t" "$MAPF"
    fi
  fi
  # 추가 소절 앞뒤 공백 정리 (끝의 빈 줄 제거)
  if [ -s "$EXTRA" ]; then
    awk '{ l[NR]=$0 } END { n=NR; while (n>0 && l[n]=="") n--; for (i=1;i<=n;i++) print l[i] }' "$EXTRA" > "$EXTRA.t" && mv "$EXTRA.t" "$EXTRA"
  fi
fi

# 대상 앱 행 — 단일 앱이면 행 자체를 두지 않는다 (빈 줄이 표를 끊지 않게 앞 행에 붙인다)
APPROW=""
[ -n "$TARGET_APP" ] && APPROW="
| 대상 앱 | \`$TARGET_APP\` |"

# ── 절 구성 ──────────────────────────────────────────────────────
cat > "$SECF" <<EOF
## 디자인 소스

이 프론트가 구현 기준으로 삼는 화면설계서. \`/link-design\` 재실행은 메타를 갱신하고 화면↔노드 행은 라우트 기준으로 upsert 한다 (손으로 넣은 행·추가 소절은 보존).

| 항목 | 값 |
|---|---|
| 도구 | $TOOL |
| 파일 | \`$SRCREF\` |
| 파일 키 | \`$FILEKEY\` |$APPROW
| 에셋 고정 위치 | \`$ASSETS/\` |
| 등록일 | $(date +%Y-%m-%d) |

### 화면 ↔ 노드

| 라우트 | 노드 | 비고 |
|---|---|---|
$(cat "$MAPF")
$( [ -s "$EXTRA" ] && { echo; cat "$EXTRA"; } )

규격(토큰·간격·타이포·상태 변형)은 **복제하지 않는다** — 위 소스가 SSOT 다.
추출은 메인/오케스트레이터 단계에서 하고 **확정 텍스트로 하달한다** (로스터 서브에이전트는
도구 목록이 고정이라 MCP 를 못 부른다 — ADR 0021). 에셋만 예외로 \`$ASSETS/\` 에
**바이트 고정**한다 — 피그마 에셋 URL 은 만료된다(실측 7일).

EOF

if [ "$DRY" -eq 1 ]; then
  echo "계획 (dry-run — 쓰지 않았다): $PM 에 아래 절을 upsert 한다"
  echo
  cat "$SECF"
  exit 0
fi

# ── upsert ──────────────────────────────────────────────────────
#   절이 있으면 그 자리에서 교체, 없으면 말미에 추가. 누적되지 않는다 —
#   재실행이 상태를 갱신하는 통로다 (파일이 바뀌거나 화면이 늘어난다).
if grep -q '^## 디자인 소스' "$PM"; then
  awk '/^## 디자인 소스$/ { print "@@DESIGN_SECTION@@"; s=1; next }
       s && /^## /        { s=0 }
       s                  { next }
       { print }' "$PM" > "$PM.t"
  awk -v f="$SECF" '/^@@DESIGN_SECTION@@$/ { while ((getline l < f) > 0) print l; close(f); next } { print }' \
    "$PM.t" > "$PM.t2" && mv "$PM.t2" "$PM" && rm -f "$PM.t"
  echo "  갱신  $PM: '디자인 소스' 절 교체"
else
  # 개행 미종료 파일 보정 — 마지막 줄에 들러붙으면 절 머리가 헤더로 인식되지 않는다
  [ -n "$(tail -c1 "$PM")" ] && echo >> "$PM"
  { echo; cat "$SECF"; } >> "$PM"
  echo "  추가  $PM: '디자인 소스' 절"
fi

[ -d "$ASSETS" ] || echo "  참고  $ASSETS/ 는 아직 없다 — 에셋을 처음 받을 때 만든다 (커밋 대상이다)"

echo
echo "등록 완료: $TOOL — $SRCREF"
[ "$ABS_WARN" -eq 1 ] && echo "  주의  절대 경로다 — project.md 는 커밋되므로 다른 머신에서 틀린다. 상대 경로를 권장한다."
[ "$MAPN" -eq 0 ] && echo "  주의  화면↔노드 매핑이 비었다 — 화면 작업 전에 --map 으로 등록하면 매번 찾지 않는다."
echo
echo "다음 단계:"
echo "  1) 화면 작업의 **0번**은 디자인 규격 확정이다 (playbooks/fe-add-screen.md)."
echo "     피그마 MCP 가 붙어 있으면 get_design_context·get_variable_defs 로 추출하고,"
echo "     없으면 사람이 규격을 붙여넣는다 — 도구 유무로 흐름이 끊기지 않는다 (ADR 0021)."
echo "  2) 에셋(SVG·이미지)은 $ASSETS/ 에 **받아서 커밋한다.** 원격 URL 을 코드에 박지 않는다 —"
echo "     피그마 에셋 URL 은 만료된다(실측 7일). UI 아이콘은 SVG React 컴포넌트로"
echo "     (conventions/frontend.md SVG 아이콘 절)."
echo "  3) **등록은 규격 확정이 아니다** — 디자인 일치(대조)는 여전히 사람이 판정한다."
echo "     e2e-check 의 판정 경계는 '죽지 않고 그려진다'까지다 (ADR 0016)."
