// 피드형 화면 — 문서형 산출물 마크업을 게시물 피드 모양으로 옮겨 담기만 한다(복제하지 않는다).
// docs.js 의 검색·필터·탭·페이지 넘김은 같은 요소에 그대로 붙어 있다. site.json 의 feed 가 켜진 산출물에만 실린다.
// 형식은 브라우저(localStorage dd-view)에 남기고, 기본은 문서형이다. head 의 한 줄이 html 에 fd 를 붙여야 이 틀이 돈다
(function () {
  'use strict';
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var ICON = {
    search: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8.5" cy="8.5" r="6"/><path d="M13 13l5 5"/></svg>',
    comment: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4h14v9H8l-4 3v-3H3z"/></svg>',
    share: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 12l4-4M7 9l-2 2a3 3 0 004 4l2-2M13 11l2-2a3 3 0 00-4-4L9 7"/></svg>',
    down: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8l5 5 5-5"/></svg>',
    file: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 2h7l3 3v13H5z"/><path d="M12 2v3h3"/></svg>'
  };
  // 메뉴(산출물)별 선 아이콘 — 왼쪽 메뉴·배너 아바타·커뮤니티 목록·검색 썸네일이 함께 쓴다
  var GICON = {
    erd: '<rect x="2.5" y="3.5" width="8" height="7" rx="1"/><rect x="13.5" y="13.5" width="8" height="7" rx="1"/><path d="M10.5 7H13v10h.5"/>',
    tables: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>',
    api: '<path d="M8 4c-3 0-3 2-3 4s-1 4-3 4c2 0 3 2 3 4s0 4 3 4M16 4c3 0 3 2 3 4s1 4 3 4c-2 0-3 2-3 4s0 4-3 4"/>',
    sequences: '<path d="M6 3v18M18 3v18"/><path d="M6 8h11M14.5 5.5L17 8l-2.5 2.5M18 16H7M9.5 13.5L7 16l2.5 2.5"/>',
    glossary: '<path d="M5 4.5A1.5 1.5 0 016.5 3H19v15H6.5A1.5 1.5 0 005 19.5zM5 19.5A1.5 1.5 0 006.5 21H19M9 7h6M9 10h4"/>',
    errors: '<path d="M12 3l10 18H2zM12 10v5M12 18v.01"/>',
    batch: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    architecture: '<rect x="9" y="2.5" width="6" height="5" rx="1"/><rect x="2.5" y="16.5" width="6" height="5" rx="1"/><rect x="15.5" y="16.5" width="6" height="5" rx="1"/><path d="M12 7.5V12M5.5 16.5V12h13v4.5"/>',
    operations: '<path d="M14.5 6.5a4 4 0 00-5.3 5.3L3 18l3 3 6.2-6.2a4 4 0 005.3-5.3l-2.5 2.5-2.5-.5-.5-2.5z"/>',
    release: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 7v10M18 9c0 5-7 4-11 8"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    monitoring: '<path d="M3 20h18M4 16l4.5-5 4 3L20 5"/><path d="M16 5h4v4"/>',
    external: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5h4v5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    security: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    links: '<path d="M10 14l4-4M8.5 11.5l-2 2a3.5 3.5 0 005 5l2-2M15.5 12.5l2-2a3.5 3.5 0 00-5-5l-2 2"/>',
    permissions: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>'
  };
  function gIcon(g) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (GICON[g] || GICON.operations) + '</svg>';
  }
  // 커뮤니티 이름 앞머리(예: m/) — 엔진이 html 의 data-feed-prefix 에 싣는다. 사이트 이름은 머리 이름의 data-site 다
  var P = document.documentElement.getAttribute('data-feed-prefix') || '';
  var brandEl = document.querySelector('.dd-header .brand');
  var SITE = (brandEl && brandEl.getAttribute('data-site')) || 'dev-docs';
  // 글자 아바타(서비스·분류처럼 정해진 아이콘이 없는 이름)의 색 — 대표색(--fd-brand)에서 만든 음영 가운데 하나를 이름으로 고른다
  var SHADES = ['var(--fd-brand)', 'color-mix(in srgb, var(--fd-brand) 75%, #000)', 'color-mix(in srgb, var(--fd-brand) 55%, #000)',
    'color-mix(in srgb, var(--fd-brand) 70%, #12b5d8)', 'color-mix(in srgb, var(--fd-brand) 65%, #6d5cff)'];
  function colorOf(s) { var n = 0; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) >>> 0; return SHADES[n % SHADES.length]; }
  // 산출물 주소 → 아이콘 키. 앞쪽이 먼저 맞는다(운영 매뉴얼 하위 페이지를 운영 매뉴얼보다 먼저 본다)
  var KEYS = [['erd/', 'erd'], ['tables/', 'tables'], ['api/', 'api'], ['sequences/', 'sequences'], ['glossary/', 'glossary'],
    ['errors/', 'errors'], ['batch/', 'batch'], ['architecture/', 'architecture'], ['operations/links', 'links'],
    ['operations/admin-permissions', 'permissions'], ['operations/db-changes', 'database'], ['operations/', 'operations'],
    ['release/', 'release'], ['config/', 'config'], ['monitoring/', 'monitoring'], ['external/', 'external'],
    ['security/', 'security'], ['search.html', 'search'], ['index.html', 'home'], ['', 'home']];
  function keyOf(href) {
    href = (href || '').replace(/[?#].*$/, '').replace(/^(\.\.\/)+/, '').replace(/^\.?\//, '');
    for (var i = 0; i < KEYS.length; i++) if (href.indexOf(KEYS[i][0]) === 0) return KEYS[i][1];
    return 'home';
  }
  function pageKey() {
    var parts = location.pathname.split('/');
    var two = parts.slice(-2).join('/');
    return KEYS.some(function (k) { return k[0] && two.indexOf(k[0]) === 0; }) ? keyOf(two) : keyOf(parts.slice(-1)[0]);
  }
  // 아이콘 아바타 — 대표색 동그라미 안의 흰 선 아이콘
  // 아이콘 톤 — 메뉴 성격별로 대표색의 네 톤 가운데 하나를 쓴다. 1 진함(구조·전체) · 2 기본(데이터·설계) · 3 옅음(용어·규칙) · 4 아주 옅음(운영)
  var TONE = { home: 1, architecture: 1, erd: 2, tables: 2, api: 2, sequences: 2, glossary: 3, errors: 3, security: 3, search: 3,
    batch: 4, operations: 4, release: 4, config: 4, monitoring: 4, external: 4, links: 4, permissions: 4, database: 4 };
  function toneOf(key) { return 'fd-tone-' + (TONE[key] || 2); }
  function pageIcon(key) {
    var a = h('span', { 'class': 'fd-av fd-ic ' + toneOf(key), 'aria-hidden': 'true', html: gIcon(key) });
    return a;
  }
  function avatar(label, seed) {
    var t = label || '?';
    if (P && t.indexOf(P) === 0) t = t.slice(P.length);
    var a = h('span', { 'class': 'fd-av', 'aria-hidden': 'true', text: t.charAt(0).toUpperCase() });
    a.style.background = colorOf(seed || label || '');
    return a;
  }
  function icon(name) { var s = h('span', { html: ICON[name] }); return s.firstChild; }
  function act(name, label, cls) {
    var b = h('button', { type: 'button', 'class': 'fd-act' + (cls ? ' ' + cls : '') }, [icon(name), label]);
    return b;
  }

  var isApi = !!$('details.item[data-row][data-method]');
  var isSearch = !!$('#dd-search');
  var isOverview = !!$('.dash-head');
  // 산출물 뿌리까지의 상대 경로 — docs.js 를 부르는 경로에서 읽는다
  var docsJs = $('script[src$="assets/docs.js"]');
  var base = docsJs ? docsJs.getAttribute('src').replace(/assets\/docs\.js$/, '') : '';
  var pageName = (($('main h1') || {}).textContent || '').trim();
  var metaEl = $('.dd-header .meta') || $('.dd-nav .nav-meta');
  var metaText = (metaEl || {}).textContent || '';
  var genAt = (metaText.match(/생성\s+(\S+)/) || [])[1] || '';
  var genShort = genAt.replace('T', ' ').slice(0, 16);

  // 화면 형식 전환 — 고른 형식은 브라우저에 남기고 다시 불러온다(피드형은 요소를 옮기므로 제자리에서 되돌리지 않는다)
  var VIEW_KEY = 'dd-view';
  function modeButton(isFeed) {
    var b = h('button', { type: 'button', id: 'fd-mode', title: isFeed ? '문서 한 장으로 보는 문서형으로 바꾼다' : '게시물 카드로 보는 피드형으로 바꾼다',
      'aria-label': isFeed ? '문서형으로 전환' : '피드형으로 전환' }, [isFeed ? '문서형' : '피드형']);
    b.addEventListener('click', function () {
      try { localStorage.setItem(VIEW_KEY, isFeed ? 'doc' : 'feed'); } catch (e) {}
      location.reload();
    });
    return b;
  }

  function header() {
    var wrap = h('div', { 'class': 'fd-search' });
    wrap.innerHTML = ICON.search;
    // 상단 검색창은 하나만 둔다 — 원본 docs.js 의 전체 검색(#dd-gs)이 있으면 그것을 쓴다
    var gs = $('#dd-gs');
    if (gs) {
      $('#dd-gq', gs).placeholder = '전체 산출물 검색 (Enter)';
      wrap.appendChild(gs);
    } else if (!isApi) {
      var f = h('form', { action: base + 'api/index.html', method: 'get', role: 'search' });
      f.appendChild(h('input', { type: 'search', name: 'q', placeholder: 'API 검색 — 명칭·URL·핸들러', 'aria-label': 'API 검색' }));
      wrap.appendChild(f);
    }
    // 이 쪽 안에서만 거르는 검색은 정렬 줄 맨 앞 알약으로 둔다
    var q = $('#dd-q');
    if (q) {
      q.placeholder = P + pageName + ' 안에서 필터';
      var local = h('label', { 'class': 'fd-local' });
      local.innerHTML = ICON.search;
      local.appendChild(q);
      var tb = $('.toolbar');
      tb.insertBefore(local, tb.firstChild);
      if (!gs) { wrap.appendChild(local); }
    }
    var theme = $('#dd-theme');
    $('.dd-header').insertBefore(wrap, theme);
    var btns = h('div', { 'class': 'fd-hbtns' });
    $('.dd-header').insertBefore(btns, theme);
    btns.appendChild(modeButton(true));
    btns.appendChild(theme);
  }

  function nav() {
    var n = $('.dd-nav');
    if (!n) return;
    var links = $$(':scope > a, :scope > details, :scope > .nav-off', n);
    n.insertBefore(h('div', { 'class': 'fd-navhead', text: '피드' }), n.firstChild);
    var first = links[0];
    if (first && first.parentNode === n) n.insertBefore(first, n.children[1]);
    n.insertBefore(h('div', { 'class': 'fd-navhead', text: '산출물 커뮤니티' }), links[1] || null);
    // 버전·생성·하네스 정보는 메뉴 맨 아래 한 곳에 둔다(예전 생성물은 머리에 있으므로 옮겨 온다)
    var nm = $('.nav-meta', n);
    var hm = $('.dd-header .meta');
    if (!nm && hm) { nm = h('div', { 'class': 'nav-meta' }); nm.innerHTML = hm.innerHTML; }
    if (hm) hm.remove();
    if (nm) n.appendChild(nm);
    // 원본 메뉴 아래의 '이 문서' 목차는 아바타 없이 작은 목록으로 둔다
    $$(':scope > .sub', n).forEach(function (x) { x.className = 'fd-navhead'; });
    $$('a, .nav-off', n).filter(function (a) { return !a.closest('.toc'); }).forEach(function (a) {
      var label = a.textContent.trim();
      if (a.childNodes.length === 1 && a.firstChild.nodeType === 3) a.replaceChild(h('span', { 'class': 'fd-nl', text: label }), a.firstChild);
      var key = a.classList.contains('nav-off') ? 'security' : keyOf(a.getAttribute('href'));
      a.insertBefore(h('span', { 'class': 'fd-ni', 'aria-hidden': 'true', html: gIcon(key) }), a.firstChild);
      var href = a.getAttribute('href') || '';
      if (/(^|\/)orig\//.test(href)) { a.classList.add('fd-ext'); a.title = '시안 밖 — 원본 산출물로 연다'; }
    });
  }

  function layout() {
    var main = $('main');
    var wrap = h('div', { 'class': 'fd-wrap' });
    var feed = h('div', { 'class': 'fd-feed' });
    var aside = h('aside', { 'class': 'fd-aside', 'aria-label': '커뮤니티 정보' });
    while (main.firstChild) feed.appendChild(main.firstChild);
    wrap.appendChild(feed); wrap.appendChild(aside);
    main.appendChild(wrap);
    return { feed: feed, aside: aside };
  }

  function community(feed, name, handle, link, extra, key) {
    var c = h('div', { 'class': 'fd-community' });
    c.appendChild(h('div', { 'class': 'fd-banner' }));
    var body = h('div', { 'class': 'fd-cbody' });
    var cav = h('div', { 'class': 'fd-cav fd-ic ' + toneOf(key || pageKey()), 'aria-hidden': 'true', html: gIcon(key || pageKey()) });
    body.appendChild(cav);
    body.appendChild(h('div', { 'class': 'fd-cname' }, [h('h1', { text: P + name })]));
    var btns = h('div', { 'class': 'fd-cbtns' });
    if (link) btns.appendChild(link);
    body.appendChild(btns);
    c.appendChild(body);
    // 배너는 피드·사이드 두 단을 모두 덮는다
    var main = $('main');
    main.insertBefore(c, main.firstChild);
    var intro = h('div', { 'class': 'fd-intro' }, [h('p', { 'class': 'fd-handle', text: handle })]);
    (extra || []).forEach(function (x) { intro.appendChild(x); });
    feed.insertBefore(intro, feed.firstChild);
    return c;
  }

  function widget(title, cls) {
    var w = h('section', { 'class': 'fd-widget' + (cls ? ' ' + cls : '') }, [h('h3', { text: title })]);
    return w;
  }

  function postHeader(label, by, key) {
    return h('div', { 'class': 'fd-ph' }, [key ? pageIcon(key) : avatar(label, label), h('b', { text: label }),
      by ? h('span', { 'class': 'fd-dot', text: '•' }) : null, by ? h('span', { text: by }) : null]);
  }

  // ---------- 개요 ----------
  function overview() {
    var L = layout();
    var head = $('.dash-head', L.feed);
    var desc = head ? ($('.sub', head) || {}).textContent : '';
    var dup = head && $(':scope > .sub', head);
    if (dup) dup.remove();
    community(L.feed, SITE, SITE + ' 개발 산출물 · 코드에서 자동으로 만든 문서 모음',
      null, head ? [head] : []);

    $$('section.dash', L.feed).forEach(function (sec) {
      sec.classList.add('fd-post');
      var h2 = $(':scope > h2', sec);
      var title = h2 ? h2.firstChild.textContent.trim() : '';
      sec.insertBefore(postHeader(P + SITE, '하네스 dev-docs · ' + genShort, 'home'), sec.firstChild);
      var bar = h('div', { 'class': 'fd-actions' });
      var link = act('share', '링크 복사');
      if (!sec.id) sec.id = 'sec-' + title.replace(/\s+/g, '-');
      link.addEventListener('click', function () { copy(location.href.split('#')[0] + '#' + sec.id, link); });
      bar.appendChild(link);
      sec.appendChild(bar);
    });

    // 산출물 카드 → 커뮤니티 순위 목록
    $$('.pcard').forEach(function (p, i) {
      var name = ($('.pc-name', p) || {}).textContent || '';
      var pa = $('a.pc-name', p);
      p.insertBefore(pageIcon(pa ? keyOf(pa.getAttribute('href')) : 'security'), p.firstChild);
      p.insertBefore(h('span', { 'class': 'fd-rank', text: String(i + 1) }), p.firstChild);
      var a = $('a.pc-name', p);
      if (a) a.textContent = P + name;
    });

    // 정합성 수치 → 오른쪽 '커뮤니티 정보' 위젯
    var about = widget(P + SITE + ' 정보', 'fd-about');
    var wb = h('div', { 'class': 'fd-wb' });
    if (desc) wb.appendChild(h('p', { text: desc }));
    var stats = h('div', { 'class': 'fd-stats' });
    var rules = [];
    $$('.vcard').forEach(function (v) {
      var st = (v.className.match(/v-(\w+)/) || [])[1] || '';
      var k = ($('.k', v) || {}).textContent, n = ($('.v', v) || {}).textContent, s = ($('.sub', v) || {}).textContent;
      stats.appendChild(h('div', { 'class': 's-' + st }, [h('div', { 'class': 'v', text: n }), h('div', { 'class': 'k', text: k })]));
      rules.push({ st: st, k: k, s: s });
    });
    var cav = $('.fd-community .fd-cav');
    // 사이트 마크(site.json brand.mark)가 있으면 개요 아바타에 쓴다 — 엔진이 파비콘으로 싣는다
    var mark = $('link[rel="icon"][data-mark]');
    if (cav && mark) { cav.innerHTML = ''; cav.appendChild(h('img', { src: mark.getAttribute('href'), alt: '' })); cav.classList.add('fd-cav-brand'); }
    var vcards = $('.vcards');
    var vbar = $('.vbar');
    if (stats.children.length) wb.appendChild(stats);
    if (vbar) wb.appendChild(vbar);
    if (vcards) vcards.remove();
    about.appendChild(wb);
    L.aside.appendChild(about);

    if (rules.length) {
      var rw = widget(P + SITE + ' 판정 읽는 법');
      var ol = h('ol', { 'class': 'fd-rules' });
      rules.forEach(function (r) {
        ol.appendChild(h('li', {}, [h('span', { 'class': 'badge v-' + r.st, text: r.k }), h('span', { text: r.s })]));
      });
      rw.appendChild(ol);
      L.aside.appendChild(rw);
    }

    var cw = widget('산출물 커뮤니티');
    var ul = h('ul', { 'class': 'fd-clist' });
    $$('.pcard').forEach(function (p, i) {
      var a = $('a.pc-name', p);
      if (!a) return;
      var li = h('li');
      var b = h('a', { href: a.getAttribute('href') }, [h('span', { 'class': 'fd-rk', text: String(i + 1) }), pageIcon(keyOf(a.getAttribute('href'))),
        h('span', { text: a.textContent }), h('span', { 'class': 'fd-n', text: ($('.pc-count', p) || {}).textContent || '' })]);
      b.style.cssText = 'display:flex;align-items:center;gap:10px;padding:9px 12px;color:var(--text)';
      li.appendChild(b); ul.appendChild(li);
    });
    cw.appendChild(ul);
    L.aside.appendChild(cw);
  }

  // ---------- API명세서 ----------
  var AUTH = { 'public': '공개', 'auth': '인증 필요', 'admin': '관리자 메뉴', 'unknown': '확인 불가' };
  var SCOPE = { 'external': '외부', 'internal': '내부' };

  function api() {
    var L = layout();
    var h1 = $('h1', L.feed), lead = $('.lead', L.feed);
    var leadText = lead ? lead.textContent : '';
    var first = (leadText.match(/^[^.]*\./) || [''])[0];
    if (h1) h1.remove();
    if (lead) lead.remove();
    community(L.feed, 'API명세서', first, null, null, 'api');

    var items = $$('details.item[data-row]');
    var bySvc = {}, byMethod = {};
    items.forEach(function (d) {
      var svc = d.getAttribute('data-service'), m = d.getAttribute('data-method');
      var scope = d.getAttribute('data-scope'), auth = d.getAttribute('data-auth');
      bySvc[svc] = (bySvc[svc] || 0) + 1;
      byMethod[m] = (byMethod[m] || 0) + 1;
      d.classList.add('fd-post');
      var s = $(':scope > summary', d);
      var method = $('.badge[class*="m-"]', s), name = $('.name', s), url = $('.sub.mono', s);
      var svcBadge = $$(':scope > .badge', s).filter(function (b) { return b !== method; })[0];
      if (svcBadge) svcBadge.remove();
      var ev = $('details.evidence > summary', d);
      var evN = ev ? ((ev.textContent.match(/(\d+)건/) || [])[1] || '0') : '0';
      var confirmed = !!$('.badge.s-CONFIRMED', d);

      var title = h('div', { 'class': 'fd-title' }, [method, name]);
      var urlLine = h('span', { 'class': 'fd-url mono' }, [url ? url.textContent : '']);
      if (url) url.remove();
      var flairs = h('div', { 'class': 'fd-flairs' }, [
        h('span', { 'class': 'fd-flair f-' + scope, text: SCOPE[scope] || scope }),
        h('span', { 'class': 'fd-flair f-' + auth, text: AUTH[auth] || auth }),
        confirmed ? null : h('span', { 'class': 'fd-flair', text: '명칭 미확정' })
      ]);
      var bar = h('div', { 'class': 'fd-actions' });
      var tog = act('down', '상세 보기', 'fd-toggle');
      var evb = act('comment', '테스트 근거 ' + evN + '건');
      var share = act('share', '링크 복사');
      bar.appendChild(tog); bar.appendChild(evb); bar.appendChild(share);
      evb.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        d.open = true;
        var t = $('details.evidence', d);
        if (t) { t.open = true; t.scrollIntoView({ block: 'center' }); }
      });
      share.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        copy(location.href.split('#')[0].split('?')[0] + '#' + d.id, share);
      });
      d.addEventListener('toggle', function () { tog.lastChild.textContent = d.open ? '접기' : '상세 보기'; });

      s.innerHTML = '';
      var handler = $$('.body table.grid th', d).filter(function (th) { return th.textContent === '핸들러'; })[0];
      s.appendChild(postHeader(P + svc, handler ? handler.nextElementSibling.textContent : ''));
      s.appendChild(title);
      s.appendChild(urlLine);
      s.appendChild(flairs);
      s.appendChild(bar);
    });

    // 필터 선택 상태를 알약 색으로 보인다
    function syncPills() { $$('.toolbar select').forEach(function (x) { x.classList.toggle('fd-on', !!x.value); }); syncSvc(); }
    $$('.toolbar select').forEach(function (x) { x.addEventListener('change', syncPills); });

    var about = widget(P + 'API명세서 정보', 'fd-about');
    var wb = h('div', { 'class': 'fd-wb' });
    wb.appendChild(h('p', { text: leadText.replace(first, '').trim() }));
    var stats = h('div', { 'class': 'fd-stats' });
    var ext = items.filter(function (d) { return d.getAttribute('data-scope') === 'external'; }).length;
    [['핸들러', items.length], ['외부', ext], ['내부', items.length - ext], ['서비스', Object.keys(bySvc).length]].forEach(function (p) {
      stats.appendChild(h('div', {}, [h('div', { 'class': 'v', text: String(p[1]) }), h('div', { 'class': 'k', text: p[0] })]));
    });
    wb.appendChild(stats);
    about.appendChild(wb);
    L.aside.appendChild(about);

    var sel = $('select[data-filter="service"]');
    var cw = widget('서비스 커뮤니티');
    var ul = h('ul', { 'class': 'fd-clist' });
    var svcButtons = [];
    Object.keys(bySvc).sort(function (a, b) { return bySvc[b] - bySvc[a]; }).forEach(function (svc, i) {
      var b = h('button', { type: 'button', 'aria-pressed': 'false', 'data-svc': svc }, [h('span', { 'class': 'fd-rk', text: String(i + 1) }), avatar(svc, P + svc),
        h('span', { text: P + svc }), h('span', { 'class': 'fd-n', text: bySvc[svc] + '개' })]);
      b.addEventListener('click', function () {
        if (!sel) return;
        sel.value = sel.value === svc ? '' : svc;
        sel.dispatchEvent(new Event('change'));
        window.scrollTo({ top: 0 });
      });
      svcButtons.push(b);
      ul.appendChild(h('li', {}, [b]));
    });
    function syncSvc() { svcButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(!!sel && sel.value === b.getAttribute('data-svc'))); }); }
    cw.appendChild(ul);
    L.aside.appendChild(cw);

    var mw = widget('메서드별');
    var ml = h('ol', { 'class': 'fd-rules' });
    Object.keys(byMethod).sort(function (a, b) { return byMethod[b] - byMethod[a]; }).forEach(function (m) {
      ml.appendChild(h('li', {}, [h('span', { 'class': 'badge m-' + m, text: m }), h('span', { text: byMethod[m] + '개' })]));
    });
    mw.appendChild(ml);
    L.aside.appendChild(mw);
    syncPills();
  }

  // ---------- 그 밖의 산출물 (공통 변환) ----------
  // 제목·첫 설명 → 배너와 정보 상자, h2 절 → 게시물, 목록 항목(data-row) → 게시물 카드, 첫 필터 → 커뮤니티 목록
  function isListEl(el) {
    return el.matches('.toolbar, .sorter, #dd-pager, [data-pager], details.item[data-row]') ||
      !!el.querySelector('details.item[data-row]');
  }

  function generic() {
    var main = $('main');
    var h1 = $(':scope > h1', main);
    var lead = h1 && h1.nextElementSibling && h1.nextElementSibling.matches('p.lead') ? h1.nextElementSibling : null;
    var leadText = lead ? lead.textContent.trim() : '';
    var cards = $(':scope > .cards', main);
    var L = layout();
    if (h1) h1.remove();
    if (lead) lead.remove();
    if (cards) cards.remove();

    var first = (leadText.match(/^.*?다\./) || [leadText])[0];
    if (first.length > 110) first = first.slice(0, 108) + '…';
    var erdOpen = $('a.erd-open', L.feed);
    var join = erdOpen ? h('a', { 'class': 'fd-join', href: erdOpen.getAttribute('href'), text: 'ERD 캔버스 열기' }) : null;
    community(L.feed, pageName, first, join);

    // h2 단위로 게시물을 묶는다. 목록(툴바·항목)은 묶지 않고 피드에 그대로 둔다
    var posts = [], cur = null;
    $$(':scope > *', L.feed).forEach(function (el) {
      if (el.classList.contains('fd-intro')) return;
      if (isListEl(el)) { cur = null; return; }
      if (el.tagName === 'SECTION') { el.classList.add('fd-post'); posts.push(el); cur = null; return; }
      if (el.tagName === 'H2' || !cur) {
        cur = h('section', { 'class': 'fd-post fd-gen' });
        L.feed.insertBefore(cur, el);
        posts.push(cur);
      }
      cur.appendChild(el);
    });
    var toc = [];
    posts.forEach(function (p, i) {
      var h2 = $(':scope > h2', p);
      if (!p.id) p.id = (h2 && h2.id) ? 'p-' + h2.id : 'p-' + (i + 1);
      p.insertBefore(postHeader(P + pageName, genShort ? '하네스 dev-docs · ' + genShort : '하네스 dev-docs', pageKey()), p.firstChild);
      var bar = h('div', { 'class': 'fd-actions' });
      var link = act('share', '링크 복사');
      link.addEventListener('click', function () { copy(location.href.split('#')[0] + '#' + (h2 && h2.id ? h2.id : p.id), link); });
      bar.appendChild(link);
      p.appendChild(bar);
      if (h2) toc.push({ id: h2.id || p.id, text: h2.textContent.trim() });
    });
    if (erdOpen) erdOpen.closest('p') && erdOpen.closest('p').remove();

    // 목록 항목 → 게시물 카드
    var rows = $$('details.item[data-row]');
    rows.forEach(function (d) {
      d.classList.add('fd-post', 'fd-row');
      var s = $(':scope > summary', d);
      if (!s) return;
      var bodyWrap = h('div', { 'class': 'fd-sbody' });
      while (s.firstChild) bodyWrap.appendChild(s.firstChild);
      var svc = d.getAttribute('data-service');
      var svcs = (svc || '').split(' ').filter(Boolean);
      svc = svcs.length > 1 ? svcs[0] + ' 외 ' + (svcs.length - 1) : svcs[0];
      s.appendChild(postHeader(P + (svc || pageName), /^[a-z]-\d+$/.test(d.id || '') ? '' : (d.id || '').replace(/^[a-z]-/, ''), svc ? null : pageKey()));
      s.appendChild(bodyWrap);
      var bar = h('div', { 'class': 'fd-actions' });
      var tog = act('down', '상세 보기', 'fd-toggle');
      var share = act('share', '링크 복사');
      share.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        copy(location.href.split('#')[0].split('?')[0] + '#' + d.id, share);
      });
      d.addEventListener('toggle', function () { tog.lastChild.textContent = d.open ? '접기' : '상세 보기'; });
      bar.appendChild(tog); bar.appendChild(share);
      s.appendChild(bar);
    });
    $$('.toolbar select').forEach(function (x) {
      var sync = function () { x.classList.toggle('fd-on', !!x.value); };
      x.addEventListener('change', sync); sync();
    });

    // 오른쪽: 정보
    var about = widget(P + pageName + ' 정보', 'fd-about');
    var wb = h('div', { 'class': 'fd-wb' });
    if (leadText) {
      var lp = h('p'); lp.innerHTML = lead.innerHTML; wb.appendChild(lp);
    }
    if (cards && $$('.card', cards).some(function (c) { return !$('.v', c) || ($('.v', c).textContent || '').length > 12; })) {
      cards.className = 'cards fd-cards';
      wb.appendChild(cards);
    } else if (cards) {
      var stats = h('div', { 'class': 'fd-stats' });
      $$('.card', cards).forEach(function (c) {
        stats.appendChild(h('div', {}, [h('div', { 'class': 'v', text: ($('.v', c) || {}).textContent || '' }), h('div', { 'class': 'k', text: ($('.k', c) || {}).textContent || '' })]));
      });
      wb.appendChild(stats);
    } else if (rows.length) {
      wb.appendChild(h('div', { 'class': 'fd-stats' }, [h('div', {}, [h('div', { 'class': 'v', text: String(rows.length) }), h('div', { 'class': 'k', text: '항목' })])]));
    }
    if (join) wb.appendChild(h('a', { 'class': 'fd-btn', href: join.getAttribute('href'), text: 'ERD 캔버스 열기' }));
    about.appendChild(wb);
    L.aside.appendChild(about);

    // 오른쪽: 첫 필터를 커뮤니티 목록으로
    var sel = $$('.toolbar select[data-filter]')[0];
    if (sel && rows.length) {
      var key = sel.getAttribute('data-filter');
      var cnt = {};
      rows.forEach(function (r) { (r.getAttribute('data-' + key) || '').split(' ').filter(Boolean).forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; }); });
      var opts = $$('option', sel).filter(function (o) { return o.value && cnt[o.value]; });
      if (opts.length) {
        var fw = widget((sel.getAttribute('aria-label') || '분류') + '별');
        var ul = h('ul', { 'class': 'fd-clist' });
        var btns = [];
        opts.forEach(function (o) {
          var label = o.textContent.trim();
          var b = h('button', { type: 'button', 'aria-pressed': 'false' }, [avatar(label, label), h('span', { 'class': 'fd-cl', text: label }), h('span', { 'class': 'fd-n', text: cnt[o.value] + '개' })]);
          b.addEventListener('click', function () {
            sel.value = sel.value === o.value ? '' : o.value;
            sel.dispatchEvent(new Event('change'));
            var tb = $('.toolbar'); if (tb) tb.scrollIntoView({ block: 'start' });
          });
          btns.push([b, o.value]);
          ul.appendChild(h('li', {}, [b]));
        });
        var sync = function () { btns.forEach(function (x) { x[0].setAttribute('aria-pressed', String(sel.value === x[1])); }); };
        sel.addEventListener('change', sync);
        fw.appendChild(ul);
        L.aside.appendChild(fw);
      }
    }

    // 오른쪽: 목차
    if (toc.length > 1) {
      var tw = widget('이 문서의 글');
      var tl = h('ul', { 'class': 'fd-clist fd-toc' });
      toc.forEach(function (t) {
        tl.appendChild(h('li', {}, [h('a', { href: '#' + t.id }, [h('span', { 'class': 'fd-cl', text: t.text })])]));
      });
      tw.appendChild(tl);
      L.aside.appendChild(tw);
    }
  }

  // ---------- 전체 검색 결과 ----------
  // 검색·순위는 원본 docs.js 가 한다(gsRender → #dd-search._gs). 여기서는 그 결과를 피드형 검색 화면 모양으로 다시 그리기만 한다
  var SEARCH_FIRST = 3, SEARCH_PAGE = 20;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function mark(text, terms) {
    var s = String(text || ''), low = s.toLowerCase(), hits = [];
    terms.forEach(function (t) { for (var i = low.indexOf(t); t && i >= 0; i = low.indexOf(t, i + t.length)) hits.push([i, i + t.length]); });
    if (!hits.length) return esc(s);
    hits.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var out = '', at = 0;
    hits.forEach(function (x) { if (x[0] < at) return; out += esc(s.slice(at, x[0])) + '<mark>' + esc(s.slice(x[0], x[1])) + '</mark>'; at = x[1]; });
    return out + esc(s.slice(at));
  }
  function hrefOf(it) {
    var href = it.href || '';
    return base + href;
  }

  // 썸네일 — 항목의 핵심 값을 크게 보인다. 값이 없는 메뉴는 메뉴 아이콘을 쓴다
  function thumbOf(it, method, label) {
    var t = h('div', { 'class': 'fd-sr-thumb', 'aria-hidden': 'true' });
    var g = it.g, badges = it.badges || [];
    if (method) {
      t.classList.add('m-' + method);
      t.innerHTML = '<b>' + esc(method) + '</b>';
      return t;
    }
    if (g === 'errors') {
      var http = ((badges.join(' ').match(/HTTP (\d{3})/) || [])[1]) || '';
      var code = ((it.title || '').match(/^\d{4,}/) || [''])[0];
      if (http || code) {
        t.classList.add(http.charAt(0) === '5' ? 't-err5' : http.charAt(0) === '4' ? 't-err4' : 't-errx');
        t.innerHTML = '<b>' + esc(http || code) + '</b>' + (http && code ? '<small>' + esc(code) + '</small>' : '<small>HTTP</small>');
        return t;
      }
    }
    if (g === 'tables') {
      var m = (it.sub || '').match(/컬럼 (\d+)\D+FK (\d+)/);
      if (m) {
        t.classList.add('t-table');
        t.innerHTML = '<b>' + m[1] + '</b><small>컬럼' + (m[2] !== '0' ? ' · FK ' + m[2] : '') + '</small>';
        return t;
      }
    }
    if (g === 'glossary' && it.sub && /^[ -~]+$/.test(it.sub)) {
      var en = it.sub.length > 22 ? it.sub.slice(0, 21) + '…' : it.sub;
      t.classList.add('t-term');
      t.innerHTML = '<span class="mono" style="font-size:' + (en.length <= 9 ? 17 : en.length <= 14 ? 13 : 11) + 'px">' + esc(en) + '</span>';
      return t;
    }
    t.classList.add('t-icon', toneOf(g === 'apis' ? 'api' : g));
    t.innerHTML = gIcon(g);
    return t;
  }

  function search() {
    var box = $('#dd-search');
    var main = $('main');
    var leadEl = $('#dd-search-lead');
    var leadText = leadEl ? leadEl.textContent : '';
    var h1 = $('h1', main);
    var params = new URLSearchParams(location.search);
    var q = (params.get('q') || '').trim();
    var L = layout();
    if (h1) h1.remove();
    if (leadEl) leadEl.remove();
    box.hidden = true;

    var view = h('div', { 'class': 'fd-sr' });
    L.feed.appendChild(view);

    var tips = widget('검색 도움말');
    tips.appendChild(h('div', { 'class': 'fd-wb' }, [h('p', { text: leadText }),
      h('p', { text: '결과를 누르면 그 항목으로 바로 간다.' })]));
    var cw = widget('커뮤니티');
    var cul = h('ul', { 'class': 'fd-clist' });
    cw.appendChild(cul);
    L.aside.appendChild(cw);
    L.aside.appendChild(tips);

    if (!q) {
      view.innerHTML = '<div class="fd-empty"><div class="fd-empty-art" aria-hidden="true">?</div><h2>검색어가 없다</h2><p>' + esc(leadText) + '</p></div>';
      cw.hidden = true;
      return;
    }

    var state = { g: params.get('g') || '', shown: SEARCH_PAGE };
    var data = null;

    function setTab(g) {
      state.g = g; state.shown = SEARCH_PAGE;
      try {
        var u = new URL(location.href);
        if (g) u.searchParams.set('g', g); else u.searchParams.delete('g');
        history.replaceState(null, '', u);
      } catch (e) { /* file:// 에서 막히면 주소 동기화만 건너뛴다 */ }
      draw();
      window.scrollTo({ top: 0 });
    }

    function card(it, label) {
      var badges = (it.badges || []).map(function (b) {
        return '<span class="badge' + (/^(GET|POST|PUT|PATCH|DELETE)$/.test(b) ? ' m-' + b : '') + '">' + esc(b) + '</span>';
      }).join('');
      var method = (it.badges || []).filter(function (b) { return /^(GET|POST|PUT|PATCH|DELETE)$/.test(b); })[0];
      var a = h('a', { 'class': 'fd-sr-item', href: hrefOf(it) });
      a.innerHTML =
        '<div class="fd-sr-main">' +
          '<div class="fd-ph"></div>' +
          '<div class="fd-sr-title">' + mark(it.title, data.terms) + '</div>' +
          (it.sub ? '<div class="fd-sr-sub mono">' + mark(it.sub, data.terms) + '</div>' : '') +
          (it.snippet ? '<div class="fd-sr-snip">' + mark(it.snippet, data.terms) + '</div>' : '') +
          (badges ? '<div class="fd-sr-badges">' + badges + '</div>' : '') +
        '</div>' +
        '';
      var ph = $('.fd-ph', a);
      ph.appendChild(pageIcon(it.g === 'apis' ? 'api' : it.g));
      ph.appendChild(h('b', { text: P + label }));
      a.appendChild(thumbOf(it, method, label));
      return a;
    }

    function draw() {
      view.innerHTML = '';
      var groups = data.groups;
      var total = data.total;

      // 탭 — 전체와 메뉴(산출물)를 알약 탭으로 둔다
      var tabs = h('div', { 'class': 'fd-tabs', role: 'tablist' });
      function tab(key, label, n) {
        var b = h('button', { type: 'button', role: 'tab', 'aria-selected': String(state.g === key) }, [label, n == null ? null : h('span', { 'class': 'fd-tabn', text: String(n) })]);
        b.addEventListener('click', function () { setTab(key); });
        tabs.appendChild(b);
      }
      tab('', '전체', total);
      groups.forEach(function (g) { tab(g.key, g.label, g.list.length); });
      view.appendChild(tabs);

      var sortRow = h('div', { 'class': 'fd-sortrow' });
      sortRow.appendChild(h('span', { 'class': 'fd-sortpill', title: '원본 검색과 같은 순서 — 제목이 검색어와 같거나 검색어로 시작하면 위, 제목·경로에 든 낱말이 많을수록 위' }, ['관련도순']));
      sortRow.appendChild(h('span', { 'class': 'fd-srsum', html: '\'<b>' + esc(q) + '</b>\' 검색 결과 ' + total + '건' + (groups.length ? ' · 커뮤니티 ' + groups.length + '곳' : '') }));
      view.appendChild(sortRow);

      if (!total) {
        cw.hidden = true;
        view.appendChild(h('div', { 'class': 'fd-empty', html:
          '<div class="fd-empty-art" aria-hidden="true">?</div><h2>\'' + esc(q) + '\' 에 맞는 결과가 없다</h2>' +
          '<p>낱말을 줄이거나 다른 표기(한글·영문·코드)로 찾아 본다.</p>' }));
        return;
      }

      if (!state.g) {
        // 전체 — 메뉴 순서대로 커뮤니티마다 앞 몇 건과 '모두 보기'
        groups.forEach(function (g) {
          var sec = h('section', { 'class': 'fd-sr-group' });
          var head = h('div', { 'class': 'fd-sr-ghead' }, [pageIcon(g.key === 'apis' ? 'api' : g.key), h('b', { text: P + g.label }), h('span', { 'class': 'fd-tabn', text: g.list.length + '건' })]);
          sec.appendChild(head);
          g.list.slice(0, SEARCH_FIRST).forEach(function (it) { sec.appendChild(card(it, g.label)); });
          if (g.list.length > SEARCH_FIRST) {
            var more = h('button', { type: 'button', 'class': 'fd-act fd-sr-more' }, [P + g.label + ' 결과 ' + g.list.length + '건 모두 보기']);
            more.addEventListener('click', function () { setTab(g.key); });
            sec.appendChild(more);
          }
          view.appendChild(sec);
        });
      } else {
        var g = groups.filter(function (x) { return x.key === state.g; })[0];
        if (!g) { state.g = ''; draw(); return; }
        var list = h('div', { 'class': 'fd-sr-list' });
        g.list.slice(0, state.shown).forEach(function (it) { list.appendChild(card(it, g.label)); });
        view.appendChild(list);
        if (g.list.length > state.shown) {
          var more2 = h('button', { type: 'button', 'class': 'fd-btn fd-sr-next' }, ['더 보기 (' + (g.list.length - state.shown) + '건 남음)']);
          more2.addEventListener('click', function () { state.shown += SEARCH_PAGE; draw(); });
          view.appendChild(more2);
        }
      }

      cul.innerHTML = '';
      groups.forEach(function (gr) {
        var b = h('button', { type: 'button', 'aria-pressed': String(state.g === gr.key) }, [pageIcon(gr.key === 'apis' ? 'api' : gr.key), h('span', { text: P + gr.label }), h('span', { 'class': 'fd-n', text: gr.list.length + '건' })]);
        b.addEventListener('click', function () { setTab(state.g === gr.key ? '' : gr.key); });
        cul.appendChild(h('li', {}, [b]));
      });
      cw.hidden = !groups.length;
    }

    function ingest() {
      var gs = box._gs;
      if (!gs) {
        // 결과가 없거나 색인이 없을 때는 원본이 문장만 그린다
        var msg = $('.gs-empty', box);
        if (msg && !/읽는 중/.test(msg.textContent)) {
          if ($('.gs-head', box)) { data = { groups: [], total: 0, terms: [] }; draw(); }
          else view.innerHTML = '<div class="fd-empty"><h2>검색할 수 없다</h2><p>' + esc(msg.textContent) + '</p></div>';
          return true;
        }
        return false;
      }
      var order = ((window.DD_SEARCH_INDEX || {}).groups) || [];
      var groups = order.filter(function (g) { return gs.byGroup[g.key]; }).map(function (g) { return { key: g.key, label: g.label, list: gs.byGroup[g.key] }; });
      var total = groups.reduce(function (n, g) { return n + g.list.length; }, 0);
      data = { groups: groups, total: total, terms: gs.terms || [] };
      draw();
      return true;
    }

    if (!ingest()) {
      var mo = new MutationObserver(function () { if (ingest()) mo.disconnect(); });
      mo.observe(box, { childList: true, subtree: true });
    }
  }

  function copy(text, btn) {
    var label = btn.lastChild;
    var old = label.textContent;
    var done = function () { label.textContent = '복사됨'; setTimeout(function () { label.textContent = old; }, 1200); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done);
    else {
      var ta = h('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }
  }

  function run() {
    // 운영 매뉴얼 보기 영역(iframe) 안에서는 색만 입히고 틀은 바꾸지 않는다
    if (document.documentElement.classList.contains('ops-embed')) return;
    if (!document.documentElement.classList.contains('fd')) {
      // 문서형 — 틀은 그대로 두고 전환 버튼만 테마 옆에 붙인다
      var theme = $('#dd-theme');
      if (theme) theme.parentNode.insertBefore(modeButton(false), theme);
      return;
    }
    header();
    nav();
    if (isSearch) search(); else if (isApi) api(); else if (isOverview) overview(); else generic();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
