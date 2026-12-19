#!/usr/bin/env bash
# PR 컨벤션 리뷰 — 조언 노드 (스펙 0019 · ADR 0047).
#
# 사용법: pr-review.sh [<프로젝트>] --base=<ref> [옵션]
#   --base=<ref>     비교 기준 (PR base). 필수 — 없으면 범위를 알 수 없다
#   --out=<파일>     PR 코멘트 본문(마크다운)을 쓴다
#   --json=<파일>    판정 JSON 을 쓴다 (외부 오케스트레이터 접점)
#   --timeout=<초>   리뷰 한 번의 시간 상한 (기본 600)
#   --model=<id>     모델 (기본 claude-sonnet-5)
#   --cache-dir=<d>  판정 캐시. 같은 (변경 내용 · 규약) 조합은 모델을 다시 부르지 않는다
#
# 종료 코드: 0 리뷰 완료 (지적이 몇 건이든 0) / 2 미실행(설정) / 3 미실행(모델 호출 실패)
#   **1 을 쓰지 않는다.** 이 노드는 판정하지 않으므로 실패라는 상태가 없다 (ADR 0047).
#   2 = 설정이 그렇게 되어 있어서 안 돈 것: 자격증명·CLI·python 부재 · 정책 파일 부재 ·
#       기준 ref 부재 · 감사 대상 코드 변경 없음. 사람이 조치하기 전까지 매번 같다.
#   3 = 켜 두었는데 이번 실행이 모델에 닿지 못한 것: 연결 실패 · 크레딧 부족 ·
#       시간 상한 초과 · 응답이 스키마 밖. 다음 실행에서 달라질 수 있다.
#   둘을 가르는 이유는 워크플로가 다르게 다뤄야 하기 때문이다 — 2 는 체크를 초록으로
#   접고 3 은 사람이 볼 수 있게 남긴다 (이슈 #106).
#   어느 쪽이든 미실행을 통과로 세지 않는다 — --out 에 그 사유를 남긴다.
#
# 하지 않는 일: 병합 차단(조언이다) · git 쓰기(ADR 0004) · 코멘트 발행(워크플로 몫).
set -uo pipefail

DST="."; BASE=""; OUT=""; JSON_OUT=""; TMO=600; MODEL="claude-sonnet-5"; CACHE_DIR=""
for a in "$@"; do
  case "$a" in
    --base=*)       BASE="${a#--base=}" ;;
    --out=*)        OUT="${a#--out=}" ;;
    --json=*)       JSON_OUT="${a#--json=}" ;;
    --timeout=*)    TMO="${a#--timeout=}" ;;
    --model=*)      MODEL="${a#--model=}" ;;
    --cache-dir=*)  CACHE_DIR="${a#--cache-dir=}" ;;
    -h|--help)      sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
    -*)             echo "오류: 알 수 없는 옵션 — $a" >&2; exit 2 ;;
    *)              DST="$a" ;;
  esac
done

# 출력 경로는 cd 전에 절대경로로 고정한다 — 상대경로면 대상 디렉토리 안에 쓰인다.
abspath() { case "$1" in /*|[A-Za-z]:*) printf '%s' "$1" ;; *) printf '%s/%s' "$(pwd)" "$1" ;; esac; }
[ -n "$OUT" ] && OUT=$(abspath "$OUT")
[ -n "$JSON_OUT" ] && JSON_OUT=$(abspath "$JSON_OUT")
[ -n "$CACHE_DIR" ] && CACHE_DIR=$(abspath "$CACHE_DIR")

cd "$DST" 2>/dev/null || { echo "미실행: 대상 디렉토리 없음 — $DST" >&2; exit 2; }

# 실행해 보고 고른다 — Windows 의 스토어 스텁처럼 **존재하지만 돌지 않는** python3 가 있다.
PY=""
for c in python3 python py; do
  p=$(command -v "$c" 2>/dev/null) || continue
  [ -n "$p" ] || continue
  if [ "$("$p" -c 'print("ok")' 2>/dev/null)" = ok ]; then PY="$p"; break; fi
done

MARKER='<!-- harness-pr-review -->'

# 미실행으로 끝낼 때도 사람이 읽을 흔적을 남긴다 — 침묵한 미실행은 통과로 읽힌다.
#
# 미실행 사유는 두 갈래이고 종료 코드로 갈린다 (이슈 #106).
#   bail  → 2: 설정이 그래서 안 돈다. 사람이 조치하기 전까지 매 PR 에서 같은 결과다.
#              그래서 코멘트에 **끄는 방법**을 함께 적는다 — 리뷰를 쓰지 않기로 한
#              저장소가 이 코멘트를 지우는 방법을 모르면 그것이 상시 잡음이 된다.
#   bail3 → 3: 켜 두었는데 이번 실행이 모델에 닿지 못했다. 설정을 바꿀 일이 아니므로
#              끄는 방법을 적지 않는다. 다음 실행에서 달라질 수 있다.
# 종료는 bail·bail3 가 한다 — 종료 코드를 리터럴로 드러내야 graph-check 가 두 경로의
# 실존을 대조할 수 있다 (동적 `exit "$코드"` 는 문자열 검사에 잡히지 않는다).
emit_skip() {  # $1 = 사유, $2 = 종료 코드, $3 = 코멘트에 덧붙일 안내(없으면 생략)
  echo "미실행: $1" >&2
  if [ -n "$OUT" ]; then
    { echo "$MARKER"
      echo "## 컨벤션 리뷰 — 미실행"
      echo
      echo "$1"
      echo
      echo "> 미실행은 통과가 아니다. 이 PR 은 컨벤션 감사를 받지 않았다."
      [ -n "${3:-}" ] && { echo; echo "$3"; }
    } > "$OUT"
  fi
  [ -n "$JSON_OUT" ] && printf '{"node":"pr-review","status":"skipped","code":%s,"reason":%s}\n' \
      "$2" "$(printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g; s/^/"/; s/$/"/')" > "$JSON_OUT"
  return 0
}

# 안내하는 방법은 **이 코멘트가 보이는 상황에서 실제로 실행되는 것**이어야 한다.
# 코멘트가 보인다는 것은 리뷰 잡이 이미 렌더돼 있다는 뜻인데, `ci-setup --no-review` 는
# 게이트가 이미 있으면 거부하므로(exit 1) 그 자리에서 쓸 수 없다. 신규 렌더 전용이다.
# 실행되지 않는 안내는 정보가 아니라 잘못된 단서다 (이슈 #95 가 같은 갈래를 이미 잡았다).
bail() {  # $1 = 사유 — 설정에 따른 미실행
  emit_skip "$1" 2 "이 저장소에서 컨벤션 리뷰를 쓰지 않으려면 \`.github/workflows/harness-gate.yml\` 에서 \`review\` 잡을 지운다. 쓰려면 \`ANTHROPIC_API_KEY\` 를 조직 또는 저장소 시크릿에 등록한다."
  exit 2
}

bail3() {  # $1 = 사유 — 모델 호출이 닿지 못한 미실행
  emit_skip "$1" 3 "설정 문제가 아니라 이번 실행이 모델에 닿지 못한 것이다. 원인은 실행 로그에 남아 있다. 다시 푸시하면 다시 시도한다."
  exit 3
}

[ -n "$BASE" ] || bail "--base 가 없다 — 무엇과 비교할지 정해지지 않았다"
[ -n "$PY" ]   || bail "python 이 없다 — 판정 결과를 읽을 수 없다"
[ -f claude_docs/conventions/review.md ] || bail "claude_docs/conventions/review.md 가 없다 — 하네스가 설치된 프로젝트가 아니다"

SKILL_DIR=".claude/skills/convention-audit"
PROMPT_FILE="$SKILL_DIR/policy/pr-review-prompt.md"
SCHEMA_FILE="$SKILL_DIR/policy/review-schema.json"
for f in "$PROMPT_FILE" "$SCHEMA_FILE"; do
  [ -f "$f" ] || bail "$f 가 없다 — 리뷰 정책이 설치되지 않았다"
done

command -v claude >/dev/null 2>&1 || bail "claude CLI 가 없다"
[ -n "${ANTHROPIC_API_KEY:-}${CLAUDE_CODE_OAUTH_TOKEN:-}${ANTHROPIC_AUTH_TOKEN:-}" ] \
  || bail "자격증명이 없다 (ANTHROPIC_API_KEY 미설정) — 이 저장소는 리뷰를 켜지 않았다"

git rev-parse --verify "$BASE" >/dev/null 2>&1 || bail "기준 ref 를 찾을 수 없다 — $BASE (얕은 체크아웃이면 fetch-depth 를 늘린다)"

# ── 범위 ─────────────────────────────────────────────────────────
CHANGED=$(git diff --name-only --diff-filter=ACMR "$BASE...HEAD" 2>/dev/null || true)
[ -n "$CHANGED" ] || bail "변경 파일이 없다"

# 문서·이미지만 바뀐 PR 은 감사 대상이 아니다. 설정 파일(yml·gradle)은 대상이다 —
# conventions/config.md · build.md 가 그 자리를 규칙으로 갖고 있다.
CODE=$(printf '%s\n' "$CHANGED" | grep -viE '\.(md|mdx|txt|png|jpe?g|gif|svg|webp|ico|pdf|lock)$' \
       | grep -viE '(^|/)(LICENSE|CHANGELOG\.md|\.gitignore|\.gitattributes)$' || true)
[ -n "$CODE" ] || bail "문서·이미지만 바뀌었다 — 감사할 코드 변경이 없다"

NCODE=$(printf '%s\n' "$CODE" | wc -l | tr -d ' ')

# ── 캐시 키 — 변경 내용과 규약이 같으면 같은 판정이다 ────────────
cache_key() {
  { git diff "$BASE...HEAD" 2>/dev/null
    git ls-files -s claude_docs/conventions .claude/skills/convention-audit 2>/dev/null
    printf 'model=%s\n' "$MODEL"
  } | "$PY" -c "import sys,hashlib;print(hashlib.sha256(sys.stdin.buffer.read()).hexdigest()[:32])"
}
KEY=""; CACHED=""
if [ -n "$CACHE_DIR" ]; then
  mkdir -p "$CACHE_DIR"
  KEY=$(cache_key)
  [ -f "$CACHE_DIR/$KEY.json" ] && CACHED="$CACHE_DIR/$KEY.json"
fi

echo "== PR 컨벤션 리뷰 (조언) =="
echo "   기준 : $BASE...HEAD"
echo "   범위 : 코드 $NCODE 개"
echo "   모델 : $MODEL"
[ -n "$CACHED" ] && echo "   캐시 : 적중 ($KEY)"
echo

# ── 호출 ─────────────────────────────────────────────────────────
RAW=""
if [ -n "$CACHED" ]; then
  RAW=$(cat "$CACHED")
else
  PROMPT=$(cat "$PROMPT_FILE")
  PROMPT="$PROMPT

## 이번 리뷰의 범위

기준 \`$BASE\` 와 \`HEAD\` 사이에서 바뀐 파일은 아래와 같다. 여기서 출발하되 교차 비교표가
가리키는 상대편 파일을 함께 열어 읽는다.

$(printf '%s\n' "$CODE" | sed 's/^/- /')

변경 내용은 \`git diff $BASE...HEAD\` 로 확인한다."

  RUNNER=""
  command -v timeout >/dev/null 2>&1 && RUNNER="timeout $TMO"
  # --json-schema 는 **인라인 JSON 문자열**을 받는다. 파일 경로를 넘기면 CLI 가
  # 인자 파싱에서 거부하고(`--json-schema is not valid JSON`) 모델은 한 번도 불리지
  # 않는다 (이슈 #89 — CLI 2.1.272 실측). 그래서 내용을 펼쳐서 넘긴다.
  SCHEMA=$(cat "$SCHEMA_FILE")
  # </dev/null: claude -p 는 stdin 이 있으면 읽어 들여 프롬프트를 오염시킨다.
  RAW=$($RUNNER claude -p "$PROMPT" \
          --allowed-tools "Read,Glob,Grep,Bash(git diff:*)" \
          --output-format json \
          --json-schema "$SCHEMA" \
          --model "$MODEL" \
        </dev/null 2>&1 || true)
fi

# 출력이 비는 자리에 연결 실패·인증 거부·크레딧 부족·시간 상한이 함께 들어온다.
# 위쪽 `|| true` 가 CLI 의 비정상 종료를 삼키므로 여기서는 빈 출력으로만 보인다.
# 설정이 아니라 이번 실행의 문제이므로 3 이다 (이슈 #106).
[ -n "$RAW" ] || bail3 "모델이 아무 출력도 내지 않았다 (시간 상한 ${TMO}초 초과·연결 실패·크레딧 부족일 수 있다)"

# ── 판정 추출 + 렌더 ─────────────────────────────────────────────
# 모델 응답이 스키마를 만족하지 못하면 통과로 적지 않는다 — 미실행이다.
RAW_FILE=$(mktemp 2>/dev/null || echo "./.pr-review-raw.$$")
printf '%s' "$RAW" > "$RAW_FILE"
# PYTHONIOENCODING: Windows 기본 콘솔 인코딩(cp949)이면 한글 렌더가 도중에 끊긴다.
RENDER=$(PYTHONIOENCODING=utf-8 "$PY" - "$MARKER" "$BASE" "$NCODE" "$MODEL" "$RAW_FILE" <<'PYEOF'
import sys, json, io
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass
marker, base, ncode, model, raw_file = sys.argv[1:6]
with open(raw_file, encoding="utf-8", errors="replace") as fh:
    raw = fh.read()

def fail(reason):
    print("STATUS=SKIPPED")
    print("REASON=" + reason)
    sys.exit(0)

try:
    env = json.loads(raw)
except Exception:
    fail("모델 응답을 JSON 으로 읽을 수 없다")

v = env.get("structured_output") if isinstance(env, dict) else None
if not isinstance(v, dict) or "findings" not in v:
    fail("모델 판정이 스키마를 만족하지 않는다 (structured_output 없음)")

findings = v.get("findings") or []
no_rule = v.get("no_rule") or []
bad = [f for f in findings if not f.get("basis")]
if bad:
    fail("근거 문서 경로 없는 지적이 %d 건 — 감사로 성립하지 않는다" % len(bad))

order = {"치명": 0, "경고": 1, "참고": 2}
findings.sort(key=lambda f: order.get(f.get("severity"), 3))
n = {k: sum(1 for f in findings if f.get("severity") == k) for k in ("치명", "경고", "참고")}

out = io.StringIO()
w = out.write
w(marker + "\n")
w("## 컨벤션 리뷰 (조언)\n\n")
w("> 이 리뷰는 병합을 막지 않는다. 지적의 채택 여부는 사람이 정한다.\n\n")
w("기준 `%s` 대비 코드 %s 개를 봤다. 치명 %d / 경고 %d / 참고 %d / 규칙 부재 %d.\n\n"
  % (base, ncode, n["치명"], n["경고"], n["참고"], len(no_rule)))

if v.get("truncated"):
    w("### 범위를 다 보지 못했다\n\n")
    w("시간 상한에 걸려 아래를 보지 못했다. **못 본 것은 통과가 아니다.**\n\n")
    w("> " + (v.get("excluded") or "무엇을 못 봤는지 기록되지 않았다").strip() + "\n\n")
elif v.get("excluded"):
    w("범위에서 뺀 것: " + v["excluded"].strip() + "\n\n")

if findings:
    w("### 위반\n\n")
    for f in findings:
        loc = f.get("file", "?")
        if f.get("line"):
            loc += ":%d" % f["line"]
        w("#### [%s] %s\n\n" % (f.get("severity", "?"), f.get("title", "")))
        w("- 위치: `%s`\n" % loc)
        if f.get("counterpart"):
            w("- 대조: `%s`\n" % f["counterpart"])
        w("- 근거: %s\n" % f.get("basis"))
        if f.get("cross_check"):
            w("- 교차 비교표: %s\n" % f["cross_check"])
        w("\n%s\n\n" % (f.get("detail") or "").strip())
else:
    w("### 위반 없음\n\n규약과 어긋난 지점을 찾지 못했다.\n\n")

if no_rule:
    w("### 규칙 부재\n\n")
    w("어긋나 보이지만 `claude_docs` 에 정한 문서가 없어 위반으로 판정하지 않았다. ADR 대상이다.\n\n")
    for r in no_rule:
        w("- `%s` — **%s**: %s\n" % (r.get("file", "?"), r.get("topic", ""), r.get("detail", "")))
    w("\n")

w("---\n")
w("_%s · 감사 축만 본다 (`conventions/review.md` §1·§2·§4·§5·§6). "
  "결과가 틀리는 것(§3)은 이 리뷰의 축이 아니다._\n" % model)

print("STATUS=OK")
print("COUNTS=%d,%d,%d,%d" % (n["치명"], n["경고"], n["참고"], len(no_rule)))
print("VERDICT=" + json.dumps(v, ensure_ascii=False))
print("BODY_BEGIN")
sys.stdout.write(out.getvalue())
PYEOF
)
rm -f "$RAW_FILE"

STATUS=$(printf '%s\n' "$RENDER" | sed -n 's/^STATUS=//p' | head -1)
if [ "$STATUS" != OK ]; then
  # 원본 응답의 앞부분을 실행 로그에 남긴다 — 자격증명이 틀렸을 때 CLI 의 인증 오류가
  # 여기에만 있고, 이것을 버리면 코멘트에는 "JSON 으로 읽을 수 없다" 만 남아 원인을
  # 추적할 근거가 사라진다. **코멘트가 아니라 로그다** (PR 본문에 오류 원문을 싣지 않는다).
  echo "--- 모델 응답 앞부분 (원인 추적용) ---" >&2
  printf '%s\n' "$RAW" | head -5 >&2
  echo "--- 여기까지 ---" >&2
  bail3 "$(printf '%s\n' "$RENDER" | sed -n 's/^REASON=//p' | head -1)"
fi

COUNTS=$(printf '%s\n' "$RENDER" | sed -n 's/^COUNTS=//p' | head -1)
VERDICT=$(printf '%s\n' "$RENDER" | sed -n 's/^VERDICT=//p' | head -1)
BODY=$(printf '%s\n' "$RENDER" | sed -n '/^BODY_BEGIN$/,$p' | tail -n +2)
# 렌더가 도중에 끊기면 빈 코멘트가 남는다 — 빈 코멘트는 "볼 것 없음" 으로 읽힌다.
printf '%s' "$BODY" | grep -q "$MARKER" || bail3 "코멘트 본문 렌더가 끊겼다"

[ -n "$OUT" ] && printf '%s\n' "$BODY" > "$OUT"
if [ -n "$JSON_OUT" ]; then
  printf '{"node":"pr-review","status":"ok","base":"%s","files":%s,"model":"%s","verdict":%s}\n' \
    "$BASE" "$NCODE" "$MODEL" "$VERDICT" > "$JSON_OUT"
fi
# 캐시는 스키마를 통과한 판정만 적재한다 — 깨진 응답을 캐시하면 그 조합이 영영 미실행이다.
if [ -n "$CACHE_DIR" ] && [ -z "$CACHED" ] && [ -n "$KEY" ]; then
  printf '%s' "$RAW" > "$CACHE_DIR/$KEY.json"
fi

IFS=, read -r C1 C2 C3 C4 <<EOF
$COUNTS
EOF
echo "  치명 $C1 · 경고 $C2 · 참고 $C3 · 규칙부재 $C4"
[ -n "$OUT" ] && echo "  코멘트 본문 $OUT"
[ -n "$JSON_OUT" ] && echo "  판정 $JSON_OUT"
echo
echo "리뷰 완료 — 이 결과는 판정이 아니라 조언이다 (ADR 0047)."
exit 0
