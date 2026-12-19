#!/usr/bin/env bash
# 실행 흐름 trace(JSON)를 읽어 에이전트·게이트 분석 대시보드 HTML 을 렌더한다 (ADR 0024).
#
# 사용법: flow-report.sh [<프로젝트>] [--out=<파일>] [--flows=<디렉토리>]
#   --out=<파일>       출력 HTML 경로 (기본 _workspace/metrics/flow.html)
#   --flows=<디렉토리> trace 디렉토리 (기본 _workspace/metrics/flows)
#
# 종료 코드: 0 렌더 / 1 오류. **판정하지 않는다** — trace 0건도 렌더다.
#
# trace 형식의 SSOT 는 assets/flow-trace.template.json 이다. 기록 주체는 실행을
# 감독한 오케스트레이터(Phase 3 종합)다 — 이 렌더러는 채우지 않는다 (모르는 값은 '–').
# Retry 는 같은 name 의 attempt 증가다. 깨진 JSON 은 파일별 독립 <script> 블록이라
# 그 블록만 죽고 건너뜀으로 표시된다 (ADR 0023 결정 4 그대로).
set -uo pipefail

DST="."; OUT=""; FLOWS_DIR=""
for a in "$@"; do
  case "$a" in
    --out=*)   OUT="${a#--out=}" ;;
    --flows=*) FLOWS_DIR="${a#--flows=}" ;;
    -h|--help) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *)         DST="$a" ;;
  esac
done
case "$OUT" in ""|/*|[A-Za-z]:[/\\]*) ;; *) OUT="$(pwd)/$OUT" ;; esac
case "$FLOWS_DIR" in ""|/*|[A-Za-z]:[/\\]*) ;; *) FLOWS_DIR="$(pwd)/$FLOWS_DIR" ;; esac
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }
[ -n "$FLOWS_DIR" ] || FLOWS_DIR="_workspace/metrics/flows"
[ -n "$OUT" ]       || OUT="_workspace/metrics/flow.html"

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
<title>하네스 실행 흐름</title>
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
  .badge-ex { display: inline-block; border: 1px solid var(--border); border-radius: 4px; padding: 0 6px; font-size: 11px; color: var(--muted); margin-left: 6px; vertical-align: 1px; }
  .retry { display: inline-block; border-radius: 4px; padding: 0 6px; font-size: 11px; font-weight: 700; color: var(--crit); background: color-mix(in srgb, var(--crit) 10%, transparent); margin-left: 6px; }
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
  .flow { display: flex; flex-direction: column; align-items: stretch; max-width: 640px; margin: 10px auto 4px; }
  .fnode { border: 1px solid var(--grid); border-left: 3px solid var(--accent); border-radius: 8px; padding: 10px 14px; background: var(--surface); }
  .fnode.gate { border-left-color: var(--muted); }
  .fnode.gate.failed { border-left-color: var(--crit); }
  .fnode.terminal { border-left-color: var(--good); text-align: center; font-weight: 700; }
  .fnode.terminal.failed { border-left-color: var(--crit); }
  .fnode .row1 { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .fnode .type { font-size: 10.5px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .fnode .name { font-family: ui-monospace, Consolas, monospace; font-size: 13px; font-weight: 600; }
  .fnode .facts { color: var(--ink-2); font-size: 12px; margin-top: 3px; }
  .fnode .reason { color: var(--crit); font-size: 12.5px; margin-top: 4px; }
  .farrow { text-align: center; color: var(--muted); font-size: 15px; line-height: 1.3; padding: 2px 0; }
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
    <h1>에이전트 · 게이트 분석</h1>
    <div class="meta" id="meta"></div>
  </header>
  <div id="content"></div>
  <footer>
    trace: <code id="flows-path"></code> · 기록 주체는 오케스트레이터(Phase 3 종합)다 — 형식 SSOT 는
    <code>.claude/skills/harness-metrics/assets/flow-trace.template.json</code> (모르는 값은 null — 지어내지 않는다) ·
    갱신은 재생성이다: <code>bash .claude/skills/harness-metrics/scripts/flow-report.sh</code> · 근거 ADR 0024
  </footer>
</div>
<script>var TRACES = []; var FILES = [];</script>
HTML_HEAD

# ── trace 탑재 — 파일마다 독립 <script> 블록 (깨진 JSON 은 그 블록만 죽는다) ──
shopt -s nullglob
for f in "$FLOWS_DIR"/*.json; do
  b=$(basename "$f")
  printf '<script>FILES.push("%s");</script>\n' "$b"
  printf '<script>TRACES.push(Object.assign(\n'
  cat "$f"
  printf ',{_file:"%s"}));</script>\n' "$b"
done
shopt -u nullglob

printf '<script>\nvar META = {target: "%s", generated: "%s", dir: "%s"};\n</script>\n' \
  "$TARGET" "$NOW" "$FLOWS_DIR"

cat <<'HTML_TAIL'
<script>
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  $("#flows-path").textContent = META.dir + "/*.json";
  const loaded = TRACES.filter(t => t && t.id && Array.isArray(t.steps));
  const skipped = FILES.filter(f => !TRACES.some(t => t && t._file === f));

  $("#meta").innerHTML = "대상 <code>" + esc(META.target) + "</code> · 생성 " + esc(META.generated) +
    " · 실행 " + loaded.length + "건" + (skipped.length ? " · 건너뜀 " + skipped.length : "");

  const dash = (v) => (v === null || v === undefined || v === "") ? "–" : v;
  const fmtDur = (ms) => ms == null ? "–"
    : ms >= 60000 ? Math.floor(ms / 60000) + "m " + Math.round((ms % 60000) / 1000) + "s"
    : ms >= 1000 ? (ms / 1000).toFixed(1) + "s" : ms + "ms";
  const fmtTok = (t) => (!t || (t.input == null && t.output == null)) ? "–"
    : "입력 " + (t.input == null ? "–" : t.input.toLocaleString()) + " · 출력 " + (t.output == null ? "–" : t.output.toLocaleString());
  const pill = (s) => s === "success" ? '<span class="pill pass">✓ 성공</span>'
    : s === "fail" ? '<span class="pill fail">✕ 실패</span>'
    : s === "unrun" ? '<span class="pill unrun">– 미실행</span>'
    : '<span class="pill na">–</span>';
  const retries = (t) => t.steps.filter(s => (s.attempt || 1) > 1).length;

  let html = "";
  if (skipped.length)
    html += '<div class="card"><h2>건너뛴 파일</h2><p class="sub">JSON 이 깨져 싣지 못했다 — 파일을 고치고 재생성한다</p>' +
      skipped.map(f => "<code>" + esc(f) + "</code>").join(" ") + "</div>";

  if (loaded.length === 0) {
    html += '<div class="card empty"><div class="mark">◌</div><h2>아직 기록된 실행 흐름이 없다</h2>' +
      '<p>오케스트레이터(backend/front/fullstack-dev-team)가 실행을 마칠 때 Phase 3(종합)에서 trace 를 남긴다:</p>' +
      '<p><code>' + esc(META.dir) + '/&lt;id&gt;.json</code> — 형식은 템플릿(<code>flow-trace.template.json</code>)을 따른다.</p>' +
      '<p>수동 기록도 같은 형식이다. 모르는 값(시간·토큰)은 null 로 둔다 (ADR 0024).</p></div>';
    $("#content").innerHTML = html;
    return;
  }

  // ── 실행 목록 ──
  let rows = "";
  loaded.forEach((t, i) => {
    rows += '<tr class="sel-row trace-row" data-i="' + i + '"><td class="mono">' + esc(t.id) +
      (t.example ? '<span class="badge-ex">예시</span>' : "") + "</td>" +
      "<td>" + esc(String(t.task || "").slice(0, 60)) + "</td><td>" + esc(dash(t.orchestrator)) + "</td>" +
      "<td>" + esc((t.ts || "").slice(0, 16).replace("T", " ")) + "</td>" +
      '<td class="num">' + t.steps.length + '</td><td class="num">' + retries(t) + "</td>" +
      "<td>" + pill(t.final === "success" ? "success" : t.final ? "fail" : null) + "</td></tr>";
  });
  html += '<div class="card"><h2>실행</h2><p class="sub">행을 선택하면 흐름도와 집계가 아래에 나타난다</p>' +
    '<div class="tablewrap"><table><thead><tr><th>ID</th><th>작업</th><th>Orchestrator</th><th>시각</th>' +
    '<th class="num">스텝</th><th class="num">Retry</th><th>최종</th></tr></thead><tbody>' + rows + "</tbody></table></div></div>";
  html += '<div id="detail"></div>';
  $("#content").innerHTML = html;

  // ── 흐름도 + 에이전트/게이트별 집계 ──
  function renderDetail(ti) {
    const t = loaded[ti];
    let d = '<div class="card"><h2>흐름 — ' + esc(t.id) + (t.example ? '<span class="badge-ex">예시</span>' : "") +
      '</h2><p class="sub">' + esc(dash(t.task)) + "</p>";
    let fl = "";
    t.steps.forEach((s, i) => {
      if (i > 0) fl += '<div class="farrow">↓</div>';
      const cls = s.type === "gate" ? ("gate" + (s.status === "fail" ? " failed" : "")) : "";
      fl += '<div class="fnode ' + cls + '"><div class="row1">' +
        '<span class="type">' + esc(s.type === "gate" ? "Machine Gate" : s.type || "step") + "</span>" +
        '<span class="name">' + esc(dash(s.name)) + "</span>" + pill(s.status) +
        ((s.attempt || 1) > 1 ? '<span class="retry">Retry · ' + s.attempt + '차</span>' : "") + "</div>" +
      '<div class="facts">실행 시간 ' + fmtDur(s.duration_ms) + " · Token " + fmtTok(s.tokens) + "</div>" +
        (s.type === "gate" && s.status === "fail" && s.fail_reason
          ? '<div class="reason">Gate Failure 원인: ' + esc(s.fail_reason) + "</div>"
          : s.fail_reason ? '<div class="reason">' + esc(s.fail_reason) + "</div>" : "") + "</div>";
    });
    fl += '<div class="farrow">↓</div><div class="fnode terminal' + (t.final === "success" ? "" : " failed") + '">' +
      (t.final === "success" ? "Success" : esc(dash(t.final))) + "</div>";
    d += '<div class="flow">' + fl + "</div>";

    // 이름별 집계 — Retry 는 같은 name 의 attempt 증가다 (ADR 0024)
    const agg = new Map();
    t.steps.forEach(s => {
      const k = (s.type || "step") + ":" + (s.name || "–");
      if (!agg.has(k)) agg.set(k, { type: s.type, name: s.name, n: 0, retry: 0, dur: 0, durN: 0, tin: 0, tout: 0, tokN: 0, last: s, reason: "" });
      const a = agg.get(k);
      a.n++;
      if ((s.attempt || 1) > 1) a.retry++;
      if (s.duration_ms != null) { a.dur += s.duration_ms; a.durN++; }
      if (s.tokens && (s.tokens.input != null || s.tokens.output != null)) { a.tin += s.tokens.input || 0; a.tout += s.tokens.output || 0; a.tokN++; }
      if (s.status === "fail" && s.fail_reason) a.reason = s.fail_reason;
      a.last = s;
    });
    let ar = "";
    [...agg.values()].forEach(a => {
      ar += "<tr><td>" + esc(a.type === "gate" ? "Machine Gate" : dash(a.type)) + "</td>" +
        "<td class=\"mono\">" + esc(dash(a.name)) + "</td>" +
        '<td class="num">' + a.n + '</td><td class="num">' + a.retry + "</td>" +
        '<td class="num">' + (a.durN ? fmtDur(a.dur) : "–") + "</td>" +
        '<td class="num">' + (a.tokN ? (a.tin + a.tout).toLocaleString() : "–") + "</td>" +
        "<td>" + pill(a.last.status) + "</td><td>" + esc(dash(a.reason)) + "</td></tr>";
    });
    d += '<h2 style="margin-top:18px">에이전트 · 게이트별 집계</h2><p class="sub">Retry 는 같은 이름의 재실행(attempt &gt; 1) 횟수 — 최종 상태는 마지막 스텝 기준</p>' +
      '<div class="tablewrap"><table><thead><tr><th>종류</th><th>이름</th><th class="num">실행</th><th class="num">Retry</th>' +
      '<th class="num">실행 시간</th><th class="num">Token</th><th>성공 / 실패</th><th>Gate Failure 원인</th></tr></thead><tbody>' +
      ar + "</tbody></table></div></div>";
    $("#detail").innerHTML = d;
  }

  document.querySelectorAll(".trace-row").forEach(el =>
    el.addEventListener("click", () => {
      document.querySelectorAll(".trace-row").forEach(x => x.classList.remove("active"));
      el.classList.add("active");
      renderDetail(Number(el.dataset.i));
      $("#detail").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
  const first = document.querySelector(".trace-row");
  if (first) { first.classList.add("active"); renderDetail(0); }
})();
</script>
</body>
</html>
HTML_TAIL
} > "$OUT"

N=0
shopt -s nullglob
for f in "$FLOWS_DIR"/*.json; do N=$((N + 1)); done
shopt -u nullglob
echo "== 실행 흐름 대시보드 렌더 =="
echo "   trace : $FLOWS_DIR (${N}건)"
echo "   출력  : $OUT"
echo "브라우저로 열어 본다. 갱신은 재생성이다 — 오케스트레이터 실행이 쌓인 뒤 다시 돌린다."
exit 0
