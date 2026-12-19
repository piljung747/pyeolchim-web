#!/usr/bin/env bash
# 벤치마크 장부에 케이스·Run 자리를 만들고, 옛 단일 파일 케이스를 샤드 구조로 옮긴다 (ADR 0059).
#
# 사용법:
#   benchmark-ledger.sh new [<프로젝트>] (--slug=<작업슬러그> | --case=<케이스id>) [--root=<디렉토리>]
#   benchmark-ledger.sh migrate [<프로젝트>] [--from=<디렉토리>] [--root=<디렉토리>]
#
#   new     : --slug 면 케이스 <YYYYMMDD>-<작성자>-<슬러그>/case.json 을 새로 만들고,
#             --case 면 기존 케이스를 쓴다. 어느 쪽이든 runs/<YYYYMMDDTHHMMSS>-<작성자>.json 을
#             Run 템플릿으로 하나 만든다 (ts·author 는 채워 둔다). 같은 이름이 있으면 -2, -3 을 붙인다.
#             stdout 마지막 두 줄이 case=<디렉토리> · run=<파일> 이다 — 기록자는 그 파일을 채운다.
#   migrate : --from 의 옛 케이스 파일(<id>.json, runs[] 배열)을 케이스 하나씩 샤드 구조로 옮기고
#             원본을 지운다. 케이스 id 는 <created 날짜>-<작성자>-<옛 id 에서 앞 NNNN- 을 뗀 슬러그>,
#             Run 작성자는 이전을 실행한 사람이다 (옛 Run 에는 작성자가 없다 — 케이스 notes 에 남긴다).
#             옮길 자리가 이미 있으면 그 케이스는 건드리지 않고 실패로 센다.
#             기본 --from 은 _workspace/metrics/benchmarks 다.
#
#   --root : 장부 디렉토리. 기본은 대상 claude_docs/benchmarks, 하네스 원본(.claude/skills/harness-install
#            가 있는 저장소)은 benchmarks/cases 다 — 원본의 claude_docs/ 는 대상에 배포되는 자리다.
#
# 작성자는 git config user.email 의 @ 앞을 [a-z0-9._-] 로 줄인 값이고, 없으면 unknown 이다.
# 종료 코드: 0 성공 / 1 오류(인자·node 부재·쓰기 실패·이전 충돌·깨진 JSON — 깨진 파일은 옮기지 않는다).
# 판정하지 않는다 — 장부의 그릇을 만들 뿐이다 (ADR 0022 결정 5 와 같은 선).
set -uo pipefail

SUB="${1:-}"; shift 2>/dev/null || true
case "$SUB" in
  new|migrate) ;;
  -h|--help|"") sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
  *) echo "오류: 알 수 없는 하위 명령 — $SUB (new | migrate)" >&2; exit 1 ;;
esac

DST="."; SLUG=""; CASE=""; ROOT=""; FROM=""
for a in "$@"; do
  case "$a" in
    --slug=*) SLUG="${a#--slug=}" ;;
    --case=*) CASE="${a#--case=}" ;;
    --root=*) ROOT="${a#--root=}" ;;
    --from=*) FROM="${a#--from=}" ;;
    -*)       echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *)        DST="$a" ;;
  esac
done
case "$ROOT" in ""|/*|[A-Za-z]:[/\\]*) ;; *) ROOT="$(pwd)/$ROOT" ;; esac
case "$FROM" in ""|/*|[A-Za-z]:[/\\]*) ;; *) FROM="$(pwd)/$FROM" ;; esac
ASSETS="$(cd "$(dirname "$0")/../assets" 2>/dev/null && pwd)" || { echo "오류: 템플릿 디렉토리를 찾지 못했다" >&2; exit 1; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "오류: node 가 없다 — 장부는 JSON 이라 node 가 필요하다" >&2; exit 1; }

if [ -z "$ROOT" ]; then
  if [ -d ".claude/skills/harness-install" ]; then ROOT="benchmarks/cases"; else ROOT="claude_docs/benchmarks"; fi
fi

# 여러 줄 스크립트는 `node -e` 인자로 넘기지 않는다 (#177 — Volta shim 이 여러 줄 인자를 자른다).
node_script() {
  mkdir -p _workspace || return 1
  local f="$PWD/_workspace/.node-script.$$.$RANDOM.cjs" rc
  cat > "$f" || return 1
  node "$f" "$@"; rc=$?
  rm -f "$f"; return $rc
}

AUTHOR=$(git config user.email 2>/dev/null | sed 's/@.*//' | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9._-]/-/g; s/--*/-/g; s/^[-.]*//; s/[-.]*$//')
[ -n "$AUTHOR" ] || AUTHOR="unknown"

# 같은 이름이 있으면 -2, -3 … 을 붙인다 (같은 작성자가 같은 초에 두 번 기록한 경우)
free_path() {
  local base="$1" ext="$2" p n=2
  p="$base$ext"
  while [ -e "$p" ]; do p="$base-$n$ext"; n=$((n + 1)); done
  printf '%s' "$p"
}

if [ "$SUB" = "new" ]; then
  if [ -n "$SLUG" ] && [ -n "$CASE" ]; then echo "오류: --slug 와 --case 는 하나만 준다" >&2; exit 1; fi
  if [ -z "$SLUG" ] && [ -z "$CASE" ]; then echo "오류: --slug=<작업슬러그> 또는 --case=<케이스id> 가 필요하다" >&2; exit 1; fi
  if [ -n "$SLUG" ]; then
    NSLUG=$(printf '%s' "$SLUG" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9-]/-/g; s/--*/-/g; s/^-*//; s/-*$//')
    [ -n "$NSLUG" ] || { echo "오류: 슬러그가 비었다 — 영문 소문자·숫자·하이픈으로 준다 ('$SLUG')" >&2; exit 1; }
    CASE_DIR=$(free_path "$ROOT/$(date +%Y%m%d)-$AUTHOR-$NSLUG" "")
    mkdir -p "$CASE_DIR/runs" || { echo "오류: 케이스 디렉토리를 만들 수 없다 — $CASE_DIR" >&2; exit 1; }
    node_script "$ASSETS/benchmark-case.template.json" "$CASE_DIR/case.json" "$(basename "$CASE_DIR")" "$(date +%Y-%m-%d)" <<'JS' || { echo "오류: case.json 을 쓰지 못했다" >&2; exit 1; }
const fs = require("fs");
const [tpl, out, id, created] = process.argv.slice(2);
const c = JSON.parse(fs.readFileSync(tpl, "utf8"));
c.id = id; c.created = created; c.request = null; c.notes = "";
fs.writeFileSync(out, JSON.stringify(c, null, 2) + "\n");
JS
  else
    CASE_DIR="$ROOT/$CASE"
    [ -f "$CASE_DIR/case.json" ] || { echo "오류: 케이스가 없다 — $CASE_DIR/case.json" >&2; exit 1; }
    mkdir -p "$CASE_DIR/runs" || exit 1
  fi
  RUN_FILE=$(free_path "$CASE_DIR/runs/$(date +%Y%m%dT%H%M%S)-$AUTHOR" ".json")
  node_script "$ASSETS/benchmark-run.template.json" "$RUN_FILE" "$AUTHOR" "$(date +%Y-%m-%dT%H:%M:%S%z)" <<'JS' || { echo "오류: Run 파일을 쓰지 못했다" >&2; exit 1; }
const fs = require("fs");
const [tpl, out, author, ts] = process.argv.slice(2);
const r = JSON.parse(fs.readFileSync(tpl, "utf8"));
r.author = author; r.ts = ts;
fs.writeFileSync(out, JSON.stringify(r, null, 2) + "\n");
JS
  echo "case=$CASE_DIR"
  echo "run=$RUN_FILE"
  exit 0
fi

# ── migrate ──
[ -n "$FROM" ] || FROM="_workspace/metrics/benchmarks"
echo "== 벤치마크 장부 이전 (ADR 0059) =="
echo "   원본: $FROM/*.json → 장부: $ROOT/<케이스id>/ (작성자 $AUTHOR)"
shopt -s nullglob
OLD=("$FROM"/*.json)
shopt -u nullglob
if [ ${#OLD[@]} -eq 0 ]; then echo "   옮길 옛 케이스가 없다."; exit 0; fi
mkdir -p "$ROOT" || { echo "오류: 장부 디렉토리를 만들 수 없다 — $ROOT" >&2; exit 1; }
RC=0; MOVED=0
for f in "${OLD[@]}"; do
  OUT=$(node_script "$f" "$ROOT" "$AUTHOR" 2>&1 <<'JS'
const fs = require("fs"), path = require("path");
const [file, root, author] = process.argv.slice(2);
const c = JSON.parse(fs.readFileSync(file, "utf8"));
if (!Array.isArray(c.runs)) throw new Error("runs[] 가 없다 — 옛 케이스 형식이 아니다");
const oldId = String(c.id || path.basename(file, ".json"));
const slug = oldId.toLowerCase().replace(/^[0-9]+-/, "").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "case";
const created = /^\d{4}-\d{2}-\d{2}/.test(c.created || "") ? c.created.slice(0, 10)
  : (c.runs[0] && /^\d{4}-\d{2}-\d{2}/.test(c.runs[0].ts || "") ? c.runs[0].ts.slice(0, 10) : null);
if (!created) throw new Error("created·첫 Run ts 가 모두 없어 케이스 날짜를 정할 수 없다");
const id = created.replace(/-/g, "") + "-" + author + "-" + slug;
const dir = path.join(root, id);
if (fs.existsSync(dir)) throw new Error("옮길 자리가 이미 있다 — " + dir);
const runs = c.runs.slice();
delete c.runs;
c.id = id;
const note = "옛 케이스 " + oldId + " 에서 이전했다 (ADR 0059). 이전 Run 의 author 는 이전을 실행한 사람이다.";
c.notes = c.notes ? c.notes + "\n" + note : note;
fs.mkdirSync(path.join(dir, "runs"), { recursive: true });
fs.writeFileSync(path.join(dir, "case.json"), JSON.stringify(c, null, 2) + "\n");
const used = new Set();
runs.forEach((r, i) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(r.ts || "");
  let base = (m ? m[1] + m[2] + m[3] + "T" + m[4] + m[5] + m[6] : created.replace(/-/g, "") + "T000000") + "-" + author;
  let name = base + ".json", n = 2;
  while (used.has(name)) name = base + "-" + (n++) + ".json";
  used.add(name);
  delete r.run;               // 순번은 파일 이름 순서에서 파생한다
  r.author = author;
  fs.writeFileSync(path.join(dir, "runs", name), JSON.stringify(r, null, 2) + "\n");
});
console.log("  이전  " + oldId + " → " + id + " (Run " + runs.length + "건)");
JS
  ) || { echo "  오류  $f — ${OUT##*Error: }" | head -1; RC=1; continue; }
  echo "$OUT"
  rm -f "$f"; MOVED=$((MOVED + 1))
done
echo "   옮김 ${MOVED}건 · 실패 $(( ${#OLD[@]} - MOVED ))건 — 옮긴 원본은 지웠다 (케이스는 한 곳에만 산다)."
exit $RC
