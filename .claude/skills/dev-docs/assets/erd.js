/* ERD 캔버스 (스펙 0079) — erd/erd-data.js 의 window.ERD 를 읽어 한 장의 SVG 캔버스로 그린다. 외부 라이브러리 없이 동작한다.
   관계는 모두 FK 로 표시한다. DB 제약 여부는 화면에서 가르지 않는다 (요청자 2026-11-18) */
(function () {
  var D = window.ERD;
  if (!D) return;
  var PALETTE = ['#2f5bd3', '#1f7a4d', '#9a4fbf', '#0f7c86', '#b0651a', '#b03a5b', '#5a6b1f', '#3b6e9e', '#a3473a', '#6b4fa0'];
  var GHOST = '#8a8a84';

  /* ── 데이터 색인 ── */
  var byName = {}, colors = {};
  D.services.forEach(function (s, i) { colors[s] = PALETTE[i % PALETTE.length]; });
  D.tables.forEach(function (t) {
    t.ghost = false; t.out = []; t.inc = []; t.colIndex = {};
    t.columns.forEach(function (c, i) { t.colIndex[c.name] = i; c.pk = t.pk.indexOf(c.name) >= 0; c.refs = []; });
    byName[t.name] = t;
  });
  D.ghosts.forEach(function (g) {
    var t = {
      name: g.name, service: g.service, ghost: true, unknown: g.unknown, logical: g.unknown ? '대상 미상' : g.name,
      description: g.unknown ? '[CROSS] 표시가 가리키는 서비스에서 대상 테이블을 찾지 못했다' : '저장소 밖 또는 범위 밖 테이블',
      notes: [], pk: g.pk.slice(), uniques: [], indexes: [], out: [], inc: [], colIndex: {},
      columns: g.pk.map(function (k) { return { name: k, type: '', pk: true, nullable: false, logical: '', description: '', refs: [] }; })
    };
    t.columns.forEach(function (c, i) { t.colIndex[c.name] = i; });
    byName[g.name] = t;
  });
  D.relations.forEach(function (r, i) {
    r.id = i;
    var s = byName[r.from], t = byName[r.to];
    if (!s || !t) return;
    s.out.push(r); t.inc.push(r);
    r.cols.forEach(function (c) { var col = s.columns[s.colIndex[c]]; if (col) col.refs.push(r); });
  });
  var tables = Object.keys(byName).map(function (k) { return byName[k]; });
  function svcColor(svc, ghost) { return ghost ? GHOST : (colors[svc] || GHOST); }
  function shortSvc(s) { return String(s || '?').replace(/-service$/, ''); }
  function displayName(t) { return t.ghost ? shortSvc(t.service) + '.' + (t.unknown ? '?' : t.name) : t.name; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function relBadge(r) {
    var extra = r.kind !== 'fk' && !r.verified ? ' <span class="badge s-INFERRED" title="코드 근거 없음">추정(미검증)</span>' : '';
    return '<span class="badge fk"' + (r.evidence ? ' title="' + esc('근거: ' + r.evidence) + '"' : '') + '>FK</span>' + extra;
  }

  /* ── 테마 (docs.js 와 같은 저장 키) ── */
  try { var th = localStorage.getItem('dd-theme'); if (th) document.documentElement.setAttribute('data-theme', th); } catch (e) {}
  var themeBtn = document.getElementById('dd-theme');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('dd-theme', next); } catch (e) {}
  });

  var svg = document.getElementById('svg');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var ROW = 20, HEAD = 38, PADX = 10, GAP_X = 130, GAP_Y = 40, SVC_GAP = 220, MAX_COL_H = 1500;
  var POS_KEY = 'erd-pos-v1:' + (D.project || ''), SIDE_KEY = 'erd-side-w';
  var state = { label: 'logical', cols: 'all', kinds: { fk: false, logical: false, cross: true }, hidden: {}, sel: null, view: { x: 40, y: 40, k: 0.6 } };
  var vp = document.getElementById('vp');
  var gNodes = document.getElementById('nodes'), gEdges = document.getElementById('edges'), gFrames = document.getElementById('frames');
  var pos = {}, manual = {}, size = {}, nodeEl = {}, edgeEl = {};
  try { manual = JSON.parse(localStorage.getItem(POS_KEY) || '{}'); } catch (e) { manual = {}; }
  var layout = D.layout || {};

  var measure = document.createElement('canvas').getContext('2d');
  function textW(s, font) { measure.font = font; return measure.measureText(s).width; }
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  /* 저장소 밖 대상(회색 상자)의 서비스는 저장소 서비스 뒤에 둔다 */
  function svcOrder() {
    var out = D.services.slice();
    D.ghosts.forEach(function (g) { if (out.indexOf(g.service) < 0) out.push(g.service); });
    return out;
  }
  function visibleCols(t) {
    if (state.cols === 'none') return [];
    if (state.cols === 'keys') return t.columns.filter(function (c) { return c.pk || c.refs.length; });
    return t.columns;
  }
  function colLabel(c) { return state.label === 'logical' && c.logical ? c.logical : c.name; }
  function title(t) { return state.label === 'logical' ? (t.logical || t.name) : displayName(t); }
  function sub(t) { return state.label === 'logical' ? displayName(t) : (t.logical || ''); }

  function measureTable(t) {
    var cols = visibleCols(t);
    var w = Math.max(textW(title(t), '700 12.5px sans-serif') + 2 * PADX, textW(sub(t), '10.5px monospace') + 2 * PADX, 150);
    cols.forEach(function (c) {
      var lf = state.label === 'logical' && c.logical ? '11.5px sans-serif' : '11.5px monospace';
      w = Math.max(w, 30 + textW(colLabel(c), lf) + 18 + textW(c.type, '10.5px monospace') + PADX + 8);
    });
    var hidden = state.cols === 'keys' ? t.columns.length - cols.length : 0;
    size[t.name] = { w: Math.ceil(w / 10) * 10, h: HEAD + cols.length * ROW + (hidden ? ROW : 0) + (cols.length || hidden ? 4 : 0), cols: cols, hidden: hidden };
  }

  /* 자동 배치: 서비스마다 참조되는 쪽을 왼쪽 층에 두고, 층이 너무 길면 옆 열로 접는다 */
  function autoLayout(list0) {
    var x0 = 0, auto = {};
    svcOrder().forEach(function (svc) {
      var list = list0.filter(function (t) { return t.service === svc; });
      if (!list.length) return;
      var inSvc = {}; list.forEach(function (t) { inSvc[t.name] = t; });
      var layer = {}, visiting = {};
      function L(t) {
        if (layer[t.name] != null) return layer[t.name];
        if (visiting[t.name]) return 0;
        visiting[t.name] = true;
        var m = -1;
        t.out.forEach(function (r) { if (inSvc[r.to] && r.to !== t.name) m = Math.max(m, L(inSvc[r.to])); });
        visiting[t.name] = false;
        return (layer[t.name] = m + 1);
      }
      list.forEach(L);
      var connected = function (t) {
        return t.out.some(function (r) { return inSvc[r.to] && r.to !== t.name; }) || t.inc.some(function (r) { return inSvc[r.from] && r.from !== t.name; });
      };
      var maxL = 0; list.forEach(function (t) { if (connected(t)) maxL = Math.max(maxL, layer[t.name]); });
      var layers = [];
      list.forEach(function (t) {
        var l = connected(t) ? layer[t.name] : maxL + 1;
        (layers[l] = layers[l] || []).push(t);
      });
      var yOf = {}, x = x0;
      function bary(t) {
        var ys = t.out.filter(function (r) { return yOf[r.to] != null; }).map(function (r) { return yOf[r.to]; });
        return ys.length ? ys.reduce(function (a, b) { return a + b; }, 0) / ys.length : 1e6;
      }
      layers.forEach(function (arr, li) {
        if (!arr) return;
        if (li > 0) arr.sort(function (a, b) { return bary(a) - bary(b); });
        var cols = [[]], h = 0;
        arr.forEach(function (t) {
          var th = size[t.name].h;
          if (h + th > MAX_COL_H && cols[cols.length - 1].length) { cols.push([]); h = 0; }
          cols[cols.length - 1].push(t); h += th + GAP_Y;
        });
        cols.forEach(function (col) {
          var y = 60, w = 0;
          col.forEach(function (t) { auto[t.name] = { x: x, y: y }; yOf[t.name] = y; y += size[t.name].h + GAP_Y; w = Math.max(w, size[t.name].w); });
          x += w + GAP_X;
        });
      });
      x0 = x - GAP_X + SVC_GAP;
    });
    return auto;
  }
  /* 처음 배치: 가이드 layout 좌표가 있으면 그것을 쓰고, 좌표 없는 테이블은 그 오른쪽에 자동 배치한다 */
  function baseLayout() {
    var fixed = tables.filter(function (t) { return layout[t.name]; });
    var rest = tables.filter(function (t) { return !layout[t.name]; });
    var auto = autoLayout(rest), out = {};
    if (!fixed.length) return auto;
    var maxX = -1e9;
    fixed.forEach(function (t) { out[t.name] = { x: +layout[t.name].x, y: +layout[t.name].y }; maxX = Math.max(maxX, out[t.name].x + size[t.name].w); });
    var dx = maxX + SVC_GAP;
    rest.forEach(function (t) { out[t.name] = { x: auto[t.name].x + dx, y: auto[t.name].y }; });
    return out;
  }

  var dragMoved = false;
  function renderNodes() {
    gNodes.innerHTML = '';
    tables.forEach(measureTable);
    var base = baseLayout();
    tables.forEach(function (t) {
      pos[t.name] = snap(manual[t.name] || base[t.name]);
      var s = size[t.name], color = svcColor(t.service, t.ghost);
      var g = el('g', { 'class': 'tbl' + (t.ghost ? ' ghost' : ''), 'data-t': t.name }, gNodes);
      el('title', {}, g).textContent = displayName(t) + (t.description ? ' — ' + t.description : '');
      el('rect', { 'class': 't-box', x: 0, y: 0, width: s.w, height: s.h, rx: 7 }, g);
      var hb = el('path', { 'class': 't-headbar', d: 'M0,7 a7,7 0 0 1 7,-7 h' + (s.w - 14) + ' a7,7 0 0 1 7,7 v' + (HEAD - 7) + ' h-' + s.w + 'z', fill: color }, g);
      el('text', { 'class': 't-head-txt', x: PADX, y: 17 }, g).textContent = title(t);
      el('text', { 'class': 't-head-sub', x: PADX, y: 31 }, g).textContent = sub(t);
      s.cols.forEach(function (c, i) {
        var y = HEAD + i * ROW + 14;
        var key = c.pk && c.refs.length ? 'PF' : c.pk ? 'PK' : c.refs.length ? 'FK' : '';
        var kc = c.pk ? 'pk' : c.refs.length ? 'fk' : '';
        if (key) el('text', { 'class': 't-key ' + kc, x: PADX - 2, y: y }, g).textContent = key;
        var ct = el('text', { 'class': 't-col' + (state.label === 'logical' && c.logical ? ' lg' : ''), x: 30, y: y }, g);
        ct.textContent = colLabel(c);
        el('title', {}, ct).textContent = c.name + ' ' + c.type + (c.nullable ? ' NULL' : ' NOT NULL') +
          (c.logical ? '\n' + c.logical + (c.description ? ' (' + c.description + ')' : '') : '');
        var tt = el('text', { 'class': 't-type', x: s.w - PADX, y: y, 'text-anchor': 'end' }, g);
        tt.textContent = c.type.replace(/VARCHAR/, 'VC') + (c.nullable ? '' : ' *');
        if (i) el('line', { 'class': 't-row-sep', x1: 6, x2: s.w - 6, y1: HEAD + i * ROW, y2: HEAD + i * ROW, 'stroke-opacity': .5 }, g);
      });
      if (s.hidden) el('text', { 'class': 't-more', x: 30, y: HEAD + s.cols.length * ROW + 14 }, g).textContent = '… 일반 컬럼 ' + s.hidden + '개';
      nodeEl[t.name] = g;
      place(t.name);
      hb.addEventListener('pointerdown', function (ev) { startDrag(ev, t.name); });
      g.addEventListener('click', function (ev) { if (!dragMoved) select(t.name); ev.stopPropagation(); });
    });
  }
  /* 격자 맞춤: x 는 10 의 배수, y 는 10k+2 — 컬럼 줄 가운데(y+48+20i)가 격자선에 온다 */
  function snap(p) { return { x: Math.round(p.x / 10) * 10, y: Math.round((p.y - 2) / 10) * 10 + 2 }; }
  function place(n) { nodeEl[n].setAttribute('transform', 'translate(' + pos[n].x + ',' + pos[n].y + ')'); }
  function anchorY(tn, col) {
    var s = size[tn], i = -1;
    s.cols.forEach(function (c, k) { if (c.name === col) i = k; });
    return pos[tn].y + (i >= 0 ? HEAD + i * ROW + ROW / 2 : 18);
  }

  /* ── 직각 경로 탐색 ──
     10px 격자 위에서 테이블(여백 포함)과 서비스 이름표 자리는 지나갈 수 없고, 꺾임과 다른 선과의 겹침에 비용을 매긴 A* 로 길을 찾는다.
     같은 대상 컬럼으로 들어가는 선끼리는 한 줄로 합쳐져도 비용을 매기지 않아 버스처럼 모인다 */
  var G = 10, STUB = 20, TURN = 8, OVERLAP = 12, CROSSING = 1, MARGIN = 200;
  function sidesOf(r) {
    var a = pos[r.from], b = pos[r.to], sa = size[r.from], sb = size[r.to];
    if (r.from === r.to) return [1, 1];
    if (a.x + sa.w + 40 <= b.x) return [1, -1];
    if (b.x + sb.w + 40 <= a.x) return [-1, 1];
    return (a.x + sa.w / 2 <= b.x + sb.w / 2) ? [-1, -1] : [1, 1];
  }
  function Heap() { this.k = []; this.v = []; }
  Heap.prototype.push = function (key, val) {
    var k = this.k, v = this.v, i = k.length; k.push(key); v.push(val);
    while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  };
  Heap.prototype.pop = function () {
    var k = this.k, v = this.v, top = v[0], lk = k.pop(), lv = v.pop(), n = k.length;
    if (n) {
      var i = 0;
      while (true) {
        var l = 2 * i + 1, r = l + 1, m = i, mk = lk;
        if (l < n && k[l] < mk) { m = l; mk = k[l]; }
        if (r < n && k[r] < mk) { m = r; }
        if (m === i) break;
        k[i] = k[m]; v[i] = v[m]; i = m;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  };
  function visibleTables() { return tables.filter(function (t) { return !state.hidden[t.service]; }); }
  function bounds(list) {
    var b = { x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9 };
    list.forEach(function (t) { var p = pos[t.name], s = size[t.name];
      b.x1 = Math.min(b.x1, p.x); b.y1 = Math.min(b.y1, p.y); b.x2 = Math.max(b.x2, p.x + s.w); b.y2 = Math.max(b.y2, p.y + s.h); });
    return b;
  }
  function buildGrid(vis) {
    var b = bounds(vis);
    var ox = Math.floor((b.x1 - MARGIN) / G) * G, oy = Math.floor((b.y1 - MARGIN) / G) * G;
    var cols = Math.ceil((b.x2 + MARGIN - ox) / G) + 1, rows = Math.ceil((b.y2 + MARGIN - oy) / G) + 1, n = cols * rows;
    var g = { ox: ox, oy: oy, cols: cols, rows: rows, blocked: new Uint8Array(n), hUse: new Uint8Array(n), vUse: new Uint8Array(n),
      hOwn: new Int32Array(n).fill(-1), vOwn: new Int32Array(n).fill(-1),
      cost: new Float64Array(n * 4), seen: new Int32Array(n * 4), from: new Int32Array(n * 4), stamp: 0 };
    blockAll(g, vis);
    return g;
  }
  function blockAll(g, vis) {
    g.blocked.fill(0);
    function block(bx1, by1, bx2, by2) {
      var i0 = Math.ceil((bx1 - g.ox) / G), i1 = Math.floor((bx2 - g.ox) / G), j0 = Math.ceil((by1 - g.oy) / G), j1 = Math.floor((by2 - g.oy) / G);
      for (var j = Math.max(0, j0); j <= Math.min(g.rows - 1, j1); j++)
        for (var i = Math.max(0, i0); i <= Math.min(g.cols - 1, i1); i++) g.blocked[j * g.cols + i] = 1;
    }
    var svcBox = {};
    vis.forEach(function (t) {
      var p = pos[t.name], s = size[t.name];
      block(p.x - 10, p.y - 10, p.x + s.w + 10, p.y + s.h + 10);
      var b = svcBox[t.service] = svcBox[t.service] || { x: 1e9, y: 1e9 };
      b.x = Math.min(b.x, p.x); b.y = Math.min(b.y, p.y);
    });
    /* 서비스 이름표 자리(renderFrames 가 그리는 위치)도 피한다 */
    Object.keys(svcBox).forEach(function (k) { var b = svcBox[k]; block(b.x - 20, b.y - 60, b.x + 300, b.y - 20); });
  }
  var DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  function route(g, sx, sy, sDir, tx, ty, bundle) {
    var cols = g.cols, rows = g.rows;
    var si = Math.round((sx - g.ox) / G), sj = Math.round((sy - g.oy) / G), ti = Math.round((tx - g.ox) / G), tj = Math.round((ty - g.oy) / G);
    if (si < 0 || sj < 0 || ti < 0 || tj < 0 || si >= cols || ti >= cols || sj >= rows || tj >= rows) return null;
    var start = sj * cols + si, goal = tj * cols + ti;
    g.stamp++;
    var st = g.stamp, heap = new Heap(), s0 = start * 4 + sDir;
    g.cost[s0] = 0; g.seen[s0] = st; g.from[s0] = -1; heap.push(Math.abs(ti - si) + Math.abs(tj - sj), s0);
    var budget = 600000;
    while (heap.k.length && budget-- > 0) {
      var s = heap.pop(), node = s >> 2, dir = s & 3;
      if (node === goal) return unwind(g, s);
      var c0 = g.cost[s], i = node % cols, j = (node - i) / cols;
      for (var d = 0; d < 4; d++) {
        if ((dir >> 1) === (d >> 1) && dir !== d) continue; /* 되돌아가기 금지 */
        var ni = i + DX[d], nj = j + DY[d];
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        var nn = nj * cols + ni;
        if (g.blocked[nn] && nn !== goal) continue;
        var c = c0 + 1 + (d !== dir ? TURN : 0);
        if (d < 2) { if (g.hUse[nn] && g.hOwn[nn] !== bundle) c += OVERLAP; if (g.vUse[nn]) c += CROSSING; }
        else { if (g.vUse[nn] && g.vOwn[nn] !== bundle) c += OVERLAP; if (g.hUse[nn]) c += CROSSING; }
        var ns = nn * 4 + d;
        if (g.seen[ns] === st && g.cost[ns] <= c) continue;
        g.seen[ns] = st; g.cost[ns] = c; g.from[ns] = s;
        heap.push(c + Math.abs(ti - ni) + Math.abs(tj - nj), ns);
      }
    }
    return null;
  }
  function unwind(g, s) {
    var pts = [];
    for (var cur = s; cur !== -1; cur = g.from[cur]) {
      var node = cur >> 2, i = node % g.cols, j = (node - i) / g.cols;
      pts.push([g.ox + i * G, g.oy + j * G]);
    }
    return pts.reverse();
  }
  function cellOf(g, p) { return Math.round((p[1] - g.oy) / G) * g.cols + Math.round((p[0] - g.ox) / G); }
  /* 선이 지나간 칸을 기록한다 (delta +1) 또는 지운다 (delta -1) — 부분 재탐색이 옛 경로를 지울 때 쓴다 */
  function markUse(g, pts, bundle, delta) {
    for (var k = 1; k < pts.length; k++) {
      var a = pts[k - 1], b = pts[k], horiz = a[1] === b[1], n = cellOf(g, b);
      var use = horiz ? g.hUse : g.vUse, own = horiz ? g.hOwn : g.vOwn;
      if (delta > 0) { if (use[n] < 250) use[n]++; if (own[n] < 0) own[n] = bundle; }
      else { if (use[n] > 0) use[n]--; if (!use[n]) own[n] = -1; }
    }
  }
  function simplify(pts) {
    var out = [pts[0]];
    for (var k = 1; k < pts.length - 1; k++) {
      var a = out[out.length - 1], b = pts[k], c = pts[k + 1];
      if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) continue;
      out.push(b);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function geometry(r) {
    var sd = sidesOf(r), a = pos[r.from], b = pos[r.to], sa = size[r.from], sb = size[r.to];
    var x1 = sd[0] > 0 ? a.x + sa.w : a.x, x2 = sd[1] > 0 ? b.x + sb.w : b.x;
    return { x1: x1, y1: anchorY(r.from, r.cols[0]), d1: sd[0], x2: x2, y2: anchorY(r.to, r.toCols[0]), d2: sd[1] };
  }
  function polyD(pts) { return 'M' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' L'); }
  /* 끌고 있는 동안이나 탐색에 실패했을 때는 간단한 꺾은선으로 그린다 */
  function quickPath(r) {
    var p = geometry(r), s1 = p.x1 + p.d1 * STUB, s2 = p.x2 + p.d2 * STUB, mx;
    if (p.d1 !== p.d2) mx = (s1 + s2) / 2; else mx = p.d1 > 0 ? Math.max(s1, s2) : Math.min(s1, s2);
    p.d = polyD([[p.x1, p.y1], [s1, p.y1], [mx, p.y1], [mx, p.y2], [s2, p.y2], [p.x2, p.y2]]);
    return p;
  }
  var grid = null, routed = {}, routePts = {}, bundleIds = {};
  function routable() {
    /* 종류 필터와 관계없이 모두 경로를 잡아 둔다 — 필터는 표시만 바꾸고, 테이블을 고르면 그 관계는 필터와 상관없이 보인다 */
    return D.relations.filter(function (r) {
      return pos[r.from] && pos[r.to] && !state.hidden[byName[r.from].service] && !state.hidden[byName[r.to].service];
    });
  }
  function routeLen(r) { var a = geometry(r); return Math.abs(a.x2 - a.x1) + Math.abs(a.y2 - a.y1); }
  function routeOne(r) {
    var p = geometry(r), bundle = bundleIds[r.to + '.' + r.toCols[0]];
    var pts = route(grid, p.x1 + p.d1 * STUB, p.y1, p.d1 > 0 ? 0 : 1, p.x2 + p.d2 * STUB, p.y2, bundle);
    if (!pts) { routed[r.id] = quickPath(r); routePts[r.id] = null; return; }
    markUse(grid, pts, bundle, 1);
    routePts[r.id] = pts;
    p.d = polyD(simplify([[p.x1, p.y1]].concat(pts, [[p.x2, p.y2]])));
    routed[r.id] = p;
  }
  function routeList(list) {
    list.sort(function (p, q) { return routeLen(p) - routeLen(q); });
    list.forEach(routeOne);
  }
  function routeAll() {
    var t0 = performance.now();
    routed = {}; routePts = {}; bundleIds = {};
    var vis = visibleTables();
    if (!vis.length) return;
    grid = buildGrid(vis);
    var list = routable(), nb = 0;
    list.forEach(function (r) { var k = r.to + '.' + r.toCols[0]; if (bundleIds[k] == null) bundleIds[k] = nb++; });
    routeList(list);
    svg.setAttribute('data-route-ms', Math.round(performance.now() - t0));
    svg.setAttribute('data-route-mode', 'full');
    svg.setAttribute('data-route-count', list.length);
  }
  /* 부분 재탐색: 옮긴 테이블에 닿는 관계와, 지금 경로가 새로 막힌 칸을 지나는 관계만 다시 찾는다.
     옮긴 테이블이 격자 밖으로 나가면 전체를 다시 찾는다 */
  function rerouteAfterMove(n) {
    var vis = visibleTables();
    var b = bounds(vis);
    if (!grid || b.x1 - STUB < grid.ox + G || b.y1 - 80 < grid.oy + G ||
        b.x2 + STUB > grid.ox + (grid.cols - 2) * G || b.y2 + STUB > grid.oy + (grid.rows - 2) * G) { routeAll(); return; }
    var t0 = performance.now();
    blockAll(grid, vis);
    var hit = routable().filter(function (r) {
      if (r.from === n || r.to === n || !routePts[r.id]) return true;
      var pts = routePts[r.id];
      for (var k = 0; k < pts.length; k++) if (grid.blocked[cellOf(grid, pts[k])]) return true;
      return false;
    });
    hit.forEach(function (r) {
      var k = r.to + '.' + r.toCols[0];
      if (bundleIds[k] == null) bundleIds[k] = Object.keys(bundleIds).length;
      if (routePts[r.id]) markUse(grid, routePts[r.id], bundleIds[k], -1);
    });
    routeList(hit);
    svg.setAttribute('data-route-ms', Math.round(performance.now() - t0));
    svg.setAttribute('data-route-mode', 'partial');
    svg.setAttribute('data-route-count', hit.length);
  }

  /* 까마귀발 표기: 자식 쪽은 N(발)·1:1(막대), 부모 쪽은 막대 둘, 참조 컬럼이 NULL 허용이면 동그라미 하나 */
  function markers(g, r, p) {
    var src = byName[r.from], nullable = r.cols.some(function (c) { var k = src.colIndex[c]; return k != null && src.columns[k].nullable; });
    var m = el('g', { 'class': 'mark ' + r.kind }, g), d;
    if (r.card === 'N:1') {
      d = 'M' + (p.x1 + p.d1 * 12) + ',' + p.y1 + ' L' + p.x1 + ',' + (p.y1 - 6) + ' M' + (p.x1 + p.d1 * 12) + ',' + p.y1 + ' L' + p.x1 + ',' + (p.y1 + 6) +
        ' M' + (p.x1 + p.d1 * 16) + ',' + (p.y1 - 6) + ' v12';
    } else d = 'M' + (p.x1 + p.d1 * 8) + ',' + (p.y1 - 6) + ' v12 M' + (p.x1 + p.d1 * 14) + ',' + (p.y1 - 6) + ' v12';
    el('path', { d: d }, m);
    d = 'M' + (p.x2 + p.d2 * 8) + ',' + (p.y2 - 6) + ' v12';
    if (!nullable) d += ' M' + (p.x2 + p.d2 * 14) + ',' + (p.y2 - 6) + ' v12';
    el('path', { d: d }, m);
    if (nullable) el('circle', { 'class': 'mark-o', cx: p.x2 + p.d2 * 17, cy: p.y2, r: 3.5 }, m);
  }
  function drawEdge(r, quick) {
    var g = edgeEl[r.id]; g.innerHTML = '';
    var p = quick ? quickPath(r) : (routed[r.id] || quickPath(r));
    el('path', { 'class': 'edge ' + r.kind, d: p.d }, g);
    markers(g, r, p);
    var hit = el('path', { 'class': 'edge-hit', d: p.d }, g);
    el('title', {}, hit).textContent = r.from + '.' + r.cols.join(',') + ' → ' + displayName(byName[r.to]) + '.' + r.toCols.join(',') +
      ' · ' + r.card + (r.evidence ? '\n근거: ' + r.evidence : (r.kind !== 'fk' ? '\n추정(미검증) — 코드 근거 없음' : ''));
  }
  function renderEdges() {
    gEdges.innerHTML = ''; edgeEl = {};
    routeAll();
    D.relations.forEach(function (r) {
      if (!pos[r.from] || !pos[r.to]) return;
      edgeEl[r.id] = el('g', { 'class': 'edge-g', 'data-r': r.id }, gEdges);
      drawEdge(r);
    });
    applyFilters();
  }
  function redrawEdges() {
    D.relations.forEach(function (r) { if (edgeEl[r.id]) drawEdge(r); });
  }
  function renderFrames() {
    gFrames.innerHTML = '';
    svcOrder().forEach(function (svc) {
      var list = tables.filter(function (t) { return t.service === svc && !state.hidden[svc]; });
      if (!list.length) return;
      var b = bounds(list), ghost = list.every(function (t) { return t.ghost; });
      var color = svcColor(svc, ghost);
      el('rect', { 'class': 'frame-bg', x: b.x1 - 30, y: b.y1 - 70, width: b.x2 - b.x1 + 60, height: b.y2 - b.y1 + 100, rx: 16, fill: color }, gFrames);
      el('rect', { 'class': 'frame', x: b.x1 - 30, y: b.y1 - 70, width: b.x2 - b.x1 + 60, height: b.y2 - b.y1 + 100, rx: 16, stroke: color }, gFrames);
      el('text', { 'class': 'frame-lbl', x: b.x1 - 10, y: b.y1 - 36, fill: color }, gFrames).textContent = svc + (ghost ? ' (저장소 밖)' : '') + '  ·  ' + list.length;
    });
  }
  function applyFilters() {
    tables.forEach(function (t) { nodeEl[t.name].classList.toggle('off', !!state.hidden[t.service]); });
    updateEdgeVisibility();
    renderFrames();
  }
  /* 고른 테이블에 닿는 관계는 종류 필터와 관계없이 보인다 (요청자 2026-11-18) */
  function updateEdgeVisibility() {
    D.relations.forEach(function (r) {
      var e = edgeEl[r.id]; if (!e) return;
      var touches = state.sel && (r.from === state.sel || r.to === state.sel);
      var off = (!state.kinds[r.kind] && !touches) || state.hidden[byName[r.from].service] || state.hidden[byName[r.to].service];
      e.classList.toggle('off', !!off);
    });
  }

  /* ── 선택과 상세 패널 ── */
  var side = document.getElementById('side'), split = document.getElementById('split');
  function select(n) {
    state.sel = n;
    svg.classList.toggle('focus', !!n);
    tables.forEach(function (t) { nodeEl[t.name].classList.remove('sel', 'hl'); });
    Object.keys(edgeEl).forEach(function (k) { edgeEl[k].classList.remove('hl'); });
    updateEdgeVisibility();
    if (!n) { side.hidden = true; split.hidden = true; return; }
    var t = byName[n];
    nodeEl[n].classList.add('sel');
    t.out.concat(t.inc).forEach(function (r) {
      if (edgeEl[r.id]) edgeEl[r.id].classList.add('hl');
      nodeEl[r.from].classList.add('hl'); nodeEl[r.to].classList.add('hl');
    });
    nodeEl[n].classList.remove('hl');
    side.hidden = false; split.hidden = false;
    side.innerHTML = '<button type="button" class="side-close" aria-label="패널 닫기" title="닫기 (Esc)">×</button>' + detailHtml(t);
    side.querySelector('.side-close').addEventListener('click', function () { select(null); });
    side.querySelectorAll('a.jump').forEach(function (a) {
      a.addEventListener('click', function () { var to = a.getAttribute('data-t'); select(to); center(to); });
    });
  }
  function detailHtml(t) {
    var h = '<h2>' + esc(t.logical || t.name) + '</h2><div class="phys">' + esc(t.service) + ' · ' + esc(displayName(t)) + '</div>';
    if (t.description) h += '<p>' + esc(t.description) + '</p>';
    if (t.notes.length) h += '<h3>설계 메모 (schema.sql 주석)</h3><ul class="notes">' + t.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    if (t.columns.length && !t.ghost) {
      h += '<h3>컬럼 ' + t.columns.length + '</h3><table class="ctable"><tr><th>키</th><th>컬럼</th><th>타입</th></tr>';
      t.columns.forEach(function (c) {
        var k = (c.pk ? '<span class="badge pk">PK</span> ' : '') + c.refs.map(function () { return '<span class="badge fk">FK</span>'; }).join('');
        var cmt = c.logical ? c.logical + (c.description ? ' (' + c.description + ')' : '') : '';
        h += '<tr><td>' + k + '</td><td><div class="mono">' + esc(c.name) + '</div><div class="cmt">' + esc(cmt) + '</div></td><td class="mono">' +
          esc(c.type) + (c.nullable ? '' : '<br>NOT NULL') + '</td></tr>';
      });
      h += '</table>';
    }
    if (t.out.length) h += '<h3>참조하는 테이블</h3><ul>' + t.out.map(function (r) {
      return '<li>' + esc(r.cols.join(', ')) + ' → <a class="jump" data-t="' + esc(r.to) + '">' + esc(displayName(byName[r.to])) + '</a> ' + r.card + ' ' + relBadge(r) +
        (r.evidence ? '<div class="side-route">' + esc(r.evidence) + '</div>' : '') + '</li>';
    }).join('') + '</ul>';
    if (t.inc.length) h += '<h3>참조되는 곳</h3><ul>' + t.inc.map(function (r) {
      return '<li><a class="jump" data-t="' + esc(r.from) + '">' + esc(r.from) + '</a>.' + esc(r.cols.join(', ')) + ' ' + relBadge(r) +
        (r.evidence ? '<div class="side-route">' + esc(r.evidence) + '</div>' : '') + '</li>';
    }).join('') + '</ul>';
    if (t.indexes.length || t.uniques.length) h += '<h3>인덱스·유니크</h3><ul>' +
      t.uniques.map(function (u) { return '<li class="mono">UNIQUE ' + esc(u.name) + ' (' + esc(u.cols.join(', ')) + ')</li>'; }).join('') +
      t.indexes.filter(function (i) { return !i.unique; }).map(function (i) {
        return '<li class="mono">' + esc(i.name) + ' (' + esc(i.cols.join(', ')) + ')' + (i.note ? '<div class="side-route">' + esc(i.note) + '</div>' : '') + '</li>';
      }).join('') + '</ul>';
    return h;
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
    if (!dialog.hidden) { dialog.hidden = true; return; }
    if (state.sel) select(null);
  });
  /* 오른쪽 패널 폭: 경계선을 끌어 조절하고 브라우저에 저장한다 (260px ~ 화면 폭 70%) */
  try { var sw = +localStorage.getItem(SIDE_KEY); if (sw) side.style.width = sw + 'px'; } catch (e) {}
  split.addEventListener('pointerdown', function (ev) {
    ev.preventDefault(); split.setPointerCapture(ev.pointerId); split.classList.add('on');
    var x0 = ev.clientX, w0 = side.getBoundingClientRect().width;
    function move(e) { side.style.width = Math.round(Math.max(260, Math.min(window.innerWidth * 0.7, w0 + (x0 - e.clientX)))) + 'px'; }
    function up() {
      split.classList.remove('on'); split.removeEventListener('pointermove', move); split.removeEventListener('pointerup', up);
      try { localStorage.setItem(SIDE_KEY, parseInt(side.style.width, 10)); } catch (e) {}
    }
    split.addEventListener('pointermove', move); split.addEventListener('pointerup', up);
  });
  split.addEventListener('dblclick', function () { side.style.width = ''; try { localStorage.removeItem(SIDE_KEY); } catch (e) {} });

  /* ── 화면 이동·확대·끌기 ── */
  function applyView() {
    vp.setAttribute('transform', 'translate(' + state.view.x + ',' + state.view.y + ') scale(' + state.view.k + ')');
    document.getElementById('zoom').textContent = Math.round(state.view.k * 100) + '%';
  }
  function fit() {
    var bb = vp.getBBox(), r = svg.getBoundingClientRect();
    var k = Math.min(r.width / (bb.width + 80), r.height / (bb.height + 80), 1.2);
    state.view = { k: k, x: (r.width - bb.width * k) / 2 - bb.x * k, y: (r.height - bb.height * k) / 2 - bb.y * k };
    applyView();
  }
  function center(n) {
    var r = svg.getBoundingClientRect(), p = pos[n], s = size[n], k = Math.max(state.view.k, 0.8);
    state.view = { k: k, x: r.width / 2 - (p.x + s.w / 2) * k, y: r.height / 2 - (p.y + s.h / 2) * k };
    applyView();
  }
  svg.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    var r = svg.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
    var k2 = Math.min(3, Math.max(0.12, state.view.k * Math.exp(-ev.deltaY * 0.0015)));
    state.view.x = mx - (mx - state.view.x) * k2 / state.view.k;
    state.view.y = my - (my - state.view.y) * k2 / state.view.k;
    state.view.k = k2; applyView();
  }, { passive: false });
  var pan = null, drag = null;
  svg.addEventListener('pointerdown', function (ev) {
    if (drag || ev.target.closest('g.tbl')) return;
    pan = { x: ev.clientX, y: ev.clientY, vx: state.view.x, vy: state.view.y, moved: false };
    svg.classList.add('panning'); svg.setPointerCapture(ev.pointerId);
  });
  function startDrag(ev, n) {
    ev.stopPropagation(); dragMoved = false;
    drag = { n: n, x: ev.clientX, y: ev.clientY, px: pos[n].x, py: pos[n].y };
    svg.setPointerCapture(ev.pointerId);
  }
  svg.addEventListener('pointermove', function (ev) {
    if (drag) {
      var dx = (ev.clientX - drag.x) / state.view.k, dy = (ev.clientY - drag.y) / state.view.k;
      if (Math.abs(dx) + Math.abs(dy) > 2) dragMoved = true;
      pos[drag.n] = manual[drag.n] = { x: Math.round(drag.px + dx), y: Math.round(drag.py + dy) };
      place(drag.n);
      var t = byName[drag.n];
      t.out.concat(t.inc).forEach(function (r) { if (edgeEl[r.id]) drawEdge(r, true); });
    } else if (pan) {
      if (Math.abs(ev.clientX - pan.x) + Math.abs(ev.clientY - pan.y) > 3) pan.moved = true;
      state.view.x = pan.vx + ev.clientX - pan.x; state.view.y = pan.vy + ev.clientY - pan.y; applyView();
    }
  });
  svg.addEventListener('pointerup', function () {
    if (drag && dragMoved) {
      pos[drag.n] = manual[drag.n] = snap(pos[drag.n]); place(drag.n);
      rerouteAfterMove(drag.n); redrawEdges(); select(state.sel);
    }
    if (drag) { renderFrames(); try { localStorage.setItem(POS_KEY, JSON.stringify(manual)); } catch (e) {} setTimeout(function () { dragMoved = false; }, 0); }
    if (pan && !pan.moved) select(null);
    drag = null; pan = null; svg.classList.remove('panning');
  });

  /* ── 도구 막대 ── */
  function seg(id, key) {
    document.querySelectorAll('#' + id + ' button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('#' + id + ' button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true'); state[key] = b.getAttribute('data-v'); redraw();
      });
    });
  }
  seg('seg-label', 'label'); seg('seg-cols', 'cols');
  document.querySelectorAll('[data-kind]').forEach(function (cb) {
    cb.addEventListener('change', function () { cb.getAttribute('data-kind').split(',').forEach(function (k) { state.kinds[k] = cb.checked; }); updateEdgeVisibility(); });
  });
  var sf = document.getElementById('svc-filter');
  svcOrder().forEach(function (svc) {
    var list = tables.filter(function (t) { return t.service === svc; });
    if (!list.length) return;
    var l = document.createElement('label');
    l.innerHTML = '<input type="checkbox" checked><span class="dot" style="background:' + svcColor(svc, list.every(function (t) { return t.ghost; })) + '"></span>' + esc(shortSvc(svc));
    l.querySelector('input').addEventListener('change', function (e) { state.hidden[svc] = !e.target.checked; renderEdges(); select(state.sel); });
    sf.appendChild(l);
  });
  document.getElementById('fit').addEventListener('click', fit);
  document.getElementById('reset').addEventListener('click', function () {
    manual = {}; try { localStorage.removeItem(POS_KEY); } catch (e) {} redraw(); fit();
  });
  /* 배치 내보내기: 지금 좌표를 가이드 erd-guides.json 의 layout 모양으로 보인다. 정적 파일이라 저장소에는 사람이 붙여 넣는다 */
  var dialog = document.getElementById('export-dialog');
  document.getElementById('export').addEventListener('click', function () {
    var out = {};
    tables.filter(function (t) { return !t.ghost; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; })
      .forEach(function (t) { out[t.name] = { x: pos[t.name].x, y: pos[t.name].y }; });
    var ta = dialog.querySelector('textarea');
    ta.value = JSON.stringify({ layout: out }, null, 2);
    dialog.hidden = false; ta.focus(); ta.select();
  });
  dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.hidden = true; });
  dialog.querySelector('[data-copy]').addEventListener('click', function () {
    var ta = dialog.querySelector('textarea'); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
  });
  var q = document.getElementById('q');
  function matches() {
    var s = q.value.trim().toLowerCase();
    return !s ? [] : tables.filter(function (t) {
      return (t.name + ' ' + (t.logical || '')).toLowerCase().indexOf(s) >= 0 ||
        t.columns.some(function (c) { return (c.name + ' ' + c.logical).toLowerCase().indexOf(s) >= 0; });
    });
  }
  q.addEventListener('input', function () {
    var m = matches().map(function (t) { return t.name; });
    tables.forEach(function (t) { nodeEl[t.name].classList.toggle('match', m.indexOf(t.name) >= 0); });
  });
  q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var m = matches(); if (m.length) { select(m[0].name); center(m[0].name); } } });

  function redraw() { var sel = state.sel; renderNodes(); renderEdges(); select(sel); }
  renderNodes(); renderEdges(); applyView();
  requestAnimationFrame(function () {
    fit();
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && byName[h]) { select(h); center(h); }
  });
})();
