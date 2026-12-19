// 형상관리 및 배포 명세서 — 흐름도(.rel-diagram)를 번들 Mermaid 로 그린다. 테마를 바꾸면 다시 그린다 (스펙 0076)
(function () {
  'use strict';
  if (!window.mermaid) return;
  var dark = function () {
    var t = document.documentElement.getAttribute('data-theme');
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  var seq = 0;
  function renderAll() {
    window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark() ? 'dark' : 'default',
      flowchart: { htmlLabels: true, useMaxWidth: true } });
    document.querySelectorAll('.rel-diagram').forEach(function (fig) {
      var box = fig.querySelector('.diagram');
      var src = fig.querySelector('pre.mmd');
      if (!box || !src) return;
      window.mermaid.render('dd-rel-' + (++seq), src.textContent).then(function (r) {
        box.innerHTML = r.svg;
      }, function (err) {
        box.textContent = 'Mermaid 렌더 실패: ' + (err && err.message ? err.message : err);
        box.className = 'diagram note fail';
      });
    });
  }
  renderAll();
  new MutationObserver(renderAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
