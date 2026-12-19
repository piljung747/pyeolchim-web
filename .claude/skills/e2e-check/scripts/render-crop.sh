#!/usr/bin/env bash
# 참조와 렌더의 같은 자리를 잘라 한 장으로 붙이거나, 낮은 기준으로 차이 영역을 다시 찾는다 — 대조의 보조 도구다.
# 디코딩은 대상 프로젝트의 Playwright 브라우저가 맡아 패키지를 설치하지 않는다 (스펙 0035). 판정하지 않는다.
#
# 사용법: render-crop.sh <프로젝트> <참조.png> <렌더.png> --box=<x,y,w,h> --out=<파일.png> [--zoom=<1~8>] [--dy=<렌더 세로 오프셋>]
#         render-crop.sh <프로젝트> <참조.png> <렌더.png> --scan [--tol=<값>]
#   --box   잘라낼 원본 좌표. 결과는 참조 위·렌더 아래다
#   --zoom  확대 배율 (기본 1). 픽셀을 보간하지 않아 모서리·선 굵기를 셀 수 있다
#   --dy    렌더를 이만큼 아래 줄에서 잘라 붙인다. 높이가 달라 밀린 구역을 맞춰 볼 때 쓴다 (--scan 이 값을 알려 준다)
#   --scan  전체 차이 영역의 좌표를 칸 평균색 변화가 큰 순으로 전부 출력한다 (--tol 기본 8).
#           폭이 같고 높이 차이가 64px 이하면 구역별 세로 오프셋을 맞춰 계산하고 그 오프셋도 출력한다. 좌표는 참조 기준이다
#
# 종료 코드: 0 완료 / 2 미실행(인자·이미지·배선 부족)
set -uo pipefail

LIB="$(cd "$(dirname "$0")" && pwd)/render-hints.cjs"
PROJ="${1:-}"; REF="${2:-}"; REN="${3:-}"
[ -n "$PROJ" ] && [ -f "$REF" ] && [ -f "$REN" ] || { echo "미실행: <프로젝트> <참조.png> <렌더.png> 가 필요하다" >&2; exit 2; }
shift 3
BOX=""; OUT=""; ZOOM=1; SCAN=0; TOL=8; DY=0
for a in "$@"; do
  case "$a" in
    --box=*)  BOX="${a#--box=}" ;;
    --out=*)  OUT="${a#--out=}" ;;
    --zoom=*) ZOOM="${a#--zoom=}" ;;
    --tol=*)  TOL="${a#--tol=}" ;;
    --dy=*)   DY="${a#--dy=}" ;;
    --scan)   SCAN=1 ;;
    *) echo "미실행: 알 수 없는 인자 — $a" >&2; exit 2 ;;
  esac
done
if [ "$SCAN" -eq 0 ]; then
  printf '%s' "$BOX" | grep -qE '^[0-9]+,[0-9]+,[0-9]+,[0-9]+$' || { echo "미실행: --box=<x,y,w,h> 또는 --scan 이 필요하다" >&2; exit 2; }
  [ -n "$OUT" ] || { echo "미실행: --out=<파일.png> 가 없다" >&2; exit 2; }
  printf '%s' "$ZOOM" | grep -qE '^[1-8]$' || { echo "미실행: --zoom 은 1~8 이다" >&2; exit 2; }
fi
printf '%s' "$DY" | grep -qE '^-?[0-9]+$' || { echo "미실행: --dy 는 정수다" >&2; exit 2; }
printf '%s' "$TOL" | grep -qE '^[0-9]+$' || { echo "미실행: --tol 은 숫자다" >&2; exit 2; }

MODS=""
for c in "$PROJ/node_modules" "$PROJ"/apps/*/node_modules "$PROJ/../../node_modules"; do
  [ -d "$c/@playwright/test" ] && MODS="$c" && break
done
[ -n "$MODS" ] || { echo "미실행: $PROJ 에 @playwright/test 가 없다 — 패키지를 새로 설치하지 말고 수동 대조로 적는다" >&2; exit 2; }

DRV="$(mktemp -d)/render-crop.cjs"
cat > "$DRV" <<'JS'
const fs = require('fs');
const { chromium } = require('@playwright/test');
const [lib, ref, ren, box, out, zoom, scan, tol, dy] = process.argv.slice(2);
const H = require(lib);
const uri = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 800, height: 600 } })).newPage();
  await page.setContent('<!doctype html><meta charset="utf-8">');
  await page.addScriptTag({ content: ['computeRegions', 'alignRows', 'alignedCanvas'].map((n) => `window.${n}=${H[n].toString()};`).join('') });
  await page.evaluate(async ({ a, c }) => {
    const load = (s) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => no(new Error('이미지 디코딩 실패')); m.src = s; });
    [window.imgA, window.imgB] = await Promise.all([load(a), load(c)]);
  }, { a: uri(ref), c: uri(ren) });
  if (scan === '1') {
    const P = { ...H.PARAMS, tol: Number(tol) };
    const r = await page.evaluate((P) => {
      const a = window.imgA, c = window.imgB;
      const w = a.naturalWidth, h = a.naturalHeight, rh = c.naturalHeight;
      if (w !== c.naturalWidth || Math.abs(h - rh) > P.maxHeightDelta) return null;
      const px = (m, mh) => { const v = document.createElement('canvas'); v.width = w; v.height = mh; const g = v.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0); return g.getImageData(0, 0, w, mh).data; };
      const pa = px(a, h);
      if (rh === h) return { regions: window.computeRegions(pa, px(c, h), w, h, P), offsets: null };
      const al = window.alignRows(pa, px(c, rh), w, h, rh, P);
      return { regions: window.computeRegions(pa, px(window.alignedCanvas(c, w, h, al.bands), h), w, h, P), offsets: al.bands };
    }, P);
    if (!r) { console.log(`폭이 다르거나 높이 차이가 ${P.maxHeightDelta}px 를 넘어 스캔하지 않는다`); await b.close(); process.exit(2); }
    if (r.offsets) {
      console.log('높이가 달라 구역별 세로 오프셋을 맞췄다. 좌표는 참조 기준이고 렌더 줄은 y+dy 다 (--box 에 --dy 로 준다)');
      r.offsets.forEach((s) => console.log(`y${s.y} ~ y${s.y + s.h}\tdy ${s.dy}`));
    }
    console.log(`영역 ${r.regions.length}건 (tol ${P.tol}). 판정이 아니라 읽을 곳 목록이다`);
    r.regions.forEach((x, i) => console.log(`${i + 1}\tx${x.x} y${x.y} ${x.w}x${x.h}\tpeak ${x.peak}`));
  } else {
    const [x, y, w, h] = box.split(',').map(Number), z = Number(zoom), sep = 8, oy = Number(dy);
    const d = await page.evaluate(({ x, y, w, h, z, sep, oy }) => {
      const t = document.createElement('canvas'); t.width = w * z; t.height = h * z * 2 + sep;
      const g = t.getContext('2d'); g.imageSmoothingEnabled = false;
      g.fillStyle = '#ff00ff'; g.fillRect(0, 0, t.width, t.height);
      g.drawImage(window.imgA, x, y, w, h, 0, 0, w * z, h * z);
      g.drawImage(window.imgB, x, y + oy, w, h, 0, h * z + sep, w * z, h * z);
      return t.toDataURL('image/png');
    }, { x, y, w, h, z, sep, oy });
    fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64'));
    console.log(`저장 ${out} (참조 위·렌더 아래, ${z}배)`);
  }
  await b.close();
})().catch((e) => { console.error('미실행: ' + String(e.message).split('\n')[0]); process.exit(2); });
JS
NODE_PATH="$MODS" node "$DRV" "$LIB" "$REF" "$REN" "$BOX" "$OUT" "$ZOOM" "$SCAN" "$TOL" "$DY"; rc=$?
rm -rf "$(dirname "$DRV")"
exit $rc
