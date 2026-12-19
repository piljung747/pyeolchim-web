// 운영 매뉴얼 보기 영역(iframe) 안에서 열렸을 때만 동작한다. 단독으로 열면 아무것도 하지 않는다 (스펙 0080)
// head 에서 동기로 부른다 — 그래야 iframe 안에서 헤더·메뉴가 잠깐 보였다 사라지지 않는다.
// 부모와는 postMessage 로만 주고받는다: file:// 로 열면 크롬 계열은 파일끼리 다른 출처로 보아 부모가 contentDocument 를 읽지 못한다.
(function () {
  'use strict';
  if (window.self === window.top) return;
  document.documentElement.classList.add('ops-embed');
  function post(msg) { window.parent.postMessage(msg, '*'); }
  var last = 0;
  function height() {
    var h = document.documentElement.scrollHeight;
    if (Math.abs(h - last) > 2) { last = h; post({ type: 'ops-embed-height', height: h }); }
  }
  function goto(id) {
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    var d = el.closest('details');
    if (el.tagName === 'DETAILS') el.open = true; else if (d) d.open = true;
    height();
    post({ type: 'ops-embed-scroll', top: el.getBoundingClientRect().top + window.scrollY });
  }
  function hashId() { return decodeURIComponent(location.hash.replace(/^#/, '')); }
  document.addEventListener('DOMContentLoaded', function () {
    height();
    if (window.ResizeObserver) new ResizeObserver(height).observe(document.body);
    document.addEventListener('toggle', height, true);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      e.preventDefault();
      goto(decodeURIComponent(a.getAttribute('href').slice(1)));
    });
  });
  window.addEventListener('load', function () {
    height();
    goto(hashId());
    setTimeout(function () { height(); goto(hashId()); }, 700);   // 다이어그램이 늦게 그려지면 위치가 바뀐다
  });
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || e.data.type !== 'ops-embed-goto') return;
    if (e.data.anchor) goto(e.data.anchor); else post({ type: 'ops-embed-scroll', top: 0 });
  });
})();
