// 시퀀스 뷰어 — 펼친 흐름의 보이는 보기만 번들 Mermaid 로 렌더하고, 보기 전환·확대·화면 맞춤·전체 화면·SVG 내보내기를 붙인다 (스펙 0047·0049)
(function () {
  'use strict';
  if (!window.mermaid) return;
  var dark = function () {
    var t = document.documentElement.getAttribute('data-theme');
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  // 원본 .mmd 는 밝은 테마의 영역 색을 쓴다. 어두운 테마에서는 같은 영역을 어두운 색으로 바꿔 그린다 — 글자 대비를 지키려는 것이다
  var DARK_BOX = { 'rgb(235,245,255)': 'rgb(30,42,66)', 'rgb(237,250,243)': 'rgb(24,48,36)',
    'rgb(243,243,240)': 'rgb(44,44,42)', 'rgb(245,238,252)': 'rgb(48,34,62)' };
  function themed(text) {
    if (!dark()) return text;
    return text.replace(/^(\s*box )(rgb\(\d+,\d+,\d+\))/gm, function (m, a, c) { return a + (DARK_BOX[c] || c); });
  }
  var seq = 0;
  function render(view, force) {
    var box = view.querySelector('.diagram');
    var src = view.querySelector('pre.mmd');
    if (!box || !src || (box.getAttribute('data-done') && !force)) return;
    window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark() ? 'dark' : 'default',
      sequence: { useMaxWidth: false, showSequenceNumbers: true } });
    window.mermaid.render('dd-m-' + (++seq), themed(src.textContent)).then(function (r) {
      box.innerHTML = r.svg;
      box.setAttribute('data-done', '1');
      box.setAttribute('data-zoom', '1');
    }, function (err) {
      box.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'note fail';
      p.textContent = 'Mermaid 렌더 실패: ' + (err && err.message ? err.message : err);
      box.appendChild(p);
    });
  }
  function visible(d) {
    return [].slice.call(d.querySelectorAll('.seq-view')).filter(function (v) { return !v.hidden; });
  }
  function zoom(view, z) {
    var box = view.querySelector('.diagram');
    var svg = box.querySelector('svg');
    if (!svg) return;
    z = Math.min(3, Math.max(0.2, z));
    box.setAttribute('data-zoom', String(z));
    // transform 은 레이아웃 크기를 바꾸지 않아 스크롤 영역이 따라오지 않는다 — 폭을 바꾼다
    var w = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width;
    if (w) { svg.style.width = (w * z) + 'px'; svg.style.height = 'auto'; svg.style.maxWidth = 'none'; }
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('details.flow').forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) visible(d).forEach(function (v) { render(v); }); });
      if (d.open) visible(d).forEach(function (v) { render(v); });
    });
    document.addEventListener('dd-theme', function () {
      document.querySelectorAll('details.flow[open]').forEach(function (d) {
        visible(d).forEach(function (v) { render(v, true); });
      });
      document.querySelectorAll('.seq-view .diagram[data-done]').forEach(function (b) {
        if (b.closest('.seq-view').hidden) b.removeAttribute('data-done');
      });
    });
    document.addEventListener('click', function (e) {
      var tab = e.target.closest && e.target.closest('[data-view-tab]');
      if (tab) {
        var d0 = tab.closest('details.flow');
        var want = tab.getAttribute('data-view-tab');
        d0.querySelectorAll('[data-view-tab]').forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
        d0.querySelectorAll('.seq-view').forEach(function (v) {
          v.hidden = v.getAttribute('data-view') !== want;
          if (!v.hidden) render(v);
        });
        return;
      }
      var b = e.target.closest && e.target.closest('[data-zoom-step],[data-svg],[data-fit],[data-full]');
      if (!b) return;
      var view = b.closest('.seq-view');
      var box = view.querySelector('.diagram');
      var svg = box.querySelector('svg');
      if (b.hasAttribute('data-full')) {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (view.requestFullscreen) view.requestFullscreen();
        return;
      }
      if (!svg) return;
      if (b.hasAttribute('data-svg')) {
        var blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = b.getAttribute('data-svg') + '.svg';
        document.body.appendChild(a); a.click(); a.remove();
        return;
      }
      if (b.hasAttribute('data-fit')) {
        var w = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width;
        if (w) zoom(view, (box.clientWidth - 8) / w);
        return;
      }
      var z = parseFloat(box.getAttribute('data-zoom') || '1');
      var step = b.getAttribute('data-zoom-step');
      zoom(view, step === '0' ? 1 : z + parseFloat(step));
    });
  });
})();
