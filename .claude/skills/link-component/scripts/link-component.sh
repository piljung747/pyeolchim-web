#!/usr/bin/env bash
# Figma 컴포넌트 ↔ 코드 컴포넌트를 **Code Connect 매핑 파일(`*.figma.ts`)** 로 연결하고 등록한다.
#
# 사용법: link-component.sh <프론트-프로젝트> <피그마-노드-URL> <코드-컴포넌트-경로> [옵션]
#   --component=<이름>   소스 파일이 export 하는 컴포넌트 이름 (생략 시 파일에서 하나뿐일 때만 자동)
#   --id=<슬러그>        Code Connect id (기본: 컴포넌트 이름의 kebab-case)
#   --dry-run            변경 없이 만들 파일·행만 출력
#
# 무엇을 하는가 (결정적인 부분만):
#   ① URL 파싱 — 파일 키·node-id 없으면 거부 (틀린 등록은 미등록보다 나쁘다 — link-design 과 같은 선)
#   ② 소스 실존·컴포넌트 export 실존 확인 — 없는 컴포넌트에 매핑을 걸지 않는다
#   ③ `<소스 basename>.figma.ts` 골격 생성 (parserless 템플릿 — 헤더 3줄 url/source/component 가 매핑의 SSOT).
#      이미 있으면 본문은 손대지 않고 헤더의 url 만 갱신한다 (재등록)
#   ④ tsconfig.json `exclude` 에 `**/*.figma.ts` — 템플릿은 Figma 가 실행하는 파일이라 앱 tsc 가 보면 안 된다
#      (`import figma from 'figma'` 가 앱 빌드에서 "모듈 없음"으로 죽는다)
#   ⑤ project.md `## 디자인 소스` 절의 `### 공통 컴포넌트 ↔ 노드` 소절에 행 upsert (컴포넌트 기준)
#
# 무엇을 하지 않는가:
#   - 템플릿 본문(속성 ↔ props 매핑) 작성 — Figma 속성 목록이 필요하다 (MCP get_context_for_code_connect 또는
#     사람이 붙여넣은 목록). 그 단계는 SKILL.md 절차 3 이다 — 스크립트는 골격까지다
#   - Figma 에 발행(send_code_connect_mappings) — 외부 쓰기라 사람이 명시적으로 요청할 때만, MCP 로 (ADR 0028)
#   - `@figma/code-connect` 설치·tsconfig types 추가 — 네트워크·전역 타입 범위를 건드리는 결정이라 사람 몫
#
# 이식성: sed -i 를 쓰지 않는다 (GNU/BSD 문법 불일치). 임시파일 + mv. tsconfig 는 node 로 JSON 편집.
set -euo pipefail

usage() { sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }

FRONT=""; URL=""; SRC=""; COMP=""; CCID=""; DRY=0
for a in "$@"; do
  case "$a" in
    --component=*) COMP="${a#--component=}" ;;
    --id=*)        CCID="${a#--id=}" ;;
    --dry-run)     DRY=1 ;;
    -h|--help)     usage ;;
    -*)            echo "오류: 알 수 없는 옵션 — $a"; exit 1 ;;
    *)             if   [ -z "$FRONT" ]; then FRONT="$a"
                   elif [ -z "$URL" ];   then URL="$a"
                   elif [ -z "$SRC" ];   then SRC="$a"
                   else echo "오류: 인자가 너무 많다 — $a"; exit 1; fi ;;
  esac
done
[ -n "$FRONT" ] && [ -n "$URL" ] && [ -n "$SRC" ] || usage

cd "$FRONT" || { echo "오류: 프론트 프로젝트 디렉토리 없음 — $FRONT"; exit 1; }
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
PM="claude_docs/project.md"
[ -f "$PM" ] || { echo "오류: $FRONT 에 claude_docs/project.md 가 없다 — 하네스가 설치된 프론트 프로젝트가 대상이다"; exit 1; }
grep -q '^## 디자인 소스' "$PM" || {
  echo "오류: project.md 에 '디자인 소스' 절이 없다 — 어느 피그마 파일의 컴포넌트인지가 먼저다."
  echo "      /link-design <피그마-URL> 로 소스를 등록한 뒤 재실행한다 (ADR 0021)."
  exit 1
}

# ── ① URL 파싱 ───────────────────────────────────────────────────
#   구분자를 # 로 둔다 — s|…| 는 \| 가 교대가 아니라 이스케이프된 구분자로 먹힌다 (link-design 실측).
case "$URL" in
  http://*figma.com/*|https://*figma.com/*) ;;
  *) echo "오류: 피그마 URL 이 아니다 — $URL"; exit 1 ;;
esac
FILEKEY="$(printf '%s' "$URL" | sed -n 's#^https\{0,1\}://[^/]*figma\.com/\(design\|file\)/\([0-9A-Za-z]\{1,\}\)/.*#\2#p')"
[ -n "$FILEKEY" ] || { echo "오류: URL 에서 파일 키를 못 뽑았다 — figma.com/design/<KEY>/… 형식이어야 한다: $URL"; exit 1; }
NODE="$(printf '%s' "$URL" | sed -n 's#.*[?&]node-id=\([0-9]\{1,\}\)\(-\|:\|%3A\|%3a\)\([0-9]\{1,\}\).*#\1-\3#p')"
[ -n "$NODE" ] || {
  echo "오류: URL 에 node-id 가 없다 — 컴포넌트 노드를 가리키는 URL 이어야 한다 (?node-id=12-34)."
  echo "      파일 URL 만으로는 어느 컴포넌트인지 알 수 없다 — 지어내지 않는다."
  exit 1
}
# 소절 등록의 파일 키가 디자인 소스 절의 파일 키와 다르면 경고만 (라이브러리 파일이 화면 파일과 다를 수 있다)
DSKEY="$(awk -F'|' '/^## 디자인 소스/ { s=1 } s && /^\| 파일 키 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$PM")"
KEYWARN=0; [ -n "$DSKEY" ] && [ "$DSKEY" != "-" ] && [ "$DSKEY" != "$FILEKEY" ] && KEYWARN=1

# ── ② 소스·컴포넌트 ──────────────────────────────────────────────
SRC="${SRC#./}"
[ -f "$SRC" ] || { echo "오류: 코드 컴포넌트 파일이 없다 — $SRC (없는 컴포넌트에 매핑을 걸지 않는다)"; exit 1; }
case "$SRC" in
  *.tsx|*.ts|*.jsx|*.js) ;;
  *) echo "오류: 컴포넌트 소스는 .tsx/.ts/.jsx/.js 다 — $SRC"; exit 1 ;;
esac
case "$SRC" in
  *.figma.ts|*.figma.tsx) echo "오류: 매핑 파일이 아니라 **코드 컴포넌트** 소스를 준다 — $SRC"; exit 1 ;;
esac
# export 된 PascalCase 식별자 목록 — function/const/class + `export { X }` + default
EXPORTS="$(grep -oE 'export[[:space:]]+(default[[:space:]]+)?(async[[:space:]]+)?(function|const|class|let|var)[[:space:]]+[A-Z][A-Za-z0-9_]*' "$SRC" \
           | sed -E 's/.*[[:space:]]([A-Z][A-Za-z0-9_]*)$/\1/' ; \
           grep -oE 'export[[:space:]]*\{[^}]*\}' "$SRC" | tr ',{}' '\n\n\n' | sed -E 's/^[[:space:]]*export[[:space:]]*//; s/[[:space:]]//g; s/^.*as//' | grep -E '^[A-Z][A-Za-z0-9_]*$' || true)"
EXPORTS="$(printf '%s\n' "$EXPORTS" | sed '/^$/d' | sort -u)"
if [ -z "$COMP" ]; then
  N="$(printf '%s\n' "$EXPORTS" | sed '/^$/d' | wc -l | tr -d ' ')"
  if [ "$N" -eq 1 ]; then COMP="$EXPORTS"
  elif [ "$N" -eq 0 ]; then echo "오류: $SRC 에서 export 된 PascalCase 컴포넌트를 못 찾았다 — --component=<이름> 으로 준다"; exit 1
  else echo "오류: $SRC 가 여러 컴포넌트를 export 한다 — --component=<이름> 으로 하나를 고른다: $(printf '%s' "$EXPORTS" | tr '\n' ' ')"; exit 1; fi
else
  printf '%s\n' "$EXPORTS" | grep -qx "$COMP" || {
    echo "오류: $SRC 가 '$COMP' 를 export 하지 않는다 — 있는 것: $(printf '%s' "$EXPORTS" | tr '\n' ' ')"
    echo "      이름을 지어내 매핑하면 Figma 에서 존재하지 않는 컴포넌트를 가리킨다."
    exit 1
  }
fi
[ -n "$CCID" ] || CCID="$(printf '%s' "$COMP" | sed -E 's/([a-z0-9])([A-Z])/\1-\2/g' | tr 'A-Z' 'a-z')"
printf '%s' "$CCID" | grep -qE '^[a-z0-9][a-z0-9-]*$' || { echo "오류: --id 는 kebab-case 다 — $CCID"; exit 1; }

# ── ③ 매핑 파일 경로·import 경로 ─────────────────────────────────
SRCDIR="$(dirname "$SRC")"; BASE="$(basename "$SRC")"; STEM="${BASE%.*}"
MAPF="$SRCDIR/$STEM.figma.ts"; [ "$SRCDIR" = "." ] && MAPF="$STEM.figma.ts"
MODPATH="$SRCDIR/$STEM"; [ "$SRCDIR" = "." ] && MODPATH="$STEM"
if [ -f tsconfig.json ] && grep -q '"@/\*"' tsconfig.json; then IMPORT="@/$MODPATH"; else IMPORT="./$STEM"; fi
[ -f "$SRCDIR/$STEM.figma.tsx" ] && echo "  주의  $SRCDIR/$STEM.figma.tsx (parser 형식) 가 이미 있다 — 하네스는 parserless .figma.ts 를 쓴다. 둘을 함께 두지 않는다 (ADR 0028)"

ACTION_FILE="생성"
if [ -f "$MAPF" ]; then
  HC="$(sed -n 's#^// component=##p' "$MAPF" | head -1 | tr -d '\r')"
  HS="$(sed -n 's#^// source=##p' "$MAPF" | head -1 | tr -d '\r')"
  if [ -n "$HC" ] && [ "$HC" != "$COMP" ]; then
    echo "오류: $MAPF 는 이미 '$HC' 에 매핑돼 있다 — '$COMP' 로 바꾸려면 그 파일을 먼저 정리한다 (조용히 덮지 않는다)"; exit 1
  fi
  if [ -n "$HS" ] && [ "$HS" != "$SRC" ]; then
    echo "오류: $MAPF 의 source 가 다르다 ($HS ≠ $SRC) — 옮겼으면 헤더를 손으로 맞춘 뒤 재실행한다"; exit 1
  fi
  ACTION_FILE="헤더 갱신 (본문 보존)"
fi

# ── ⑤ project.md 행 ───────────────────────────────────────────────
ROW="| \`$COMP\` | \`$NODE\` | Code Connect \`$MAPF\` |"
OLDNOTE="$(awk -F'|' -v c="$COMP" '/^## 디자인 소스/ { s=1 } s && /^## / && !/디자인 소스/ { s=0 } s && /^### 공통 컴포넌트/ { t=1 } s && t && $2 ~ ("^ `" c "` $") { print $4; exit }' "$PM" | sed -E 's/^ +| +$//g')"
if [ -n "$OLDNOTE" ]; then
  KEEP="$(printf '%s' "$OLDNOTE" | sed -E 's/Code Connect `[^`]*`//; s/^[ ·]+//; s/[ ·]+$//')"
  [ -n "$KEEP" ] && ROW="| \`$COMP\` | \`$NODE\` | Code Connect \`$MAPF\` · $KEEP |"
fi

if [ "$DRY" -eq 1 ]; then
  echo "계획 (dry-run — 쓰지 않았다):"
  echo "  $ACTION_FILE  $MAPF  (component=$COMP, id=$CCID, import '$IMPORT')"
  echo "  tsconfig.json exclude 에 **/*.figma.ts"
  echo "  $PM '### 공통 컴포넌트 ↔ 노드' 행: $ROW"
  exit 0
fi

# ── ③ 실행: 매핑 파일 ─────────────────────────────────────────────
if [ -f "$MAPF" ]; then
  { printf '// url=%s\n' "$URL"; grep -v '^// url=' "$MAPF"; } > "$MAPF.t" && mv "$MAPF.t" "$MAPF"
  grep -q '^// source=' "$MAPF" || { { sed -n '1p' "$MAPF"; printf '// source=%s\n' "$SRC"; sed -n '2,$p' "$MAPF"; } > "$MAPF.t" && mv "$MAPF.t" "$MAPF"; }
  grep -q '^// component=' "$MAPF" || { { sed -n '1,2p' "$MAPF"; printf '// component=%s\n' "$COMP"; sed -n '3,$p' "$MAPF"; } > "$MAPF.t" && mv "$MAPF.t" "$MAPF"; }
  echo "  갱신  $MAPF (헤더 url — 본문은 보존)"
else
  cat > "$MAPF" <<EOF
// url=$URL
// source=$SRC
// component=$COMP
import figma from 'figma'
const instance = figma.selectedInstance

// TODO(link-component): Figma 속성 ↔ props 매핑을 채운다 — 속성 목록은 12_design_spec.md 의
//   "Figma 컴포넌트 속성" 표(MCP get_context_for_code_connect) 또는 사람이 붙여넣은 목록에서 온다.
//   VARIANT 는 getEnum 으로 **모든 값**을, BOOLEAN 은 getBoolean, TEXT 는 getString, INSTANCE_SWAP 은
//   getInstanceSwap + executeTemplate. 코드 Props 에 없는 속성은 지어내지 않고 뺀다 (ADR 0028).
//   예: const variant = instance.getEnum('Variant', { 'Primary': 'primary', 'Secondary': 'secondary' })

export default {
  example: figma.code\`<$COMP />\`,
  imports: ['import { $COMP } from "$IMPORT"'],
  id: '$CCID',
  metadata: { nestable: true },
}
EOF
  echo "  생성  $MAPF (골격 — 속성 매핑은 TODO)"
fi

# ── ④ tsconfig exclude ────────────────────────────────────────────
if [ -f tsconfig.json ]; then
  if grep -q '\*\*/\*\.figma\.ts' tsconfig.json; then
    echo "  확인  tsconfig.json exclude 에 **/*.figma.ts 이미 있다"
  elif command -v node >/dev/null 2>&1; then
    if node_script <<'JS'
const fs=require('fs'); const p='tsconfig.json';
const j=JSON.parse(fs.readFileSync(p,'utf8'));
j.exclude=Array.isArray(j.exclude)?j.exclude:[];
if(!j.exclude.includes('**/*.figma.ts')) j.exclude.push('**/*.figma.ts');
fs.writeFileSync(p, JSON.stringify(j,null,2)+'\n');
JS
    then echo "  갱신  tsconfig.json exclude += **/*.figma.ts (템플릿은 Figma 가 실행한다 — 앱 tsc 밖)"
    else echo "  주의  tsconfig.json 을 JSON 으로 못 읽었다(주석?) — exclude 에 **/*.figma.ts 를 손으로 넣는다"
    fi
  else
    echo "  주의  node 가 없어 tsconfig.json 을 못 고쳤다 — exclude 에 **/*.figma.ts 를 손으로 넣는다"
  fi
else
  echo "  참고  tsconfig.json 이 없다 — TS 프로젝트가 아니면 exclude 는 해당 없음"
fi

# ── ⑤ 실행: project.md 소절 upsert ────────────────────────────────
TMP="$(mktemp)"
#   상태: s=디자인 소스 절 안, t=공통 컴포넌트 소절 안, intable=그 소절의 표 행을 본 뒤.
#   행은 컴포넌트 기준 upsert. 소절이 없으면 보일러플레이트(`규격(토큰…`) 앞, 그것도 없으면 절 끝에 만든다.
awk -v row="$ROW" -v comp="$COMP" '
  BEGIN { s=0; t=0; intable=0; done=0; sub_seen=0 }
  function emit_sub() {
    print "### 공통 컴포넌트 ↔ 노드"; print "";
    print "라우트에 묶이지 않는 재사용 컴포넌트. Code Connect 매핑 파일(`*.figma.ts`)이 매핑의 SSOT 고, 이 표는 그 위치다 (`/link-component`, ADR 0028)."; print "";
    print "| 컴포넌트 | 노드 | 비고 |"; print "|---|---|---|"; print row; print ""; done=1; sub_seen=1
  }
  function close_table() { if (t && intable && !done) { print row; done=1 } t=0; intable=0 }
  /^## 디자인 소스$/ { s=1; print; next }
  s && /^## /                 { close_table(); if (!sub_seen) emit_sub(); s=0; print; next }
  s && /^### 공통 컴포넌트/     { t=1; sub_seen=1; print; next }
  s && t && /^\|/             { intable=1; if ($0 ~ ("^\\| `" comp "` \\|")) { print row; done=1 } else print; next }
  s && t && intable           { close_table(); print; next }
  s && !t && /^규격\(토큰/ && !sub_seen { emit_sub(); print; next }
  { print }
  END { if (s) { close_table(); if (!sub_seen) emit_sub() } }
' "$PM" > "$TMP" && mv "$TMP" "$PM"
echo "  등록  $PM '### 공통 컴포넌트 ↔ 노드': $COMP → $NODE"

echo
echo "연결 등록 완료: $COMP ↔ node $NODE (파일 $FILEKEY)"
[ "$KEYWARN" -eq 1 ] && echo "  주의  디자인 소스 절의 파일 키($DSKEY)와 다른 파일($FILEKEY)이다 — 라이브러리 파일이면 정상, 아니면 URL 을 확인한다"
echo
echo "다음 단계:"
echo "  1) $MAPF 의 TODO 를 채운다 — Figma 속성 목록(MCP get_context_for_code_connect, 또는 사람이 붙여넣은 목록)을"
echo "     코드 Props 에 대응시킨다. 플러그인 스킬 figma:figma-code-connect 가 있으면 그 절차를 따른다 (같은 parserless 형식)."
echo "  2) bash .claude/skills/link-component/scripts/code-connect-check.sh . — 헤더·소스·export·id 유일·TODO 잔존을 판정한다."
echo "  3) Figma 에 발행은 **사람이 요청할 때만** — 메인 세션에서 MCP send_code_connect_mappings 로 (Org/Enterprise 플랜·"
echo "     published 컴포넌트 전제). 발행 전까지 매핑은 저장소 안에서만 유효하다 — 구현자는 그래도 이 파일로 컴포넌트를 찾는다."
