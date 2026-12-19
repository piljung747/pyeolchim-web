// 번들 Mermaid 의 parse·render 를 Playwright 크롬에서 돌려 시퀀스 원본을 판정한다 (스펙 0047·0049 · ADR 0081 결정 6)
// 사용: node mermaid-check.cjs <프론트 저장소> <mermaid.min.js> <입력 JSON {id: 원본}> <출력 JSON>
// 종료: 0 판정함(결과는 출력 JSON) / 2 미실행(@playwright/test 나 크롬 바이너리가 없다)
// 렌더 점검: 참여자 머리 상자끼리 겹침, 메시지·Note 글자가 상자나 그림 밖으로 나감 — 문법이 맞아도 읽을 수 없는 그림을 잡는다
'use strict';
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const [feRoot, mermaidJs, inFile, outFile] = process.argv.slice(2);
function findPlaywright() {
  const dirs = [feRoot];
  try {
    for (const d of fs.readdirSync(path.join(feRoot, 'apps'))) dirs.push(path.join(feRoot, 'apps', d));
  } catch (e) { /* 단일 앱 저장소 */ }
  for (const d of dirs) {
    try { return createRequire(path.join(d, 'package.json'))('@playwright/test'); } catch (e) { /* 다음 후보 */ }
  }
  return null;
}
(async () => {
  const pw = feRoot ? findPlaywright() : null;
  if (!pw) { console.error('미실행: @playwright/test 를 찾지 못했다 — 프론트 저장소(--fe)에 의존성이 설치돼야 한다'); process.exit(2); }
  let browser;
  try { browser = await pw.chromium.launch(); } catch (e) {
    console.error('미실행: Playwright 크롬 바이너리가 없다 — npx playwright install chromium'); process.exit(2);
  }
  const sources = JSON.parse(fs.readFileSync(inFile, 'utf8'));
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.setContent('<!doctype html><html><body><div id="host"></div></body></html>');
  await page.addScriptTag({ content: fs.readFileSync(mermaidJs, 'utf8') });
  const result = await page.evaluate(async (src) => {
    const m = window.mermaid;
    m.initialize({ startOnLoad: false, securityLevel: 'strict', sequence: { useMaxWidth: false } });
    const host = document.getElementById('host');
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const out = {};
    let n = 0;
    for (const [id, text] of Object.entries(src)) {
      try { await m.parse(text); } catch (e) { out[id] = { ok: false, error: String(e && e.message || e).slice(0, 500) }; continue; }
      const res = { ok: true };
      try {
        const r = await m.render('chk' + (++n), text);
        host.innerHTML = r.svg;
        const svg = host.querySelector('svg');
        const sb = box(svg);
        // 맨 위 참여자 머리 상자 — 아래쪽 반복 머리는 같은 배치라 위쪽만 본다
        const heads = [...svg.querySelectorAll('rect.actor')].map(box);
        const top = Math.min(...heads.map((b) => b.y));
        const row = heads.filter((b) => Math.abs(b.y - top) < 2).sort((a, b) => a.x - b.x);
        let overlaps = 0;
        for (let i = 1; i < row.length; i++) if (row[i - 1].x + row[i - 1].w > row[i].x + 1) overlaps++;
        const clipped = [];
        for (const t of svg.querySelectorAll('text')) {
          const b = box(t);
          if (b.w === 0) continue;
          if (b.x < sb.x - 1 || b.x + b.w > sb.x + sb.w + 1) clipped.push(t.textContent.slice(0, 40));
        }
        for (const note of svg.querySelectorAll('rect.note')) {
          const nb = box(note);
          const t = note.parentNode.querySelector('text.noteText');
          if (t) { const tb = box(t); if (tb.w > nb.w + 2) clipped.push(t.textContent.slice(0, 40)); }
        }
        for (const a of svg.querySelectorAll('rect.actor')) {
          const t = a.parentNode.querySelector('text');
          if (t) { const tb = box(t); const ab = box(a); if (tb.w > ab.w + 2) clipped.push(t.textContent.slice(0, 40)); }
        }
        res.render = { ok: true, width: Math.round(sb.w), height: Math.round(sb.h), participants: row.length,
          overlaps, clipped: [...new Set(clipped)].slice(0, 10) };
      } catch (e) {
        res.render = { ok: false, error: String(e && e.message || e).slice(0, 300) };
      }
      host.innerHTML = '';
      out[id] = res;
    }
    return { version: m.version || null, results: out };
  }, sources);
  await browser.close();
  fs.writeFileSync(outFile, JSON.stringify(result));
})().catch((e) => { console.error('미실행: ' + (e && e.message || e)); process.exit(2); });
