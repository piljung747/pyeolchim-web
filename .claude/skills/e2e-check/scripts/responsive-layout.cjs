// 반응형 레이아웃 측정과 판정 (스펙 0037 · ADR 0070). collect* 는 페이지 안에서 돌아 바깥 변수를 참조하지 않는다.
// 판정(judgeLayout·compareSignatures)을 분리해 selftest 가 브라우저 없이 측정치로 돌린다.
'use strict';

function collectLayout(o) {
  const vw = window.innerWidth, vh = window.innerHeight, sx = window.scrollX, sy = window.scrollY;
  const doc = document.documentElement;
  const scope = o && o.scope ? document.querySelector(o.scope) : document.body;
  const metaEl = document.querySelector('meta[name="viewport"]');
  const base = { viewport: { width: vw, height: vh }, scrollWidth: doc.scrollWidth, scrollHeight: doc.scrollHeight, meta: metaEl ? metaEl.getAttribute('content') : null };
  if (!scope) return { ...base, scopeMissing: true };
  const sel = (el) => {
    const one = (e) => {
      let s = e.tagName.toLowerCase();
      if (e.id) return s + '#' + e.id;
      const c = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter((x) => x && !x.includes(':') && !x.includes('[')).slice(0, 2) : [];
      if (c.length) s += '.' + c.join('.');
      return s;
    };
    return (el.parentElement && el.parentElement !== document.body ? one(el.parentElement) + ' > ' : '') + one(el);
  };
  const box = (r) => ({ x: Math.round(r.left + sx), y: Math.round(r.top + sy), w: Math.round(r.width), h: Math.round(r.height) });
  const label = (el) => (el.getAttribute('aria-label') || el.innerText || el.getAttribute('alt') || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const fixedChain = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed') return true; } return false; };
  // 가로로 잘라 주는 조상이 있으면 그 안의 넘침은 의도된 스크롤·캐러셀이다
  const clipAncestor = (el) => {
    for (let e = el.parentElement; e && e !== document.body && e !== doc; e = e.parentElement) {
      const ox = getComputedStyle(e).overflowX;
      if (ox !== 'visible') return { kind: ox === 'hidden' || ox === 'clip' ? 'hidden' : 'scroll', el: e };
    }
    return null;
  };
  const shown = (el, cs) => cs.display !== 'none' && cs.visibility === 'visible' && !el.closest('[aria-hidden="true"],[inert]') && (!el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  const INTERACTIVE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem]';
  const all = [...scope.querySelectorAll('*')].slice(0, 8000);
  const interactive = [], texts = [], images = [], tables = [], fixed = [], grids = [], clipped = [], masked = [];
  const offscreen = [], overflowers = [], visibleKeys = new Set();
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!shown(el, cs)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (cs.position === 'fixed' || cs.position === 'sticky') fixed.push({ selector: sel(el), position: cs.position, rect: box(r), label: label(el), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) });
    if (cs.display === 'grid' || cs.display === 'inline-grid') {
      const cols = cs.gridTemplateColumns.split(/\s+/).filter((v) => v && v !== 'none').length;
      if (el.children.length > 1) grids.push({ selector: sel(el), cols, width: Math.round(r.width) });
    }
    const inFixed = fixedChain(el);
    const clip = clipAncestor(el);
    const isInt = el.matches(INTERACTIVE);
    if (!inFixed && !clip && (r.right > vw + 1 || r.left < -1)) overflowers.push({ selector: sel(el), label: label(el), rect: box(r), over: Math.round(Math.max(r.right - vw, -r.left)) });
    if (isInt) {
      const it = { el, selector: sel(el), tag: el.tagName.toLowerCase(), label: label(el), rect: box(r), r, lines: [...el.getClientRects()], inFixed, position: cs.position };
      interactive.push(it);
      // 내비게이션 밖 요소는 셀렉터로 묶는다. 라벨로 세면 목록 데이터가 바뀔 때마다 표시·숨김 변화로 잡힌다
      visibleKeys.add('i:' + (el.closest('header,nav,footer,[role=navigation]') ? it.label || it.selector : it.selector));
      if (!inFixed && !clip && (r.right > vw + 1 || r.left < -1)) {
        const outside = Math.max(0, r.right - vw) + Math.max(0, -r.left);
        offscreen.push({ selector: it.selector, label: it.label, rect: it.rect, outsideRatio: Math.min(1, Math.round((outside / r.width) * 100) / 100) });
      }
    }
    if (/^H[1-3]$/.test(el.tagName)) visibleKeys.add('h:' + label(el));
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (own.length) {
      const range = document.createRange();
      range.setStartBefore(own[0]); range.setEndAfter(own[own.length - 1]);
      // 말줄임으로 잘린 글자의 Range 는 숨은 폭까지 잡는다. 보이는 영역으로 줄여야 겹침을 잘못 세지 않는다
      let tr = range.getBoundingClientRect();
      const bounds = [cs.overflowX !== 'visible' ? r : null, clip && clip.kind === 'hidden' ? clip.el.getBoundingClientRect() : null].filter(Boolean);
      const shrink = (q, c) => { const left = Math.max(q.left, c.left), top = Math.max(q.top, c.top), right = Math.min(q.right, c.right), bottom = Math.min(q.bottom, c.bottom); return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }; };
      let lines = [...range.getClientRects()];
      for (const c of bounds) { tr = shrink(tr, c); lines = lines.map((q) => shrink(q, c)); }
      if (tr.width >= 2 && tr.height >= 2 && !el.closest('a[href],button,[role=button],[role=link]')) texts.push({ el, selector: sel(el), label: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), rect: box(tr), r: tr, lines: lines.filter((q) => q.width >= 2 && q.height >= 2), inFixed, position: cs.position });
      const hideX = cs.overflowX === 'hidden' || cs.overflowX === 'clip', hideY = cs.overflowY === 'hidden' || cs.overflowY === 'clip';
      const clamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
      if ((hideX && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && !clamp) || (hideY && el.scrollHeight > el.clientHeight + 2 && !clamp && cs.textOverflow !== 'ellipsis')) {
        clipped.push({ selector: sel(el), label: el.textContent.trim().slice(0, 40), rect: box(r), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight });
      }
    }
    if (el.tagName === 'IMG') {
      const fit = cs.objectFit;
      images.push({ selector: sel(el), rect: box(r), natural: { w: el.naturalWidth, h: el.naturalHeight }, complete: el.complete, fit, alt: el.getAttribute('alt') || '' });
    }
    if (el.tagName === 'TABLE') {
      const c = clip && clip.kind === 'scroll';
      tables.push({ selector: sel(el), rect: box(r), scrollWrapper: Boolean(c), viewport: vw });
    }
  }
  // 겹침: 내용 요소끼리만 본다. 칸·카드 배경의 포개짐은 정상이다
  const items = [...interactive.map((x) => ({ ...x, type: 'interactive' })), ...texts.map((x) => ({ ...x, type: 'text' }))].filter((x) => !x.inFixed).slice(0, 1500);
  const overlaps = [];
  for (let i = 0; i < items.length && overlaps.length < 40; i++) {
    const a = items[i];
    for (let j = i + 1; j < items.length; j++) {
      const b = items[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) < 4 || Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) < 4) continue;
      // 줄 단위로 본다. 줄바꿈된 인라인 글자는 외곽 박스끼리만 겹치고, 줄간격이 좁은 윗줄·아랫줄은 글자 상자가 조금 겹칠 뿐이다
      let w = 0, h = 0;
      for (const la of a.lines) {
        for (const lb of b.lines) {
          const lw = Math.min(la.right, lb.right) - Math.max(la.left, lb.left), lh = Math.min(la.bottom, lb.bottom) - Math.max(la.top, lb.top);
          if (lw < 4 || lh < 4) continue;
          if (lw * lh < Math.min(la.width * la.height, lb.width * lb.height) * 0.15) continue;
          if (a.type === 'text' && b.type === 'text' && lh < Math.min(la.height, lb.height) * 0.5) continue;
          if (lw * lh > w * h) { w = lw; h = lh; }
        }
      }
      if (!w) continue;
      const areaA = a.r.width * a.r.height, areaB = b.r.width * b.r.height, small = Math.min(areaA, areaB);
      // 카드 전체를 덮는 링크와 입력창 안 아이콘 버튼은 흔한 의도된 구조다
      const big = areaA >= areaB ? a : b, little = big === a ? b : a;
      if (big.type === 'interactive' && big.position === 'absolute' && Math.max(areaA, areaB) >= small * 4) continue;
      if (/^(input|textarea|select)$/.test(big.tag || '') && little.type === 'interactive' && little.r.width <= 48) continue;
      const cx = Math.max(a.r.left, b.r.left) + w / 2, cy = Math.max(a.r.top, b.r.top) + h / 2;
      let top = null;
      if (cx >= 0 && cx < vw && cy >= 0 && cy < vh) { const t = document.elementFromPoint(cx, cy); if (t) top = t.closest('a,button,input,select,textarea') ? sel(t.closest('a,button,input,select,textarea')) : sel(t); }
      overlaps.push({ a: { selector: a.selector, label: a.label, type: a.type, rect: a.rect }, b: { selector: b.selector, label: b.label, type: b.type, rect: b.rect }, intersect: { w: Math.round(w), h: Math.round(h) }, topAtCenter: top });
    }
  }
  const small = interactive.filter((x) => {
    if (x.r.width >= 44 && x.r.height >= 44) return false;
    const cs = getComputedStyle(x.el);
    if (cs.display === 'inline' && x.el.parentElement && [...x.el.parentElement.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
    if (/^(checkbox|radio)$/.test(x.el.type || '') && x.el.closest('label')) return false;
    return true;
  }).map((x) => ({ selector: x.selector, label: x.label, rect: x.rect })).slice(0, 30);
  const scopeSel = 'header a,header button,nav a,nav button,[role=navigation] a,[role=navigation] button';
  const navItems = interactive.filter((x) => x.el.matches(scopeSel) && x.label).map((x) => x.label).slice(0, 30);
  const menuButton = interactive.some((x) => x.el.matches('header button,nav button,[role=navigation] button') && (x.el.hasAttribute('aria-expanded') || x.el.hasAttribute('aria-controls') || /메뉴|menu|navigation/i.test(x.el.getAttribute('aria-label') || '')));
  const main = document.querySelector('main') || scope;
  const mr = main.getBoundingClientRect();
  return { ...base, interactiveCount: interactive.length, textCount: texts.length, offscreen: offscreen.slice(0, 20), overflowers: overflowers.sort((p, q) => q.over - p.over).slice(0, 8), overlaps, small, smallCount: small.length, clipped: clipped.slice(0, 20), images: images.slice(0, 80), tables: tables.slice(0, 10), fixed: fixed.slice(0, 20), masked, signature: { navItems, menuButton, grids: grids.slice(0, 40), mainWidth: Math.round(mr.width), mainLeft: Math.round(mr.left), visibleKeys: [...visibleKeys].slice(0, 400) } };
}

// 스크롤한 상태의 고정 요소. 화면 안에 든 것만 돌려준다
function collectFixed() {
  const vh = window.innerHeight, out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    if (cs.display === 'none' || cs.visibility !== 'visible' || (el.checkVisibility && !el.checkVisibility({ opacityProperty: true }))) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= vh) continue;
    out.push({ tag: el.tagName.toLowerCase(), position: cs.position, top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width), label: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60) });
    if (out.length >= 20) break;
  }
  return out;
}

// 페이지 맨 끝에서 하단 고정 요소가 마지막 내용을 덮는지 본다
function collectBottomCover() {
  const vh = window.innerHeight;
  const bars = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    if (cs.display === 'none' || cs.visibility !== 'visible' || (el.checkVisibility && !el.checkVisibility({ opacityProperty: true }))) continue;
    const r = el.getBoundingClientRect();
    if (r.height >= 2 && r.width >= 2 && r.bottom >= vh - 4 && r.top > vh / 2) bars.push({ el, r });
  }
  const covered = [];
  for (const { el, r } of bars) {
    for (const c of document.querySelectorAll('a[href],button,input,select,textarea,p,h1,h2,h3,h4,li,td')) {
      if (el.contains(c) || c.contains(el) || c.closest('[aria-hidden="true"]')) continue;
      const s = getComputedStyle(c);
      if (s.display === 'none' || s.visibility !== 'visible') continue;
      let inFixed = false;
      for (let e = c; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') { inFixed = true; break; } }
      if (inFixed) continue;
      const q = c.getBoundingClientRect();
      if (q.width < 2 || q.height < 2) continue;
      const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
      if (w >= 4 && h >= 4) covered.push({ bar: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), element: c.tagName.toLowerCase(), label: (c.innerText || '').trim().slice(0, 40), intersect: { w: Math.round(w), h: Math.round(h) } });
      if (covered.length >= 10) return covered;
    }
  }
  return covered;
}

const RECOMMEND = {
  H_SCROLL: '넘친 요소의 고정 폭·min-width·grid 열 정의를 그 폭 구간에서 확인한다',
  OFFSCREEN: '요소가 화면 안에 들어오도록 그 폭의 배치와 컨테이너 폭을 확인한다',
  OVERLAP: '겹친 두 요소의 그리드 열 수·절대 위치를 그 폭 구간에서 확인한다',
  TOUCH: '터치 영역을 44×44 이상으로 넓힐 수 있는지 확인한다 (conventions/frontend.md 접근성 최소값)',
  CLIP: '잘린 요소의 고정 높이·폭을 확인하고, 의도된 말줄임이면 text-overflow·line-clamp 로 드러낸다',
  IMG_RATIO: 'width·height 와 object-fit 을 확인한다',
  IMG_BROKEN: '이미지 경로와 로딩을 확인한다',
  TABLE: '표를 가로 스크롤 영역으로 감싸거나 좁은 폭의 표시 방식을 확인한다',
  VIEWPORT_META: "`<meta name=viewport content='width=device-width, initial-scale=1'>` 를 확인한다",
  FIXED_COVER: '페이지 끝에 고정 요소 높이만큼 하단 여백이 있는지 확인한다',
  SCOPE: '--component 셀렉터를 확인한다',
};
const issue = (kind, severity, category, message, extra) => ({ kind, severity, category, message, recommendation: RECOMMEND[kind], ...extra });

// ctx: { touch: 터치 폭이면 true }
function judgeLayout(raw, ctx) {
  const out = [];
  if (raw.scopeMissing) { out.push(issue('SCOPE', 'HIGH', 'A', '--component 셀렉터에 맞는 요소가 없다', {})); return out; }
  const vw = raw.viewport.width;
  if (raw.scrollWidth > vw + 1) {
    const worst = (raw.overflowers || [])[0];
    out.push(issue('H_SCROLL', 'HIGH', 'A', `가로 스크롤이 생긴다 (문서 폭 ${raw.scrollWidth}px > 화면 ${vw}px)`, { selector: worst ? worst.selector : null, rect: worst ? worst.rect : null, detail: { overflowers: (raw.overflowers || []).slice(0, 5) } }));
  }
  for (const o of raw.offscreen || []) {
    out.push(issue('OFFSCREEN', o.outsideRatio >= 0.5 ? 'CRITICAL' : 'HIGH', 'A', `동작 요소 '${o.label || o.selector}' 가 화면 밖으로 ${Math.round(o.outsideRatio * 100)}% 벗어난다`, { selector: o.selector, rect: o.rect }));
  }
  for (const o of raw.overlaps || []) {
    const hasInt = o.a.type === 'interactive' || o.b.type === 'interactive';
    out.push(issue('OVERLAP', hasInt ? 'HIGH' : 'MEDIUM', 'A', `'${o.a.label || o.a.selector}' 와 '${o.b.label || o.b.selector}' 가 ${o.intersect.w}x${o.intersect.h}px 겹친다`, { selector: o.a.selector, rect: o.a.rect, detail: o }));
  }
  if (ctx && ctx.touch) {
    if (!raw.meta || !/width\s*=\s*device-width/.test(raw.meta)) out.push(issue('VIEWPORT_META', 'HIGH', 'D', `viewport meta 에 width=device-width 가 없다 (현재: ${raw.meta || '없음'})`, {}));
    // 터치 영역은 경고다. FAIL 로 세면 태블릿 이하 폭이 거의 다 FAIL 이 되어 진짜 레이아웃 결함이 묻힌다 (ADR 0070 실측)
    for (const s of (raw.small || []).slice(0, 10)) out.push(issue('TOUCH', 'LOW', 'D', `터치 영역이 작다 '${s.label || s.selector}' ${s.rect.w}x${s.rect.h}px (최소 44x44)`, { selector: s.selector, rect: s.rect }));
    if ((raw.smallCount || 0) > 10) out.push(issue('TOUCH', 'LOW', 'D', `그 밖의 작은 터치 영역 ${raw.smallCount - 10}건 — .layout.json 의 small`, {}));
  }
  for (const c of raw.clipped || []) out.push(issue('CLIP', 'MEDIUM', 'D', `글자가 잘린다 '${c.label}'`, { selector: c.selector, rect: c.rect }));
  for (const m of raw.images || []) {
    if (m.complete && m.natural.w === 0) { out.push(issue('IMG_BROKEN', 'HIGH', 'B', `이미지를 불러오지 못했다 ${m.alt || m.selector}`, { selector: m.selector, rect: m.rect })); continue; }
    if (m.fit === 'fill' && m.natural.w > 0 && m.rect.h > 0) {
      const want = m.natural.w / m.natural.h, got = m.rect.w / m.rect.h;
      if (Math.abs(got - want) / want > 0.03) out.push(issue('IMG_RATIO', 'MEDIUM', 'B', `이미지 비율이 찌그러졌다 ${m.alt || m.selector} (원본 ${want.toFixed(2)} · 표시 ${got.toFixed(2)})`, { selector: m.selector, rect: m.rect }));
    }
  }
  for (const t of raw.tables || []) {
    if (t.rect.x + t.rect.w > vw + 1 && !t.scrollWrapper) out.push(issue('TABLE', 'HIGH', 'D', `표가 화면을 넘는데 가로 스크롤 영역이 없다 (표 폭 ${t.rect.w}px)`, { selector: t.selector, rect: t.rect }));
  }
  for (const c of raw.bottomCover || []) out.push(issue('FIXED_COVER', 'HIGH', 'B', `페이지 끝에서 고정 요소 ${c.bar} 가 ${c.element} '${c.label}' 를 ${c.intersect.w}x${c.intersect.h}px 가린다`, { selector: c.bar, detail: c }));
  return out;
}

function compareSignatures(a, b) {
  const changes = [];
  const gridA = new Map((a.grids || []).map((g) => [g.selector, g.cols]));
  for (const g of b.grids || []) if (gridA.has(g.selector) && gridA.get(g.selector) !== g.cols) changes.push(`그리드 열 ${g.selector}: ${gridA.get(g.selector)} → ${g.cols}`);
  if (a.menuButton !== b.menuButton) changes.push(`메뉴 버튼: ${a.menuButton ? '있음' : '없음'} → ${b.menuButton ? '있음' : '없음'}`);
  const na = (a.navItems || []).join('|'), nb = (b.navItems || []).join('|');
  if (na !== nb) changes.push(`내비게이션 항목: ${(a.navItems || []).length} → ${(b.navItems || []).length}개`);
  const ka = new Set(a.visibleKeys || []), kb = new Set(b.visibleKeys || []);
  const gone = [...ka].filter((k) => !kb.has(k)), came = [...kb].filter((k) => !ka.has(k));
  if (gone.length) changes.push(`숨겨짐 ${gone.length}건: ${gone.slice(0, 3).map((k) => k.slice(2)).join(', ')}`);
  if (came.length) changes.push(`나타남 ${came.length}건: ${came.slice(0, 3).map((k) => k.slice(2)).join(', ')}`);
  if (Math.abs((a.mainWidth || 0) - (b.mainWidth || 0)) > 8 && a.mainWidth != null) changes.push(`본문 폭: ${a.mainWidth} → ${b.mainWidth}`);
  return changes;
}

module.exports = { collectLayout, collectFixed, collectBottomCover, judgeLayout, compareSignatures };
