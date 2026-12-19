// 운영 매뉴얼 — 문서 지도의 링크를 표 아래 보기 영역(iframe)에 띄우고, DB 변경 적용의 DDL 목록을 거른다 (스펙 0080)
// iframe 안 페이지와는 postMessage 로만 주고받는다 (assets/ops-embed.js). file:// 에서도 serve 에서도 같은 코드다.
(function () {
  'use strict';
  var map = document.getElementById('ops-map'), box = document.getElementById('ops-viewer');
  if (map && box) {
    var empty = document.getElementById('ops-empty'), frame = box.querySelector('iframe'),
        title = box.querySelector('.ops-viewer-bar b'), open = box.querySelector('.ops-open');
    var select = function (src, anchor, label, save) {
      map.querySelectorAll('tbody tr').forEach(function (tr) { tr.classList.toggle('sel', tr.getAttribute('data-row') === src); });
      map.querySelectorAll('a[data-view]').forEach(function (a) {
        a.classList.toggle('cur', a.getAttribute('data-view') === src && a.getAttribute('data-anchor') === anchor);
      });
      var href = src + (anchor ? '#' + anchor : '');
      title.textContent = label;
      open.href = href;
      box.hidden = false; empty.hidden = true;
      if (frame.getAttribute('data-src') === src) {
        frame.contentWindow.postMessage({ type: 'ops-embed-goto', anchor: anchor }, '*');
      } else {
        frame.setAttribute('data-src', src);
        frame.style.height = '600px';
        frame.src = href;
      }
      if (!anchor) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (save !== false) history.replaceState(null, '', '#view=' + encodeURIComponent(src) + (anchor ? '@' + encodeURIComponent(anchor) : ''));
    };
    var labelOf = function (a) {
      var tr = a.closest('tr'), name = tr && tr.querySelector('td:nth-child(2) a[data-view]');
      var base = name && name.getAttribute('data-view') === a.getAttribute('data-view') ? name.textContent : a.textContent;
      return base + (a.getAttribute('data-anchor') ? ' › ' + a.textContent : '');
    };
    map.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-view]');
      if (!a) return;
      e.preventDefault();
      select(a.getAttribute('data-view'), a.getAttribute('data-anchor'), labelOf(a));
    });
    box.querySelector('.ops-close').addEventListener('click', function () {
      box.hidden = true; empty.hidden = false; frame.removeAttribute('src'); frame.removeAttribute('data-src');
      map.querySelectorAll('tr.sel').forEach(function (tr) { tr.classList.remove('sel'); });
      map.querySelectorAll('a.cur').forEach(function (a) { a.classList.remove('cur'); });
      history.replaceState(null, '', location.pathname + location.search);
    });
    window.addEventListener('message', function (e) {
      if (e.source !== frame.contentWindow || !e.data) return;
      if (e.data.type === 'ops-embed-height') frame.style.height = Math.max(200, e.data.height) + 'px';
      if (e.data.type === 'ops-embed-scroll') {
        var top = frame.getBoundingClientRect().top + window.scrollY + e.data.top - 12;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
    // 새로고침·공유 — #view=<문서>@<절> 이면 그 문서를 연다
    var m = /^#view=([^@]+)(?:@(.+))?$/.exec(location.hash);
    if (m) {
      var src = decodeURIComponent(m[1]), anchor = m[2] ? decodeURIComponent(m[2]) : '';
      var found = null;
      map.querySelectorAll('a[data-view]').forEach(function (a) {
        if (a.getAttribute('data-view') !== src) return;
        if (a.getAttribute('data-anchor') === anchor) found = a;
        else if (!found) found = a;
      });
      if (found) select(src, anchor, labelOf(found), false);   // 표에 없는 주소는 열지 않는다
    }
  }

  var sel = document.getElementById('ops-ddl-svc'), chk = document.getElementById('ops-ddl-noundo');
  if (sel && chk) {
    var apply = function () {
      document.querySelectorAll('#ops-ddl tbody tr').forEach(function (tr) {
        var okSvc = !sel.value || tr.getAttribute('data-svc') === sel.value;
        var okUndo = !chk.checked || tr.getAttribute('data-noundo') === '1';
        tr.hidden = !(okSvc && okUndo);
      });
    };
    sel.addEventListener('change', apply);
    chk.addEventListener('change', apply);
  }
})();
