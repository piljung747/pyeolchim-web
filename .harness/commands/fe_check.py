"""`harness fe-check` — 프론트 프로젝트를 빌드하고 계층·계약 규약을 기계적으로 판정한다.

사용법: fe-check [<프로젝트>] [--app=<앱>] [--no-build] [--json=<파일>]

종료 코드: 0 통과 / 1 결함 / 2 미실행(환경 문제)
  `1` 과 `2` 를 구분한다. 빌드 도구가 없는 것은 결함이 아니다.

--json=<파일>: 외부 오케스트레이터(Orca 등) 소비용 구조화 보고 — 백엔드 `check` 의
  report.json 대응물이다. 사람 출력은 그대로 두고 **파일로만** 쓴다. exit 2(미실행)
  경로는 판정 전에 끝나므로 보고 파일이 없다 — 파일 부재 + exit 2 = 미실행으로 읽는다.

여기서 잡는 것은 전부 **빌드가 통과하는데 틀린** 부류다. 타입체크로는 안 잡힌다.

이관 (ADR 0033 이관 순서 4 · 스펙 0012): 셸 `fe-check.sh` 를 **문자 단위로 같은 출력**으로
옮겼다. 동기는 언어가 아니라 실행 가능성이다 — bash 없는 환경에서 이 게이트가 통째로
죽었다(2026-08-30 실측: `WSL … execvpe(/bin/bash) failed`). 셸 `fe-check.sh` 는 런처다.

**판정 규칙은 바꾸지 않았다.** node 도 없애지 않았다 — `tsc` 와 권한 정규식 평가는
그대로 subprocess 로 부른다. 두 자리만 파이썬 표준 라이브러리로 대체했고 둘 다
셸이 bash 의 한계를 우회하려고 node 를 부르던 자리다:
  · `npm audit --json` 파싱 — 셸은 JSON 을 못 읽어 node 로 넘겼고, 그 과정에서
    console.log 의 ANSI 색 오염으로 **취약점이 있어도 통과**하던 결함을 겪었다.
    json.loads 는 그 오염 경로 자체가 없다. 판정식은 (high + critical) > 0 그대로다.
  · 파일 스캔(grep -r) — 같은 include/exclude 필터를 그대로 옮겼다.
권한 규칙 평가는 **JS 정규식 리터럴을 JS 의미로 평가**해야 하므로 node 로 남는다
(아래 `_RULE_EVAL_JS` — 요청자 확정: 블록이 하나뿐이라 파일 분리 대신 인라인).
"""

import copy
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from core import gate_ledger
from core.fsutil import target_root
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK
from core.tplrender import display_abs
from core.fe_rules import (  # noqa: F401 — 판정 재료는 security-check 와 공유한다 (ADR 0082)
    EXCL_DIRS, JS_SUF, TS_SUF, _COOKIE_TOKEN, _DOM_SINK, _STORAGE_TOKEN_KEY, _TOKEN_WORD,
    _NEXT_CONFIGS, _TOKEN_STORAGE, _UPPER_SNAKE, _drop_upper_snake, _marked, _read, _sec_scan, _strip_comments, _walk,
)

NAME = "fe-check"
HELP = "프론트 정적 판정 — 빌드·취약점·계층·계약·시각필드·권한·보안·lint·머지위험 (fe-check.sh 와 같은 출력)"

# 권한 규칙 평가 — **JS 정규식 리터럴을 JS 의미로** 평가해야 하므로 node 로 남는다.
# 셸 heredoc 의 바이트를 그대로 옮겼다 (재작성하면 판정이 바뀐다).
_RULE_EVAL_JS = r"""const fs = require('fs');
const [rulesFile, routesFile, allRoutesFile] = process.argv.slice(2);
const raw = fs.readFileSync(rulesFile, 'utf8');
// 먼저 주석을 걷어낸다 — 안 걷으면 **주석 처리된 규칙이 산 규칙으로 집계**돼,
// fail-open 을 잡는 유일한 판정이 죽은 코드 한 줄로 무력화된다 (FE 2차 완주 실측:
// `// TEMP: { pattern: … }` 주석 하나로 FAIL 이 통과로 바뀌었다).
// 문자열·템플릿·정규식 리터럴 안의 `//`·`/*` 는 주석이 아니므로 상태를 추적한다.
let src = '';
{
  let i = 0, mode = 'code', q = '', inClass = false;
  while (i < raw.length) {
    const c = raw[i], d = raw[i + 1];
    if (mode === 'code') {
      if (c === '/' && d === '/') { mode = 'line'; i += 2; continue; }
      if (c === '/' && d === '*') { mode = 'block'; i += 2; continue; }
      if (c === "'" || c === '"' || c === '`') { mode = 'str'; q = c; src += c; i++; continue; }
      if (c === '/') {
        // 직전 의미 문자가 값이면 나눗셈, 아니면 정규식 리터럴 시작이다
        const prev = src.replace(/\s+$/, '').slice(-1);
        if (!prev || '=:,([{!&|?;'.includes(prev)) { mode = 'regex'; inClass = false; }
      }
      src += c; i++; continue;
    }
    if (mode === 'line')  { if (c === '\n') { mode = 'code'; src += c; } i++; continue; }
    if (mode === 'block') { if (c === '*' && d === '/') { mode = 'code'; i += 2; } else i++; continue; }
    if (mode === 'str') {
      if (c === '\\') { src += c + (d || ''); i += 2; continue; }
      if (c === q || (c === '\n' && q !== '`')) mode = 'code';
      src += c; i++; continue;
    }
    // regex — 문자 클래스 안의 `/` 는 종결자가 아니다 (`[^/]+` 가 실제로 쓰인다)
    if (c === '\\') { src += c + (d || ''); i += 2; continue; }
    if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    else if ((c === '/' && !inClass) || c === '\n') mode = 'code';
    src += c; i++; continue;
  }
}
const pats = [...src.matchAll(/pattern:\s*\/((?:\\.|\[[^\]]*\]|[^/\\[])+)\/([a-z]*)/g)]
  .map(m => ({ src: m[1], re: new RegExp(m[1], m[2].replace('g', '')) }));
const routes = fs.readFileSync(routesFile, 'utf8').split('\n').filter(Boolean);
const unmatched = routes.filter(r => !pats.some(p => p.re.test(r)));
// 낡은 규칙 판정은 가드 밖까지 앱 전체 라우트로 한다 — 가드 밖 그룹의 PUBLIC 규칙
// (`(auth)/login`)도 대응 라우트가 있다 (이슈 #323).
const allRoutes = allRoutesFile
  ? fs.readFileSync(allRoutesFile, 'utf8').split('\n').filter(Boolean) : routes;
const unused = pats.filter(p => !allRoutes.some(r => p.re.test(r))).map(p => p.src);
console.log('RULES=' + pats.length);
console.log('UNMATCHED=' + unmatched.join(' '));
console.log('UNUSED=' + unused.join(' '));
"""


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=None, help="대상 프로젝트")
    p.add_argument("--app", default="", help="모노레포에서 판정할 앱")
    p.add_argument("--no-build", dest="do_build", action="store_false", default=True,
                   help="빌드·취약점 검사를 건너뛴다")
    p.add_argument("--json", metavar="파일", default="", dest="json_out", help="구조화 보고 출력 경로")
    return p


# ── 셸 관용구 이식 ──────────────────────────────────────────────────────

def _grep_l(base, pattern, suffixes, flags=0):
    """`grep -rlE` — 패턴을 품은 **파일 목록**."""
    rx = re.compile(pattern, flags)
    out = []
    for f in _walk(base, suffixes):
        if rx.search(_read(f)):
            out.append(f)
    return out


def _grep_n(base, pattern, suffixes, flags=0):
    """`grep -rnE` — `파일:줄번호:내용`."""
    rx = re.compile(pattern, flags)
    out = []
    for f in _walk(base, suffixes):
        for i, line in enumerate(_read(f).splitlines(), 1):
            if rx.search(line):
                out.append((f, i, line))
    return out


def _which(name):
    from shutil import which
    return which(name)


def _run(cmd, cwd=None, stdin=None):
    try:
        r = subprocess.run(cmd, cwd=cwd, input=stdin, capture_output=True,
                           encoding="utf-8", errors="replace")
        return r.returncode, (r.stdout or ""), (r.stderr or "")
    except OSError:
        return 127, "", ""


class Report:
    def __init__(self, app):
        self.npass = self.nfail = 0
        self.failed = ""
        self.checks = []      # (section, status, name, detail)
        self.section = "env"
        self.app = app
        self.shared_changed = []

    def ok(self, msg):
        print("  PASS  %s" % msg)
        self.npass += 1
        self.checks.append((self.section, "pass", msg, ""))

    def bad(self, msg, detail="", item=None):
        gate_ledger.fail_item(msg if item is None else item)   # 장부에 싣는 이름 (ADR h0143)
        print("  FAIL  %s" % msg)
        if detail:
            print("        %s" % detail)
        self.nfail += 1
        self.checks.append((self.section, "fail", msg, detail))
        self.failed += "\n    - %s" % msg

    def skip(self, msg):
        print("  SKIP  %s" % msg)
        self.checks.append((self.section, "skip", msg, ""))

    def write_json(self, path, code):
        gate_ledger.counts(self.npass, self.nfail)
        if not path:
            return
        def esc(s):
            s = s.replace("\\", "\\\\").replace('"', '\\"')
            return "".join(c for c in s if c not in "\n\r\t")
        risk = "HIGH" if self.shared_changed else "NONE"
        sc = ",".join('"%s"' % esc(f) for f in self.shared_changed)
        body = "".join(
            '\n    {"section":"%s","status":"%s","name":"%s","detail":"%s"},'
            % (esc(sec), st, esc(name), esc(detail))
            for sec, st, name, detail in self.checks)
        out = ('{\n  "tool": "fe-check",\n'
               '  "target": "%s",\n  "app": "%s",\n' % (esc(display_abs(Path.cwd())), esc(self.app)) +
               '  "pass": %d,\n  "fail": %d,\n' % (self.npass, self.nfail) +
               '  "merge_risk": { "level": "%s", "shared_changed": [%s] },\n' % (risk, sc) +
               '  "checks": [%s\n  ],\n' % body.rstrip(",") +
               '  "exit": %d\n}\n' % code)
        # 셸이 낸 JSON 과 바이트가 같아야 한다 — 텍스트 모드의 CRLF 변환을 끈다
        Path(path).write_text(out, encoding="utf-8", newline="\n")
        print()
        # 받은 인자를 그대로 찍는다 — 셸도 그랬다. Git Bash 아래에서는 `/c/…` 인자가
        # python 에 닿기 전에 `C:/…` 로 변환되므로 셸판과 **철자만** 달라지는데,
        # 코드로 되돌릴 수 없다(원래 인자를 볼 수 없다). cygpath 로 되돌리면 마운트
        # 테이블 때문에 `/tmp/…` 가 되어 더 멀어진다(실측). 보고서 **내용**은 같다.
        print("  보고  %s (--json)" % path)


# ── 본체 ────────────────────────────────────────────────────────────────


_DEFAULT_APP_RE = re.compile(r"^\|\s*기본 앱\s*\|\s*`?([^`|]*?)`?\s*\|", re.M)


def _default_app():
    """claude_docs/project.md 의 `| 기본 앱 | `<앱>` |` 행 — 없으면 빈 문자열 (이슈 #192)."""
    try:
        text = Path("claude_docs/project.md").read_text(encoding="utf-8")
    except OSError:
        return ""
    m = _DEFAULT_APP_RE.search(text)
    return m.group(1).strip() if m else ""


def gate(args):
    """게이트 장부 선언 (ADR h0140). 판정이면 (노드 id, 대상 경로), 판정하지 않는 호출이면 None."""
    return "fe-check", target_root(args)


def run(args):
    cwd = Path.cwd()
    json_out = args.json_out or ""
    if json_out and not re.match(r"^(/|[A-Za-z]:[/\\])", json_out):
        json_out = str(cwd / json_out)

    try:
        os.chdir(target_root(args))
    except OSError:
        print("오류: 대상 디렉토리 없음 — %s" % target_root(args), file=sys.stderr)
        return EXIT_ENVIRONMENT

    app = args.app or ""
    if Path("apps").is_dir():
        if not app:
            app = _default_app()
        if not app:
            entries = sorted(p.name for p in Path("apps").iterdir() if p.is_dir())
            if len(entries) != 1:
                # 알파벳 첫째 앱을 말없이 고르지 않는다 — 엉뚱한 앱을 판정해 통과로 남는다 (이슈 #192)
                print("미실행: 모노레포인데 판정할 앱을 모른다 — 알파벳 첫째 앱을 고르지 않는다 (이슈 #192).",
                      file=sys.stderr)
                print("        --app=<앱> 으로 지정하거나 claude_docs/project.md 에 '| 기본 앱 | `<앱>` |' "
                      "행을 둔다. 있는 앱: %s" % " ".join(entries), file=sys.stderr)
                return EXIT_ENVIRONMENT
            app = entries[0]
        base = "apps/%s" % app
        if not Path(base).is_dir():
            listing = " ".join(sorted(p.name for p in Path("apps").iterdir())) + " "
            print("오류: apps/%s 가 없다. 있는 앱: %s" % (app, listing), file=sys.stderr)
            return EXIT_ENVIRONMENT
    else:
        base, app = ".", "(루트)"
        # src/ 접두 단일 앱 — 실프로젝트 온보딩에서 만난 3번째 레이아웃.
        if (not Path("services").is_dir() and Path("src").is_dir()
                and (Path("src/app").is_dir() or Path("src/pages").is_dir()
                     or Path("src/services").is_dir())):
            base, app = "src", "(루트 — src/ 접두)"

    if not Path(base, "services").is_dir():
        print("미실행: %s/services 가 없다 — 이 골격의 프론트 프로젝트가 아니다" % base, file=sys.stderr)
        return EXIT_ENVIRONMENT

    rep = Report(app)
    print("== 프론트 검증: %s ==" % Path.cwd().name)
    print("   앱   : %s" % app)
    print("   기준 : claude_docs/conventions/frontend.md")
    print()

    _sec_build(rep, base, args.do_build)
    _sec_audit(rep, args.do_build)
    _sec_layers(rep, base)
    _sec_contract(rep, base)
    _sec_datetime(rep, base)
    _sec_figma_layout(rep, base)
    _sec_permission(rep, base)
    _sec_security(rep, base)
    _sec_lint(rep, base)
    _sec_merge_risk(rep, base)

    print()
    print("== 결과: 통과 %d / 실패 %d ==" % (rep.npass, rep.nfail))
    if rep.nfail > 0:
        print("실패 항목:%s" % rep.failed)
        print()
        print("전부 **빌드가 통과하는데 틀린** 부류다. 타입체크를 다시 돌려도 안 나온다.")
        rep.write_json(json_out, EXIT_FAILURE)
        return EXIT_FAILURE
    print("판정한 것은 전부 통과했다.")
    print()
    print("주의: 타입체크 통과 ≠ 계약 일치. types.ts 는 손으로 쓴 선언이라")
    print("      서버가 실제로 그 모양을 주는지는 **실호출로만** 확인된다.")
    rep.write_json(json_out, EXIT_OK)
    return EXIT_OK


def _sec_build(rep, base, do_build):
    rep.section = "build"
    print("-- 빌드 --")
    if not do_build:
        rep.skip("빌드 (--no-build)")
        return
    if not Path("package.json").is_file():
        rep.skip("빌드 (package.json 없음)")
        return
    tsc = ""
    for c in ("node_modules/.bin/tsc", "../../node_modules/.bin/tsc"):
        if os.access(c, os.X_OK) and Path(c).is_file():
            tsc = c
            break
    if not tsc:
        # 설치 명령은 lockfile 로 판정한다 — npm 프로젝트에 `yarn install` 을 시키면
        # lockfile 이 갈려 의존성이 조용히 달라진다.
        if Path("pnpm-lock.yaml").is_file():
            ins = "pnpm install"
        elif Path("yarn.lock").is_file():
            ins = "yarn install"
        else:
            ins = "npm install"
        rep.skip("타입체크 — node_modules 에 tsc 가 없다 (%s 필요). **통과로 세지 않는다**" % ins)
        return
    _, out, err = _run([tsc, "--noEmit", "-p", "tsconfig.json"])
    text = out + err
    errs = [l for l in text.splitlines() if re.search(r"error TS", l)]
    if not errs:
        rep.ok("타입체크 (오류 0)")
    else:
        rep.bad("타입 오류 %d 건" % len(errs), item="타입 오류", detail=" ".join(errs[:3]) + " ")


def _sec_audit(rep, do_build):
    # 버전 핀은 썩는다 — 값이 아니라 **검사**가 재발을 막는다. high 이상만 본다.
    print()
    rep.section = "audit"
    print("-- 의존성 취약점 --")
    if not do_build:
        rep.skip("취약점 검사 (--no-build)")
        return
    if not Path("package.json").is_file():
        rep.skip("취약점 검사 (package.json 없음)")
        return
    if not Path("package-lock.json").is_file():
        # audit 은 lockfile 기준이다. npm 외 lockfile 은 판정하지 않는다 —
        # 못 본 것을 통과로 세지 않고 수단을 알려준다.
        if Path("pnpm-lock.yaml").is_file():
            rep.skip("취약점 검사 (pnpm — 'pnpm audit --audit-level=high' 로 직접 확인)")
        elif Path("yarn.lock").is_file():
            rep.skip("취약점 검사 (yarn — 'yarn npm audit' 로 직접 확인)")
        else:
            rep.skip("취약점 검사 (lockfile 없음 — 설치 후 재실행)")
        return
    npm = _which("npm")
    if not npm or not _which("node"):
        rep.skip("취약점 검사 (npm/node 없음)")
        return
    # Windows 에서 npm 은 npm.cmd 라 이름만으로는 exec 되지 않는다 — 해석된 실경로로 부른다.
    # 그러지 않으면 OSError 가 나고 판정이 조용히 "실행 불가" 로 떨어진다 (A1 대조에서 적발).
    _, out, _e = _run([npm, "audit", "--json"])
    try:
        v = (json.loads(out).get("metadata") or {}).get("vulnerabilities") or {}
        hn = int(v.get("high", 0)) + int(v.get("critical", 0))
    except (ValueError, TypeError, AttributeError):
        # 레지스트리 접근 실패는 결함이 아니다 — 미실행으로 남긴다 (통과로 세지 않는다)
        rep.skip("취약점 검사 (npm audit 실행 불가 — 네트워크/레지스트리 확인)")
        return
    if hn > 0:
        rep.bad("high 이상 취약점 %d 건" % hn, "npm audit 로 상세 확인 — 핀 갱신 후 이 검사를 다시 돌린다", item="high 이상 취약점")
    else:
        rep.ok("의존성 high+ 취약점 0")


def _sec_layers(rep, base):
    # 화면 → 쿼리 훅 → 서비스 함수 → httpClient. 타입체크는 이걸 전혀 못 잡는다.
    print()
    rep.section = "layers"
    print("-- 계층 경계 --")
    hc = [f for f in _grep_l(base, r"from '@/shared/api'|from '\.\./shared/api'", TS_SUF)
          if "/services/" not in f and "/shared/api/" not in f][:5]
    if not hc:
        rep.ok("httpClient 을 services/ 밖에서 쓰지 않는다")
    else:
        rep.bad("httpClient 이 계층을 건너뛰어 쓰인다", " ".join(hc))

    # Route Handler 전면 금지 (ADR 0043) — 예외 없음. 인증·중계·BFF 어느 목적으로도
    # 두지 않는다 (세션 쿠키 만료는 BE 응답의 Set-Cookie 몫 — add-auth-feature.md §F).
    # 존재 자체가 결함이라 파일 실존으로 판정한다 — 종전의 경로 리터럴 판정 예외
    # (이슈 #54)와 catch-all PROXY_ALLOWLIST 보안 판정(이슈 #15)은 이 판정에 흡수됐다.
    handlers = [f for f in _walk(base, JS_SUF)
                if re.search(r"(^|/)app/api/.+/route\.[jt]sx?$", f)][:5]
    if not handlers:
        rep.ok("Route Handler(app/api/**) 를 두지 않는다")
    else:
        rep.bad("Route Handler 가 있다 — 전면 금지 (ADR 0043)",
                "%s · API 는 백엔드 직호출로, 세션 쿠키 만료는 BE 응답의 Set-Cookie 로, "
                "쿠버네티스 헬스체크는 public/ 정적 파일 httpGet 프로브로 "
                "(conventions/frontend.md Route Handler·BFF 절 · 쿠버네티스 프로브 절)" % " ".join(handlers))

    # 경로 리터럴 판정의 범위는 앱 코드(컴포넌트·훅·화면)다 — 규약과 같은 폭이다
    # (frontend.md services 절, 이슈 #54). e2e·테스트 파일은 상수를 경유하지 않고
    # 실경로로 실물을 검증하는 판정 재료라 리터럴이 위반이 아니다 — 상수화 처방은
    # 대상 저장소의 확정 판정(경로 상수를 만들지 않는다)을 깨는 실측이 있었다.
    # Route Handler 파일은 위 존재 판정이 통째로 잡으므로 여기서 겹쳐 세지 않는다.
    # 브라우저 BFF 경로(/api/v1/*)의 산재는 백엔드 경로와 같은 위반이다 — BFF 가
    # 금지된 뒤로는(ADR 0043) 그 접두 자체가 부를 곳 없는 경로다.
    def _pathlit_target(f):
        if re.search(r"(^|/)(e2e|__tests__)/", f) or re.search(r"\.(spec|test)\.[jt]sx?$", f):
            return False
        if re.search(r"/services/[^/]*/constants\.ts$", f):
            return False
        if re.search(r"(^|/)app/api/.+/route\.tsx?$", f):
            return False
        return True
    pathlit = [f for f in _grep_l(base, r"['\"](?:/api)?/v1/[a-z]", TS_SUF) if _pathlit_target(f)][:5]
    if not pathlit:
        rep.ok("API 경로 문자열이 constants.ts 에만 있다")
    else:
        rep.bad("경로 문자열이 constants.ts 밖에 있다", " ".join(pathlit))

    qklit = [f for f in _grep_l(base, r"queryKey: *\[", TS_SUF) if "query-key-factory" not in f][:5]
    if not qklit:
        rep.ok("쿼리 키를 factory 에서만 만든다")
    else:
        rep.bad("queryKey 배열 리터럴이 훅·화면에 있다", " ".join(qklit))


def _norm_paths(items):
    """셸 `tr -d "'\\`" | sed -E 's/\\$?\\{[^}]*\\}/{id}/g' | sort -u`.

    브라우저 BFF 접두 `/api/v1/*` 는 백엔드 공개 경로 `/v1/*` 와 같은 계약을
    가리킨다 — 벗겨서 대조한다(이슈 #6). 어느 쪽(코드·문서)이 BFF 형태를 적었든
    같은 정규형이 되도록 양쪽 모두 이 함수를 지난다. BFF 는 금지됐지만(ADR 0043)
    금지 이전 저장소의 장부를 읽는 호환으로 이 정규화는 남는다.
    """
    out = set()
    for s in items:
        s = s.replace("'", "").replace("`", "")
        s = re.sub(r"\$?\{[^}]*\}", "{id}", s)
        s = re.sub(r"^/api(?=/v1/)", "", s)
        if s:
            out.add(s)
    return sorted(out)


def _in_consume(text):
    """`## 이 저장소가 소비하는 계약` 절만. 셸이 awk 범위 패턴 대신 플래그를 쓴 이유와 같다."""
    lines, f, out = text.splitlines(), False, []
    for line in lines:
        if line.startswith("## 이 저장소가 소비하는 계약"):
            f = True
            continue
        if f and line.startswith("## "):
            f = False
        if f:
            out.append(line)
    return out


_INDIRECT_RX = re.compile(r"^`?\[간접 소비\]`?")


def _consume_rows(text):
    """소비 표 행마다 (첫 칸, 간접 소비 여부). 첫 칸(엔드포인트 열)만 계약이다 (이슈 #190).

    절의 모든 줄을 읽으면 각주·비고에 적은 경로와 취소선으로 남긴 삭제 행이 '등록된 소비'가
    되어, 코드가 안 쓰니 '표가 낡았다' FAIL 이 났다. 비고 칸의 `\\|` 는 칸 구분이 아니다.

    간접 소비는 비고 칸이 `[간접 소비]` 로 시작하는 행이다 (이슈 #405 · ADR h0108). 비고 칸은
    표 머리글의 `비고` 열이고, 머리글에 없으면 마지막 칸이다.
    """
    out, note_at = [], None
    for line in _in_consume(text):
        s = line.strip()
        if not s.startswith("|"):
            note_at = None
            continue
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", s[1:])]
        if cells and cells[-1] == "":
            cells.pop()
        if note_at is None:
            note_at = cells.index("비고") if "비고" in cells else -1
        note = cells[note_at] if cells and -len(cells) <= note_at < len(cells) else ""
        out.append((re.sub(r"~~.*?~~", "", cells[0] if cells else ""), bool(_INDIRECT_RX.match(note))))
    return out


def _cell_paths(cell):
    return re.findall(r"`(?:[A-Z]+ +)?((?:/api)?/v1/[A-Za-z0-9/_{}-]+)`", cell)


def _compose_paths(base):
    """단건 경로를 index.ts 에서 조립하는 코드베이스가 있다 — 상수를 되짚어 조립한다."""
    out = []
    sdir = Path(base, "services")
    if not sdir.is_dir():
        return out
    for svc in sorted(p for p in sdir.iterdir() if p.is_dir()):
        idx, const = svc / "index.ts", svc / "constants.ts"
        if not (idx.is_file() and const.is_file()):
            continue
        ctext = _strip_comments(_read(const))
        for m in re.findall(r"\$\{[A-Z0-9_]+_API\.[A-Z0-9_]+\}[A-Za-z0-9/_${}.-]*", _strip_comments(_read(idx))):
            key = re.sub(r"^\$\{[A-Z0-9_]+_API\.([A-Z0-9_]+)\}.*", r"\1", m)
            suffix = re.sub(r"^\$\{[^}]*\}", "", m)
            if not suffix:
                continue
            vm = re.search(r"^[ \t]*%s: *'([^']*)'" % re.escape(key), ctext, re.M)
            if vm:
                out.append(vm.group(1) + suffix)
    return out


def _code_paths(base):
    raw = []
    for c in sorted(Path(base, "services").glob("*/constants.ts")):
        # 주석을 걷고 스캔한다 (이슈 #17) — JSDoc 에 설명용으로 적은 경로가 '소비 중'이 되면
        # 없는 소비가 미등록 FAIL 을 만든다. 코드가 실제로 부르는 경로만 소비다.
        raw += re.findall(r"['`](?:/api)?/v1/[A-Za-z0-9/_{}$-]+['`]", _strip_comments(_read(c)))
    raw += _compose_paths(base)
    return _norm_paths(raw)


def _sec_contract(rep, base):
    # contracts.md 소비 표와 실제 constants.ts 를 **양방향** 대조한다.
    print()
    rep.section = "contract"
    print("-- 계약 경계 --")
    ct = Path("claude_docs/contracts.md")
    if not ct.is_file():
        rep.skip("계약 대조 — claude_docs/contracts.md 가 없다 (하네스 미설치?)")
        return
    code_paths = _code_paths(base)
    # 모노레포는 contracts.md 하나를 앱 전부가 함께 쓴다 — '표가 낡았다' 는 어느 앱도 안 쓰는
    # 행이다. 고른 앱만 보면 다른 앱의 소비 행이 전부 FAIL 이 되어 fe-check 가 늘 exit 1 이었다
    # (이슈 #143). 미등록 방향은 고른 앱 기준 그대로다.
    used_paths = code_paths
    if base.startswith("apps/"):
        used = set()
        for d in sorted(p for p in Path("apps").iterdir() if (p / "services").is_dir()):
            used.update(_code_paths(str(d).replace("\\", "/")))
        used_paths = sorted(used)

    # 간접 소비 행(서버 응답 URL 을 그대로 여는 경로)도 등록된 소비다 — 미등록 방향에서는
    # 다른 행과 같이 센다. 앱 코드에 경로가 없는 것이 정상이라 '표가 낡았다' 에서만 뺀다 (이슈 #405).
    doc_raw, indirect_raw = [], []
    for cell, indirect in _consume_rows(_read(ct)):
        paths = _cell_paths(cell)
        doc_raw += paths
        if indirect:
            indirect_raw += paths
    doc_paths = _norm_paths(doc_raw)
    indirect_paths = _norm_paths(indirect_raw)

    unreg = [p for p in code_paths if p not in doc_paths]
    stale = [p for p in doc_paths if p not in used_paths and p not in indirect_paths]
    # 표식이 면제 통로로 남지 않게, 앱 코드가 직접 쓰는 경로의 간접 표식은 낡은 표식이다.
    misuse = [p for p in indirect_paths if p in used_paths]

    if not code_paths:
        rep.skip("계약 대조 — services/ 에 엔드포인트가 없다")
    elif not unreg:
        rep.ok("소비 중인 엔드포인트가 전부 contracts.md 에 등록됨")
    else:
        rep.bad("소비 중인데 contracts.md 에 없다 — 계약 변경 통지를 못 받는다", " " + " ".join(unreg))
    if stale:
        scope = "어느 앱 코드도 안 쓴다" if base.startswith("apps/") else "코드가 안 쓴다"
        rep.bad("contracts.md 에 있으나 %s — 표가 낡았다" % scope, " " + " ".join(stale), item="contracts.md 에 있으나 코드가 안 쓴다 — 표가 낡았다")
    if misuse:
        rep.bad("contracts.md 에 [간접 소비] 로 표시했으나 앱 코드가 직접 쓴다 — 표식이 낡았다",
                " " + " ".join(misuse))

    unk = sum(1 for line in _in_consume(_read(ct)) if "| 미확인 |" in line)
    if unk > 0:
        rep.skip("contracts.md 에 제공자 '미확인' %d 건 — 사람이 채워야 통지 대상이 생긴다" % unk)


def _sec_datetime(rep, base):
    # 서버는 ISO 문자열로 준다. number 로 선언하면 컴파일은 통과하고 포맷이 깨진다.
    print()
    rep.section = "datetime"
    print("-- 시각 필드 --")
    hits = []
    for t in sorted(Path(base, "services").glob("*/types.ts")):
        for i, line in enumerate(_read(t).splitlines(), 1):
            if re.search(r"^\s+[a-z][a-zA-Z0-9]*(Dtm|Dt)\??: *(number|boolean)", line):
                hits.append("%s:%d:%s" % (str(t).replace("\\", "/"), i, line))
    hits = hits[:5]
    if not hits:
        rep.ok("*Dtm / *Dt 필드가 string 이다")
    else:
        rep.bad("시각 필드 타입이 string 이 아니다", " ".join(hits))


# Figma 프레임 좌표 이식 임계 — sticky·헤더 오프셋(두 자리~1xx px)은 정상 부류고
# 프레임 y좌표 이식은 그 위다. 높이는 모바일 프레임(667·740·812·1167 부류)만 잡고
# 카드·이미지의 수백 px 고정은 시각 값일 수 있어 두지 않는다 (ADR 0036 — 임계 재검토 조건 포함).
_TOP_PX_MIN = 200
_H_PX_MIN = 600
_COORD_RX = re.compile(r"(?<![\w-])(top|h)-\[(\d+)px\]")


def _coord_hit(line):
    for m in _COORD_RX.finditer(line):
        n = int(m.group(2))
        if (m.group(1) == "top" and n >= _TOP_PX_MIN) or (m.group(1) == "h" and n >= _H_PX_MIN):
            return True
    return False


def _sec_figma_layout(rep, base):
    # 프레임 크기 viewport 대조(render-shot)는 그 크기에 하드코딩된 레이아웃을
    # 정의상 통과시킨다 — 그래서 이 판정만은 정적이다 (ADR 0036, 이슈 #14).
    print()
    rep.section = "figma-layout"
    print("-- Figma 좌표 이식 --")
    hits = []
    for f in _walk(base, TS_SUF):
        text = _read(f)
        if "top-[" not in text and "h-[" not in text:
            continue
        prev = ""
        for i, line in enumerate(text.splitlines(), 1):
            if _coord_hit(line) and not _marked(line, "LAYOUT-OK") and not _marked(prev, "LAYOUT-OK"):
                hits.append("%s:%d" % (f, i))
            prev = line
    hits = hits[:5]
    if not hits:
        rep.ok("Figma 프레임 좌표 이식 없음 (top-[NNNpx]·h-[NNNpx] 레이아웃 고정)")
    else:
        rep.bad("Figma 프레임 좌표가 레이아웃에 박혀 있다 — 프레임 크기 밖 viewport 에서 깨진다",
                "%s · 하단 고정은 flex mt-auto/sticky·배경은 inset-0 (conventions/frontend.md "
                "Figma 재현 규칙 절, ADR 0036) · 의도한 고정이면 'LAYOUT-OK: 사유'" % " ".join(hits))


def _app_routes(base, roots):
    """roots 아래 page.tsx 를 URL 모양으로 — `(그룹)` 은 지우고 동적 세그먼트는 `x` 로 둔다."""
    routes = set()
    for p in (q for root in sorted(roots) for q in _walk(root, ("page.tsx",))):
        r = p[len("%s/app" % base):]
        r = r[:-len("/page.tsx")] if r.endswith("/page.tsx") else r
        r = re.sub(r"/\([^)]*\)", "", r)
        r = re.sub(r"/\[\.\.\.[^]]*\]", "/x", r)
        r = re.sub(r"/\[[^]]*\]", "/x", r)
        routes.add(r or "/")
    return routes


def _sec_permission(rep, base):
    # 라우트를 만들고 route-permission.ts 에 등록하지 않으면 **fail-open** 이다.
    print()
    rep.section = "permission"
    print("-- 권한 경계 --")
    guard = _grep_l("%s/app" % base, "PermissionGuard", (".tsx",))
    rules = _grep_l(base, "ROUTE_PERMISSION_RULES", (".ts",))[:1]
    if not guard or not rules:
        rep.skip("권한 대조 — 이 프로젝트에 PermissionGuard/route-permission 구조가 없다")
        return
    if not _which("node"):
        rep.skip("권한 대조 — node 가 없다 (정규식 평가에 필요). **통과로 세지 않는다**")
        return
    # 가드가 걸린 서브트리만 본다. 그룹 이름을 박지 않고 가드 파일 위치에서 역산한다.
    # 가드 파일 전부를 본다 — 첫 파일 하나만 보면 그룹이 둘일 때 나머지 그룹의 미등록이 빠지고,
    # 루트 `app/layout.tsx` 의 가드는 그룹 이름을 'layout.tsx' 로 읽어 라우트 0개로 통과했다 (이슈 #243).
    groots = set()
    for g in guard:
        rel = g[len("%s/app/" % base):] if g.startswith("%s/app/" % base) else g
        groots.add("%s/app" % base if "/" not in rel else "%s/app/%s" % (base, rel.split("/")[0]))
    if "%s/app" % base in groots:
        groots = {"%s/app" % base}
    # 미등록(fail-open) 판정은 가드 서브트리만, 낡은 규칙 판정은 앱 전체로 한다 (이슈 #323).
    routes = _app_routes(base, groots)
    all_routes = _app_routes(base, ["%s/app" % base])
    tmpdir = tempfile.mkdtemp()
    rt = Path(tmpdir, "routes.txt")
    art = Path(tmpdir, "all-routes.txt")
    js = Path(tmpdir, "rules.js")
    # newline 을 반드시 고정한다 — Windows 텍스트 모드는 CRLF 로 쓰고, node 는 LF 로
    # 쪼개 `/home` 뒤에 CR 이 붙은 문자열을 얻는다. 그러면 `^\/home\/?$` 가 전부 어긋나
    # **모든 라우트가 미등록(fail-open)** 으로 뒤집힌다 (A1 대조에서 적발 — CR 이
    # 터미널을 되감아 한 건처럼 보였다).
    rt.write_text("\n".join(sorted(routes)) + ("\n" if routes else ""),
                  encoding="utf-8", newline="\n")
    art.write_text("\n".join(sorted(all_routes)) + ("\n" if all_routes else ""),
                   encoding="utf-8", newline="\n")
    js.write_text(_RULE_EVAL_JS, encoding="utf-8", newline="\n")
    rc, out, err = _run(["node", str(js), rules[0], str(rt), str(art)])
    evaluated = (out + err) if rc == 0 else ""
    import shutil as _sh
    _sh.rmtree(tmpdir, ignore_errors=True)
    if not evaluated.strip():
        # SKIP 이 아니라 FAIL — 가드 구조가 실재하는데 규칙 판독이 안 되는 것은
        # **깨진 규칙 파일**이다. SKIP 으로 두면 규칙을 깨뜨리는 것이 FAIL 을 지우는 우회로가 된다.
        rep.bad("권한 규칙을 읽지 못했다 — 파일이 깨졌거나 형식이 바뀌었다",
                "%s · 가드 구조는 있는데 판정이 불가능한 상태다. 판정 불가는 통과가 아니다" % rules[0])
        return
    nrule = unmatch = unused = ""
    for line in evaluated.splitlines():
        if line.startswith("RULES="):
            nrule = line[len("RULES="):]
        elif line.startswith("UNMATCHED="):
            unmatch = line[len("UNMATCHED="):]
        elif line.startswith("UNUSED="):
            unused = line[len("UNUSED="):]
    if not unmatch:
        rep.ok("가드된 라우트가 전부 권한 규칙에 등록됨 (규칙 %s)" % nrule)
    else:
        rep.bad("권한 규칙이 없는 라우트 — 미등록은 검사 없이 열린다 (fail-open)",
                "%s · ID 미상이면 이 FAIL 을 남긴 채 담당에게 넘긴다(정상 상태) · "
                "의도한 공개면 PUBLIC 등록 (ADR 0007)" % unmatch)
    if unused:
        rep.skip("대응 라우트가 없는 권한 규칙 — 경로가 바뀌었는지 확인: %s" % unused)


def frame_header_state(root, base):
    """(next.config 경로 | None, "headers" | "marked" | "missing").

    install 갱신 보고가 같은 판정으로 이행 안내를 낸다 — 판정을 두 벌로 두지 않는다."""
    roots = [Path(root, base)] + ([Path(root)] if base == "src" else [])
    conf = next((r / n for r in roots for n in _NEXT_CONFIGS if (r / n).is_file()), None)
    if conf is None:
        return None, None
    text = _read(conf)
    if re.search(r"frame-ancestors|X-Frame-Options", _strip_comments(text), re.I):
        return conf, "headers"
    return conf, "marked" if _marked(text) else "missing"


def _sec_frame_headers(rep, base):
    """클릭재킹 방어 헤더 — 관리자 화면을 남의 iframe 에 넣지 못하게 한다 (이슈 #244).

    Next 프로젝트(next.config.*)만 본다. 헤더를 인그레스·프록시가 붙이는 배포면
    그 사실을 next.config 에 `SECURITY-OK: 사유` 로 남긴다."""
    conf, state = frame_header_state(".", base)
    if conf is None:
        rep.skip("보안 응답 헤더 — next.config 가 없다 (Next 프로젝트가 아니면 해당 없음)")
        return
    if state == "headers":
        rep.ok("클릭재킹 방어 헤더 (frame-ancestors / X-Frame-Options)")
    elif state == "marked":
        rep.ok("클릭재킹 방어 헤더 — next.config 밖에서 붙인다고 선언됨 (SECURITY-OK)")
    else:
        rep.bad("클릭재킹 방어 헤더가 없다 — 남의 페이지가 화면을 iframe 으로 감싸 버튼을 누르게 할 수 있다",
                "%s 의 headers() 에 Content-Security-Policy: frame-ancestors 'none' 과 "
                "X-Frame-Options: DENY 를 둔다 (conventions/security.md 화면 쪽). 인그레스가 붙이면 "
                "'SECURITY-OK: 사유' 로 남긴다" % conf.as_posix())


def _sec_security(rep, base):
    # 타입체크·빌드·E2E 가 전부 통과하는데 뚫리는 부류다.
    rep.section = "security"
    print()
    print("-- 보안 --")
    xss = _sec_scan(base, "dangerouslySetInnerHTML")
    if not xss:
        rep.ok("dangerouslySetInnerHTML 미사용 (XSS)")
    else:
        rep.bad("dangerouslySetInnerHTML — 서버·사용자 문자열이 HTML 로 실행된다",
                "%s · 정말 필요하면 새니타이저 도입이 별도 결정이고, 그 근거를 "
                "'SECURITY-OK: 사유' 로 남긴다" % " ".join(xss))
    sink = _sec_scan(base, _DOM_SINK, code_only=True, flags=0)
    if not sink:
        rep.ok("innerHTML·insertAdjacentHTML·document.write·eval·new Function 미사용 (XSS)")
    else:
        rep.bad("DOM 에 HTML 을 직접 넣거나 문자열을 코드로 실행한다 — React 의 이스케이프를 우회한다",
                "%s · 텍스트는 JSX 로 렌더하고 textContent 를 쓴다. 정말 필요하면 "
                "'SECURITY-OK: 사유' 로 남긴다" % " ".join(sink))
    star = _sec_scan(base, r"\bpostMessage\s*\(.*,\s*['\"`]\*['\"`]", code_only=True, flags=0)
    if not star:
        rep.ok("postMessage 대상 오리진을 '*' 로 두지 않는다")
    else:
        rep.bad("postMessage 대상 오리진이 '*' 다 — 어느 창이든 메시지를 받는다",
                "%s · 받을 오리진을 명시한다 (conventions/security.md 화면 쪽)" % " ".join(star))
    # 오류 코드 상수(REFRESH_TOKEN_REUSED 부류)는 걷고 본다 (이슈 #7) — 안내 메시지를
    # sessionStorage 에 두는 정상 코드가 값 선택 조건의 코드 문자열 때문에 오탐됐다.
    tok = _sec_scan(base, _TOKEN_STORAGE, drop=_drop_upper_snake)
    tok += [h for h in _sec_scan(base, _STORAGE_TOKEN_KEY) + _sec_scan(base, _COOKIE_TOKEN, code_only=True)
            if h not in tok]
    tok = tok[:5]
    if not tok:
        rep.ok("토큰을 localStorage/sessionStorage 에 두지 않는다")
    else:
        rep.bad("토큰류를 브라우저 저장소에 둔다 — XSS 로 읽힌다",
                "%s · 이 골격은 HttpOnly 쿠키 전제다 (conventions/security.md)" % " ".join(tok))
    _sec_frame_headers(rep, base)
    # catch-all 프록시의 PROXY_ALLOWLIST 판정(구 이슈 #15)은 여기 있었다 — Route
    # Handler 전면 금지(ADR 0043)로 존재 판정(계층 절)에 흡수되어 제거됐다. 허용
    # 목록이 있어도 Route Handler 자체가 결함이므로 더 약한 판정을 남기지 않는다.


def _sec_lint(rep, base):
    # 설정이 없는 저장소의 eslint-disable 은 아무것도 끄지 않는 채로 "lint 가 있다" 는 거짓 신호다.
    rep.section = "lint"
    print()
    print("-- lint 통로 --")
    cfg = ""
    for pat in ("eslint.config.*", ".eslintrc*"):
        for d in (".", base):
            found = sorted(Path(d).glob(pat))
            if found:
                cfg = str(found[0]).replace("\\", "/")
                break
        if cfg:
            break
    if cfg:
        rep.skip("eslint-disable 주석 — ESLint 설정이 있다 (%s — 판정은 lint 몫)" % cfg)
        return
    dead = ["%s:%d" % (f, i) for f, i, _l in _grep_n(base, "eslint-disable", JS_SUF)][:5]
    if not dead:
        rep.ok("eslint-disable 주석 없음 (ESLint 미배선 저장소)")
    else:
        rep.bad("ESLint 설정이 없는데 eslint-disable 주석이 있다 — 아무것도 끄지 않는 죽은 주석",
                "%s · 주석을 지운다. ESLint 를 들이기로 했으면 설정 + lint 스크립트를 함께 "
                "(conventions/frontend.md 검증 절)" % " ".join(dead))


def _sec_merge_risk(rep, base):
    # 백엔드 Mutation Guard 의 프론트 대응물. 차단하지 않고 표시한다 (ADR 0004).
    # PASS/FAIL 에 세지 않는다 — 위험 표시는 결함이 아니다.
    rep.section = "merge-risk"
    print()
    print("-- 병렬·머지 위험 --")
    rc, _o, _e = _run(["git", "rev-parse", "--is-inside-work-tree"])
    if rc != 0:
        rep.skip("병렬·머지 위험 — git 저장소가 아니다 (변경 판정 불가)")
        return
    shared = ["%s/shared/lib/query-key-factory.ts" % base, "claude_docs/contracts.md",
              "claude_docs/glossary.md", "%s/constants/routes.ts" % base,
              "%s/features/auth/route-permission.ts" % base]
    for s in shared:
        _rc, out, _e = _run(["git", "status", "--porcelain", "--", s])
        if out.strip():
            rep.shared_changed.append(s[2:] if s.startswith("./") else s)
    if rep.shared_changed:
        print("  HIGH  공유 등록 지점 변경 — 병렬 워크트리 머지 시 충돌 위험")
        print("        %s" % " ".join(rep.shared_changed))
        print("        차단 아님 — 이 워크트리를 후순위로 머지하고, 머지마다 재검증한다")
    else:
        print("  없음  공유 등록 지점 무변경 — 다른 워크트리와 독립 머지 가능")
