#!/usr/bin/env bash
# 주석 규약(`claude_docs/conventions/comment.md`) 중 **형태가 결정 가능한 것만** 판정한다.
#
# 사용법: comment-check.sh [<프로젝트>] [--base=<git ref>|--all] [--json=<파일>]
#   (기본)         git 저장소면 **미커밋 변경·신규 파일만** 판정한다 (`harness check` 와 같은 선 — ADR 0019).
#                  변경이 없으면 미실행(2). git 저장소가 아니면 소스 트리 전체
#   --base=<ref>   git 기준 ref 대비 변경·신규 파일만 판정 (CI 클린 체크아웃용)
#   --all          소스 트리 전체 (실측: 10앱 3,629파일 183초 — 변경분은 2초. ADR 0048 추기)
#   --json=<파일>  판정 결과를 JSON 으로 (판정기 공통 계약 — ADR 0011. 미실행(2)에는 쓰지 않는다)
#
# 종료 코드: 0 판정 통과 / 1 결함 / 2 미실행(판정할 소스 없음·경로 없음)
#
# FAIL (형태가 결정 가능해 취향의 여지가 없다 — ADR 0048):
#   T  추적 식별자 없는 TODO/FIXME — `#42`·`PROJ-142`·URL 중 하나가 없으면 영구 잔존물이다
#   D  주석 처리된 죽은 코드 — 문장형(`;` 종료·import/return)·주석 처리된 JSX 태그.
#      git 이 이력의 SSOT 다. 한글이 든 줄은 산문일 수 있어 D 로 세지 않는다(정밀도 우선)
#
# 경고 (note — 의미가 걸려 기계가 확정할 수 없다. 판정은 comment-guardian·감사 22번의 몫):
#   S  단계 번호 주석 (`// 1. …` 이 한 파일에 2줄 이상) — 메서드 분리 신호
#   J  JSX 라벨 주석 (`{/* Header */}` 류 — 3단어 이하, Why 표지 없음)
#   P  설명 없는 `@param`/`@return` — 시그니처 재진술 Javadoc/JSDoc 의 지문
#   L  5줄 이상 연속 주석 블록 — 리팩터링·문서 승격 후보
#
# 판정하지 않는 것:
#   - 주석의 **의미** (코드 재진술인가, Why 를 적었는가, 코드와 어긋났는가) — LLM·사람의 몫이다.
#     오탐이 쌓인 게이트는 통째로 무시된다 (ADR 0019)
#   - 보존 마커가 든 줄 (AI-DRAFT-REVIEW·CONVENTION-EXCEPTION·SECURITY-OK·린트 억제·라이선스 등)
#   - `*.figma.ts` 의 TODO — code-connect-check 소관이다. `*.d.ts`·`*.min.js` 도 제외
#   - 파일명에 permission 이 든 파일의 D — 주석 처리된 권한 규칙은 fe-check 의 판정 입력이다
set -uo pipefail

DST="."; BASE=""; JSON_OUT=""
for a in "$@"; do
  case "$a" in
    --base=*)  BASE="${a#--base=}" ;;
    --all)     ALL=1 ;;
    --json=*)  JSON_OUT="${a#--json=}" ;;
    -h|--help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)         DST="$a" ;;
  esac
done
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
gate_ledger_arm comment-check PASS FAILN NOTEN

PASS=0; FAILN=0; NOTEN=0; FAILED=""; JSON_CHECKS=""; CUR_SEC="comment"
# JSON 이스케이프는 bash 치환으로 한다 — 판정마다 sed·tr 파이프를 띄우면 Windows(Git Bash)에서
# 프로세스 기동 비용이 쌓인다 (graph-check.sh 와 같은 이유). _je 는 결과를 _J 에 담는다.
_je() { local bs='\' q='"'; _J=$1; _J=${_J//"$bs"/"$bs$bs"}; _J=${_J//"$q"/"$bs$q"}
        _J=${_J//$'\n'/}; _J=${_J//$'\r'/}; _J=${_J//$'\t'/}; }
jesc() { _je "$1"; printf '%s' "$_J"; }
jadd() { local s n d; _je "$CUR_SEC"; s=$_J; _je "$2"; n=$_J; _je "${3:-}"; d=$_J
         JSON_CHECKS="$JSON_CHECKS
    {\"section\":\"$s\",\"status\":\"$1\",\"name\":\"$n\",\"detail\":\"$d\"},"; }
ok()   { printf '  PASS  %s\n' "$1"; PASS=$((PASS+1)); jadd pass "$1" ""; }
bad()  { gate_ledger_item "${GL_ITEM-$1}" 2>/dev/null; printf '  FAIL  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"
         FAILN=$((FAILN+1)); jadd fail "$1" "${2:-}"; FAILED="$FAILED
    - $1"; }
note() { printf '  WARN  %s\n' "$1"; [ -n "${2:-}" ] && printf '        %s\n' "$2"
         NOTEN=$((NOTEN+1)); jadd note "$1" "${2:-}"; }
write_json() {
  [ -n "$JSON_OUT" ] || return 0
  { printf '{\n  "tool": "comment-check",\n  "target": "%s",\n' "$(jesc "$(pwd)")"
    printf '  "pass": %d,\n  "fail": %d,\n  "skip": %d,\n' "$PASS" "$FAILN" "$NOTEN"
    printf '  "checks": [%s\n  ],\n  "exit": %d\n}\n' "${JSON_CHECKS%,}" "$1"
  } > "$JSON_OUT"; echo; echo "  보고  $JSON_OUT (--json)"
}

# ── 판정 대상 수집 ────────────────────────────────────────────────
# 하네스 자산(.claude/.cursor/.harness/claude_docs/…)과 외부 도구가 만든 그 사본(.agents/.codex),
# 빌드 산출물은 대상이 아니다 —
# 이 판정기의 대상은 **그 프로젝트의 소스**다.
is_src() {
  case "$1" in
    *.figma.ts|*.d.ts|*.min.js) return 1 ;;
    *.java|*.ts|*.tsx|*.js|*.jsx) return 0 ;;
  esac
  return 1
}
FILES=""; MISSING=0; MODE=""
# 기본은 미커밋 변경분이다 — --base 도 --all 도 없고 git 저장소면 `git status` 가 대상이다. 전체 스캔은
# 3,629파일에 183초(실측)라 팀 실행마다 4분을 먹었고, 그 경고의 전부가 이번 변경 밖의 기존 파일이었다.
if [ -z "$BASE" ] && [ -z "${ALL:-}" ] && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  MODE="uncommitted"
  RAW="$(git -c core.quotepath=false status --porcelain -uall -- . 2>/dev/null | grep -v '^ *D' | sed -E 's/^.. //; s/^"(.*)"$/\1/; s/.* -> //')"
  # porcelain 경로는 저장소 루트 기준이다 — 하위 디렉토리를 대상으로 주면 상대화한다 (#167 과 같은 함정)
  PREFIX="$(git rev-parse --show-prefix 2>/dev/null)"
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    [ -n "$PREFIX" ] && { case "$f" in "$PREFIX"*) f="${f#"$PREFIX"}" ;; *) continue ;; esac; }
    [ -f "$f" ] || { MISSING=$((MISSING+1)); continue; }
    case "$f" in
      .claude/*|.cursor/*|.harness/*|.agents/*|.codex/*|claude_docs/*|harness_docs/*|_workspace*|node_modules/*) continue ;;
    esac
    is_src "$f" && FILES="$FILES
$f"
  done <<EOF
$RAW
EOF
elif [ -n "$BASE" ] && git rev-parse --verify "$BASE" >/dev/null 2>&1; then
  MODE="base"
  # 두 목록 모두 대상 디렉토리 기준 경로여야 한다. `git diff --name-only` 는 기본이 저장소 루트
  # 기준이라 하위 모듈을 대상으로 주면 수정 파일이 `[ -f ]` 에서 조용히 빠졌다 (#167)
  RAW="$( { git diff --name-only --relative --diff-filter=ACMR "$BASE" -- . 2>/dev/null
            git ls-files --others --exclude-standard -- . 2>/dev/null; } | sort -u)"
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    [ -f "$f" ] || { MISSING=$((MISSING+1)); continue; }
    case "$f" in
      .claude/*|.cursor/*|.harness/*|.agents/*|.codex/*|claude_docs/*|harness_docs/*|_workspace*|node_modules/*) continue ;;
    esac
    is_src "$f" && FILES="$FILES
$f"
  done <<EOF
$RAW
EOF
else
  [ -n "$BASE" ] && echo "주의: --base=$BASE 를 git 에서 찾지 못해 전체 스캔으로 진행한다" >&2
  MODE="all"
  FILES="$(find . \
    \( -name node_modules -o -name .git -o -name .next -o -name dist -o -name build -o -name out \
       -o -name coverage -o -name target -o -name .gradle -o -name .idea \
       -o -name .claude -o -name .cursor -o -name .harness -o -name .agents -o -name .codex \
       -o -name claude_docs -o -name harness_docs -o -name '_workspace*' \) -prune \
    -o -type f \( -name '*.java' -o -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' \) -print 2>/dev/null \
    | sed 's#^\./##' | sort)"
  KEPT=""
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    is_src "$f" && KEPT="$KEPT
$f"
  done <<EOF
$FILES
EOF
  FILES="$KEPT"
fi
NFILE="$(printf '%s\n' "$FILES" | grep -c . 2>/dev/null || true)"
if [ "${NFILE:-0}" -eq 0 ]; then
  if [ "$MODE" = "uncommitted" ]; then
    echo "미실행: 미커밋 변경에 소스 파일(java·ts·tsx·js·jsx)이 없다 — 전체를 보려면 --all, 커밋된 변경분은 --base=<ref>" >&2
  else
    echo "미실행: 판정할 소스 파일(java·ts·tsx·js·jsx)이 없다 — 판정 대상이 없다." >&2
  fi
  [ "$MISSING" -gt 0 ] && echo "        (변경 목록의 경로 ${MISSING}개를 대상 디렉토리에서 찾지 못했다)" >&2
  exit 2
fi

echo "== 주석 규약 판정: $(basename "$(pwd)") =="
echo "   기준 : claude_docs/conventions/comment.md (판정 배선 절 — 형태가 결정 가능한 축만)"
echo "   대상 : ${NFILE}개 파일$( case "$MODE" in base) printf ' (--base=%s 변경분)' "$BASE" ;; uncommitted) printf ' (미커밋 변경분 — 전체는 --all)' ;; all) printf ' (전체 스캔)' ;; esac )"
echo
# 변경 목록에 있는데 디스크에서 못 찾은 경로 — 경로 기준이 다시 어긋나면 판정 누락이 여기로 드러난다
[ "$MISSING" -gt 0 ] && note "변경 목록의 경로 ${MISSING}개를 대상 디렉토리에서 찾지 못해 판정하지 않았다" \
  "판정 누락일 수 있다 — 저장소 루트를 대상으로 다시 돌려 비교한다"

# ── 파일 단위 스캔 ────────────────────────────────────────────────
# 출력: CODE<TAB>줄번호<TAB>내용요약. LC_ALL=C — 한글 판정은 바이트(비ASCII)로 본다.
AWKF="$(mktemp 2>/dev/null || echo "${TMPDIR:-/tmp}/comment-check.$$.awk")"
cat > "$AWKF" <<'AWKEOF'
function trim(s) { gsub(/^[ \t]+|[ \t\r]+$/, "", s); return s }
function summary(s) { s = trim(s); if (length(s) > 70) s = substr(s, 1, 70) "…"; gsub(/\t/, " ", s); return s }
BEGIN { inblk = 0; blines = 0; bstart = 0; run = 0; rstart = 0; steps = 0; sfirst = 0 }
{
  line = $0
  # 보존 마커·린트 억제·라이선스 줄은 판정하지 않는다 (comment.md 보존 목록)
  if (line ~ /AI-DRAFT-REVIEW|CONVENTION-EXCEPTION|SECURITY-OK|eslint-|@ts-|prettier-ignore|biome-ignore|istanbul ignore|NOSONAR|noqa|SPDX|Copyright|copyright|[Ll]icense|<!-- (BE|FE) -->/) {
    run = 0; if (inblk && line ~ /\*\//) { inblk = 0; blines = 0 }; next
  }
  hangul = (line ~ /[^\000-\177]/)

  # 블록 주석 상태
  if (!inblk && line ~ /^[ \t]*\/\*/ && line !~ /\*\//) { inblk = 1; blines = 1; bstart = NR }
  else if (inblk) {
    blines++
    if (line ~ /\*\//) {
      # 블록은 구분자(/**·*/)가 2줄을 먹으므로 본문 5줄 기준 = 7줄부터
      if (blines >= 7) printf "L\t%d\t%d줄 블록 주석\n", bstart, blines
      inblk = 0; blines = 0
    }
  }

  iscmt = (line ~ /^[ \t]*\/\//)

  # T — 추적 없는 TODO/FIXME (주석 문맥에서만)
  if (line ~ /TODO|FIXME/ && (iscmt || inblk || line ~ /\/\/|\/\*/)) {
    if (line !~ /#[0-9]+/ && line !~ /[A-Z][A-Z0-9]+-[0-9]+/ && line !~ /https?:\/\//)
      printf "T\t%d\t%s\n", NR, summary(line)
  }

  # P — 설명 없는 @param/@return
  if (line ~ /^[ \t]*\*?[ \t]*@param[ \t]+[A-Za-z_$][A-Za-z0-9_$]*[ \t]*$/ ||
      line ~ /^[ \t]*\*?[ \t]*@returns?[ \t]*$/)
    printf "P\t%d\t%s\n", NR, summary(line)

  # S — 단계 번호 주석 수집
  if (line ~ /^[ \t]*\/\/[ \t]*[0-9]+[.)][ \t]/ || line ~ /\{\/\*[ \t]*[0-9]+[.)][ \t]/) {
    steps++; if (steps == 1) sfirst = NR
  }

  if (iscmt) {
    body = line; sub(/^[ \t]*\/\/+[ \t]?/, "", body)
    # D — 주석 처리된 죽은 코드 (한글이 든 줄·예시 표기는 산문으로 보고 세지 않는다)
    if (!hangul && !permfile && body !~ /TODO|FIXME|예:|e\.g\.|example|see / ) {
      if (body ~ /^[A-Za-z_$@(].*;[ \t]*$/ || body ~ /^(import|return|throw)[ \t]/)
        printf "D\t%d\t%s\n", NR, summary(body)
    }
    run++; if (run == 1) rstart = NR
  } else {
    if (run >= 5) printf "L\t%d\t%d줄 연속 주석\n", rstart, run
    run = 0
  }

  # JSX 한 줄 주석
  if (match(line, /\{\/\*.*\*\/\}/)) {
    inner = substr(line, RSTART + 3, RLENGTH - 7)
    inner = trim(inner)
    # D — 주석 처리된 JSX 태그
    if (!permfile && inner ~ /^<[A-Za-z]/) printf "D\t%d\t%s\n", NR, summary(inner)
    # J — 라벨 주석: 3단어 이하 + Why 표지 없음
    else if (inner != "" && split(inner, w, /[ \t]+/) <= 3 &&
             inner !~ /때문|므로|위해|since|because|workaround|http|TODO|FIXME|[0-9]+[.)]/)
      printf "J\t%d\t{/* %s */}\n", NR, summary(inner)
  }
}
END {
  if (run >= 5) printf "L\t%d\t%d줄 연속 주석\n", rstart, run
  if (steps >= 2) printf "S\t%d\t단계 번호 주석 %d줄\n", sfirst, steps
}
AWKEOF

TFIND=""; DFIND=""; SFIND=""; JFIND=""; PFIND=""; LFIND=""
while IFS= read -r f; do
  [ -n "$f" ] && [ -f "$f" ] || continue
  PERM=0; case "$f" in *permission*|*Permission*) PERM=1 ;; esac
  OUT="$(LC_ALL=C awk -v permfile="$PERM" -f "$AWKF" "$f" 2>/dev/null)"
  [ -n "$OUT" ] || continue
  while IFS="$(printf '\t')" read -r code ln detail; do
    [ -n "$code" ] || continue
    case "$code" in
      T) TFIND="$TFIND
$f:$ln  $detail" ;;
      D) DFIND="$DFIND
$f:$ln  $detail" ;;
      S) SFIND="$SFIND
$f:$ln  $detail" ;;
      J) JFIND="$JFIND
$f:$ln  $detail" ;;
      P) PFIND="$PFIND
$f:$ln  $detail" ;;
      L) LFIND="$LFIND
$f:$ln  $detail" ;;
    esac
  done <<EOF2
$OUT
EOF2
done <<EOF
$FILES
EOF
rm -f "$AWKF"

show() {  # $1=목록  — 상위 15건 + 나머지 건수
  printf '%s\n' "$1" | sed '/^$/d' | head -15 | sed 's/^/          /'
  n="$(printf '%s\n' "$1" | grep -c . 2>/dev/null)"
  [ "${n:-0}" -gt 15 ] && printf '          … 그리고 %d건 더\n' "$((n-15))"
}
cnt() { printf '%s\n' "$1" | grep -c . 2>/dev/null || true; }

# ── FAIL 축 ──────────────────────────────────────────────────────
CUR_SEC="todo"
TN="$(cnt "$TFIND")"
if [ "${TN:-0}" -gt 0 ]; then
  GL_ITEM="추적 식별자 없는 TODO/FIXME" bad "추적 식별자 없는 TODO/FIXME ${TN}건" "이슈 번호(#N)·티켓 키(KEY-123)·URL 중 하나 + 제거 조건을 적거나 그 자리에서 해결한다 (conventions/comment.md ## TODO / FIXME)"
  show "$TFIND"
else ok "TODO/FIXME — 전부 추적 식별자가 있다 (또는 없음)"; fi

CUR_SEC="deadcode"
DN="$(cnt "$DFIND")"
if [ "${DN:-0}" -gt 0 ]; then
  GL_ITEM="주석 처리된 죽은 코드" bad "주석 처리된 죽은 코드 ${DN}건" "지운다 — 되살릴 것은 git 에 있다 (conventions/comment.md ## 지우는 것)"
  show "$DFIND"
else ok "주석 처리된 죽은 코드 — 없음"; fi

# ── 경고 축 (의미 판정은 comment-guardian·감사 22번의 몫) ─────────
CUR_SEC="steps";     SN="$(cnt "$SFIND")"
[ "${SN:-0}" -gt 0 ] && { note "단계 번호 주석 ${SN}개 파일" "메서드·함수 분리 신호다 (comment.md ## 주석보다 먼저 할 것 2번)"; show "$SFIND"; }
CUR_SEC="jsx-label"; JN="$(cnt "$JFIND")"
[ "${JN:-0}" -gt 0 ] && { note "JSX 라벨 의심 주석 ${JN}건" "컴포넌트 이름이 역할을 말하게 한다 (comment.md ## 프론트에서 특히)"; show "$JFIND"; }
CUR_SEC="javadoc";   PN="$(cnt "$PFIND")"
[ "${PN:-0}" -gt 0 ] && { note "설명 없는 @param/@return ${PN}건" "시그니처 재진술 문서의 지문이다 (comment.md ## Javadoc / JSDoc)"; show "$PFIND"; }
CUR_SEC="long-block"; LN="$(cnt "$LFIND")"
[ "${LN:-0}" -gt 0 ] && { note "5줄 이상 주석 블록 ${LN}건" "리팩터링하거나 conventions/·decisions/ 로 올리고 경로만 남긴다 (comment.md ## 쓸 때)"; show "$LFIND"; }
[ "$NOTEN" -eq 0 ] && { CUR_SEC="advisory"; ok "경고 축(단계 번호·JSX 라벨·빈 태그·긴 블록) — 해당 없음"; }

echo
echo "== 결과: 통과 $PASS / 실패 $FAILN / 경고 $NOTEN =="
if [ "$FAILN" -gt 0 ]; then
  echo "실패 항목:$FAILED"
  echo
  echo "이 판정은 형태가 결정 가능한 축만 본다. 주석의 **의미**(재진술·Why 부재·코드와 불일치)는"
  echo "comment-guardian·감사 교차비교 22번이 conventions/comment.md 를 근거로 본다."
  write_json 1; exit 1
fi
echo "형태 축은 깨끗하다. 주석의 의미 판정(재진술·Why 부재)은 이 판정기 밖이다 — 통과를 \"주석 규약"
echo "전부 준수\"로 옮겨 적지 않는다."
write_json 0
exit 0
