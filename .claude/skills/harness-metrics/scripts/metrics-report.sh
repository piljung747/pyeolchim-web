#!/usr/bin/env bash
# 적재된 게이트 실행 지표(JSONL)를 읽어 대시보드 HTML 한 장을 렌더한다 (ADR 0022).
#
# 사용법: metrics-report.sh [<프로젝트>] [--out=<파일>] [--jsonl=<파일>]
#   --out=<파일>    출력 HTML 경로 (기본 _workspace/metrics/dashboard.html)
#   --jsonl=<파일>  적재 파일 경로 (기본 _workspace/metrics/gate-runs.jsonl)
#
# 종료 코드: 0 렌더 / 1 오류. **판정하지 않는다** — 지표는 게이트가 아니다
# (ADR 0022 결정 5). 적재분이 없어도 빈 상태 페이지를 렌더한다 — 적재 통로
# 안내가 곧 온보딩이다.
#
# 산출물은 자기완결 HTML 이다 — 외부 요청 없음, 라이트/다크 테마 대응.
# 집계는 페이지 안의 JS 가 한다: 셸에서 awk 로 집계하면 같은 규칙이 두 벌이
# 되고(표시 로직과 집계 로직), 원본 줄을 그대로 실으면 표 뷰가 공짜로 나온다.
set -uo pipefail

DST="."; OUT=""; JSONL=""
for a in "$@"; do
  case "$a" in
    --out=*)   OUT="${a#--out=}" ;;
    --jsonl=*) JSONL="${a#--jsonl=}" ;;
    -h|--help) sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *)         DST="$a" ;;
  esac
done
# 출력·입력 경로는 cd 전에 절대경로로 고정한다 (판정기의 --json 과 같은 이유)
case "$OUT"   in ""|/*|[A-Za-z]:[/\\]*) ;; *) OUT="$(pwd)/$OUT" ;; esac
case "$JSONL" in ""|/*|[A-Za-z]:[/\\]*) ;; *) JSONL="$(pwd)/$JSONL" ;; esac
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }
[ -n "$JSONL" ] || JSONL="_workspace/metrics/gate-runs.jsonl"
[ -n "$OUT" ]   || OUT="_workspace/metrics/dashboard.html"

TARGET="$(basename "$(pwd)")"
NOW="$(date '+%Y-%m-%d %H:%M')"
mkdir -p "$(dirname "$OUT")" 2>/dev/null || { echo "오류: 출력 디렉토리를 만들 수 없다 — $OUT" >&2; exit 1; }

# 데이터 — JSON 오브젝트 줄만 싣는다 (깨진 줄이 페이지 전체를 죽이지 않게)
DATA="[]"
if [ -f "$JSONL" ]; then
  DATA="[$(grep '^{.*}$' "$JSONL" | paste -sd, -)]"
fi

{
cat <<'HTML_HEAD'
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>하네스 게이트 지표</title>
<style>
  :root {
    color-scheme: light;
    --bg: #f9f9f7; --surface: #fcfcfb;
    --ink: #0b0b0b; --ink-2: #52514e; --muted: #898781;
    --grid: #e1e0d9; --border: rgba(11,11,11,.10); --baseline: #c3c2b7;
    --accent: #2a78d6; --accent-soft: #cde2fb;
    --good: #0ca30c; --good-text: #006300;
    --warn: #fab219; --crit: #d03b3b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      color-scheme: dark;
      --bg: #0d0d0d; --surface: #1a1a19;
      --ink: #ffffff; --ink-2: #c3c2b7; --muted: #898781;
      --grid: #2c2c2a; --border: rgba(255,255,255,.10); --baseline: #383835;
      --accent: #3987e5; --accent-soft: #184f95;
      --good: #0ca30c; --good-text: #0ca30c;
      --warn: #fab219; --crit: #d03b3b;
    }
  }
  :root[data-theme="dark"] {
    color-scheme: dark;
    --bg: #0d0d0d; --surface: #1a1a19;
    --ink: #ffffff; --ink-2: #c3c2b7; --muted: #898781;
    --grid: #2c2c2a; --border: rgba(255,255,255,.10); --baseline: #383835;
    --accent: #3987e5; --accent-soft: #184f95;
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
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
  .tile { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 14px 18px; }
  .tile .label { font-size: 12px; color: var(--ink-2); font-weight: 600; }
  .tile .value { font-size: 30px; font-weight: 700; letter-spacing: -.01em; margin-top: 2px; }
  .tile .note { font-size: 12px; color: var(--muted); }
  .pill { display: inline-flex; align-items: center; gap: 5px; border-radius: 999px; padding: 1px 9px; font-size: 12px; font-weight: 600; white-space: nowrap; }
  .pill.pass { color: var(--good-text); background: color-mix(in srgb, var(--good) 14%, transparent); }
  .pill.fail { color: var(--crit); background: color-mix(in srgb, var(--crit) 12%, transparent); }
  .pill.unrun { color: var(--ink-2); background: color-mix(in srgb, var(--warn) 20%, transparent); }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { text-align: left; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); font-weight: 600; padding: 6px 10px; border-bottom: 1px solid var(--grid); }
  td { padding: 7px 10px; border-bottom: 1px solid var(--grid); font-size: 13px; }
  tr:last-child td { border-bottom: none; }
  td.num, th.num { text-align: right; }
  td .node-name { font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
  .ratebar { display: inline-block; width: 96px; height: 6px; border-radius: 3px; background: var(--grid); vertical-align: middle; margin-right: 8px; overflow: hidden; }
  .ratebar i { display: block; height: 100%; background: var(--accent); border-radius: 3px; }
  .tablewrap { overflow-x: auto; }
  .legend { display: flex; gap: 16px; font-size: 12px; color: var(--ink-2); margin: 4px 0 10px; flex-wrap: wrap; }
  .legend .chip { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
  svg text { font-family: inherit; }
  #tooltip { position: fixed; pointer-events: none; background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 7px 11px; font-size: 12px; box-shadow: 0 4px 14px rgba(0,0,0,.14); display: none; z-index: 10; line-height: 1.5; }
  .empty { text-align: center; padding: 48px 24px; }
  .empty .mark { font-size: 30px; }
  .empty h2 { font-size: 17px; margin: 8px 0 6px; }
  .empty p { color: var(--ink-2); max-width: 52ch; margin: 0 auto 4px; }
  .empty code { font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; background: color-mix(in srgb, var(--ink) 6%, transparent); border-radius: 4px; padding: 1px 6px; }
  footer { color: var(--muted); font-size: 12px; }
  footer code { font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">du-nbiz AI 하네스</div>
    <h1>게이트 지표</h1>
    <div class="meta" id="meta"></div>
  </header>
  <div id="content"></div>
  <footer>
    적재: <code id="ledger-path"></code> · 적재 통로는 <code>/graph-run</code> 경유 실행이다 (직접 실행은 기록되지 않는다) ·
    갱신은 재생성이다: <code>bash .claude/skills/harness-metrics/scripts/metrics-report.sh</code> · 근거 ADR 0022
  </footer>
</div>
<div id="tooltip"></div>
HTML_HEAD

printf '<script>\nconst META = {target: "%s", generated: "%s", ledger: "%s"};\nconst RUNS = %s;\n</script>\n' \
  "$TARGET" "$NOW" "$JSONL" "$DATA"

cat <<'HTML_TAIL'
<script>
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  $("#ledger-path").textContent = META.ledger;

  const judged = RUNS.filter(r => r.exit === 0 || r.exit === 1);
  const passed = judged.filter(r => r.exit === 0).length;
  const failed = judged.length - passed;
  const unrun  = RUNS.filter(r => r.exit === 2).length;
  const days   = [...new Set(RUNS.map(r => (r.ts || "").slice(0, 10)))].sort();

  $("#meta").innerHTML = "대상 <code>" + esc(META.target) + "</code> · 생성 " + esc(META.generated) +
    (days.length ? " · 기간 " + esc(days[0]) + " ~ " + esc(days[days.length - 1]) + " · 실행 " + RUNS.length + "건" : "");

  if (RUNS.length === 0) {
    $("#content").innerHTML =
      '<div class="card empty"><div class="mark">◌</div><h2>아직 적재된 실행이 없다</h2>' +
      '<p>게이트 실행은 <code>/graph-run &lt;노드&gt;</code> 경유일 때 적재된다 — 실행기가 노드·게이트 하나마다 한 줄씩 남긴다.</p>' +
      '<p>몇 번 돌린 뒤 이 보고서를 다시 생성하면 추이가 나타난다.</p></div>';
    return;
  }

  const pct = (n, d) => d ? Math.round(n * 100 / d) + "%" : "–";
  const fmtDur = (ms) => ms == null ? "–" : (ms >= 1000 ? (ms / 1000).toFixed(ms >= 10000 ? 0 : 1) + "s" : ms + "ms");
  const pill = (exit) => exit === 0 ? '<span class="pill pass">✓ 통과</span>'
             : exit === 2 ? '<span class="pill unrun">– 미실행</span>'
             : '<span class="pill fail">✕ 실패 (' + exit + ')</span>';

  // ── 요약 타일 ──
  let html = '<div class="tiles">' +
    '<div class="tile"><div class="label">총 실행</div><div class="value">' + RUNS.length + '</div><div class="note">' + days.length + '일에 걸쳐</div></div>' +
    '<div class="tile"><div class="label">판정 통과율</div><div class="value">' + pct(passed, judged.length) + '</div><div class="note">판정 ' + judged.length + '건 중 통과 ' + passed + '</div></div>' +
    '<div class="tile"><div class="label">실패 실행</div><div class="value" style="color:' + (failed ? "var(--crit)" : "var(--ink)") + '">' + failed + '</div><div class="note">exit 1 — 판정이 위반을 잡았다</div></div>' +
    '<div class="tile"><div class="label">미실행</div><div class="value">' + unrun + '</div><div class="note">exit 2 — 통과로 세지 않는다</div></div>' +
    '</div>';

  // ── 일별 추이 (누적 막대 — 상태 팔레트, 색+기호 병행) ──
  const byDay = new Map(days.map(d => [d, { p: 0, f: 0, u: 0 }]));
  RUNS.forEach(r => {
    const b = byDay.get((r.ts || "").slice(0, 10));
    if (!b) return;
    if (r.exit === 0) b.p++; else if (r.exit === 2) b.u++; else b.f++;
  });
  const W = 1000, H = 190, padL = 34, padB = 26, padT = 12;
  const maxN = Math.max(...[...byDay.values()].map(b => b.p + b.f + b.u), 1);
  const bw = Math.min(44, (W - padL - 8) / days.length - 6);
  const y = (n) => padT + (H - padT - padB) * (1 - n / maxN);
  let bars = "", ticks = "";
  const gstep = maxN <= 5 ? 1 : Math.ceil(maxN / 4);
  for (let g = gstep; g <= maxN; g += gstep)
    ticks += '<line x1="' + padL + '" x2="' + W + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="var(--grid)"/>' +
             '<text x="' + (padL - 7) + '" y="' + (y(g) + 4) + '" text-anchor="end" font-size="10.5" fill="var(--muted)">' + g + '</text>';
  days.forEach((d, i) => {
    const b = byDay.get(d), x = padL + 10 + i * ((W - padL - 12) / days.length);
    let acc = 0;
    // 아래에서 위로 통과 → 실패 → 미실행. 조각 사이 2px 표면 간격.
    [["p", "var(--good)"], ["f", "var(--crit)"], ["u", "var(--warn)"]].forEach(([k, c], si) => {
      const n = b[k]; if (!n) return;
      const y1 = y(acc + n), h = Math.max(y(acc) - y(acc + n) - (acc ? 2 : 0), 2);
      const top = acc + n === b.p + b.f + b.u;
      bars += '<rect x="' + x + '" y="' + y1 + '" width="' + bw + '" height="' + h + '" fill="' + c + '"' +
              (top ? ' rx="3"' : "") + ' data-day="' + d + '"/>';
      acc += n;
    });
    bars += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" fill="var(--muted)">' + d.slice(5) + '</text>';
  });
  html += '<div class="card"><h2>일별 실행</h2><p class="sub">막대 하나가 하루 — 상태별 누적</p>' +
    '<div class="legend">' +
    '<span><i class="chip" style="background:var(--good)"></i>✓ 통과</span>' +
    '<span><i class="chip" style="background:var(--crit)"></i>✕ 실패</span>' +
    '<span><i class="chip" style="background:var(--warn)"></i>– 미실행</span></div>' +
    '<svg id="daily" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto" role="img" aria-label="일별 실행 누적 막대">' +
    ticks + '<line x1="' + padL + '" x2="' + W + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--baseline)"/>' + bars + '</svg></div>';

  // ── 노드별 현황 ──
  const byNode = new Map();
  RUNS.forEach(r => {
    if (!byNode.has(r.node)) byNode.set(r.node, { kind: r.kind, runs: 0, p: 0, f: 0, u: 0, checksFail: 0, durSum: 0, durN: 0, last: r });
    const n = byNode.get(r.node);
    n.runs++;
    if (r.exit === 0) n.p++; else if (r.exit === 2) n.u++; else n.f++;
    if (r.fail != null) n.checksFail += r.fail;
    if (r.duration_ms != null) { n.durSum += r.duration_ms; n.durN++; }
    n.last = r;
  });
  let rows = "";
  [...byNode.entries()].sort((a, b) => b[1].runs - a[1].runs).forEach(([name, n]) => {
    const jd = n.p + n.f, rate = jd ? n.p / jd : null;
    rows += "<tr><td><span class=\"node-name\">" + esc(name) + "</span></td><td>" + esc(n.kind || "–") + "</td>" +
      '<td class="num">' + n.runs + "</td>" +
      "<td>" + (rate == null ? '<span style="color:var(--muted)">판정 없음</span>'
        : '<span class="ratebar"><i style="width:' + Math.round(rate * 100) + '%"></i></span>' + Math.round(rate * 100) + "%") + "</td>" +
      '<td class="num">' + (n.checksFail || 0) + "</td>" +
      '<td class="num">' + fmtDur(n.durN ? Math.round(n.durSum / n.durN) : null) + "</td>" +
      "<td>" + pill(n.last.exit) + ' <span style="color:var(--muted);font-size:12px">' + esc((n.last.ts || "").slice(5, 16).replace("T", " ")) + "</span></td></tr>";
  });
  html += '<div class="card"><h2>노드별 현황</h2><p class="sub">통과율은 판정된 실행(exit 0/1) 기준 — 미실행은 분모에 넣지 않는다</p>' +
    '<div class="tablewrap"><table><thead><tr><th>노드</th><th>종류</th><th class="num">실행</th><th>통과율</th>' +
    '<th class="num">검사 실패 합</th><th class="num">평균 소요</th><th>최근 실행</th></tr></thead><tbody>' + rows + "</tbody></table></div></div>";

  // ── 최근 실행 ──
  let recent = "";
  RUNS.slice(-20).reverse().forEach(r => {
    recent += "<tr><td>" + esc((r.ts || "").slice(0, 16).replace("T", " ")) + "</td>" +
      "<td><span class=\"node-name\">" + esc(r.node) + "</span></td><td>" + esc(r.runner || "–") + "</td><td>" + pill(r.exit) + "</td>" +
      '<td class="num">' + (r.pass == null ? "–" : r.pass + " / " + r.fail + " / " + r.skip) + "</td>" +
      '<td class="num">' + fmtDur(r.duration_ms) + "</td></tr>";
  });
  html += '<div class="card"><h2>최근 실행</h2><p class="sub">마지막 20건 — 최신이 위</p>' +
    '<div class="tablewrap"><table><thead><tr><th>시각</th><th>노드</th><th>실행 주체</th><th>결과</th>' +
    '<th class="num">통과/실패/건너뜀</th><th class="num">소요</th></tr></thead><tbody>' + recent + "</tbody></table></div></div>";

  $("#content").innerHTML = html;

  // 호버 툴팁 — 일별 막대
  const tip = $("#tooltip");
  document.querySelectorAll("#daily rect").forEach(rc => {
    rc.addEventListener("mousemove", (e) => {
      const b = byDay.get(rc.dataset.day);
      tip.innerHTML = "<b>" + esc(rc.dataset.day) + "</b><br>✓ 통과 " + b.p + " · ✕ 실패 " + b.f + " · – 미실행 " + b.u;
      tip.style.display = "block";
      tip.style.left = Math.min(e.clientX + 14, innerWidth - 190) + "px";
      tip.style.top = (e.clientY + 14) + "px";
    });
    rc.addEventListener("mouseleave", () => { tip.style.display = "none"; });
  });
})();
</script>
</body>
</html>
HTML_TAIL
} > "$OUT"

N=$(grep -c '^{' "$JSONL" 2>/dev/null); [ -n "$N" ] || N=0
echo "== 지표 대시보드 렌더 =="
echo "   적재 : $JSONL (${N}건)"
echo "   출력 : $OUT"
echo "브라우저로 열어 본다. 갱신은 재생성이다 — 적재가 쌓인 뒤 다시 돌린다."
exit 0
