// 소프트웨어 구성도 그림 틀(.ovfig) — 엔진이 그린 인라인 SVG 를 이동·확대하고, 크게 보기·SVG 저장과 draw.io 원본 내려받기를 붙인다 (스펙 0081·0115).
// 구성도 페이지와 산출물 개요(시스템 개요 절)가 함께 쓴다. 그림 안쪽은 테마와 관계없이 연회색 판 위에 그려져 있다.
(function () {
  'use strict';
  var mac = /Mac|iPhone|iPad/.test(navigator.platform);
  document.querySelectorAll('figure.ovfig').forEach(function (fig) {
    var svg = fig.querySelector('svg.ovsvg');
    if (!svg) return;
    var vp = svg.querySelector('.vp'), zv = fig.querySelector('[data-z]');
    var vb = svg.getAttribute('data-vb').split(' ').map(Number);
    var v = { k: 1, x: 0, y: 0 };
    // 사람이 확대·이동하기 전까지는 틀 크기가 바뀔 때마다 화면에 맞춘다 — 피드형이 그림을 다른 칸으로 옮기거나,
    // 접힌 영역·보기 영역 안에서 폭 0 으로 시작했다가 펼쳐질 때도 처음 화면이 맞춤이 되게 한다
    var touched = false;
    function apply() {
      vp.setAttribute('transform', 'translate(' + v.x + ',' + v.y + ') scale(' + v.k + ')');
      if (zv) zv.textContent = Math.round(v.k * 100) + '%';
    }
    // 처음 비율: 틀 안에 들어오도록 맞추되 1.5 배를 넘기지 않고 가운데에 둔다
    function fit() {
      var r = svg.getBoundingClientRect();
      if (!r.width) return;
      var k = Math.min((r.width - 24) / vb[2], (r.height - 24) / vb[3], 1.5);
      v = { k: k, x: (r.width - vb[2] * k) / 2 - vb[0] * k, y: (r.height - vb[3] * k) / 2 - vb[1] * k };
      apply();
    }
    function zoomAt(k2, mx, my) {
      touched = true;
      k2 = Math.min(4, Math.max(0.15, k2));
      v.x = mx - (mx - v.x) * k2 / v.k; v.y = my - (my - v.y) * k2 / v.k; v.k = k2; apply();
    }
    function zoomCenter(f) { var r = svg.getBoundingClientRect(); zoomAt(v.k * f, r.width / 2, r.height / 2); }
    // 본문에서는 그냥 휠이 페이지를 스크롤한다. 확대는 Ctrl(맥 ⌘) + 휠(트랙패드 핀치 포함)이고, 크게 보기에서는 그냥 휠로도 확대한다
    var hint = document.createElement('div'), hintTimer = null;
    hint.className = 'ovhint';
    hint.textContent = (mac ? '⌘' : 'Ctrl') + ' + 휠로 확대·축소 · 크게 보기에서는 휠만으로';
    fig.appendChild(hint);
    function showHint() {
      hint.classList.add('on'); clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { hint.classList.remove('on'); }, 1200);
    }
    svg.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey || fig.classList.contains('ovmax'))) { showHint(); return; }
      e.preventDefault();
      var r = svg.getBoundingClientRect();
      zoomAt(v.k * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    var pan = null;
    svg.addEventListener('pointerdown', function (e) {
      pan = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y };
      svg.classList.add('panning'); svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pan) return;
      touched = true;
      v.x = pan.vx + e.clientX - pan.x; v.y = pan.vy + e.clientY - pan.y; apply();
    });
    svg.addEventListener('pointerup', function () { pan = null; svg.classList.remove('panning'); });
    function refit() { touched = false; fit(); }
    svg.addEventListener('dblclick', refit);
    function on(sel, fn) { var b = fig.querySelector(sel); if (b) b.onclick = fn; }
    on('[data-zi]', function () { zoomCenter(1.25); });
    on('[data-zo]', function () { zoomCenter(0.8); });
    on('[data-fit]', refit);
    // SVG 저장: 화면 이동·확대를 뺀 원래 좌표의 SVG. 글자색·판이 SVG 안에 있어 어느 뷰어에서 열어도 같은 모양이다
    on('[data-dl]', function () {
      var c = svg.cloneNode(true);
      c.setAttribute('viewBox', vb.join(' ')); c.setAttribute('width', vb[2]); c.setAttribute('height', vb[3]);
      c.removeAttribute('data-vb'); c.classList.remove('panning');
      c.querySelector('.vp').removeAttribute('transform');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
      a.download = fig.getAttribute('data-file'); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    var maxBtn = fig.querySelector('[data-max]');
    function setMax(open) {
      fig.classList.toggle('ovmax', open);
      hint.classList.remove('on');
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (maxBtn) maxBtn.textContent = open ? '닫기 (Esc)' : '크게 보기';
      requestAnimationFrame(refit);
    }
    if (maxBtn) maxBtn.onclick = function () { setMax(!fig.classList.contains('ovmax')); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fig.classList.contains('ovmax')) setMax(false); });
    function autoFit() { if (!touched) fit(); }
    if (window.ResizeObserver) new ResizeObserver(autoFit).observe(svg);
    else window.addEventListener('resize', autoFit);
    window.addEventListener('load', autoFit);
    fit();
  });
  // draw.io 원본 내려받기: file:// 에서는 브라우저가 링크의 download 속성을 무시하고 파일을 문서로 연다.
  // 그래서 페이지에 실은 원본(drawio-src)으로 Blob 을 만들어 내려준다. 원본이 없으면 링크(href)가 그대로 동작한다 (스펙 0115)
  var dl = document.querySelector('#drawio-download a'), src = document.getElementById('drawio-src');
  if (dl && src) {
    dl.addEventListener('click', function (e) {
      e.preventDefault();
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([src.textContent], { type: 'application/xml' }));
      a.download = dl.getAttribute('download');
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }
})();
