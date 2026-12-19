#!/usr/bin/env bash
# 벤치마크 케이스 장부(JSON)를 읽어 상세 대시보드 HTML 한 장을 렌더한다 (ADR 0023).
#
# 사용법: benchmark-report.sh [<프로젝트>] [--out=<파일>] [--cases=<디렉토리>]
#   --out=<파일>      출력 HTML 경로 (기본 _workspace/metrics/benchmark.html)
#   --cases=<디렉토리> 장부 디렉토리 (기본은 두 장부를 합쳐 읽는다 — 대상의 커밋 장부
#                     claude_docs/benchmarks + 하네스 원본의 과제 은행 benchmarks/cases, ADR 0059.
#                     저장소마다 한 곳이다 — 한 저장소에는 둘 중 하나만 있다)
#
# 장부 구조 (ADR 0059): <장부>/<케이스id>/case.json (케이스 메타) + <케이스id>/runs/*.json (Run 하나씩).
# Run 은 파일 이름 순서로 runs[] 에 조립하고 순번도 그 순서에서 파생한다. 옛 자리
# _workspace/metrics/benchmarks 에 단일 파일 케이스가 남아 있으면 읽지 않고 페이지에 경고한다.
#
# 종료 코드: 0 렌더 / 1 오류. **판정하지 않는다** (ADR 0022 결정 5 와 같은 선).
# 케이스가 없어도 빈 상태 페이지를 렌더한다 — 템플릿 복사 안내가 곧 온보딩이다.
#
# 형식의 SSOT 는 assets/benchmark-case.template.json(케이스)·benchmark-run.template.json(Run)이다.
# 값을 채우는 주체는 사람 또는 실행을 감독한 에이전트(오케스트레이터 Phase 3)다 —
# 이 렌더러는 채우지 않는다 (모르는 값은 '–'). 케이스 단위 비고는 notes 필드다.
# 깨진 JSON 은 페이지를 죽이지 않는다: 파일마다 독립 <script> 블록으로 실어,
# 하나가 문법 오류라도 나머지는 살고 그 파일은 **건너뜀으로 표시**된다.
set -uo pipefail

DST="."; OUT=""; CASES_DIR=""
for a in "$@"; do
  case "$a" in
    --out=*)   OUT="${a#--out=}" ;;
    --cases=*) CASES_DIR="${a#--cases=}" ;;
    -h|--help) sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *)         DST="$a" ;;
  esac
done
case "$OUT" in ""|/*|[A-Za-z]:[/\\]*) ;; *) OUT="$(pwd)/$OUT" ;; esac
case "$CASES_DIR" in ""|/*|[A-Za-z]:[/\\]*) ;; *) CASES_DIR="$(pwd)/$CASES_DIR" ;; esac
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }
if [ -n "$CASES_DIR" ]; then
  CASE_DIRS=("$CASES_DIR"); CASES_LABEL="$CASES_DIR/<케이스id>/"
else
  CASE_DIRS=(claude_docs/benchmarks benchmarks/cases)
  CASES_LABEL="claude_docs/benchmarks/<케이스id>/ + benchmarks/cases/<케이스id>/ (ADR 0059)"
fi
shopt -s nullglob
LEGACY=(_workspace/metrics/benchmarks/*.json)
shopt -u nullglob
[ -n "$OUT" ] || OUT="_workspace/metrics/benchmark.html"

TARGET="$(basename "$(pwd)")"
NOW="$(date '+%Y-%m-%d %H:%M')"
mkdir -p "$(dirname "$OUT")" 2>/dev/null || { echo "오류: 출력 디렉토리를 만들 수 없다 — $OUT" >&2; exit 1; }

{
cat <<'HTML_HEAD'
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>하네스 벤치마크</title>
<style>
  :root {
    color-scheme: light;
    --bg: #f9f9f7; --surface: #fcfcfb;
    --ink: #0b0b0b; --ink-2: #52514e; --muted: #898781;
    --grid: #e1e0d9; --border: rgba(11,11,11,.10);
    --accent: #2a78d6;
    --good: #0ca30c; --good-text: #006300;
    --warn: #fab219; --crit: #d03b3b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      color-scheme: dark;
      --bg: #0d0d0d; --surface: #1a1a19;
      --ink: #ffffff; --ink-2: #c3c2b7; --muted: #898781;
      --grid: #2c2c2a; --border: rgba(255,255,255,.10);
      --accent: #3987e5;
      --good: #0ca30c; --good-text: #0ca30c;
      --warn: #fab219; --crit: #d03b3b;
    }
  }
  :root[data-theme="dark"] {
    color-scheme: dark;
    --bg: #0d0d0d; --surface: #1a1a19;
    --ink: #ffffff; --ink-2: #c3c2b7; --muted: #898781;
    --grid: #2c2c2a; --border: rgba(255,255,255,.10);
    --accent: #3987e5;
    --good: #0ca30c; --good-text: #0ca30c;
    --warn: #fab219; --crit: #d03b3b;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: var(--bg); color: var(--ink);
    font-family: system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
    font-size: 14px; line-height: 1.55;
  }
  .wrap { max-width: 1060px; margin: 0 auto; padding: 40px 24px 64px; display: flex; flex-direction: column; gap: 20px; }
  header .eyebrow { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
  header h1 { margin: 2px 0 6px; font-size: 26px; font-weight: 700; letter-spacing: -.01em; text-wrap: balance; }
  header .meta { color: var(--ink-2); font-size: 13px; }
  header .meta code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; color: var(--ink-2); }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 18px 20px; }
  .card h2 { margin: 0 0 4px; font-size: 15px; font-weight: 700; }
  .card .sub { margin: 0 0 14px; color: var(--muted); font-size: 12px; }
  .pill { display: inline-flex; align-items: center; gap: 5px; border-radius: 999px; padding: 1px 9px; font-size: 12px; font-weight: 600; white-space: nowrap; }
  .pill.pass { color: var(--good-text); background: color-mix(in srgb, var(--good) 14%, transparent); }
  .pill.fail { color: var(--crit); background: color-mix(in srgb, var(--crit) 12%, transparent); }
  .pill.unrun { color: var(--ink-2); background: color-mix(in srgb, var(--warn) 20%, transparent); }
  .pill.na { color: var(--muted); background: color-mix(in srgb, var(--muted) 12%, transparent); }
  .judged { color: var(--muted); font-size: 12px; font-weight: 400; }
  .badge-ex { display: inline-block; border: 1px solid var(--border); border-radius: 4px; padding: 0 6px; font-size: 11px; color: var(--muted); margin-left: 6px; vertical-align: 1px; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { text-align: left; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); font-weight: 600; padding: 6px 10px; border-bottom: 1px solid var(--grid); white-space: nowrap; }
  td { padding: 7px 10px; border-bottom: 1px solid var(--grid); font-size: 13px; vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  td.num, th.num { text-align: right; }
  .mono { font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
  .tablewrap { overflow-x: auto; }
  tr.sel-row { cursor: pointer; }
  tr.sel-row:hover td { background: color-mix(in srgb, var(--accent) 6%, transparent); }
  tr.sel-row.active td { background: color-mix(in srgb, var(--accent) 11%, transparent); }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px 18px; margin: 12px 0; }
  .fact .k { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
  .fact .v { font-size: 14px; margin-top: 1px; }
  .fact .v.big { font-size: 26px; font-weight: 700; }
  .gates { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 2px; }
  .gate { border: 1px solid var(--grid); border-radius: 6px; padding: 6px 12px; }
  .gate .k { font-size: 11px; color: var(--muted); font-weight: 600; }
  .request { background: color-mix(in srgb, var(--ink) 4%, transparent); border-radius: 6px; padding: 10px 14px; white-space: pre-wrap; }
  .failbox { border-left: 3px solid var(--crit); padding: 6px 12px; background: color-mix(in srgb, var(--crit) 6%, transparent); border-radius: 0 6px 6px 0; }
  .empty { text-align: center; padding: 48px 24px; }
  .empty .mark { font-size: 30px; }
  .empty h2 { font-size: 17px; margin: 8px 0 6px; }
  .empty p { color: var(--ink-2); max-width: 56ch; margin: 0 auto 4px; }
  code { font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; background: color-mix(in srgb, var(--ink) 6%, transparent); border-radius: 4px; padding: 1px 6px; }
  footer { color: var(--muted); font-size: 12px; }
  footer code { font-size: 11.5px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">du-nbiz AI 하네스</div>
    <h1>벤치마크 케이스</h1>
    <div class="meta" id="meta"></div>
  </header>
  <div id="content"></div>
  <footer>
    장부: <code id="cases-path"></code> · 형식 SSOT 는 <code>.claude/skills/harness-metrics/assets/benchmark-case.template.json</code>·<code>benchmark-run.template.json</code> —
    <code>benchmark-ledger.sh new</code> 로 만들어 채운다 (모르는 값은 null — 지어내지 않는다) · 갱신은 재생성이다:
    <code>bash .claude/skills/harness-metrics/scripts/benchmark-report.sh</code> · 근거 ADR 0023·0059
  </footer>
</div>
<script>var CASES = []; var RUNS = []; var FILES = [];</script>
HTML_HEAD

# ── 케이스 탑재 — 파일마다 독립 <script> 블록 (깨진 JSON 은 그 블록만 죽는다) ──
# 케이스 디렉토리 하나 = case.json 한 블록 + Run 파일마다 한 블록. _key 가 둘을 잇는다.
shopt -s nullglob
for d in "${CASE_DIRS[@]}"; do
  for cf in "$d"/*/case.json; do
    k="$(basename "$(dirname "$cf")")"
    printf '<script>FILES.push("%s");</script>\n' "$k/case.json"
    printf '<script>CASES.push(Object.assign(\n'
    cat "$cf"
    printf ',{_file:"%s",_key:"%s"}));</script>\n' "$k/case.json" "$d/$k"
    for f in "$(dirname "$cf")"/runs/*.json; do
      b="$k/runs/$(basename "$f")"
      printf '<script>FILES.push("%s");</script>\n' "$b"
      printf '<script>RUNS.push(Object.assign(\n'
      cat "$f"
      printf ',{_file:"%s",_key:"%s"}));</script>\n' "$b" "$d/$k"
    done
  done
done
shopt -u nullglob

printf '<script>\nvar META = {target: "%s", generated: "%s", dir: "%s", legacy: %s};\n</script>\n' \
  "$TARGET" "$NOW" "$CASES_LABEL" "${#LEGACY[@]}"

cat <<'HTML_TAIL'
<script>
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  $("#cases-path").textContent = META.dir;
  // Run 파일을 케이스에 조립한다 — 파일 이름(<ts>-<작성자>) 순서가 Run 순서이고 순번도 거기서 나온다
  const okRuns = RUNS.filter(r => r && typeof r === "object" && !Array.isArray(r.runs));
  const loaded = CASES.filter(c => c && c.id && !Array.isArray(c.runs)).map(c => {
    const runs = okRuns.filter(r => r._key === c._key)
      .sort((a, b) => a._file < b._file ? -1 : a._file > b._file ? 1 : 0)
      .map((r, i) => Object.assign({}, r, { run: i + 1 }));
    return Object.assign({}, c, { runs });
  });
  const loadedFiles = new Set(loaded.map(c => c._file)
    .concat(okRuns.filter(r => loaded.some(c => c._key === r._key)).map(r => r._file)));
  const skipped = FILES.filter(f => !loadedFiles.has(f));

  $("#meta").innerHTML = "대상 <code>" + esc(META.target) + "</code> · 생성 " + esc(META.generated) +
    " · 케이스 " + loaded.length + "건" + (skipped.length ? " · 건너뜀 " + skipped.length : "");

  const dash = (v) => (v === null || v === undefined || v === "") ? "–" : v;
  // escaped defects — 게이트가 못 본 결함 (스펙 0016). 필드 부재는 미기록("–")이고 [] 는 0 이다.
  const escCnt = (x) => (x && Array.isArray(x.escaped_defects)) ? x.escaped_defects.length : null;
  // missed_steps·rework_rounds — 절차 감축의 전후 비교 축 (스펙 0022). escaped_defects 와 같은
  // 규율이다: 필드 부재는 미기록("–")이고 [] 는 "기록했고 0건" 이다.
  const arrCnt = (x, k) => (x && Array.isArray(x[k])) ? x[k].length : null;
  const fmtDur = (ms) => ms == null ? "–"
    : ms >= 60000 ? Math.floor(ms / 60000) + "m " + Math.round((ms % 60000) / 1000) + "s"
    : ms >= 1000 ? (ms / 1000).toFixed(1) + "s" : ms + "ms";
  const fmtTok = (t) => (!t || (t.input == null && t.output == null)) ? "–"
    : "입력 " + (t.input == null ? "–" : t.input.toLocaleString()) + " · 출력 " + (t.output == null ? "–" : t.output.toLocaleString());
  const pill = (s) => s === "pass" ? '<span class="pill pass">✓ 통과</span>'
    : s === "fail" ? '<span class="pill fail">✕ 실패</span>'
    : s === "unrun" ? '<span class="pill unrun">– 미실행</span>'
    : '<span class="pill na">–</span>';
  const GATES = [["build", "Build 결과"], ["test", "Test 결과"], ["contract_check", "Contract Check"],
    ["convention_check", "Convention Check"], ["regression_check", "Regression Check"], ["machine_gate", "Machine Gate 결과"]];
  const latest = (c) => c.runs[c.runs.length - 1] || {};
  // Score 는 unrun 을 분모에서 뺀다 (ADR 0037). 점수만 보이면 게이트를 덜 돌린 Run 과 다 돌린 Run 이
  // 같아 보여서 판정 범위를 함께 보인다 (스펙 0211). 채점 전 Run 은 results 에서 센다.
  const judged = (x) => typeof x.judged_gates === "number" ? x.judged_gates
    : (x.results ? GATES.filter(([k]) => x.results[k] === "pass" || x.results[k] === "fail").length : null);
  const scoreOf = (x) => dash(x.overall_score) +
    (judged(x) == null ? "" : ' <span class="judged">(' + judged(x) + "/" + GATES.length + ")</span>");

  let html = "";
  if (META.legacy)
    html += '<div class="card"><h2>옛 자리에 남은 케이스 ' + META.legacy + '건</h2><p class="sub"><code>_workspace/metrics/benchmarks/</code> 는 더 읽지 않는다 — 커밋 장부로 옮긴다 (ADR 0059)</p>' +
      '<p><code>bash .claude/skills/harness-metrics/scripts/benchmark-ledger.sh migrate .</code></p></div>';
  if (skipped.length)
    html += '<div class="card"><h2>건너뛴 파일</h2><p class="sub">JSON 이 깨졌거나 형식이 맞지 않아 싣지 못했다 (case.json 이 깨지면 그 케이스의 Run 도 함께 빠진다) — 파일을 고치고 재생성한다</p>' +
      skipped.map(f => "<code>" + esc(f) + "</code>").join(" ") + "</div>";

  if (loaded.length === 0) {
    html += '<div class="card empty"><div class="mark">◌</div><h2>아직 기록된 벤치마크 케이스가 없다</h2>' +
      '<p>케이스와 Run 자리를 만들어 채우면 여기 나타난다:</p>' +
      '<p><code>bash .claude/skills/harness-metrics/scripts/benchmark-ledger.sh new . --slug=&lt;작업슬러그&gt;</code></p>' +
      '<p>값을 채우는 주체는 사람 또는 실행을 감독한 에이전트다 — 모르는 값은 null 로 둔다 (ADR 0023).</p></div>';
    $("#content").innerHTML = html;
    return;
  }

  // ── 케이스 목록 ──
  let rows = "";
  loaded.forEach((c, i) => {
    const r = latest(c);
    rows += '<tr class="sel-row case-row" data-i="' + i + '"><td class="mono">' + esc(c.id) +
      (c.example ? '<span class="badge-ex">예시</span>' : "") + "</td>" +
      "<td>" + esc(String(c.request || "").slice(0, 80)) + (String(c.request || "").length > 80 ? "…" : "") + "</td>" +
      '<td class="num">' + c.runs.length + "</td><td>" + esc(dash(r.model)) + "</td><td>" + esc(dash(r.mode)) + "</td>" +
      '<td class="num">' + scoreOf(r) + '</td><td class="num">' + dash(escCnt(r)) + "</td><td>" + pill(r.results && r.results.machine_gate) + "</td></tr>";
  });
  html += '<div class="card"><h2>케이스</h2><p class="sub">행을 선택하면 상세가 아래에 나타난다 — 목록 값은 최신 Run 기준</p>' +
    '<div class="tablewrap"><table><thead><tr><th>ID</th><th>Benchmark Request</th><th class="num">Run</th>' +
    "<th>사용 Model</th><th>실행 Mode</th><th class=\"num\">Score</th><th class=\"num\">Escaped</th><th>Machine Gate</th></tr></thead><tbody>" + rows + "</tbody></table></div></div>";
  html += '<div id="detail"></div>';
  $("#content").innerHTML = html;

  // ── 케이스 상세 (요청자 확정 항목 — 표시 값은 선택한 Run 기준) ──
  function renderDetail(ci, ri) {
    const c = loaded[ci];
    if (ri == null) ri = c.runs.length - 1;
    const r = c.runs[ri] || {};
    let d = '<div class="card"><h2>Case ' + esc(c.id) + (c.example ? '<span class="badge-ex">예시</span>' : "") +
      '</h2><p class="sub">Run ' + dash(r.run) + " 기준 — 아래 Run별 결과에서 다른 Run 을 선택할 수 있다</p>";
    d += '<div class="fact"><div class="k">Benchmark Request</div><div class="request">' + esc(dash(c.request)) + "</div></div>";
    if (c.notes) d += '<div class="fact" style="margin-top:10px"><div class="k">비고</div><div class="request">' + esc(c.notes) + "</div></div>";
    d += '<div class="facts">' +
      '<div class="fact"><div class="k">Overall Score</div><div class="v big">' + scoreOf(r) + "</div></div>" +
      '<div class="fact"><div class="k">Escaped Defects</div><div class="v big">' + dash(escCnt(r)) + "</div></div>" +
      '<div class="fact"><div class="k">실행 Mode</div><div class="v">' + esc(dash(r.mode)) + "</div></div>" +
      '<div class="fact"><div class="k">사용 Model</div><div class="v mono">' + esc(dash(r.model)) + "</div></div>" +
      '<div class="fact"><div class="k">작성자</div><div class="v mono">' + esc(dash(r.author)) + "</div></div>" +
      '<div class="fact"><div class="k">시작 Commit</div><div class="v mono">' + esc(dash(r.start_commit)) + "</div></div>" +
      '<div class="fact"><div class="k">하네스 Rev</div><div class="v mono">' + esc(dash(r.harness_rev)) + "</div></div>" +
      '<div class="fact"><div class="k">실행 시간</div><div class="v">' + fmtDur(r.duration_ms) + "</div></div>" +
      '<div class="fact"><div class="k">Token 사용량</div><div class="v">' + fmtTok(r.tokens) + "</div></div>" +
      '<div class="fact"><div class="k">Human Intervention</div><div class="v">' + dash(r.human_interventions) + (r.human_interventions != null ? "회" : "") + "</div></div>" +
      '<div class="fact"><div class="k">변경 파일 수</div><div class="v">' + dash(r.changed_files) + "</div></div>" +
      '<div class="fact"><div class="k">필수 단계 누락</div><div class="v">' + dash(arrCnt(r, "missed_steps")) + (arrCnt(r, "missed_steps") != null ? "건" : "") + "</div></div>" +
      '<div class="fact"><div class="k">재작업</div><div class="v">' + dash(arrCnt(r, "rework_rounds")) + (arrCnt(r, "rework_rounds") != null ? "회" : "") + "</div></div></div>";
    d += '<div class="gates">' + GATES.map(([k, label]) =>
      '<div class="gate"><div class="k">' + label + "</div>" + pill(r.results && r.results[k]) + "</div>").join("") + "</div>";
    if (r.fail_reason) d += '<div class="fact" style="margin-top:10px"><div class="k">실패 원인</div><div class="failbox">' + esc(r.fail_reason) + "</div></div>";
    if (r.escaped_defects && r.escaped_defects.length) d += '<div class="fact" style="margin-top:10px"><div class="k">Escaped Defects — 게이트가 못 본 결함 (Score 미반영 — 스펙 0016·ADR 0037)</div><div class="failbox">' +
      r.escaped_defects.map(e => esc(dash(e.issue) + " " + (e.desc || "") + (e.found ? " (발견 " + e.found + ")" : ""))).join("<br>") + "</div></div>";
    if (r.missed_steps && r.missed_steps.length) d += '<div class="fact" style="margin-top:10px"><div class="k">필수 단계 누락 — 절차가 실제로 건너뛰어진 자리 (스펙 0022)</div><div class="failbox">' +
      r.missed_steps.map(e => esc(dash(e.step) + (e.where ? " (" + e.where + ")" : "") + (e.detail ? " — " + e.detail : ""))).join("<br>") + "</div></div>";
    if (r.rework_rounds && r.rework_rounds.length) d += '<div class="fact" style="margin-top:10px"><div class="k">재작업 — 같은 자리를 다시 고친 회차 (스펙 0022)</div><div class="failbox">' +
      r.rework_rounds.map(e => esc(dash(e.what) + (e.gate ? " [" + e.gate + "]" : "") + (e.why ? " — " + e.why : ""))).join("<br>") + "</div></div>";
    // Run별 결과
    let rr = "";
    c.runs.forEach((x, i) => {
      rr += '<tr class="sel-row run-row' + (i === ri ? " active" : "") + '" data-ri="' + i + '">' +
        '<td class="num">' + dash(x.run) + "</td><td>" + esc((x.ts || "").slice(0, 16).replace("T", " ")) + "</td>" +
        "<td>" + esc(dash(x.author)) + "</td><td>" + esc(dash(x.mode)) + "</td><td class=\"mono\">" + esc(dash(x.model)) + "</td>" +
        '<td class="mono">' + esc(dash(x.start_commit)) + '</td><td class="mono">' + esc(dash(x.harness_rev)) + "</td>" +
        '<td class="num">' + scoreOf(x) + '</td><td class="num">' + dash(escCnt(x)) + "</td>" +
        '<td class="num">' + fmtDur(x.duration_ms) + '</td><td class="num">' + dash(x.human_interventions) + "</td>" +
        '<td class="num">' + dash(x.changed_files) + "</td>" +
        '<td class="num">' + dash(arrCnt(x, "missed_steps")) + '</td><td class="num">' + dash(arrCnt(x, "rework_rounds")) + "</td>" +
        "<td>" + pill(x.results && x.results.machine_gate) + "</td>" +
        "<td>" + esc(dash(x.fail_reason)) + "</td></tr>";
    });
    d += '<h2 style="margin-top:18px">Run별 결과</h2><p class="sub">행 선택 시 위 상세가 그 Run 으로 바뀐다 — 비교는 동일 조건(하네스 Rev·게이트 구성이 같은 Run)에서만 성립한다 (ADR 0037). Score 옆 (n/6) 은 판정된 게이트 수다 (스펙 0211)</p>' +
      '<div class="tablewrap"><table><thead><tr><th class="num">Run</th><th>시각</th><th>작성자</th><th>Mode</th><th>Model</th><th>Commit</th><th>하네스 Rev</th>' +
      '<th class="num">Score</th><th class="num">Escaped</th><th class="num">시간</th><th class="num">개입</th><th class="num">파일</th><th class="num">누락</th><th class="num">재작업</th><th>Machine Gate</th><th>실패 원인</th></tr></thead><tbody>' +
      rr + "</tbody></table></div></div>";
    $("#detail").innerHTML = d;
    document.querySelectorAll(".run-row").forEach(el =>
      el.addEventListener("click", () => renderDetail(ci, Number(el.dataset.ri))));
  }

  document.querySelectorAll(".case-row").forEach(el =>
    el.addEventListener("click", () => {
      document.querySelectorAll(".case-row").forEach(x => x.classList.remove("active"));
      el.classList.add("active");
      renderDetail(Number(el.dataset.i), null);
      $("#detail").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
  // 첫 케이스를 기본 선택 — 빈 상세보다 낫다
  const first = document.querySelector(".case-row");
  if (first) { first.classList.add("active"); renderDetail(0, null); }
})();
</script>
</body>
</html>
HTML_TAIL
} > "$OUT"

N=0; NR=0
shopt -s nullglob
for d in "${CASE_DIRS[@]}"; do
  for f in "$d"/*/case.json; do N=$((N + 1)); done
  for f in "$d"/*/runs/*.json; do NR=$((NR + 1)); done
done
shopt -u nullglob
echo "== 벤치마크 대시보드 렌더 =="
echo "   장부  : $CASES_LABEL (케이스 ${N}건 · Run ${NR}건)"
[ ${#LEGACY[@]} -eq 0 ] || echo "   경고  : 옛 자리 _workspace/metrics/benchmarks 의 케이스 ${#LEGACY[@]}건은 읽지 않았다 — benchmark-ledger.sh migrate 로 옮긴다 (ADR 0059)"
echo "   출력  : $OUT"
echo "브라우저로 열어 본다. 갱신은 재생성이다 — 케이스가 쌓인 뒤 다시 돌린다."
exit 0
