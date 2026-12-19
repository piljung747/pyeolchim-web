#!/usr/bin/env bash
# Code Connect 매핑 파일(`*.figma.ts`)이 **실물과 맞는가**를 판정한다 — 발행(Figma 쓰기) 없이 저장소 안에서.
#
# 사용법: code-connect-check.sh [<프로젝트>] [--json=<파일>]
#   --json=<파일>  판정 결과를 JSON 으로 (판정을 끝낸 0/1 에서만 쓴다. 미실행(2)에는 쓰지 않는다)
#
# 종료 코드: 0 전 판정 통과 / 1 결함 / 2 미실행(매핑 파일이 하나도 없다 — 판정 대상 없음)
#
# 판정 (전부 실물 대조 — 지어내지 않는다):
#   H  헤더 3줄 — `// url=`(node-id 포함) · `// source=` · `// component=`  — 이 셋이 매핑의 SSOT 다
#   S  source 가 실존하고, component 를 export 한다 — 코드가 옮겨지거나 이름이 바뀌면 여기서 드러난다
#   T  parserless 템플릿 모양 — `figma.code` 와 `id:` 가 있고, 골격의 TODO(link-component) 가 남아 있지 않다
#      (골격 그대로면 Figma 에서 `<Button />` 만 나온다 — 매핑이 아니라 매핑의 약속이다)
#   I  id 가 파일 간 유일하다
#   R  project.md `### 공통 컴포넌트 ↔ 노드` 에 그 파일이 등록돼 있다 (`/link-component` 가 쓴다)
#   X  `*.figma.tsx`(parser 형식) 가 없다 — 하네스는 parserless 한 형식만 쓴다 (ADR 0028)
#
# 판정하지 않는 것:
#   - Figma 쪽 발행 여부·published 컴포넌트 여부 — 네트워크·플랜(Org/Enterprise)에 묶인다. MCP get_code_connect_map 이 그 자리다
#   - 템플릿이 만드는 코드가 실제로 컴파일되는가 — Figma 런타임이 실행하는 JS 라 여기서 돌리지 않는다
set -uo pipefail

DST="."; JSON_OUT=""
for a in "$@"; do
  case "$a" in
    --json=*)  JSON_OUT="${a#--json=}" ;;
    -h|--help) sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)         DST="$a" ;;
  esac
done
case "$JSON_OUT" in ""|/*|[A-Za-z]:[/\\]*) ;; *) JSON_OUT="$(pwd)/$JSON_OUT" ;; esac
# 게이트 장부 자체 적재 (ADR h0140) — 어떻게 불리든 이 실행이 장부에 한 줄 남는다.
# cd 전에 읽는다(상대 경로로 불렸을 때 스크립트 위치를 잃지 않으려는 것). 라이브러리가 없는
# 부분 설치에서는 적재 없이 판정만 한다.
_GL_DIR="${BASH_SOURCE[0]//\\//}"; case "$_GL_DIR" in */*) _GL_DIR="${_GL_DIR%/*}" ;; *) _GL_DIR=. ;; esac
. "$_GL_DIR/../../graph-check/lib/gate-ledger.sh" 2>/dev/null \
  || { gate_ledger_arm() { :; }; gate_ledger_disarm() { :; }; gate_ledger_emit() { :; }; gate_ledger_item() { :; }; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 2; }
gate_ledger_arm code-connect-check PASS FAILN SKIPN
[ -f claude_docs/project.md ] || { echo "미실행: claude_docs/project.md 가 없다 — 하네스가 설치된 프로젝트가 아니다" >&2; exit 2; }

FILES="$(find . -name '*.figma.ts' -not -path '*/node_modules/*' -not -path '*/.next/*' -not -path '*/_workspace/*' 2>/dev/null | sed 's#^\./##' | sort)"
TSX="$(find . -name '*.figma.tsx' -not -path '*/node_modules/*' -not -path '*/.next/*' 2>/dev/null | sed 's#^\./##' | sort)"
if [ -z "$FILES" ] && [ -z "$TSX" ]; then
  echo "미실행: Code Connect 매핑 파일(*.figma.ts)이 없다 — 판정 대상이 없다. 연결은 /link-component 로 만든다 (ADR 0028)." >&2
  exit 2
fi

PASS=0; FAILN=0; SKIPN=0; FAILED=""; JSON_CHECKS=""; CUR_SEC="file"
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
write_json() {
  [ -n "$JSON_OUT" ] || return 0
  { printf '{\n  "tool": "code-connect-check",\n  "target": "%s",\n' "$(jesc "$(pwd)")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n' "$PASS" "$FAILN" "$SKIPN"
    printf '  "checks": [%s\n  ],\n  "exit": %d\n}\n' "${JSON_CHECKS%,}" "$1"
  } > "$JSON_OUT"; echo; echo "  보고  $JSON_OUT (--json)"
}

echo "== Code Connect 매핑 판정: $(basename "$(pwd)") =="
echo "   기준 : conventions/frontend.md Figma 재현 규칙 절 — Code Connect (ADR 0028)"
echo

PM="claude_docs/project.md"
IDS="$(mktemp)"
for f in $FILES; do
  CUR_SEC="$f"
  URLV="$(sed -n 's#^// url=##p' "$f" | head -1 | tr -d '\r')"
  SRCV="$(sed -n 's#^// source=##p' "$f" | head -1 | tr -d '\r' | sed 's#^\./##')"
  COMPV="$(sed -n 's#^// component=##p' "$f" | head -1 | tr -d '\r')"
  # H
  if [ -z "$URLV" ] || [ -z "$SRCV" ] || [ -z "$COMPV" ]; then
    GL_ITEM="헤더 3줄(url/source/component)이 빠졌다" bad "$f — 헤더 3줄(url/source/component)이 빠졌다" "매핑의 SSOT 가 없다 — /link-component 로 만들면 헤더가 생긴다"; continue
  fi
  printf '%s' "$URLV" | grep -qE '[?&]node-id=[0-9]+(-|:|%3A|%3a)[0-9]+' \
    || GL_ITEM="url 에 node-id 가 없다" bad "$f — url 에 node-id 가 없다" "어느 Figma 컴포넌트인지 알 수 없다: $URLV"
  # S
  if [ ! -f "$SRCV" ]; then
    GL_ITEM="source 가 없다" bad "$f — source 가 없다: $SRCV" "컴포넌트를 옮겼거나 지웠다 — 헤더를 맞추거나 매핑을 지운다"
  elif ! grep -qE "export[[:space:]]+(default[[:space:]]+)?(async[[:space:]]+)?(function|const|class|let|var)[[:space:]]+$COMPV\b|export[[:space:]]*\{[^}]*\b$COMPV\b[^}]*\}" "$SRCV"; then
    GL_ITEM="source 가 component 를 export 하지 않는다" bad "$f — $SRCV 가 '$COMPV' 를 export 하지 않는다" "이름이 바뀌었으면 헤더 component= 와 example 을 함께 맞춘다"
  else
    ok "$f — 헤더·소스·export 일치 ($COMPV ← $SRCV)"
  fi
  # T
  grep -q 'figma\.code' "$f" || GL_ITEM="figma.code 템플릿이 없다" bad "$f — figma.code 템플릿이 없다" "parserless 형식은 example: figma.code\`…\` 다"
  IDV="$(sed -n "s/^[[:space:]]*id:[[:space:]]*['\"]\([^'\"]*\)['\"].*/\1/p" "$f" | head -1)"
  if [ -z "$IDV" ]; then GL_ITEM="id 가 없다" bad "$f — id 가 없다" "export default 의 id: '<slug>' 는 필수다"
  else printf '%s\t%s\n' "$IDV" "$f" >> "$IDS"; fi
  grep -q 'TODO(link-component)' "$f" && GL_ITEM="골격의 TODO 가 남아 있다" bad "$f — 골격의 TODO 가 남아 있다 (속성 매핑 미작성)" "Figma 속성 ↔ props 를 채워야 매핑이다 — 지금은 <$COMPV /> 만 나온다"
  # R
  grep -qF "Code Connect \`$f\`" "$PM" 2>/dev/null \
    || GL_ITEM="project.md 에 등록되지 않았다" bad "$f — project.md '### 공통 컴포넌트 ↔ 노드' 에 등록되지 않았다" "bash .claude/skills/link-component/scripts/link-component.sh . <URL> $SRCV"
done

# I
CUR_SEC="ids"
DUP="$(cut -f1 "$IDS" | sort | uniq -d)"
if [ -n "$DUP" ]; then
  for d in $DUP; do GL_ITEM="id 가 중복이다" bad "id '$d' 가 중복이다" "$(grep "^$d	" "$IDS" | cut -f2 | tr '\n' ' ')"; done
elif [ -s "$IDS" ]; then
  ok "id 유일 — $(wc -l < "$IDS" | tr -d ' ')개"
fi
rm -f "$IDS"

# X
CUR_SEC="format"
if [ -n "$TSX" ]; then
  for x in $TSX; do GL_ITEM="parser 형식(.figma.tsx)이다" bad "$x — parser 형식(.figma.tsx)이다" "하네스는 parserless .figma.ts 한 형식만 쓴다 — 둘이 섞이면 발행 통로가 갈린다 (ADR 0028)"; done
fi

echo
echo "== 결과: 통과 $PASS / 실패 $FAILN / 건너뜀 $SKIPN =="
if [ "$FAILN" -gt 0 ]; then
  echo "실패 항목:$FAILED"
  write_json 1; exit 1
fi
[ "$PASS" -eq 0 ] && { echo "판정이 한 건도 완료되지 않았다 — 통과로 세지 않는다."; exit 2; }
echo "판정한 것은 전부 통과했다."
echo
echo "주의: 저장소 안의 매핑 판정이다. Figma 에 발행됐는지(get_code_connect_map)와 컴포넌트가"
echo "      published 인지는 판정하지 않았다 — 그쪽은 MCP·사람 몫이다 (ADR 0028)."
write_json 0
exit 0
