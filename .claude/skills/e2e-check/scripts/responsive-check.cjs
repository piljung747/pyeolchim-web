// 반응형 검증 실행기 본체 (스펙 0037 · ADR 0070). 사용법은 responsive-check.sh 머리에 있다.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { detectBreakpoints, adjustProfiles, tiers } = require('./responsive-breakpoints.cjs');
const { judgeLayout, compareSignatures } = require('./responsive-layout.cjs');

const DEFAULTS = { mobile: { width: 375, height: 812 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } };
const die = (msg) => { console.error('미실행: ' + msg); process.exit(2); };
const unix = (p) => (process.platform === 'win32' ? p.replace(/^\/([a-zA-Z])\//, '$1:/') : p);
const slugOf = (r) => (r === '/' ? 'root' : r.replace(/^\//, '').replace(/\//g, '-').replace(/[^A-Za-z0-9_.-]/g, '_'));
const parseSize = (s) => { const m = /^(\d+)x(\d+)$/.exec(s || ''); return m ? { width: +m[1], height: +m[2] } : null; };

function parseArgs(list) {
  const a = { dst: '.', routes: [], profiles: null, viewports: [], frames: {}, passthrough: [], masks: [] };
  for (const raw of list) {
    const eq = raw.indexOf('='), k = eq < 0 ? raw : raw.slice(0, eq), v = eq < 0 ? '' : raw.slice(eq + 1);
    switch (k) {
      case '--route': a.routes.push(...v.split(',').filter(Boolean)); break;
      case '--profile': a.profiles = v.split(',').filter(Boolean); break;
      case '--viewport': a.viewports.push(v); break;
      case '--boundary': a.boundary = true; break;
      case '--frame': {
        const m = /^(mobile|tablet|desktop)=([0-9]+[-:][0-9]+):(\d+x\d+)(?::(.+))?$/.exec(v);
        if (!m) die(`--frame 형식이 아니다 — <프로파일>=<노드>:<WxH>[:<참조.png>]. 받은 값: ${v}`);
        a.frames[m[1]] = { node: m[2].replace(':', '-'), size: parseSize(m[3]), ref: m[4] || null };
        break;
      }
      case '--component': a.component = v; break;
      case '--changed-since': a.changedSince = v; break;
      case '--no-visual': a.noVisual = true; break;
      case '--no-layout': a.noLayout = true; break;
      case '--mask': a.masks.push(v); break;
      case '--concurrency': a.concurrency = Number(v); break;
      case '--retry': a.retry = Number(v); break;
      case '--resume': a.resume = true; break;
      case '--plan': a.plan = true; break;
      case '--report-only': a.reportOnly = true; break;
      case '--previous': a.previous = v; break;
      case '--record-ref': a.recordRef = v; break;
      case '--record-figma-failure': a.recordFailure = v; break;
      case '--base': a.base = v; break;
      case '--app': a.app = v; break;
      case '--out': a.out = v; break;
      case '--ref-dir': a.refDir = v; break;
      case '--wait': case '--screen-height': a[k.slice(2)] = v; break;
      case '--cookie': case '--local-storage': case '--hide': a.passthrough.push(raw); if (k === '--cookie') a.session = true; break;
      case '--storage-state': a.storageState = v; a.session = true; break;
      case '--motion': a.passthrough.push(raw); break;
      default:
        if (raw.startsWith('-')) die(`알 수 없는 옵션 — ${raw}`);
        a.dst = raw;
    }
  }
  return a;
}

// config.py 와 같은 YAML 부분집합에서 이 절만 읽는다
function readConfig(root) {
  const out = {};
  let text;
  try { text = fs.readFileSync(path.join(root, '.harness/harness.yaml'), 'utf8'); } catch (e) { return out; }
  let inTop = false, inResp = false, listKey = null;
  for (const line of text.split(/\r?\n/)) {
    const clean = line.replace(/\s+#.*$/, '');
    if (!clean.trim() || clean.trim().startsWith('#')) continue;
    const indent = clean.match(/^ */)[0].length, body = clean.trim();
    if (indent === 0) { inTop = body === 'design_compare:'; inResp = false; listKey = null; continue; }
    if (!inTop) continue;
    if (indent === 2) { inResp = body === 'responsive:'; listKey = null; continue; }
    if (!inResp) continue;
    if (body.startsWith('- ') && listKey) { out[listKey].push(body.slice(2).trim().replace(/^["']|["']$/g, '')); continue; }
    const m = /^([a-z_]+):\s*(.*)$/.exec(body);
    if (!m) continue;
    if (m[2] === '' || m[2] === '[]') { out[m[1]] = []; listKey = m[1]; continue; }
    listKey = null;
    const val = m[2].replace(/^["']|["']$/g, '');
    out[m[1]] = val === 'true' ? true : val === 'false' ? false : /^\d+$/.test(val) ? Number(val) : val;
  }
  return out;
}

// 화면↔노드 표 읽기. 규칙은 design-check.sh 와 같다 (스펙 0026)
function readRegistry(root) {
  const res = { rows: [], fileKey: null, targetApp: null, defaultApp: null };
  let t;
  try { t = fs.readFileSync(path.join(root, 'claude_docs/project.md'), 'utf8'); } catch (e) { return res; }
  const def = /^\| *기본 앱 *\| *`?([^`|]*?)`? *\|/m.exec(t);
  if (def) res.defaultApp = def[1].trim();
  // 절 경계는 design-check 의 awk 와 같게 줄 단위로 찾는다
  const lines = t.split(/\r?\n/);
  const start = lines.indexOf('## 디자인 소스');
  if (start < 0) return res;
  let end = lines.findIndex((l, n) => n > start && l.startsWith('## '));
  if (end < 0) end = lines.length;
  const secLines = lines.slice(start + 1, end), sec = secLines.join('\n');
  const key = /^\| *파일 키 *\| *`?([^`|]*?)`? *\|/m.exec(sec);
  if (key) res.fileKey = key[1].trim();
  const app = /^\| *대상 앱 *\| *`?([^`|]*?)`? *\|/m.exec(sec);
  if (app) res.targetApp = app[1].trim();
  const tStart = secLines.findIndex((l) => l.startsWith('### 화면 ↔ 노드'));
  if (tStart < 0) return res;
  let tEnd = secLines.findIndex((l, n) => n > tStart && l.startsWith('### '));
  if (tEnd < 0) tEnd = secLines.length;
  const mark = (line, w) => {
    const m = new RegExp(`(?:^|[^A-Za-z0-9_])${w} \`([^\`]+)\`(?: ([0-9]{3,5}x[0-9]{3,5}))?`).exec(line);
    return m ? { node: m[1], size: parseSize(m[2]) } : null;
  };
  for (const line of secLines.slice(tStart + 1, tEnd)) {
    if (!line.startsWith('|')) continue;
    const c = line.split('|');
    const route = (c[1] || '').replace(/[ `]/g, ''), node = (c[2] || '').replace(/[ `]/g, '');
    if (!route.startsWith('/')) continue;
    const size = /[0-9]{3,5}x[0-9]{3,5}/.exec(line);
    const ref = /`([A-Za-z0-9_.-]+\.png)`/.exec(line);
    res.rows.push({ route, node: /^[0-9]+[-:][0-9]+$/.test(node) ? node : null, size: size ? parseSize(size[0]) : null, refName: ref ? ref[1].replace(/\.png$/, '') : null, T: mark(line, 'T'), M: mark(line, 'M') });
  }
  return res;
}

const routeRe = (r) => new RegExp('^' + r.replace(/\?.*$/, '').replace(/\/$/, '').replace(/[.+*^$()|{}]/g, '\\$&').replace(/\[[^\]/]*\]/g, '[^/]+') + '/?$');
const matchRow = (rows, route) => rows.find((row) => routeRe(row.route).test(route.replace(/\?.*$/, '') || '/') || row.route === route);

function pngSize(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const b = Buffer.alloc(24);
    fs.readSync(fd, b, 0, 24, 0);
    if (b.toString('latin1', 1, 4) !== 'PNG') return null;
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  } finally { fs.closeSync(fd); }
}
const sha1 = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const sizeStr = (v) => `${v.width}x${v.height}`;

function buildContext(a) {
  const root = path.resolve(unix(a.dst));
  if (!fs.existsSync(root)) die(`대상 디렉토리 없음 — ${a.dst}`);
  const reg = readRegistry(root);
  let appRoot = root;
  if (fs.existsSync(path.join(root, 'apps'))) {
    const apps = fs.readdirSync(path.join(root, 'apps')).filter((n) => fs.statSync(path.join(root, 'apps', n)).isDirectory());
    const app = a.app || reg.targetApp || reg.defaultApp || (apps.length === 1 ? apps[0] : null);
    if (!app) die(`모노레포인데 앱을 모른다 — --app=<앱>. 있는 앱: ${apps.join(' ')}`);
    a.app = app;
    appRoot = path.join(root, 'apps', app);
    if (!fs.existsSync(appRoot)) die(`apps/${app} 가 없다`);
  } else if (a.app) die(`--app=${a.app} 를 받았지만 apps/ 가 없다`);
  const cfg = readConfig(root);
  if (cfg.enabled === false) die('design_compare.responsive.enabled 가 false 다');
  const out = path.resolve(root, unix(a.out || cfg.out || '_workspace/responsive'));
  const refDir = path.resolve(root, unix(a.refDir || '_workspace/design-ref'));
  return { root, appRoot, reg, cfg, out, refDir, cacheDir: path.join(refDir, '.figma-cache') };
}

function basePlan(ctx, a) {
  const detect = ctx.cfg.detect_breakpoints !== false;
  const found = detect ? detectBreakpoints(ctx.appRoot) : { breakpoints: [], tailwind: false };
  const base = { mobile: { ...DEFAULTS.mobile }, tablet: { ...DEFAULTS.tablet }, desktop: { ...DEFAULTS.desktop } };
  const custom = [];
  for (const v of ctx.cfg.viewports || []) {
    const [n, s] = v.includes('=') ? v.split('=') : [null, v];
    const size = parseSize(s);
    if (!size) die(`harness.yaml viewports 형식이 아니다 — [이름=]<WxH>. 받은 값: ${v}`);
    if (n && base[n]) base[n] = size; else custom.push({ name: n, size });
  }
  const adj = adjustProfiles(base, found.breakpoints);
  for (const v of a.viewports) {
    const [n, s] = v.includes('=') ? v.split('=') : [null, v];
    const size = parseSize(s);
    if (!size) die(`--viewport 형식이 아니다 — [이름=]<WxH>. 받은 값: ${v}`);
    custom.push({ name: n, size });
  }
  const selected = a.profiles && !a.profiles.includes('all') ? a.profiles.filter((p) => p !== 'none') : ['mobile', 'tablet', 'desktop'];
  for (const p of selected) if (!DEFAULTS[p]) die(`--profile 값이 아니다 — ${p}`);
  return { breakpoints: found.breakpoints, tailwind: found.tailwind, profiles: adj.profiles, tiers: adj.tiers, notes: adj.notes, custom, selected };
}

function tierOf(width, t) {
  if (t.desktop && width >= t.desktop) return 'desktop';
  if (t.tablet && width >= t.tablet) return 'tablet';
  if (t.tablet) return 'mobile';
  return width < 768 ? 'mobile' : width < 1200 ? 'tablet' : 'desktop';
}

function candidatesFor(ctx, profile, width, slug) {
  const out = [];
  let files = [];
  try { files = fs.readdirSync(ctx.cacheDir).filter((f) => f.endsWith('.xml')); } catch (e) { return out; }
  const nameRe = { mobile: /mobile|모바일|\bM\b|_m\b/i, tablet: /tablet|태블릿|\bT\b|_t\b/i, desktop: /desktop|데스크톱|pc\b|\bD\b/i }[profile];
  const screen = slug.split('__')[0].split('-')[0].toLowerCase();
  for (const f of files) {
    const t = fs.readFileSync(path.join(ctx.cacheDir, f), 'utf8');
    for (const m of t.matchAll(/<(?:frame|instance|symbol|section)\s+id="([^"]+)"\s+name="([^"]*)"[^>]*?width="([\d.]+)"\s+height="([\d.]+)"/g)) {
      const w = Math.round(+m[3]), h = Math.round(+m[4]);
      const byName = nameRe && nameRe.test(m[2]);
      if (w !== width && !byName) continue;
      if (profile !== 'desktop' && w >= 1200) continue; // PC 프레임을 모바일 후보로 올리지 않는다
      const score = (w === width ? 2 : 0) + (byName ? 1 : 0) + (m[2].toLowerCase().includes(screen) ? 2 : 0);
      out.push({ node: m[1].replace(':', '-'), name: m[2], size: `${w}x${h}`, score, basis: [w === width ? '크기' : null, byName ? '이름' : null].filter(Boolean).join('·') });
    }
  }
  return out.sort((p, q) => q.score - p.score).slice(0, 3);
}

function checkRef(ctx, a, e) {
  // 비교 재료를 쓸 수 있는지 판단한다. 문제가 있으면 렌더에 참조를 넘기지 않는다: 다른 그림끼리의 비교는 재료가 아니다
  const manifest = readJson(path.join(ctx.cacheDir, 'frames.json'), {});
  const file = e.explicitRef ? path.resolve(ctx.root, unix(e.explicitRef)) : path.join(ctx.refDir, `${e.name}.png`);
  e.refFile = file;
  if (!fs.existsSync(file)) {
    e.candidates = e.node || ctx.cfg.figma_auto_mapping === false ? [] : candidatesFor(ctx, e.profile, e.size.width, e.name);
    return { state: 'NOT_VERIFIABLE', reason: e.node ? `참조 없음: 노드 ${e.node} 를 ${file} 로 고정해야 한다` : '이 폭의 Figma 프레임이 등록되지 않았다' };
  }
  const dim = pngSize(file);
  if (!dim) return { state: 'NOT_VERIFIABLE', reason: `참조가 PNG 가 아니다: ${file}`, mapping: 'error' };
  const ent = manifest[e.name];
  if (ent && e.node && ent.node && ent.node.replace(':', '-') !== e.node.replace(':', '-')) return { state: 'NOT_VERIFIABLE', reason: `매핑 오류: 참조는 노드 ${ent.node} 에서 받았는데 등록은 ${e.node} 다`, mapping: 'error' };
  if (ent && ent.sha1 && ent.sha1 !== sha1(file)) return { state: 'NOT_VERIFIABLE', reason: '캐시 무효: 참조 파일이 기록과 다르다. 다시 받아 --record-ref 로 남긴다', mapping: 'cache' };
  if (e.profile && e.profile !== 'custom') {
    const t = tierOf(dim.width, ctx.tiersForRef);
    const rank = { mobile: 0, tablet: 1, desktop: 2 };
    if (rank[t] > rank[e.profile]) return { state: 'NOT_VERIFIABLE', reason: `매핑 오류: ${e.profile} 참조의 폭이 ${dim.width}px 다. 큰 화면 시안을 줄여 쓰지 않는다`, mapping: 'error' };
  }
  // Figma 는 소수 크기를 올림해 내보낸다 (8413.4 프레임이 등록 8414 · PNG 8415). 1px 은 같은 프레임이고 PNG 크기로 찍는다
  if (e.sizeFrom === 'frame' && Math.abs(dim.width - e.size.width) <= 1 && Math.abs(dim.height - e.size.height) <= 1) e.size = { ...dim };
  if (e.sizeFrom === 'frame' && (dim.width !== e.size.width || dim.height !== e.size.height)) {
    return { state: 'NOT_VERIFIABLE', reason: `매핑 오류: 참조 ${sizeStr(dim)} ≠ 프레임 ${sizeStr(e.size)}. 낡은 참조이거나 다른 프레임이다`, mapping: 'error' };
  }
  if (e.sizeFrom !== 'frame') { e.size = { ...dim }; e.sizeFrom = 'ref-file'; }
  return { state: 'READY', cachedAt: ent ? ent.fetchedAt : null };
}

function planRoute(ctx, a, bp, route) {
  const row = matchRow(ctx.reg.rows, route);
  const slug = row && row.refName ? row.refName : slugOf(route);
  const wbase = slug.replace(/__desktop$/, '');
  const entries = [];
  const put = (e) => {
    const same = entries.find((x) => sizeStr(x.size) === sizeStr(e.size));
    if (same) { same.aliases.push(e.label); return; }
    entries.push({ route, aliases: [], ...e });
  };
  for (const p of bp.selected) {
    const fr = a.frames[p];
    const reg = !row ? null : p === 'desktop' ? (row.node || row.size ? { node: row.node, size: row.size } : null) : p === 'tablet' ? row.T : row.M;
    const size = fr ? fr.size : reg && reg.size ? reg.size : bp.profiles[p];
    put({
      label: p, profile: p, name: p === 'desktop' ? slug : `${wbase}__${p}`, size: { ...size },
      node: fr ? fr.node : reg ? reg.node : null, mapSource: fr ? 'explicit' : reg ? 'registered' : 'none',
      sizeFrom: fr || (reg && reg.size) ? 'frame' : 'profile', explicitRef: fr ? fr.ref : null,
    });
  }
  for (const c of bp.custom) put({ label: c.name || `custom ${sizeStr(c.size)}`, profile: 'custom', name: `${wbase}__vp${sizeStr(c.size)}`, size: { ...c.size }, node: null, mapSource: 'none', sizeFrom: 'custom' });
  if (a.boundary || ctx.cfg.boundary_check === true) {
    for (const b of bp.breakpoints) {
      for (const d of [-1, 0, 1]) {
        const w = b.width + d;
        if (w <= 0 || entries.some((x) => x.size.width === w)) continue;
        const h = bp.profiles[tierOf(w, bp.tiers)].height;
        entries.push({ route, aliases: [], label: `경계 ${b.width}${d === 0 ? '' : d > 0 ? '+1' : '-1'}`, profile: 'boundary', name: `${wbase}__bp${w}`, size: { width: w, height: h }, node: null, mapSource: 'none', sizeFrom: 'boundary', boundary: b.width });
      }
    }
  }
  for (const e of entries) {
    const needsRef = e.profile !== 'boundary' && e.profile !== 'custom';
    if (!needsRef) e.design = { state: 'NOT_VERIFIABLE', reason: e.profile === 'boundary' ? '경계 폭은 레이아웃만 본다' : '사용자 viewport 에 대응하는 프레임이 없다' };
    else if (a.noVisual || ctx.cfg.visual_comparison === false) e.design = { state: 'NOT_VERIFIABLE', reason: '시안 비교를 끄고 돌렸다' };
    else if (a.component) e.design = { state: 'NOT_VERIFIABLE', reason: '컴포넌트 단위 프레임이 없어 비교하지 않았다' };
    else e.design = checkRef(ctx, a, e);
  }
  // 참조 크기에 맞춰 viewport 가 바뀌면 같은 크기가 다시 생길 수 있다
  const seen = new Map();
  const uniq = [];
  for (const e of entries) {
    const k = sizeStr(e.size);
    if (seen.has(k)) { seen.get(k).aliases.push(e.label); continue; }
    seen.set(k, e); uniq.push(e);
  }
  for (const e of uniq) {
    e.touch = e.profile === 'mobile' || e.profile === 'tablet' || e.size.width < (bp.tiers.desktop || 1024);
    e.key = `${e.name}@${sizeStr(e.size)}`;
  }
  return { route, row: row ? row.route : null, entries: uniq };
}

// 라우트 소스 변경은 그 화면만, 공통 소스는 전체다. 판단이 안 서면 전체로 둔다
function changedRoutes(ctx, rev, routes) {
  const r = spawnSync('git', ['diff', '--name-only', rev], { cwd: ctx.root, encoding: 'utf8' });
  if (r.status !== 0) die(`--changed-since=${rev} 를 읽지 못했다 — ${(r.stderr || '').split('\n')[0]}`);
  const appRel = path.relative(ctx.root, ctx.appRoot).replace(/\\/g, '/');
  const pre = appRel ? appRel + '/' : '';
  const hits = new Set();
  let common = null;
  for (const f of r.stdout.split('\n').filter(Boolean)) {
    if (!/\.(css|scss|sass|less|tsx?|jsx?|mjs|cjs)$/.test(f) || !f.startsWith(pre) || /(^|\/)(e2e|_workspace|\.claude)\//.test(f)) continue;
    const rel = f.slice(pre.length).replace(/^src\//, '');
    const m = /^app\/(.*)$/.exec(rel);
    if (!m) { common = f; continue; }
    const dirs = m[1].split('/').slice(0, -1);
    const stop = dirs.findIndex((d) => d.startsWith('_'));
    const parts = (stop >= 0 ? dirs.slice(0, stop) : dirs).filter((d) => !/^\(.*\)$/.test(d));
    const base = path.basename(f);
    if (!/^page\./.test(base) && stop < 0) { common = f; continue; }
    hits.add('/' + parts.join('/'));
  }
  const selected = [], skipped = [];
  for (const rt of routes) {
    if (common) { selected.push(rt); continue; }
    const on = [...hits].some((h) => routeRe(h === '/' ? '/' : h).test(rt.replace(/\?.*$/, '') || '/'));
    if (on) selected.push(rt); else skipped.push(rt);
  }
  return { selected, skipped, common };
}

function renderOne(ctx, a, here, e, sessionFile, screenH) {
  const script = process.env.RESPONSIVE_RENDER_CMD || path.join(here, 'render-shot.sh');
  const size = sizeStr(e.size);
  const ready = e.design && e.design.state === 'READY';
  const argv = [script, ctx.root, `--route=${e.route}@${size}#${e.name}`, `--out=${ctx.out}`, '--settle'];
  argv.push(`--ref-dir=${ready ? (e.explicitRef ? path.dirname(e.refFile) : ctx.refDir) : path.join(ctx.out, '.no-ref')}`);
  if (ready) argv.push('--diff-images');
  if (!(a.noLayout || ctx.cfg.layout_validation === false)) argv.push('--layout');
  if (a.base) argv.push(`--base=${a.base}`);
  if (a.app) argv.push(`--app=${a.app}`);
  if (a.wait) argv.push(`--wait=${a.wait}`);
  if (a.component) argv.push(`--component=${a.component}`);
  for (const m of [...a.masks, ...(ctx.cfg.masks || [])]) argv.push(`--mask=${m}`);
  argv.push(...a.passthrough.filter((p) => !(sessionFile.used && p.startsWith('--cookie='))));
  if (sessionFile.used) argv.push(`--storage-state=${sessionFile.path}`);
  else if (a.storageState) argv.push(`--storage-state=${path.resolve(ctx.root, unix(a.storageState))}`);
  if (a.session) argv.push(`--save-state=${sessionFile.path}`);
  // 1200 이하 프레임은 그 높이가 곧 화면이다. render-shot 의 100dvh 경고와 같은 선이다. 낮춰 찍으면 프레임과 크기가 갈린다
  if (e.size.height > 1200 && e.size.height > screenH) argv.push(`--screen-height=${screenH}`);
  return new Promise((resolve) => {
    const p = spawn('bash', argv, { cwd: ctx.root, env: process.env });
    let log = '';
    p.stdout.on('data', (d) => { log += d; });
    p.stderr.on('data', (d) => { log += d; });
    p.on('error', (err) => resolve({ code: 2, log: String(err.message) }));
    p.on('close', (code) => {
      if (a.session && fs.existsSync(sessionFile.path)) sessionFile.used = true;
      resolve({ code: code == null ? 2 : code, log });
    });
  });
}

function screenHeight(a, ctx, bp, e) {
  if (a['screen-height']) return Number(a['screen-height']);
  if (ctx.cfg.screen_height) return Number(ctx.cfg.screen_height);
  if (e.size.width >= 1920) return 1080;
  return bp.profiles[tierOf(e.size.width, bp.tiers)].height;
}

async function runAll(ctx, a, bp, here, plans, state, stateFile) {
  fs.mkdirSync(path.join(ctx.out, 'logs'), { recursive: true });
  const conc = a.session ? 1 : Math.max(1, a.concurrency || ctx.cfg.concurrency || 2);
  const retries = a.retry != null && !Number.isNaN(a.retry) ? a.retry : ctx.cfg.retries != null ? ctx.cfg.retries : 1;
  const sessionFile = { path: path.join(ctx.out, '.session-state.json'), used: false };
  fs.rmSync(sessionFile.path, { force: true });
  const queue = plans.flatMap((p) => p.entries).filter((e) => {
    const prev = state.viewports[e.key];
    return !(a.resume && prev && prev.status === 'ok' && fs.existsSync(path.join(ctx.out, `${e.key}.png`)));
  });
  const skipped = plans.flatMap((p) => p.entries).length - queue.length;
  console.log(`== 렌더: ${queue.length}개 viewport · 동시 ${conc}${a.session ? ' (세션을 이으려고 1)' : ''} · 재시도 ${retries}${skipped ? ` · 이어하기로 ${skipped}개 건너뜀` : ''} ==`);
  const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
  const worker = async () => {
    for (;;) {
      const e = queue.shift();
      if (!e) return;
      let r, n = 0;
      do { r = await renderOne(ctx, a, here, e, sessionFile, screenHeight(a, ctx, bp, e)); n++; } while (r.code !== 0 && n <= retries);
      const logFile = path.join(ctx.out, 'logs', `${e.key}.log`);
      fs.writeFileSync(logFile, r.log);
      const failLine = (r.log.split('\n').find((l) => /^\s*FAIL\s/.test(l)) || r.log.split('\n').find((l) => l.startsWith('미실행')) || '').trim();
      state.viewports[e.key] = { status: r.code === 0 ? 'ok' : 'failed', code: r.code, attempts: n, reason: failLine, log: logFile, at: new Date().toISOString() };
      save(); // 중간에 죽어도 끝난 viewport 는 남는다
      console.log(`  ${r.code === 0 ? 'OK  ' : 'FAIL'} ${e.key}${n > 1 ? ` (시도 ${n})` : ''}${r.code === 0 ? '' : ' — ' + failLine}`);
    }
  };
  await Promise.all(Array.from({ length: conc }, worker));
  fs.rmSync(sessionFile.path, { force: true }); // 세션 값을 산출물에 남기지 않는다
}

function evaluate(ctx, a, bp, plans, state, skippedRoutes) {
  const prevDir = a.previous ? path.resolve(ctx.root, unix(a.previous)) : null;
  const out = { generatedAt: new Date().toISOString(), project: path.basename(ctx.root), app: a.app || null, base: a.base || 'http://localhost:3000', breakpoints: bp.breakpoints, tailwind: bp.tailwind, notes: bp.notes, figmaStatus: readJson(path.join(ctx.cacheDir, 'status.json'), null), fileKey: ctx.reg.fileKey, skippedRoutes, routes: [] };
  const safeRoot = ctx.appRoot;
  let safeMentions = 0;
  for (const f of walkSrc(safeRoot)) { try { if (/safe-area-inset/.test(fs.readFileSync(f, 'utf8'))) safeMentions++; } catch (e) { /* 읽지 못한 파일은 세지 않는다 */ } }
  for (const p of plans) {
    const views = [];
    for (const e of p.entries) {
      const st = state.viewports[e.key] || null;
      const base = path.join(ctx.out, e.key);
      const has = (s) => (fs.existsSync(base + s) ? base + s : null);
      const v = { key: e.key, label: e.label, aliases: e.aliases, profile: e.profile, size: sizeStr(e.size), boundary: e.boundary || null, node: e.node, mapSource: e.mapSource, sizeFrom: e.sizeFrom, figmaUrl: e.node && ctx.reg.fileKey ? `https://www.figma.com/design/${ctx.reg.fileKey}/?node-id=${e.node.replace(':', '-')}` : null, candidates: e.candidates || [], render: has('.png'), ref: e.refFile && fs.existsSync(e.refFile) ? e.refFile : null, compare: has('.compare.png'), overlay: has('.overlay.png'), diff: has('.diff.png'), scrolled: has('.scrolled.png'), hints: has('.hints'), renderStatus: st };
      const rawFile = base + '.layout.json', raw = readJson(rawFile, null);
      const redirected = st && st.status === 'failed' && /리다이렉트|로드 실패|HTTP/.test(st.reason);
      let layoutIssues = [];
      if (a.noLayout || ctx.cfg.layout_validation === false) v.layout = { state: 'NOT_VERIFIABLE', reason: '레이아웃 검사를 끄고 돌렸다' };
      else if (redirected) v.layout = { state: 'NOT_VERIFIABLE', reason: st.reason };
      else if (!raw) v.layout = { state: 'NOT_VERIFIABLE', reason: st && st.status === 'failed' ? st.reason : '측정 파일이 없다' };
      else {
        layoutIssues = judgeLayout(raw, { touch: e.touch });
        if (st && st.status === 'failed' && /JS 오류/.test(st.reason)) layoutIssues.unshift({ kind: 'JS_ERROR', severity: 'HIGH', category: 'B', message: st.reason, recommendation: '이 폭에서 나는 JS 오류를 먼저 고친다' });
        v.layout = { state: layoutIssues.some((i) => i.severity !== 'LOW') ? 'FAIL' : 'PASS', touchWarnings: (raw.smallCount || 0) * (e.touch ? 1 : 0) };
        v.masked = raw.masked || [];
        const inView = (f) => f.bottom > 0 && f.top < raw.viewport.height;
        const head = (l) => String(l || '').slice(0, 30);
        const top = new Set((raw.fixed || []).filter(inView).map((f) => head(f.label)));
        v.appearsOnScroll = (raw.fixedOnScroll || []).filter((f) => f.label && !top.has(head(f.label)));
        v.safeArea = { state: 'NOT_VERIFIABLE', reason: `헤드리스 크롬은 Safe Area 를 재현하지 못한다. 소스에서 safe-area-inset 언급 ${safeMentions}개 파일, viewport-fit=${/viewport-fit\s*=\s*cover/.test(raw.meta || '') ? 'cover' : '없음'}` };
        v.signature = raw.signature;
      }
      v.layoutIssues = layoutIssues;
      // 디자인 판정: 재료가 온전하고 대조 결과가 있을 때만 PASS 가 나온다
      const findings = readJson(base + '.findings.json', null);
      v.findings = findings;
      if (e.design.state !== 'READY') v.design = { state: 'NOT_VERIFIABLE', reason: e.design.reason, mapping: e.design.mapping || null };
      else if (!v.compare) v.design = { state: 'NOT_VERIFIABLE', reason: st && st.status === 'failed' ? st.reason : '비교 이미지가 없다' };
      else if (!findings) v.design = { state: 'NOT_VERIFIABLE', reason: '재료는 준비됐고 design-comparer 결과가 아직 없다' };
      else {
        const issues = findings.issues || [], blocking = issues.filter((i) => ['CRITICAL', 'HIGH', 'MEDIUM'].includes(i.severity));
        // pixel 축은 LOW 수준의 미세 차이를 본다. 이것만 남았으면 PASS 를 막지 않고 표시한다 (ADR 0070 실측: 전 폭이 이 축에 걸려 PASS 가 나오지 못했다)
        const unverified = findings.axesUnverified || [];
        const blockingAxes = unverified.filter((x) => !/^pixel/i.test(String(x)));
        if (blocking.length) v.design = { state: 'FAIL', reason: `CRITICAL·HIGH·MEDIUM ${blocking.length}건` };
        else if (blockingAxes.length) v.design = { state: 'NOT_VERIFIABLE', reason: `확인 못 한 축: ${blockingAxes.join(', ')}` };
        else v.design = { state: 'PASS', reason: unverified.length ? '미세 차이(pixel 축) 미확인' : undefined };
        const prevF = prevDir ? readJson(path.join(prevDir, e.key + '.findings.json'), null) : null;
        const tally = (list) => { const c = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }; for (const i of list || []) if (i.severity in c) c[i.severity]++; return c; };
        if (prevF || findings.resolved || findings.unconfirmed) {
          v.recheck = { before: prevF ? tally(prevF.issues) : null, after: tally(issues), resolved: findings.resolved || [], unconfirmed: findings.unconfirmed || [], stayed: issues.filter((i) => i.previous === '여전함').length, found: issues.filter((i) => i.previous === '새로 발견').length };
        }
      }
      if (e.design.cachedAt) v.design.cachedAt = e.design.cachedAt;
      views.push(v);
    }
    // 폭 사이의 변화. 경계값은 어디서 바뀌는지를 본다
    const sorted = views.filter((v) => v.signature).sort((x, y) => parseInt(x.size, 10) - parseInt(y.size, 10));
    const transitions = [];
    for (let i = 1; i < sorted.length; i++) {
      const changes = compareSignatures(sorted[i - 1].signature, sorted[i].signature);
      transitions.push({ from: sorted[i - 1].size, to: sorted[i].size, changes });
    }
    const bpUse = [];
    for (const b of bp.breakpoints) {
      const w = b.width;
      const at = transitions.find((t) => parseInt(t.from, 10) === w - 1 && parseInt(t.to, 10) === w);
      const after = transitions.find((t) => parseInt(t.from, 10) === w && parseInt(t.to, 10) === w + 1);
      if (!at && !after) continue;
      bpUse.push({ width: w, changesAtBoundary: at ? at.changes : null, changesAfter: after ? after.changes : null });
    }
    // 작은 화면과 큰 화면의 내비게이션이 그대로면 전환이 없는 것일 수 있다
    if (sorted.length >= 2) {
      const small = sorted[0], big = sorted[sorted.length - 1], s = small.signature, g = big.signature;
      if (parseInt(small.size, 10) < (bp.tiers.tablet || 768) && !s.menuButton && (s.navItems || []).length >= 4 && (s.navItems || []).join('|') === (g.navItems || []).join('|')) {
        small.layoutIssues.push({ kind: 'NAV_NOT_SWITCHED', severity: 'MEDIUM', category: 'B', message: `내비게이션이 ${big.size} 와 같고 메뉴 버튼이 없다 (전환되지 않은 후보)`, recommendation: '모바일 내비게이션 전환 조건을 확인한다' });
        small.layout = { ...small.layout, state: 'FAIL' };
      }
    }
    for (const v of views) delete v.signature;
    out.routes.push({ route: p.route, row: p.row, viewports: views, transitions: transitions.filter((t) => t.changes.length), boundaries: bpUse });
  }
  // 같은 결함을 영향받는 폭으로 묶는다
  for (const r of out.routes) {
    const merged = new Map();
    for (const v of r.viewports) {
      for (const i of [...v.layoutIssues, ...((v.findings && v.findings.issues) || []).map((x) => ({ ...x, kind: 'DESIGN', fromComparer: true }))]) {
        const k = `${i.kind}|${i.selector || i.location || ''}|${i.fromComparer ? i.current || '' : ''}|${i.kind === 'TOUCH' || i.kind === 'H_SCROLL' ? '' : i.message || ''}`;
        const cur = merged.get(k) || { ...i, viewports: [] };
        if (!cur.viewports.includes(v.size)) cur.viewports.push(v.size);
        const rank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
        if (rank[i.severity] < rank[cur.severity]) cur.severity = i.severity;
        merged.set(k, cur);
      }
    }
    r.issues = [...merged.values()].sort((x, y) => ({ CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }[x.severity] - { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }[y.severity]));
  }
  return out;
}

function walkSrc(dir, acc = [], depth = 0) {
  if (depth > 10) return acc;
  let list;
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return acc; }
  for (const d of list) {
    if (d.isDirectory()) { if (!/^(node_modules|\.next|\.git|dist|build|out|_workspace|public)$/.test(d.name)) walkSrc(path.join(dir, d.name), acc, depth + 1); }
    else if (/\.(css|scss|tsx?|jsx?)$/.test(d.name)) acc.push(path.join(dir, d.name));
  }
  return acc;
}

function reportMd(r, ctx) {
  const rel = (f) => (f ? path.relative(ctx.out, f).replace(/\\/g, '/') : '-');
  const L = [`# 반응형 디자인 검증 보고`, '', `프로젝트 ${r.project}${r.app ? ` · 앱 ${r.app}` : ''} · 서버 ${r.base} · ${r.generatedAt}`, '', '> 표의 PASS 는 이 자동 검증에서 찾지 못했다는 뜻이다. 최종 판정은 사람이다. NOT_VERIFIABLE 은 통과가 아니다.', ''];
  if (r.figmaStatus && r.figmaStatus.status === 'failed') L.push(`> **Figma MCP 실패 (${r.figmaStatus.at}):** ${r.figmaStatus.reason}. 이미 받은 참조만 비교했다.`, '');
  L.push('## 브레이크포인트', '', r.breakpoints.length ? '| 폭 | 이름 | 출처 |\n|---|---|---|' : '탐지된 브레이크포인트가 없다. 기본 프로파일로 돌렸다.');
  for (const b of r.breakpoints) L.push(`| ${b.width}px | ${b.names.join(', ') || '-'} | ${b.sources.slice(0, 2).map((s) => `${s.file}:${s.line} (${s.kind})`).join(' · ')} |`);
  if (r.notes.length) L.push('', ...r.notes.map((n) => `- 프로파일 조정: ${n}`));
  if (r.skippedRoutes.length) L.push('', `건너뛴 화면 (SKIPPED — PASS 아님, 변경 없음): ${r.skippedRoutes.join(', ')}`);
  for (const rt of r.routes) {
    L.push('', `## ${rt.route}`, '', '| Viewport | 디자인 비교 | 레이아웃 검증 | 프레임 | 사유 |', '|---|---|---|---|---|');
    for (const v of rt.viewports) {
      const why = [v.design.reason, v.layout.state === 'NOT_VERIFIABLE' ? v.layout.reason : null, v.layout.touchWarnings ? `터치 경고 ${v.layout.touchWarnings}건` : null].filter(Boolean).join(' / ');
      const names = [v.label, ...v.aliases].join('·');
      L.push(`| ${names} ${v.size} | ${v.design.state} | ${v.layout.state} | ${v.figmaUrl ? `[${v.node}](${v.figmaUrl})` : v.node || '-'} (${v.mapSource}) | ${why || '-'} |`);
    }
    L.push('', '### 재료', '', '| Viewport | 렌더 | 시안 | 비교 | Overlay | Difference | 스크롤 |', '|---|---|---|---|---|---|---|');
    for (const v of rt.viewports) L.push(`| ${v.size} | ${rel(v.render)} | ${v.ref || '-'} | ${rel(v.compare)} | ${rel(v.overlay)} | ${rel(v.diff)} | ${rel(v.scrolled)} |`);
    L.push('', '### 발견한 문제', '');
    if (!rt.issues.length) L.push('찾지 못했다.');
    else {
      L.push('| 심각도 | 영향 폭 | 위치 | 내용 | 원인 후보 | 수정 권장 |', '|---|---|---|---|---|---|');
      for (const i of rt.issues) {
        const where = [i.component, i.selector || i.location].filter(Boolean).join(' · ') || '-';
        const body = (i.previous ? `[${i.previous}] ` : '') + (i.fromComparer ? `현재: ${i.current} / 기대: ${i.expected}` : i.message);
        const cause = i.cause ? `[${i.cause.status}] ${i.cause.text}${i.cause.evidence ? ` (${i.cause.evidence})` : ''}` : '미조사';
        L.push(`| ${i.severity} | ${i.viewports.join(', ')} | \`${where.replace(/\|/g, '/')}\` | ${String(body).replace(/\|/g, '/')} | ${cause.replace(/\|/g, '/')} | ${(i.recommendation || '-').replace(/\|/g, '/')} |`);
      }
    }
    const rechecked = rt.viewports.filter((v) => v.recheck);
    if (rechecked.length) {
      const f = (c) => (c ? ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].filter((k) => c[k]).map((k) => `${k[0]} ${c[k]}`).join(' · ') || '0건' : '-');
      L.push('', '### 직전 대조와 비교', '', '새로 발견은 이번에 처음 적혔다는 뜻이고 회귀라는 뜻이 아니다. 미확인은 다시 보지 못한 항목이며 해소로 세지 않는다.', '', '| Viewport | 직전 | 이번 | 해소 | 여전함 | 새로 발견 | 미확인 |', '|---|---|---|---|---|---|---|');
      for (const v of rechecked) { const c = v.recheck; L.push(`| ${v.size} | ${f(c.before)} | ${f(c.after)} | ${c.resolved.length} | ${c.stayed} | ${c.found} | ${c.unconfirmed.length} |`); }
      for (const v of rechecked) for (const r of v.recheck.resolved) L.push(`- 해소 ${v.size}: ${r.location} (지금: ${r.current})`);
    }
    if (rt.boundaries.length) {
      L.push('', '### 경계값', '', '| 경계 | -1 → 기준 | 기준 → +1 |', '|---|---|---|');
      for (const b of rt.boundaries) L.push(`| ${b.width}px | ${b.changesAtBoundary ? b.changesAtBoundary.join('; ') || '변화 없음' : '-'} | ${b.changesAfter ? b.changesAfter.join('; ') || '변화 없음' : '-'} |`);
    }
    if (rt.transitions.length) { L.push('', '### 폭 사이 변화', ''); for (const t of rt.transitions) L.push(`- ${t.from} → ${t.to}: ${t.changes.join('; ')}`); }
    const onScroll = rt.viewports.filter((v) => (v.appearsOnScroll || []).length);
    if (onScroll.length) { L.push('', '### 스크롤로 나타나는 고정 요소', '', '맨 위 캡처에는 없다. 누락으로 적지 않고 스크롤 이미지와 비교한다.', ''); for (const v of onScroll) L.push(`- ${v.size}: ${v.appearsOnScroll.map((f) => `'${f.label}'`).join(', ')}`); }
    const masked = rt.viewports.filter((v) => (v.masked || []).length);
    if (masked.length) { L.push('', '### 비교에서 제외한 영역 (마스킹)', ''); for (const v of masked) L.push(`- ${v.size}: ${v.masked.map((m) => `${m.selector} (${m.x},${m.y} ${m.w}x${m.h})`).join(', ')}`); }
    const cand = rt.viewports.filter((v) => v.candidates.length);
    if (cand.length) { L.push('', '### 승인 전 프레임 후보', '', '정답으로 쓰지 않았다. 맞으면 `--frame=<프로파일>=<노드>:<WxH>` 로 지정한다.', ''); for (const v of cand) L.push(`- ${v.label}: ${v.candidates.map((c) => `${c.node} '${c.name}' ${c.size} (${c.basis})`).join(' · ')}`); }
    const safe = rt.viewports.find((v) => v.safeArea);
    if (safe) L.push('', `Safe Area: NOT_VERIFIABLE — ${safe.safeArea.reason}`);
  }
  return L.join('\n') + '\n';
}

function counts(r) {
  const c = { PASS: 0, FAIL: 0, NOT_VERIFIABLE: 0 };
  for (const rt of r.routes) for (const v of rt.viewports) { c[v.design.state]++; c[v.layout.state]++; }
  return c;
}

(async () => {
  const [argFile, here] = process.argv.slice(2);
  const a = parseArgs(fs.readFileSync(argFile, 'utf8').split(/\r?\n/).filter(Boolean));
  const ctx = buildContext(a);
  if (a.recordFailure != null) {
    fs.mkdirSync(ctx.cacheDir, { recursive: true });
    fs.writeFileSync(path.join(ctx.cacheDir, 'status.json'), JSON.stringify({ status: 'failed', reason: a.recordFailure, at: new Date().toISOString() }, null, 1));
    console.log('Figma 실패를 기록했다');
    return;
  }
  if (a.recordRef) {
    const m = /^([A-Za-z0-9_.-]+)=([0-9]+[-:][0-9]+)(?:@(.+))?$/.exec(a.recordRef);
    if (!m) die(`--record-ref 형식이 아니다 — <참조명>=<노드>[@<파일 키>]. 받은 값: ${a.recordRef}`);
    const f = path.join(ctx.refDir, `${m[1]}.png`);
    if (!fs.existsSync(f)) die(`참조가 없다 — ${f}`);
    fs.mkdirSync(ctx.cacheDir, { recursive: true });
    const mf = path.join(ctx.cacheDir, 'frames.json'), d = readJson(mf, {});
    d[m[1]] = { node: m[2], fileKey: m[3] || ctx.reg.fileKey, size: pngSize(f), sha1: sha1(f), fetchedAt: new Date().toISOString() };
    fs.writeFileSync(mf, JSON.stringify(d, null, 1));
    fs.rmSync(path.join(ctx.cacheDir, 'status.json'), { force: true });
    console.log(`참조 기록: ${m[1]} ← ${m[2]}`);
    return;
  }
  if (a.previous && !fs.existsSync(path.resolve(ctx.root, unix(a.previous)))) die(`--previous 디렉토리가 없다 — ${a.previous}`);
  const bp = basePlan(ctx, a);
  ctx.tiersForRef = bp.tiers;
  let routes = a.routes;
  let skippedRoutes = [];
  if (a.changedSince) {
    const pool = routes.length ? routes : ctx.reg.rows.filter((r) => !r.route.includes('[')).map((r) => r.route);
    const c = changedRoutes(ctx, a.changedSince, pool);
    routes = c.selected; skippedRoutes = c.skipped;
    console.log(c.common ? `공통 소스가 바뀌어 전체를 본다: ${c.common}` : `바뀐 화면 ${routes.length}개 · 건너뜀 ${skippedRoutes.length}개`);
  } else if (!routes.length) die('--route=<경로> 가 없다. 어느 화면을 볼지는 지어내지 않는다');
  for (const r of routes) if (!r.startsWith('/')) die(`라우트는 / 로 시작한다 — 받은 값: ${r}`);
  if (Object.keys(a.frames).length && routes.length > 1) die('--frame 은 화면이 하나일 때만 쓴다');
  const plans = routes.map((r) => planRoute(ctx, a, bp, r));
  if (a.plan) {
    console.log(JSON.stringify({ breakpoints: bp.breakpoints.map((b) => ({ width: b.width, names: b.names, sources: b.sources.map((s) => s.kind) })), notes: bp.notes, skippedRoutes, plans: plans.map((p) => ({ route: p.route, row: p.row, entries: p.entries.map((e) => ({ key: e.key, label: e.label, aliases: e.aliases, profile: e.profile, size: sizeStr(e.size), node: e.node, mapSource: e.mapSource, sizeFrom: e.sizeFrom, design: e.design, candidates: e.candidates || [] })) })) }, null, 1));
    return;
  }
  fs.mkdirSync(ctx.out, { recursive: true });
  const stateFile = path.join(ctx.out, 'run-state.json');
  const state = a.resume || a.reportOnly ? readJson(stateFile, { viewports: {} }) : { viewports: {} };
  if (!a.reportOnly) await runAll(ctx, a, bp, here, plans, state, stateFile);
  const vals = Object.values(state.viewports);
  if (!a.reportOnly && vals.length && vals.every((v) => v.code === 2)) {
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
    die(`전 viewport 가 미실행이다 — ${vals[0].reason}`);
  }
  const report = evaluate(ctx, a, bp, plans, state, skippedRoutes);
  fs.writeFileSync(path.join(ctx.out, 'report.json'), JSON.stringify(report, null, 1));
  if (ctx.cfg.generate_report !== false) fs.writeFileSync(path.join(ctx.out, 'report.md'), reportMd(report, ctx));
  const c = counts(report);
  console.log('\n== 판정 ==');
  for (const rt of report.routes) {
    console.log(rt.route);
    for (const v of rt.viewports) console.log(`  ${v.size.padEnd(11)} 디자인 ${v.design.state.padEnd(15)} 레이아웃 ${v.layout.state}${v.layout.touchWarnings ? ` (터치 경고 ${v.layout.touchWarnings})` : ''}${v.design.state === 'PASS' && v.design.reason ? ` · ${v.design.reason}` : ''}`);
  }
  console.log(`\nPASS ${c.PASS} · FAIL ${c.FAIL} · NOT_VERIFIABLE ${c.NOT_VERIFIABLE}${skippedRoutes.length ? ` · SKIPPED 화면 ${skippedRoutes.length}` : ''}`);
  console.log(`보고서: ${path.join(ctx.out, 'report.md')}`);
  const failed = vals.some((v) => v.status === 'failed');
  process.exit(c.FAIL > 0 || failed ? 1 : 0);
})().catch((e) => { console.error('미실행: ' + e.stack); process.exit(2); });
