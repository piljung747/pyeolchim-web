// 테이블명세서 — 스키마 변경 이력 목록의 검색·필터·정렬·페이지와, 전체 목록에서 테이블별 이벤트로 가기 (스펙 0061)
// 목록은 펼칠 때 template 에서 붙는다(docs.js). 붙은 뒤에 초기화한다.
(function () {
  'use strict';
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  function rows(box) { return $$(':scope > .sh-items > [data-sh-row]', box); }

  function apply(box, keepPage) {
    var q = ($('[data-sh-q]', box) || {}).value || '';
    var type = ($('[data-sh-type]', box) || {}).value || '';
    var act = ($('[data-sh-action]', box) || {}).value || '';
    var from = ($('[data-sh-from]', box) || {}).value || '';
    var to = ($('[data-sh-to]', box) || {}).value || '';
    var old = (($('[data-sh-sort]', box) || {}).value || 'new') === 'old';
    q = q.trim().toLowerCase();
    var all = rows(box);
    var items = $('.sh-items', box);
    all.sort(function (a, b) { var d = (+a.getAttribute('data-i')) - (+b.getAttribute('data-i')); return old ? -d : d; });
    all.forEach(function (r) { items.appendChild(r); });
    var hit = all.filter(function (r) {
      var d = r.getAttribute('data-date') || '';
      return (!q || (r.getAttribute('data-search') || '').indexOf(q) >= 0) &&
        (!type || r.getAttribute('data-type') === type) &&
        (!act || r.getAttribute('data-action') === act) &&
        (!from || (d && d >= from)) && (!to || (d && d <= to));
    });
    var size = parseInt(box.getAttribute('data-size'), 10) || 10;
    var pages = Math.max(1, Math.ceil(hit.length / size));
    var pg = keepPage ? Math.min(+(box.getAttribute('data-page') || 0), pages - 1) : 0;
    box.setAttribute('data-page', pg);
    all.forEach(function (r) { r.hidden = true; });
    hit.slice(pg * size, pg * size + size).forEach(function (r) { r.hidden = false; });
    var c = $('[data-sh-count]', box);
    if (c) c.textContent = hit.length + ' / ' + all.length + '건';
    var nav = $('[data-sh-pager]', box);
    if (nav) {
      nav.innerHTML = '';
      if (pages > 1) {
        var mk = function (label, p, dis) {
          var b = document.createElement('button');
          b.type = 'button'; b.textContent = label; b.disabled = dis; b.setAttribute('data-sh-page', p);
          nav.appendChild(b);
        };
        mk('이전', pg - 1, pg === 0);
        var s = document.createElement('span'); s.className = 'sub'; s.textContent = (pg + 1) + ' / ' + pages; nav.appendChild(s);
        mk('다음', pg + 1, pg >= pages - 1);
      }
    }
  }

  function init(root) {
    $$('[data-sh]', root).forEach(function (box) {
      if (box.getAttribute('data-sh-ready')) return;
      box.setAttribute('data-sh-ready', '1');
      apply(box);
    });
  }

  document.addEventListener('input', function (e) {
    var box = e.target.closest && e.target.closest('[data-sh]');
    if (box && e.target.matches('[data-sh-q], [data-sh-from], [data-sh-to]')) apply(box);
  });
  document.addEventListener('change', function (e) {
    var box = e.target.closest && e.target.closest('[data-sh]');
    if (box && e.target.matches('select')) apply(box);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sh-page]');
    if (b) {
      var box = b.closest('[data-sh]');
      box.setAttribute('data-page', b.getAttribute('data-sh-page'));
      apply(box, true);
      return;
    }
    var a = e.target.closest && e.target.closest('a[data-sh-goto], a[data-sh-commit]');
    if (a) { e.preventDefault(); go(a.getAttribute('data-sh-table'), a.getAttribute('data-sh-goto'), a.getAttribute('data-sh-commit')); }
  });
  // 상세가 펼쳐져 template 이 붙은 뒤 목록을 초기화한다 (docs.js 의 toggle 처리 다음 차례)
  document.addEventListener('toggle', function (e) {
    if (e.target.open) setTimeout(function () { init(e.target); }, 0);
  }, true);

  // 전체 목록의 행 → 그 테이블을 펼치고, 이력 영역을 펼치고, 그 이벤트가 있는 페이지로 넘겨 연다
  // evId 가 없으면 그 테이블의 이력 목록을 q(커밋)로 걸러 보인다
  function go(tableId, evId, q) {
    var t = document.getElementById(tableId);
    if (!t) return;
    var dropped = document.getElementById('sh-dropped');
    if (dropped && dropped.contains(t)) dropped.open = true;
    t.open = true;
    $$('details[data-lazy]', t).forEach(function (d) { d.open = true; });
    var tries = 0;
    (function find() {
      if (!evId) {
        var wrap = $('.sh-wrap', t) || $('details[data-lazy]', t);
        var box = wrap && $('[data-sh]', wrap);
        if (!box) { if (++tries < 20) setTimeout(find, 50); return; }
        init(wrap);
        var qi = $('[data-sh-q]', box);
        if (qi) qi.value = q || '';
        apply(box);
        wrap.scrollIntoView({ block: 'start' });
        return;
      }
      var ev = document.getElementById(evId);
      if (!ev) { if (++tries < 20) setTimeout(find, 50); return; }
      $$('details[data-lazy]', t).forEach(function (d) { d.open = true; });
      var box = ev.closest('[data-sh]');
      if (box) {
        init(box.parentNode);
        $$('[data-sh-q], [data-sh-from], [data-sh-to]', box).forEach(function (i) { i.value = ''; });
        $$('select', box).forEach(function (s) { s.selectedIndex = 0; });
        apply(box);
        var size = parseInt(box.getAttribute('data-size'), 10) || 10;
        var idx = rows(box).indexOf(ev);
        box.setAttribute('data-page', Math.floor(idx / size));
        apply(box, true);
      }
      ev.open = true;
      ev.scrollIntoView({ block: 'center' });
      ev.classList.add('sh-hit');
      setTimeout(function () { ev.classList.remove('sh-hit'); }, 2000);
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); }); else init(document);
})();
