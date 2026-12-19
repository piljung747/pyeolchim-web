// 프론트 소스에서 실제로 쓰는 브레이크포인트를 찾는다 (스펙 0037 · ADR 0070). 파일 탐색과 판정이 전부이고 브라우저를 쓰지 않는다.
'use strict';
const fs = require('fs');
const path = require('path');

const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'out', 'coverage', 'storybook-static', '_workspace', 'public', '.turbo', 'e2e']);
const EXT = /\.(css|scss|sass|less|tsx?|jsx?|mjs|cjs|vue|svelte)$/;
const TW_DEFAULT = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };
const px = (n, unit) => Math.round(Number(n) * (unit === 'px' || !unit ? 1 : 16));

// min-width 로 환산한다: max-width:767 은 768 부터 바뀐다는 뜻이라 min-width:768 과 같은 경계다
function mediaWidths(text) {
  const out = [];
  for (const m of text.matchAll(/(min|max)-width\s*:\s*([\d.]+)(px|rem|em)/g)) {
    const v = px(m[2], m[3]);
    out.push(m[1] === 'min' ? v : v + 1);
  }
  for (const m of text.matchAll(/width\s*(>=|<=|>|<)\s*([\d.]+)(px|rem|em)/g)) {
    const v = px(m[2], m[3]);
    out.push(m[1] === '>=' || m[1] === '<' ? v : v + 1);
  }
  return out;
}

function pairs(block) {
  const out = [];
  for (const m of block.matchAll(/['"]?([A-Za-z0-9_-]+)['"]?\s*:\s*['"]?([\d.]+)(px|rem|em)?['"]?/g)) {
    const v = px(m[2], m[3]);
    if (v > 0) out.push([m[1], v]);
  }
  return out;
}

function walk(dir, files = [], depth = 0) {
  if (depth > 12) return files;
  let list;
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return files; }
  for (const d of list) {
    if (d.isDirectory()) { if (!SKIP.has(d.name) && !d.name.startsWith('.')) walk(path.join(dir, d.name), files, depth + 1); }
    else if (EXT.test(d.name) && !/\.(test|spec|stories|d)\.[a-z]+$/.test(d.name)) files.push(path.join(dir, d.name));
  }
  return files;
}

function detectBreakpoints(root) {
  const found = new Map();
  const add = (width, name, file, line, kind) => {
    if (!(width > 0)) return;
    if (!found.has(width)) found.set(width, { width, names: [], sources: [], custom: false });
    const b = found.get(width);
    if (name && !b.names.includes(name)) b.names.push(name);
    if (kind !== 'tailwind-default') b.custom = true;
    if (b.sources.length < 5) b.sources.push({ file, line, kind });
  };
  const lineOf = (text, i) => text.slice(0, i).split('\n').length;
  let tailwind = false, resetDefaults = false;
  const overridden = new Set(), used = new Set();
  const files = walk(root);
  try {
    const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
    if (/"tailwindcss"/.test(pkg)) tailwind = true;
  } catch (e) { /* 모노레포 앱 밖 루트이면 package.json 이 없을 수 있다 */ }
  for (const abs of files) {
    const rel = path.relative(root, abs).replace(/\\/g, '/');
    let t;
    try { t = fs.readFileSync(abs, 'utf8'); } catch (e) { continue; }
    if (t.length > 2000000) continue;
    const isCss = /\.(css|scss|sass|less)$/.test(rel);
    if (isCss && /@(import|plugin)\s+['"]tailwindcss|@theme\b|@tailwind\b/.test(t)) tailwind = true;
    if (/--breakpoint-\*\s*:\s*initial/.test(t)) resetDefaults = true;
    for (const m of t.matchAll(/--breakpoint-([A-Za-z0-9_-]+)\s*:\s*([\d.]+)(px|rem|em)/g)) {
      add(px(m[2], m[3]), m[1], rel, lineOf(t, m.index), 'tailwind-theme');
      overridden.add(m[1]);
      used.add(m[1]);
    }
    if (/^tailwind\.config\./.test(path.basename(rel))) {
      tailwind = true;
      const s = t.match(/screens\s*:\s*\{([\s\S]*?)\n?\s*\}\s*,?/);
      if (s) {
        if (!/extend\s*:\s*\{[\s\S]*screens\s*:/.test(t)) resetDefaults = true;
        for (const [n, v] of pairs(s[1])) { add(v, n, rel, lineOf(t, s.index), 'tailwind-config'); overridden.add(n); used.add(n); }
      }
    }
    for (const m of t.matchAll(/@media\b[^{]*\{/g)) {
      for (const v of mediaWidths(m[0])) add(v, null, rel, lineOf(t, m.index), 'media-query');
    }
    if (!isCss) {
      // matchMedia·useMediaQuery 인자와 상수 문자열. 미디어 쿼리 모양의 괄호 문자열만 본다: 스타일 객체의 minWidth 는 경계가 아니다
      for (const m of t.matchAll(/['"`]\s*(?:screen\s+and\s+)?\(\s*(?:min|max)-width\s*:\s*[\d.]+(?:px|rem|em)\s*\)/g)) {
        for (const v of mediaWidths(m[0])) add(v, null, rel, lineOf(t, m.index), 'media-string');
      }
      for (const m of t.matchAll(/breakpoints\s*:\s*\{\s*(?:values\s*:\s*\{)?([^{}]*)\}/g)) {
        for (const [n, v] of pairs(m[1])) add(v, n, rel, lineOf(t, m.index), 'ui-theme');
      }
      for (const m of t.matchAll(/\b(?:const|let|var|export const)\s+([A-Z][A-Z0-9_]*BREAKPOINTS?[A-Z0-9_]*|BREAKPOINT_[A-Z0-9_]+)\s*(?::[^=]+)?=\s*(\{[^}]*\}|[\d.]+)/g)) {
        if (m[2][0] === '{') for (const [n, v] of pairs(m[2])) add(v, n, rel, lineOf(t, m.index), 'constant');
        else add(Number(m[2]), m[1].replace(/_?BREAKPOINTS?_?/, '').toLowerCase() || null, rel, lineOf(t, m.index), 'constant');
      }
      for (const m of t.matchAll(/(?:^|[\s"'`])([a-z0-9]+):[a-z-!\[]/gm)) if (m[1] in TW_DEFAULT) used.add(m[1]);
    } else {
      for (const m of t.matchAll(/\$[\w-]*breakpoints?\s*:\s*\(([^)]*)\)/g)) {
        for (const [n, v] of pairs(m[1])) add(v, n, rel, lineOf(t, m.index), 'scss-map');
      }
    }
    for (const m of t.matchAll(/(min|max)-\[([\d.]+)(px|rem|em)\]:/g)) {
      const v = px(m[2], m[3]);
      add(m[1] === 'min' ? v : v + 1, null, rel, lineOf(t, m.index), 'tailwind-arbitrary');
    }
    // v4 의 @apply·클래스 안 min-* 변형은 위에서 잡고, 이름 변형(`tablet:`)은 테마 선언으로 이미 등록됐다
  }
  // 기본 Tailwind 값은 실제로 쓰인 변형만 넣는다. 안 쓰는 값까지 넣으면 경계 렌더가 낭비된다
  if (tailwind && !resetDefaults) {
    for (const [n, v] of Object.entries(TW_DEFAULT)) {
      if (!overridden.has(n) && used.has(n)) add(v, n, 'tailwindcss', 0, 'tailwind-default');
    }
  }
  return { root, tailwind, breakpoints: [...found.values()].sort((a, b) => a.width - b.width) };
}

// 프로젝트가 이름 붙인 경계를 먼저 본다. 기본 Tailwind 이름은 그다음이다
function tiers(bps) {
  const pick = (re, defaults) => {
    const named = bps.find((b) => b.custom && b.names.some((n) => re.test(n)));
    if (named) return named.width;
    const fallback = bps.find((b) => b.names.some((n) => defaults.includes(n)));
    return fallback ? fallback.width : null;
  };
  return { tablet: pick(/^(tablet|pad|tab)$/i, ['md']), desktop: pick(/^(desktop|pc|laptop)$/i, ['lg']) };
}

function adjustProfiles(base, bps) {
  const t = tiers(bps), out = {}, notes = [];
  for (const [name, vp] of Object.entries(base)) out[name] = { ...vp };
  const set = (name, width, why) => {
    if (out[name] && out[name].width !== width) { notes.push(`${name} ${out[name].width} → ${width}: ${why}`); out[name].width = width; }
  };
  if (t.desktop && out.desktop && out.desktop.width < t.desktop) set('desktop', t.desktop, `데스크톱 경계 ${t.desktop}px 아래라 데스크톱 레이아웃을 보지 못한다`);
  if (t.tablet && out.tablet) {
    if (out.tablet.width < t.tablet) set('tablet', t.tablet, `태블릿 경계 ${t.tablet}px 아래라 태블릿 레이아웃을 보지 못한다`);
    else if (t.desktop && out.tablet.width >= t.desktop) set('tablet', t.tablet, `데스크톱 경계 ${t.desktop}px 이상이라 태블릿 레이아웃을 보지 못한다`);
  }
  if (t.tablet && out.mobile && out.mobile.width >= t.tablet) set('mobile', t.tablet - 1, `태블릿 경계 ${t.tablet}px 이상이라 모바일 레이아웃을 보지 못한다`);
  return { profiles: out, tiers: t, notes };
}

module.exports = { detectBreakpoints, adjustProfiles, tiers, mediaWidths };
if (require.main === module) console.log(JSON.stringify(detectBreakpoints(process.argv[2] || '.'), null, 2));
