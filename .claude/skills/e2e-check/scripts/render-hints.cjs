// Figma 대조 힌트의 계산부 (스펙 0035 · ADR 0068). render-shot 드라이버가 부른다.
// 브라우저 없이 selftest 가 합성 버퍼로 돌릴 수 있게 PNG 디코딩·파일 쓰기와 분리했다.
// computeRegions 는 페이지 안에서도 돌므로 바깥 변수를 참조하지 않는다.
'use strict';

const PARAMS = { cell: 8, tol: 32, near: 1, minCellPx: 2, reach: 2, minRegionPx: 30, maxRegions: 12, pad: 24, maxEdge: 2000, sep: 8, maxCrops: 16, maxHeightDelta: 64, band: 64, maxShift: 32, sampleX: 4, sampleY: 2 };

// a·b: 같은 크기의 RGBA 바이트열. 차이 픽셀을 칸으로 모아 인접한 칸을 한 영역으로 묶는다.
// 칸 단위로 세는 이유: 픽셀 침식은 1px 테두리 차이까지 지운다. 낱점 하나만 있는 칸만 버린다.
function computeRegions(a, b, w, h, p) {
  const cols = Math.ceil(w / p.cell), rows = Math.ceil(h / p.cell);
  const counts = new Uint32Array(cols * rows);
  const signed = new Int32Array(cols * rows * 3);
  const same = (s, si, t, ti) => Math.abs(s[si] - t[ti]) <= p.tol && Math.abs(s[si + 1] - t[ti + 1]) <= p.tol && Math.abs(s[si + 2] - t[ti + 2]) <= p.tol;
  // 글자 렌더링 차이는 1px 안에서 같은 색을 찾을 수 있다. 픽셀 수로 순위를 매기면 이것이 상위를 차지해
  // 실제 차이가 상한 밖으로 밀렸다. 찾지 못하는 픽셀만 센다 (1px 어긋남은 심각도 경미와 같은 선이다)
  const nearby = (s, t, x, y) => {
    const si = (y * w + x) * 4;
    for (let ny = Math.max(0, y - p.near); ny <= Math.min(h - 1, y + p.near); ny++) {
      for (let nx = Math.max(0, x - p.near); nx <= Math.min(w - 1, x + p.near); nx++) {
        if (same(s, si, t, (ny * w + nx) * 4)) return true;
      }
    }
    return false;
  };
  for (let y = 0; y < h; y++) {
    const row = (y / p.cell | 0) * cols;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, c3 = (row + (x / p.cell | 0)) * 3;
      signed[c3] += a[i] - b[i]; signed[c3 + 1] += a[i + 1] - b[i + 1]; signed[c3 + 2] += a[i + 2] - b[i + 2];
      if (same(a, i, b, i)) continue;
      if (!nearby(a, b, x, y) || !nearby(b, a, x, y)) counts[row + (x / p.cell | 0)]++;
    }
  }
  // 순위는 칸 평균색의 차이로 매긴다. 글자 렌더링 차이는 칸 안에서 잉크 양이 비슷해 평균이 거의 그대로이고,
  // 누락·이동·색 변경은 평균이 바뀐다. 픽셀 수로 매기면 글자 많은 영역이 작은 실제 차이를 상한 밖으로 밀어낸다
  const area = p.cell * p.cell;
  const shift = (c) => Math.max(Math.abs(signed[c * 3]), Math.abs(signed[c * 3 + 1]), Math.abs(signed[c * 3 + 2])) / area;
  const seen = new Uint8Array(cols * rows);
  const regions = [];
  for (let s = 0; s < counts.length; s++) {
    if (seen[s] || counts[s] < p.minCellPx) continue;
    seen[s] = 1;
    const stack = [s];
    let px = 0, peak = 0, cx1 = cols, cy1 = rows, cx2 = -1, cy2 = -1;
    while (stack.length) {
      const c = stack.pop(), cx = c % cols, cy = c / cols | 0;
      px += counts[c];
      peak = Math.max(peak, shift(c));
      if (cx < cx1) cx1 = cx;
      if (cx > cx2) cx2 = cx;
      if (cy < cy1) cy1 = cy;
      if (cy > cy2) cy2 = cy;
      for (let ny = Math.max(0, cy - p.reach); ny <= Math.min(rows - 1, cy + p.reach); ny++) {
        for (let nx = Math.max(0, cx - p.reach); nx <= Math.min(cols - 1, cx + p.reach); nx++) {
          const n = ny * cols + nx;
          if (!seen[n] && counts[n] >= p.minCellPx) { seen[n] = 1; stack.push(n); }
        }
      }
    }
    if (px < p.minRegionPx) continue;
    const x = cx1 * p.cell, y = cy1 * p.cell;
    regions.push({ x, y, w: Math.min(w, (cx2 + 1) * p.cell) - x, h: Math.min(h, (cy2 + 1) * p.cell) - y, px, peak: Math.round(peak) });
  }
  return regions.sort((r1, r2) => r2.peak - r1.peak || r2.px - r1.px);
}

// 높이가 조금 다른 두 화면을 구역별 세로 오프셋으로 맞춘다. 축소하지 않고 줄을 옮기기만 한다.
// 한 구역의 높이 차이가 아래를 전부 밀어, 같은 좌표로 견주면 나머지 페이지 전체가 차이로 잡힌다.
// 내용이 없거나 실제로 다른 띠는 어느 오프셋도 맞지 않으므로 앞 띠의 값을 잇고, 어긋남이 절반 아래로 줄 때만 옮겨 탄다.
// 반환: 참조 기준 띠 목록 { y, h, dy } (참조 y 줄 = 렌더 y+dy 줄), 렌더에서 쓰이지 않은 줄 수
function alignRows(a, b, w, ha, hb, p) {
  const limit = p.maxShift + Math.abs(hb - ha);
  const differs = (ai, bi) => Math.abs(a[ai] - b[bi]) > p.tol || Math.abs(a[ai + 1] - b[bi + 1]) > p.tol || Math.abs(a[ai + 2] - b[bi + 2]) > p.tol;
  const cost = (y0, h, dy) => {
    let n = 0;
    for (let y = y0; y < y0 + h; y += p.sampleY) {
      const ry = y + dy;
      for (let x = 0; x < w; x += p.sampleX) {
        if (ry < 0 || ry >= hb || differs((y * w + x) * 4, (ry * w + x) * 4)) n++;
      }
    }
    return n;
  };
  const bands = [];
  let prev = 0;
  for (let y0 = 0; y0 < ha; y0 += p.band) {
    const h = Math.min(p.band, ha - y0);
    const samples = Math.ceil(h / p.sampleY) * Math.ceil(w / p.sampleX);
    let best = prev, bestCost = cost(y0, h, prev) * 0.5 - samples * 0.01;
    for (let dy = -limit; dy <= limit; dy++) {
      if (dy === prev) continue;
      const c = cost(y0, h, dy);
      if (c < bestCost || (c === bestCost && Math.abs(dy - prev) < Math.abs(best - prev))) { best = dy; bestCost = c; }
    }
    prev = best;
    const last = bands[bands.length - 1];
    if (last && last.dy === best) last.h += h;
    else bands.push({ y: y0, h, dy: best });
  }
  const used = new Uint8Array(hb);
  for (const s of bands) for (let y = Math.max(0, s.y + s.dy); y < Math.min(hb, s.y + s.dy + s.h); y++) used[y] = 1;
  return { bands, unusedRenderRows: used.reduce((n, v) => n + (v ? 0 : 1), 0) };
}

// 페이지 안에서만 돈다. 렌더를 참조 좌표로 옮긴 캔버스를 만든다. 렌더에 없는 줄은 분홍으로 남겨 차이로 잡히게 한다.
function alignedCanvas(img, w, ha, bands) {
  const t = document.createElement('canvas'); t.width = w; t.height = ha;
  const g = t.getContext('2d');
  g.fillStyle = '#ff00ff'; g.fillRect(0, 0, w, ha);
  for (const s of bands) g.drawImage(img, 0, s.y + s.dy, w, s.h, 0, s.y, w, s.h);
  return t;
}

// 참조 위·렌더 아래로 쌓은 크롭의 긴 변이 maxEdge 를 넘지 않게 나눈다. 축소는 하지 않는다.
function planCrops(regions, w, h, p) {
  const maxW = p.maxEdge, maxH = Math.floor((p.maxEdge - p.sep) / 2);
  const kept = regions.slice(0, p.maxRegions);
  let used = 0, omitted = 0;
  const out = kept.map((r, ri) => {
    const x1 = Math.max(0, r.x - p.pad), y1 = Math.max(0, r.y - p.pad);
    const x2 = Math.min(w, r.x + r.w + p.pad), y2 = Math.min(h, r.y + r.h + p.pad);
    const pieces = [];
    for (let y = y1; y < y2; y += maxH) {
      for (let x = x1; x < x2; x += maxW) {
        pieces.push({ x, y, w: Math.min(maxW, x2 - x), h: Math.min(maxH, y2 - y) });
      }
    }
    const id = String(ri + 1).padStart(2, '0');
    const crops = [];
    pieces.forEach((c, pi) => {
      if (used >= p.maxCrops) { omitted++; return; }
      used++;
      crops.push({ ...c, file: pieces.length > 1 ? `${id}-${pi + 1}.png` : `${id}.png` });
    });
    return { id, x: r.x, y: r.y, w: r.w, h: r.h, px: r.px, peak: r.peak, crops };
  });
  // 상한 밖 영역도 좌표는 남긴다. 측정에서 전체 건수만 있고 좌표가 없어 나머지를 찾아갈 수 없었다
  const others = regions.slice(p.maxRegions).map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h, peak: r.peak }));
  return { regions: out, others, total: regions.length, omittedCrops: omitted };
}

module.exports = { PARAMS, computeRegions, alignRows, alignedCanvas, planCrops };
