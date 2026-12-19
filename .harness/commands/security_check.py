"""`harness security-check` — Spring Boot·Next.js 애플리케이션 보안 검사 게이트 (ADR 0082, 스펙 0068).

사용법: security-check [<대상>] [--mode=changed|full|dependency|verify[,…]] [--base=<ref>]
                       [--out=<디렉토리>] [--triage=<파일>] [--registry] [--json=<파일>]
  changed     --base 이후(없으면 작업 트리) 바뀐 파일을 Semgrep·Gitleaks·하네스 규칙으로 본다 (기본)
  full        지원 스택의 애플리케이션 소스 전체를 같은 도구로 본다
  dependency  Maven·Gradle·npm·pnpm·yarn 의존성을 Trivy 로 본다. lockfile 없는 Gradle 은 임시
              init script 로 CycloneDX SBOM 을 만들어 `trivy sbom` 으로 본다 (대상 파일은 바꾸지 않는다)
  verify      직전 security-report.json 의 모드를 다시 돌려 직전 취약점마다 해소·잔존을 기록한다
  --out       산출물 디렉토리 (기본 docs/development-docs/security — 커밋 대상)
  --triage    판정 대장 (기본 <out>/triage.json — 사람이 확정한 확인됨·오탐)
  --registry  번들 규칙에 더해 Semgrep 레지스트리 팩을 쓴다 (네트워크 필요)
  --bench     정답을 아는 픽스처(기본 .harness/tests/fixtures/security/{spring,nextjs})를 full,dependency 로 돌려
              expected.json 과 대조하고 주제별·스택별 탐지율·오탐률을 _workspace/security-bench/result.json 에 쓴다.
              스택 결과가 탐지율 0.9 미만이거나 오탐률 0.2 초과면 1, 도구가 없어 못 돌면 2 (스펙 0072)

종료 코드: 0 PASS·WARN / 1 FAIL / 2 NOT_RUN(도구 없음·도구 실패·지원 스택 없음·대장 형식 오류).
FAIL 과 미실행이 함께 있으면 1 이 앞선다. 미실행은 통과로 세지 않는다.

FAIL 의 원천은 둘뿐이다 (ADR 0082 결정 1):
  ① 차단 정책 대상 탐지 중 대장에서 사람이 `오탐` 으로 확정하지 않은 것
     Trivy High 이상 + 수정 버전 있음 · Gitleaks(local·테스트 제외) · Semgrep `blocking: true`(ERROR)
     · 하네스 기존 규칙(core/security.py·core/fe_rules.py — 기존 게이트에서도 FAIL 이다)
  ② 대장에서 사람이 `확인됨` 으로 확정한 것
AI 리뷰어의 제안 파일(triage.proposed.json)은 판정에 쓰지 않는다 — 같은 코드·같은 대장이면 같은 판정이다.
형식만 검사해 보고서 `proposals` 에 적는다 (스펙 0070). 형식이 깨져도 판정과 종료 코드는 그대로다.

보고 산출물에 비밀정보 원문을 쓰지 않는다. Gitleaks 는 --redact 로 돌리고 그 탐지는 코드 발췌를
싣지 않으며, 다른 발췌도 시크릿 모양의 값을 가린다.

검사하지 않는 것: 컨테이너 이미지·IaC·클라우드·DB 서버 설정·다른 언어·실행 중 서비스(DAST).
"""

import contextlib
import copy
import datetime as _dt
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from core import gate_ledger
from core import fe_rules, security as be_rules, security_report
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK

NAME = "security-check"
HELP = "Spring Boot·Next.js 보안 검사 — Semgrep·Gitleaks·Trivy + 하네스 규칙, PASS/WARN/FAIL/NOT_RUN (ADR 0082)"

MODES = ("changed", "full", "dependency", "verify")
DEFAULT_OUT = "docs/development-docs/security"
REPORT = "security-report.json"
SARIF = "security-results.sarif"
GATE = "security-gate-result.json"
PROPOSED = "triage.proposed.json"
RULES_DIR = Path(__file__).resolve().parents[1] / "rules" / "security"
BENCH_DIR = Path(__file__).resolve().parents[1] / "tests" / "fixtures" / "security"
BENCH_STACKS = ("spring", "nextjs")
BENCH_MIN_DETECTION, BENCH_MAX_FALSE = 0.9, 0.2   # 요청자 확정 2026-11-12 — 주제별로 다르게 두지 않는다
REGISTRY = {"spring": ["p/java"], "nextjs": ["p/nextjs"]}
TOOL_TIMEOUT = 1800

SPRING_SUF = (".java", ".kt", ".yml", ".yaml", ".properties", ".xml")
EXCL_DIRS = set(fe_rules.EXCL_DIRS) | {".git", ".gradle", "build", "target", "out", "bin", ".idea",
                                       "docs", "claude_docs", ".claude", ".cursor", ".harness"}
# 다른 언어·프레임워크의 표지 파일 — 검사하지 않고 "지원하지 않는 대상" 으로 적는다
UNSUPPORTED_MARKERS = {"go.mod": "go", "requirements.txt": "python", "pyproject.toml": "python",
                       "setup.py": "python", "composer.json": "php", "Gemfile": "ruby",
                       "Cargo.toml": "rust", "mix.exs": "elixir"}
LOCKFILES = ("package-lock.json", "pnpm-lock.yaml", "yarn.lock", "pom.xml", "gradle.lockfile")

STATUS_CONFIRMED, STATUS_FALSE, STATUS_REVIEW = "확인됨", "오탐", "검토 필요"
SEV_ORDER = ["critical", "high", "medium", "low", "info"]

# Next 하네스 규칙 — fe-check 보안 절과 같은 패턴이다 (core/fe_rules.py 한 벌).
NEXT_RULES = [
    ("harness.next.dangerously-set-inner-html", "dangerouslySetInnerHTML", {}, "CWE-79", "A03",
     "dangerouslySetInnerHTML — 서버·사용자 문자열이 HTML 로 실행된다",
     "텍스트는 JSX 로 렌더한다. 정말 필요하면 새니타이저 도입을 따로 결정하고 'SECURITY-OK: 사유' 로 남긴다"),
    ("harness.next.dom-sink", fe_rules._DOM_SINK, {"code_only": True, "flags": 0}, "CWE-79", "A03",
     "DOM 에 HTML 을 직접 넣거나 문자열을 코드로 실행한다",
     "textContent 와 JSX 렌더를 쓴다"),
    ("harness.next.postmessage-wildcard", r"\bpostMessage\s*\(.*,\s*['\"`]\*['\"`]",
     {"code_only": True, "flags": 0}, "CWE-345", "A01",
     "postMessage 대상 오리진이 '*' 다", "받을 오리진을 명시한다"),
    ("harness.next.token-in-browser-storage", fe_rules._TOKEN_STORAGE,
     {"drop": fe_rules._drop_upper_snake}, "CWE-922", "A04",
     "토큰류를 브라우저 저장소에 둔다 — XSS 로 읽힌다", "HttpOnly 쿠키로 옮긴다"),
    ("harness.next.token-in-browser-storage", fe_rules._STORAGE_TOKEN_KEY, {}, "CWE-922", "A04",
     "토큰류를 브라우저 저장소에 둔다 — XSS 로 읽힌다", "HttpOnly 쿠키로 옮긴다"),
    ("harness.next.token-in-document-cookie", fe_rules._COOKIE_TOKEN, {"code_only": True}, "CWE-1004", "A05",
     "토큰을 document.cookie 로 둔다 — HttpOnly 가 아니다", "서버가 HttpOnly 쿠키로 발급한다"),
]
SPRING_RULES = {
    "sql": ("harness.spring.mybatis-dollar-binding", "CWE-89", "A03",
            "MyBatis 매퍼의 ${} — 값이 SQL 문자열이 된다",
            "#{} 로 바인딩한다. 컬럼명·정렬 방향이면 Java 쪽 허용 목록 대조 뒤 'SECURITY-OK: 사유' 로 남긴다"),
    "secret": ("harness.spring.hardcoded-secret", "CWE-798", "A07",
               "yml·properties 에 시크릿 값이 박혀 있다",
               "환경변수 ${VAR} 로 옮기고, 이미 커밋된 값은 키를 회전한다"),
}

_SECRETISH = re.compile(r"(?i)((?:secret|password|passwd|token|api[-_]?key|access[-_]?key|private[-_]?key|"
                        r"credential)[\w.-]*\s*[:=]\s*)(\S+)")
# 숫자와 글자가 섞인 긴 덩어리만 가린다 — 긴 클래스 이름(AuthenticationManagerBuilder)은 남긴다
_LONG_TOKEN = re.compile(r"(?=[A-Za-z0-9+/=_\-]*\d)(?=[A-Za-z0-9+/=_\-]*[A-Za-z])[A-Za-z0-9+/=_\-]{24,}")


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=".", help="대상 프로젝트 루트")
    p.add_argument("--mode", default="changed", help="changed|full|dependency|verify (쉼표로 여럿)")
    p.add_argument("--base", metavar="ref", default="", help="changed 모드의 변경 기준 (merge-base 이후)")
    p.add_argument("--out", metavar="디렉토리", default="", help="산출물 디렉토리 (기본 %s)" % DEFAULT_OUT)
    p.add_argument("--triage", metavar="파일", default="", help="판정 대장 (기본 <out>/triage.json)")
    p.add_argument("--registry", action="store_true", help="Semgrep 레지스트리 팩도 쓴다 (네트워크)")
    p.add_argument("--json", metavar="파일", default="", dest="json_out", help="판정기 공통 JSON 출력 경로")
    p.add_argument("--bench", nargs="?", const=str(BENCH_DIR), default="", metavar="디렉토리",
                   help="탐지 벤치마크 — 픽스처를 돌려 탐지율·오탐률을 잰다 (스펙 0072)")
    return p


# ── 실행 (테스트가 갈아끼운다) ──────────────────────────────────────────

def _which(name):
    return shutil.which(name)


def _exec(cmd, cwd=None, timeout=TOOL_TIMEOUT, env=None):
    """(rc, stdout, stderr). 실행 자체가 안 되면 rc 127. env 는 현재 환경 위에 덧씌운다."""
    try:
        r = subprocess.run(cmd, cwd=cwd, capture_output=True, encoding="utf-8", errors="replace",
                           timeout=timeout, env=dict(os.environ, **env) if env else None)
        return r.returncode, r.stdout or "", r.stderr or ""
    except (OSError, subprocess.TimeoutExpired) as e:
        return 127, "", str(e)


def _version(tool):
    rc, out, err = _exec([tool, "version" if Path(tool).stem.lower() == "gitleaks" else "--version"], timeout=60)
    text = (out or err).strip().splitlines()
    return text[0][:80] if rc == 0 and text else ""


# ── 스택 판정 ───────────────────────────────────────────────────────────

def _walk_dirs(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in EXCL_DIRS and not d.startswith("."))
        yield Path(dirpath), filenames


def _rel(root, p):
    return Path(p).resolve().relative_to(root).as_posix() if Path(p).resolve() != root else "."


def _is_spring_build(text):
    return "org.springframework.boot" in text or "spring-boot" in text


def _package_json(path):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def detect_targets(root):
    """(targets, unsupported). target = {stack, dir}; unsupported = {kind, dir, reason}."""
    root = Path(root).resolve()
    targets, unsupported = [], []
    spring_roots = []
    for d, files in _walk_dirs(root):
        fs = set(files)
        rel = _rel(root, d)
        if (fs & {"settings.gradle", "settings.gradle.kts", "pom.xml"}) and                 not any(_inside(rel, s) for s in spring_roots):
            if _spring_under(d):
                spring_roots.append(rel)
                targets.append({"stack": "spring", "dir": rel})
            else:
                unsupported.append({"kind": "jvm", "dir": rel, "reason": "Spring Boot 의존성이 없는 JVM 빌드"})
        if "package.json" in fs:
            pj = _package_json(d / "package.json") or {}
            deps = {**(pj.get("dependencies") or {}), **(pj.get("devDependencies") or {})}
            if "next" in deps:
                targets.append({"stack": "nextjs", "dir": rel})
            elif not pj.get("workspaces") and rel != "." and not (d / "pnpm-workspace.yaml").exists():
                unsupported.append({"kind": "javascript", "dir": rel, "reason": "Next.js 가 아닌 JS 패키지"})
        for marker, kind in UNSUPPORTED_MARKERS.items():
            if marker in fs:
                unsupported.append({"kind": kind, "dir": rel, "reason": "%s — 지원 스택 밖" % marker})
    return targets, unsupported


def _inside(rel, d):
    return d == "." or rel == d or rel.startswith(d + "/")


def _spring_under(d):
    for sub, files in _walk_dirs(d):
        for fn in ("build.gradle", "build.gradle.kts", "pom.xml"):
            if fn in files:
                try:
                    if _is_spring_build((sub / fn).read_text(encoding="utf-8", errors="ignore")):
                        return True
                except OSError:
                    pass
    return False


def _owner(targets, rel):
    """파일이 속한 가장 깊은 대상."""
    best = None
    for t in targets:
        d = t["dir"]
        if _inside(rel, d):
            if best is None or len(d) > len(best["dir"]) or best["dir"] == ".":
                best = t
    return best


def _files_of(root, targets, target):
    suf = SPRING_SUF if target["stack"] == "spring" else fe_rules.JS_SUF
    base = root / target["dir"]
    out = []
    for d, files in _walk_dirs(base):
        for fn in files:
            if fn.endswith(suf):
                rel = _rel(root, d / fn)
                if _owner(targets, rel) is target:
                    out.append(rel)
    return out


def _git(root, *args):
    rc, out, _ = _exec(["git", *args], cwd=str(root), timeout=120)
    return out if rc == 0 else None


# Semgrep 은 테스트 코드를 보지 않는다. 테스트의 DDL 문자열·e2e 의 fetch 는 공격 표면이 아닌데 실측(mnalist)에서
# SQL·SSRF 차단 탐지의 대부분이 여기서 났다. 테스트에 박은 시크릿은 Gitleaks 가 계속 본다.
_TEST_SOURCE = re.compile(r"(^|/)(src/test|e2e|__tests__|__mocks__|tests?)/|\.(spec|test|stories)\.[jt]sx?$")


def is_test_source(rel):
    return bool(_TEST_SOURCE.search(rel))


def changed_files(root, base):
    """(목록, 사유). 목록이 None 이면 변경분을 구하지 못했다."""
    if _git(root, "rev-parse", "--git-dir") is None:
        return None, "git 저장소가 아니다"
    ref = "HEAD"
    if base:
        mb = _git(root, "merge-base", base, "HEAD")
        if not mb:
            return None, "기준 %s 와의 merge-base 를 구하지 못했다" % base
        ref = mb.strip()
    diff = _git(root, "diff", "--name-only", ref)
    untracked = _git(root, "ls-files", "--others", "--exclude-standard")
    if diff is None or untracked is None:
        return None, "git diff 실패"
    names = sorted({n.strip() for n in (diff + "\n" + untracked).splitlines() if n.strip()})
    return [n for n in names if (root / n).is_file()], ""


# ── 정규화 ──────────────────────────────────────────────────────────────

def mask(text):
    text = _SECRETISH.sub(lambda m: m.group(1) + "****", text)
    return _LONG_TOKEN.sub("****", text)


def _line(root, rel, n):
    try:
        lines = (root / rel).read_text(encoding="utf-8", errors="replace").splitlines()
        return lines[n - 1] if 0 < n <= len(lines) else ""
    except OSError:
        return ""


def _ledger_item(f):
    """장부에 싣는 실패 항목의 이름 (ADR h0143): 도구와 규칙 식별자다. 파일·줄·제목은 넣지 않는다.

    의존성 취약점의 식별자는 대상 저장소가 쓰는 의존성을 드러내므로 한 이름으로 묶는다. Trivy 의 규칙은
    전부 취약점 식별자이고 접두가 여럿이라(CVE·GHSA·GO·RUSTSEC·NSWG …) 도구로 가른다.
    """
    tool = ",".join(f.get("tools") or [])
    rule = str(f.get("rule") or "")
    if "trivy" in (f.get("tools") or []) or re.match(r"(?i)(CVE|GHSA|PYSEC|OSV)-", rule):
        rule = "취약한 의존성"
    return "%s: %s" % (tool, rule)


def fingerprint(*parts):
    return hashlib.sha256("|".join(re.sub(r"\s+", " ", str(p)).strip() for p in parts).encode("utf-8")).hexdigest()[:16]


def finding(stack, target, tool, rule, severity, policy, path, line, title, cause, recommendation,
            cwe="", owasp="", code="", snippet=True, extra=None, fp_extra=""):
    norm = code if code else ""
    return {
        "id": fingerprint(tool, rule, path, norm or line, fp_extra),
        "stack": stack, "target": target, "tools": [tool], "rule": rule,
        "category": {"cwe": cwe, "owasp": owasp}, "title": title, "severity": severity,
        "policy": policy, "file": path, "line": line,
        "snippet": mask(code.strip())[:200] if (snippet and code) else "",
        "cause": cause, "recommendation": recommendation,
        "status": "미판정", "triage": None, "verification": None, "extra": extra or {},
    }


# ── 도구 ────────────────────────────────────────────────────────────────

class Run:
    def __init__(self):
        self.findings, self.steps, self.tools = [], [], {}

    def step(self, stack, target, tool, status, detail):
        self.steps.append({"stack": stack, "target": target, "tool": tool, "status": status, "detail": detail})


def _need(run, name, stack, target):
    exe = _which(name)
    if not exe:
        run.step(stack, target, name, "not_run", "%s 가 PATH 에 없다 — %s" % (name, INSTALL[name]))
        return None
    if name not in run.tools:
        run.tools[name] = _version(exe)
    return exe


INSTALL = {
    "semgrep": "설치: pip install semgrep (Windows 는 pip 의 Scripts 폴더를 PATH 에 넣는다)",
    "gitleaks": "설치: winget install Gitleaks.Gitleaks 또는 https://github.com/gitleaks/gitleaks/releases",
    "trivy": "설치: winget install AquaSecurity.Trivy 또는 https://trivy.dev",
    "gradle": "gradlew 가 없다 — lockfile 없는 Gradle 의존성은 SBOM 을 만들 수 없다",
}


def _chunks(items, size=200):
    for i in range(0, len(items), size):
        yield items[i:i + size]


def run_harness_rules(run, root, t, files):
    stack, tdir = t["stack"], t["dir"]
    if stack == "spring":
        for f in be_rules.scan_paths(root, files):
            rid, cwe, owasp, title, rec = SPRING_RULES[f["kind"]]
            code = _line(root, f["path"], f["line"])
            run.findings.append(finding(stack, tdir, "harness", rid, "high", "block", f["path"], f["line"],
                                        title, title, rec, cwe, owasp, code, snippet=f["kind"] != "secret"))
        run.step(stack, tdir, "harness", "ok", "매퍼 바인딩·yml 시크릿 (core/security.py)")
        return
    wanted = set(files)
    cwd = os.getcwd()
    os.chdir(root)
    try:
        for rid, pat, kw, cwe, owasp, title, rec in NEXT_RULES:
            for hit in fe_rules._sec_scan(tdir, pat, limit=None, **kw):
                path, _, ln = hit.rpartition(":")
                path = path[2:] if path.startswith("./") else path
                if path not in wanted:
                    continue
                code = _line(root, path, int(ln))
                run.findings.append(finding(stack, tdir, "harness", rid, "high", "block", path, int(ln),
                                            title, title, rec, cwe, owasp, code))
    finally:
        os.chdir(cwd)
    run.step(stack, tdir, "harness", "ok", "XSS 싱크·postMessage·토큰 저장 (core/fe_rules.py)")


_SEV_SEMGREP = {"ERROR": "high", "WARNING": "medium", "INFO": "low"}


def rule_id(check_id):
    """번들 규칙의 check_id 에서 설정 경로 접두어를 걷는다. 접두어는 실행 위치마다 달라 지문이 흔들린다."""
    last = check_id.rsplit(".", 1)[-1]
    return last if last.startswith(("spring-", "next-")) else check_id


def run_semgrep(run, root, t, files, registry):
    stack, tdir = t["stack"], t["dir"]
    rules = RULES_DIR / stack
    configs = [str(rules)] if rules.is_dir() and any(rules.glob("*.y*ml")) else []
    if registry:
        configs += REGISTRY[stack]
    if not configs:
        run.step(stack, tdir, "semgrep", "not_run", "번들 규칙이 없다 — %s (스펙 0069)" % rules.as_posix())
        return
    exe = _need(run, "semgrep", stack, tdir)
    if not exe or not files:
        if exe:
            run.step(stack, tdir, "semgrep", "ok", "볼 파일 없음")
        return
    results, parse_errors = [], 0
    with tempfile.TemporaryDirectory() as tmp:
        # Windows 실측: 한국어 규칙 파일을 cp949 로 읽다 죽고, 사용자 홈의 설정 파일 쓰기가 막히면 실행이 끊긴다
        env = {"PYTHONUTF8": "1", "SEMGREP_SETTINGS_FILE": str(Path(tmp) / "settings.yml"),
               "SEMGREP_LOG_FILE": str(Path(tmp) / "semgrep.log"),
               "SEMGREP_VERSION_CACHE_PATH": str(Path(tmp) / "version")}
        for chunk in _chunks(files):
            # nosemgrep 주석은 사유도 확정자도 없는 면제라 끈다. 예외는 판정 대장으로만 확정한다 (ADR 0082)
            cmd = [exe, "scan", "--json", "--metrics=off", "--disable-version-check", "--quiet", "--disable-nosem"]
            for c in configs:
                cmd += ["--config", c]
            rc, out, err = _exec(cmd + chunk, cwd=str(root), env=env)
            try:
                data = json.loads(out)
            except ValueError:
                run.step(stack, tdir, "semgrep", "not_run", "출력 해석 실패 (rc %d) %s" % (rc, err.strip()[:160]))
                return
            if rc not in (0, 1):
                run.step(stack, tdir, "semgrep", "not_run", "실행 실패 (rc %d) %s" % (rc, str(data.get("errors"))[:160]))
                return
            results += data.get("results") or []
            parse_errors += len(data.get("errors") or [])
    for r in results:
        extra = r.get("extra") or {}
        meta = extra.get("metadata") or {}
        sev = (extra.get("severity") or "").upper()
        path = Path(r.get("path", "")).as_posix()
        ln = int((r.get("start") or {}).get("line") or 0)
        blocking = meta.get("blocking") is True
        policy = "block" if blocking and sev == "ERROR" else "review"
        code = _line(root, path, ln)
        cwe = meta.get("cwe")
        owasp = meta.get("owasp")
        f = finding(stack, tdir, "semgrep", rule_id(r.get("check_id", "")), _SEV_SEMGREP.get(sev, "low"), policy, path, ln,
                    (extra.get("message") or "").split("\n")[0][:160], extra.get("message") or "",
                    meta.get("fix") or meta.get("recommendation") or "", ", ".join(cwe) if isinstance(cwe, list) else (cwe or ""),
                    ", ".join(owasp) if isinstance(owasp, list) else (owasp or ""), code,
                    extra={"basis": meta.get("basis", ""), "asvs": meta.get("asvs", "")})
        if blocking and sev != "ERROR":
            f["extra"]["rule_error"] = "blocking: true 는 심각도 ERROR 규칙에만 둔다 (ADR 0082)"
        run.findings.append(f)
    run.step(stack, tdir, "semgrep", "ok", "%d파일 · 규칙 %s%s" % (
        len(files), ", ".join(Path(c).name for c in configs),
        " · 해석 못 한 파일 %d (부분 검사)" % parse_errors if parse_errors else ""))


# 기본 규칙에 더해 의존성·빌드 산출물 경로를 건너뛴다. 우리 코드가 아니고, 실측에서 시간 대부분이 여기서 났다.
# 대상 저장소의 .gitleaks.toml 은 쓰지 않는다: 판정 기준은 대상마다 같아야 한다.
_GITLEAKS_CONF = r"""[extend]
useDefault = true

[allowlist]
description = "harness security-check: dependencies and build outputs"
paths = ['(^|[\\/])(node_modules|\.next|dist|build|out|target|\.turbo|storybook-static|_workspace|_workspace_prev|\.gradle)([\\/]|$)']
"""


def run_gitleaks(run, root, t, files):
    stack, tdir = t["stack"], t["dir"]
    exe = _need(run, "gitleaks", stack, tdir)
    if not exe:
        return
    if not files:
        run.step(stack, tdir, "gitleaks", "ok", "볼 파일 없음")
        return
    wanted = set(files)
    with tempfile.TemporaryDirectory() as tmp:
        rep = Path(tmp) / "gitleaks.json"
        conf = Path(tmp) / "gitleaks.toml"
        conf.write_text(_GITLEAKS_CONF, encoding="utf-8")
        cmd = [exe, "dir", str(root / tdir), "--config", str(conf),
               "--report-format", "json", "--report-path", str(rep),
               "--redact", "--no-banner", "--exit-code", "0", "--log-level", "error"]
        rc, out, err = _exec(cmd, cwd=str(root))
        if rc != 0 or not rep.is_file():
            run.step(stack, tdir, "gitleaks", "not_run", "실행 실패 (rc %d) %s" % (rc, err.strip()[:160]))
            return
        try:
            leaks = json.loads(rep.read_text(encoding="utf-8") or "[]")
        except ValueError:
            run.step(stack, tdir, "gitleaks", "not_run", "보고서 해석 실패")
            return
    for lk in leaks:
        path = _rel(root, (root / tdir / lk.get("File", "")) if not Path(lk.get("File", "")).is_absolute()
                    else lk.get("File"))
        if path not in wanted:
            continue
        ln = int(lk.get("StartLine") or 0)
        code = _line(root, path, ln)
        s, e = int(lk.get("StartColumn") or 0), int(lk.get("EndColumn") or 0)
        if s and e >= s:
            code = code[:s - 1] + "*" + code[e:]  # 지문에 원문이 들어가지 않게 값을 지운다
        policy = "excluded" if be_rules._is_local_or_test(path) else "block"
        run.findings.append(finding(stack, tdir, "gitleaks", lk.get("RuleID", "secret"), "high", policy, path, ln,
                                    "소스에 비밀정보가 있다 — %s" % (lk.get("Description") or lk.get("RuleID", "")),
                                    "비밀정보 원문이 저장소에 커밋됐다",
                                    "환경변수로 옮기고 키를 회전한다. 이력에서 지우는 것은 대응이 아니다",
                                    "CWE-798", "A07", code, snippet=False))
    run.step(stack, tdir, "gitleaks", "ok", "%d파일 범위 · --redact" % len(files))


_GRADLE_INIT = """initscript {
  repositories { gradlePluginPortal() }
  dependencies { classpath "org.cyclonedx:cyclonedx-gradle-plugin:1.10.0" }
}
rootProject {
  // 플러그인이 루트의 group·version 을 요구한다. 비어 있으면 이 실행의 메모리에서만 채운다 (파일은 바꾸지 않는다)
  if (!group) { group = "harness.sbom" }
  if (version == "unspecified") { version = "0" }
  apply plugin: org.cyclonedx.gradle.CycloneDxPlugin
  cyclonedxBom {
    includeConfigs = ["runtimeClasspath", "compileClasspath"]
    destination = file("%s")
    outputName = "bom"
    outputFormat = "json"
  }
}
"""


def _gradle_sbom(run, root, t, tmp):
    stack, tdir = t["stack"], t["dir"]
    base = root / tdir
    wrapper = base / ("gradlew.bat" if os.name == "nt" else "gradlew")
    exe = str(wrapper) if wrapper.is_file() else _which("gradle")
    if not exe:
        run.step(stack, tdir, "gradle", "not_run", INSTALL["gradle"])
        return None
    init = Path(tmp) / "sbom.init.gradle"
    dest = Path(tmp) / "sbom"
    init.write_text(_GRADLE_INIT % dest.as_posix(), encoding="utf-8")
    cmd = ([exe] if os.name == "nt" or not wrapper.is_file() else ["bash", exe]) + [
        "-q", "--no-daemon", "--init-script", str(init), "cyclonedxBom"]
    rc, out, err = _exec(cmd, cwd=str(base))
    bom = dest / "bom.json"
    if rc != 0 or not bom.is_file():
        run.step(stack, tdir, "gradle", "not_run", "SBOM 생성 실패 (rc %d) %s" % (rc, (err or out).strip()[-200:]))
        return None
    run.step(stack, tdir, "gradle", "ok", "임시 init script 로 CycloneDX SBOM 생성 (대상 파일 무변경)")
    return bom


_SEV_TRIVY = {"CRITICAL": "critical", "HIGH": "high", "MEDIUM": "medium", "LOW": "low"}


def _js_lockfile(root, base):
    """앱 디렉토리에서 저장소 루트까지 올라가며 가장 가까운 lockfile (모노레포는 루트에 하나다)."""
    d = base
    while True:
        for n in ("pnpm-lock.yaml", "yarn.lock", "package-lock.json"):
            if (d / n).is_file():
                return d / n
        if d == root or root not in d.parents:
            return None
        d = d.parent


def run_trivy(run, root, t, done):
    stack, tdir = t["stack"], t["dir"]
    base = root / tdir
    lock = None
    if stack == "nextjs":
        lock = _js_lockfile(root, base)
        if lock is None:
            run.step(stack, tdir, "trivy", "not_run", "lockfile 이 없다 — 설치된 버전을 알 수 없어 의존성을 판정할 수 없다")
            return
        if lock in done:
            run.step(stack, tdir, "trivy", "ok", "%s — 이미 검사한 lockfile" % _rel(root, lock))
            return
        done.add(lock)
    exe = _need(run, "trivy", stack, tdir)
    if not exe:
        return
    with tempfile.TemporaryDirectory() as tmp:
        jobs = []
        gradle = any((base / n).exists() for n in ("build.gradle", "build.gradle.kts", "settings.gradle",
                                                     "settings.gradle.kts"))
        has_lock = any(base.rglob("gradle.lockfile"))
        if stack == "spring" and gradle and not has_lock:
            bom = _gradle_sbom(run, root, t, tmp)
            if bom is None:
                return
            jobs.append(["sbom", str(bom)])
        elif lock is not None:
            jobs.append(["fs", str(lock), "--scanners", "vuln"])
        else:
            jobs.append(["fs", str(base), "--scanners", "vuln", "--skip-dirs", "node_modules,build,.next,dist"])
        vulns = []
        for i, job in enumerate(jobs):
            rep = Path(tmp) / ("trivy-%d.json" % i)
            rc, out, err = _exec([exe, *job, "--format", "json", "--output", str(rep), "--quiet"], cwd=str(root))
            if rc != 0 or not rep.is_file():
                run.step(stack, tdir, "trivy", "not_run", "실행 실패 (rc %d) %s" % (rc, err.strip()[:200]))
                return
            try:
                data = json.loads(rep.read_text(encoding="utf-8"))
            except ValueError:
                run.step(stack, tdir, "trivy", "not_run", "보고서 해석 실패")
                return
            for res in data.get("Results") or []:
                for v in res.get("Vulnerabilities") or []:
                    vulns.append((res.get("Target", ""), v))
    for target_file, v in vulns:
        sev = _SEV_TRIVY.get((v.get("Severity") or "").upper(), "info")
        fixed = v.get("FixedVersion") or ""
        policy = "block" if sev in ("critical", "high") and fixed else "review"
        manifest = target_file if not os.path.isabs(target_file) else (
            _rel(root, target_file) if str(target_file).startswith(str(root)) else Path(target_file).name)
        if stack == "spring" and manifest.endswith("bom.json"):
            manifest = (tdir + "/build.gradle").lstrip("./")
        title = "%s %s@%s — %s" % (v.get("VulnerabilityID", ""), v.get("PkgName", ""), v.get("InstalledVersion", ""),
                                    (v.get("Title") or "")[:100])
        run.findings.append(finding(
            stack, tdir, "trivy", v.get("VulnerabilityID", ""), sev, policy, manifest, 0, title,
            (v.get("Description") or v.get("Title") or "")[:400],
            ("%s 를 %s 이상으로 올린다" % (v.get("PkgName", ""), fixed)) if fixed else "수정 버전이 아직 없다 — 영향 경로를 검토한다",
            ", ".join(v.get("CweIDs") or []), "A06", snippet=False,
            extra={"package": v.get("PkgName", ""), "installed": v.get("InstalledVersion", ""), "fixed": fixed},
            fp_extra=v.get("PkgName", "") + "@" + v.get("InstalledVersion", "")))
    run.step(stack, tdir, "trivy", "ok", "%s · 취약점 %d건" % (jobs[0][0], len(vulns)))


# ── 판정 ────────────────────────────────────────────────────────────────

def load_triage(path):
    """({지문: 항목}, 오류). 확정은 상태·근거·확정자가 모두 있는 항목만이다."""
    if not path.is_file():
        return {}, ""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        items = data["items"] if isinstance(data, dict) else data
        out = {}
        for it in items:
            if it.get("status") in (STATUS_CONFIRMED, STATUS_FALSE, STATUS_REVIEW) and \
                    str(it.get("basis") or "").strip() and str(it.get("by") or "").strip():
                out[str(it["id"])] = it
        return out, ""
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as e:
        return {}, "판정 대장 형식 오류 — %s (%s)" % (path.as_posix(), e.__class__.__name__)


_EVIDENCE = re.compile(r"^[^\s:][^:]*:\d+(-\d+)?$")
# 리뷰어가 스캐너 밖에서 찾은 항목(IDOR·Server→Client 노출)의 지문 — 해시를 손으로 만들지 않게 문자열로 둔다
_ADDED_ID = re.compile(r"^추가:[^:]+:\d+:CWE-\d+$")


def check_proposals(root, path, findings):
    """제안 파일의 형식만 본다. 판정에는 쓰지 않는다 (ADR 0082 결정 1, 스펙 0070 A3·A4)."""
    if not path.is_file():
        return None
    out = {"file": _rel(root, path) if str(path.resolve()).startswith(str(root)) else str(path),
           "items": 0, "by_proposal": {}, "errors": [], "stale": []}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        items = data["items"]
        if not isinstance(items, list):
            raise TypeError
    except (OSError, ValueError, KeyError, TypeError):
        out["errors"].append("제안 파일을 읽지 못했다 — {\"version\": 1, \"items\": [...]} 형식이어야 한다")
        return out
    known = {f["id"] for f in findings}
    for n, it in enumerate(items, 1):
        if not isinstance(it, dict):
            out["errors"].append("%d번 항목이 객체가 아니다" % n)
            continue
        out["items"] += 1
        fid = str(it.get("id") or "").strip()
        where = "%d번(%s)" % (n, fid[:12] or "지문 없음")
        miss = [k for k in ("id", "proposal", "evidence", "basis") if not it.get(k)]
        if miss:
            out["errors"].append("%s: 필수 칸이 비었다 — %s" % (where, ", ".join(miss)))
        if it.get("proposal") and it["proposal"] not in (STATUS_CONFIRMED, STATUS_FALSE, STATUS_REVIEW):
            out["errors"].append("%s: proposal 은 확인됨·오탐·검토 필요 중 하나다 — %s" % (where, it["proposal"]))
        if it.get("proposal") == STATUS_REVIEW and not str(it.get("unverified") or "").strip():
            out["errors"].append("%s: 검토 필요는 확인하지 못한 것(unverified)을 적는다" % where)
        for k in ("status", "by"):
            if k in it:
                out["errors"].append("%s: %s 는 사람이 판정 대장에 쓰는 칸이다" % (where, k))
        ev = it.get("evidence")
        ev = [ev] if isinstance(ev, str) else ev if isinstance(ev, list) else []
        bad = [e for e in ev if not _EVIDENCE.match(str(e))]
        if bad:
            out["errors"].append("%s: 근거 코드 위치는 경로:줄 또는 경로:줄-줄 이다 — %s" % (where, bad[0]))
        basis = str(it.get("basis") or "").split("#", 1)[0].strip()
        if basis and not (root / basis).is_file():
            out["errors"].append("%s: 근거 문서가 없다 — %s" % (where, basis))
        if fid and fid not in known and not _ADDED_ID.match(fid):
            out["stale"].append(fid)
        if it.get("proposal"):
            out["by_proposal"][it["proposal"]] = out["by_proposal"].get(it["proposal"], 0) + 1
    return out


def dedupe(findings):
    seen, out = {}, []
    for f in findings:
        key = (f["file"], f["line"], f["category"]["cwe"]) if f["line"] else None
        if key and key in seen and f["tools"][0] != "trivy":
            prev = seen[key]
            prev["tools"] = sorted(set(prev["tools"]) | set(f["tools"]))
            if f["policy"] == "block":
                prev["policy"] = "block"
            continue
        if key:
            seen[key] = f
        out.append(f)
    return out


def judge(findings, triage):
    nfail = nwarn = 0
    for f in findings:
        t = triage.get(f["id"])
        if t:
            f["status"] = t["status"]
            f["triage"] = {"basis": t.get("basis", ""), "by": t.get("by", ""), "at": t.get("at", "")}
        if f["status"] == STATUS_CONFIRMED or (f["policy"] == "block" and f["status"] != STATUS_FALSE):
            f["gate"] = "fail"
            nfail += 1
        elif f["status"] == STATUS_FALSE or f["policy"] == "excluded":
            f["gate"] = "none"
        else:
            f["gate"] = "warn"
            nwarn += 1
    return nfail, nwarn


# ── 산출물 ──────────────────────────────────────────────────────────────

def sarif(findings, tools):
    rules, results = {}, []
    level = {"critical": "error", "high": "error", "medium": "warning", "low": "note", "info": "note"}
    for f in findings:
        rules.setdefault(f["rule"], {"id": f["rule"], "shortDescription": {"text": f["title"][:200] or f["rule"]},
                                     "properties": {"tags": [x for x in (f["category"]["cwe"], f["category"]["owasp"]) if x]}})
        loc = {"physicalLocation": {"artifactLocation": {"uri": f["file"]}}}
        if f["line"]:
            loc["physicalLocation"]["region"] = {"startLine": f["line"]}
        results.append({"ruleId": f["rule"], "level": level.get(f["severity"], "note"),
                        "message": {"text": f["title"] or f["rule"]}, "locations": [loc],
                        "partialFingerprints": {"harnessSecurity/v1": f["id"]},
                        "properties": {"stack": f["stack"], "tools": f["tools"], "policy": f["policy"],
                                       "status": f["status"], "gate": f.get("gate")}})
    return {"version": "2.1.0", "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
            "runs": [{"tool": {"driver": {"name": "harness security-check",
                                          "informationUri": "https://github.com/datauniverse-lab/du-nbiz-ai-harness",
                                          "properties": {"engines": tools},
                                          "rules": list(rules.values())}},
                      "results": results}]}


def _write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def _count(findings, key):
    c = {}
    for f in findings:
        c[f[key]] = c.get(f[key], 0) + 1
    return c


# ── 본체 ────────────────────────────────────────────────────────────────

def _parse_modes(raw):
    modes = [m.strip() for m in (raw or "changed").split(",") if m.strip()]
    bad = [m for m in modes if m not in MODES]
    return modes, bad


def _bench_match(f, e):
    if f["file"] != e["file"]:
        return False
    if e.get("package"):
        return (f.get("extra") or {}).get("package") == e["package"]
    lines = e.get("lines")
    return bool(lines) and lines[0] <= (f["line"] or 0) <= lines[1]


def _rate(n, d):
    return round(n / d, 3) if d else None


def bench_score(expected, report):
    """정답표와 보고서 → {topics, detection, false_positive, …}. 탐지는 판정이 fail·warn 인 것만 센다."""
    found = [f for f in report.get("findings") or [] if f.get("gate") in ("fail", "warn")]
    entries = expected.get("entries") or []
    topics, fp_items, unlabeled, missed = {}, [], [], []
    for e in entries:
        t = topics.setdefault(e["topic"], {"vulnerable": 0, "detected": 0, "safe": 0, "findings": 0, "false_positive": 0})
        hit = [f for f in found if _bench_match(f, e)]
        if e["vulnerable"]:
            t["vulnerable"] += 1
            t["detected"] += bool(hit)
            if not hit:
                missed.append({"topic": e["topic"], "file": e["file"], "lines": e.get("lines"), "package": e.get("package")})
        else:
            t["safe"] += 1
            t["false_positive"] += len(hit)
            fp_items += [{"topic": e["topic"], "file": f["file"], "line": f["line"], "rule": f["rule"]} for f in hit]
        t["findings"] += len(hit)
    for f in found:
        if not any(_bench_match(f, e) for e in entries):
            unlabeled.append({"file": f["file"], "line": f["line"], "rule": f["rule"]})
    for t in topics.values():
        t["detection_rate"] = _rate(t["detected"], t["vulnerable"])
        t["false_positive_rate"] = _rate(t["false_positive"], t["findings"])
    vul = sum(t["vulnerable"] for t in topics.values())
    det = sum(t["detected"] for t in topics.values())
    return {"topics": topics, "vulnerable": vul, "detected": det, "findings": len(found),
            "false_positive": len(fp_items), "detection_rate": _rate(det, vul),
            "false_positive_rate": _rate(len(fp_items), len(found)) if found else 0.0,
            "missed": missed, "false_positives": fp_items, "unlabeled": unlabeled}


def run_bench(args):
    base = Path(args.bench).resolve()
    out_path = Path.cwd() / "_workspace" / "security-bench" / "result.json"
    result = {"tool": NAME, "bench": base.as_posix(), "generated_at": _dt.datetime.now().astimezone().isoformat(timespec="seconds"),
              "thresholds": {"detection_rate": BENCH_MIN_DETECTION, "false_positive_rate": BENCH_MAX_FALSE}, "stacks": {}}
    code = EXIT_OK
    for stack in BENCH_STACKS:
        fx = base / stack
        exp_file = fx / "expected.json"
        if not exp_file.is_file():
            print("미실행: 정답표가 없다 — %s" % exp_file.as_posix(), file=sys.stderr)
            return EXIT_ENVIRONMENT
        expected = json.loads(exp_file.read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as tmp:
            sub = argparse_ns(target=str(fx), mode="full,dependency", base="", out=tmp, triage="", registry=False, json_out="")
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                run(sub)
            report = json.loads((Path(tmp) / REPORT).read_text(encoding="utf-8"))
        not_run = [s for s in report.get("steps") or [] if s.get("status") == "not_run"] +                   [{"detail": e} for e in report.get("errors") or []]
        score = bench_score(expected, report)
        ok = score["detection_rate"] is not None and score["detection_rate"] >= BENCH_MIN_DETECTION and             score["false_positive_rate"] <= BENCH_MAX_FALSE
        score.update({"tools": report.get("tools"), "not_run": not_run,
                      "verdict": "NOT_RUN" if not_run else ("PASS" if ok else "FAIL")})
        result["stacks"][stack] = score
        print("  %-6s 탐지율 %s (%d/%d) · 오탐률 %s (%d/%d) · %s" % (
            stack, score["detection_rate"], score["detected"], score["vulnerable"], score["false_positive_rate"],
            score["false_positive"], score["findings"], score["verdict"]))
        for t, v in sorted(score["topics"].items()):
            print("      %-16s 탐지 %d/%d · 오탐 %d/%d" % (t, v["detected"], v["vulnerable"], v["false_positive"], v["findings"]))
        for m in score["missed"]:
            print("      놓침  %s %s %s" % (m["topic"], m["file"], m.get("package") or m.get("lines")))
        for s_ in not_run:
            print("      미실행 %s %s" % (s_.get("tool", ""), s_.get("detail", "")))
        if not_run:
            code = max(code, EXIT_ENVIRONMENT) if code != EXIT_FAILURE else code
        elif not ok:
            code = EXIT_FAILURE
    result["verdict"] = {EXIT_OK: "PASS", EXIT_FAILURE: "FAIL", EXIT_ENVIRONMENT: "NOT_RUN"}[code]
    _write(out_path, result)
    print("== 벤치: %s (기준 탐지율 ≥ %s · 오탐률 ≤ %s) → %s ==" % (result["verdict"], BENCH_MIN_DETECTION, BENCH_MAX_FALSE, out_path.as_posix()))
    if code == EXIT_ENVIRONMENT:
        print("  미실행은 통과가 아니다 — 도구(semgrep·gitleaks·trivy)를 설치한 환경에서 다시 돌린다")
    return code


def argparse_ns(**kw):
    import argparse
    return argparse.Namespace(bench="", **kw)


def gate(args):
    """게이트 장부 선언 (ADR h0140). 판정이면 (노드 id, 대상 경로), 판정하지 않는 호출이면 None."""
    return None if args.bench else ("security-check", args.target)


def run(args):
    if getattr(args, "bench", ""):
        return run_bench(args)
    cwd = Path.cwd()
    json_out = args.json_out or ""
    if json_out and not os.path.isabs(json_out):
        json_out = str(cwd / json_out)
    root = Path(args.target or ".").resolve()
    if not root.is_dir():
        print("오류: 대상 디렉토리 없음 — %s" % args.target, file=sys.stderr)
        return EXIT_ENVIRONMENT
    modes, bad = _parse_modes(args.mode)
    if bad:
        print("오류: 알 수 없는 모드 — %s (허용: %s)" % (", ".join(bad), ", ".join(MODES)), file=sys.stderr)
        return EXIT_ENVIRONMENT
    out_dir = Path(args.out) if args.out else root / DEFAULT_OUT
    out_dir = out_dir if out_dir.is_absolute() else root / out_dir
    triage_path = Path(args.triage) if args.triage else out_dir / "triage.json"
    triage_path = triage_path if triage_path.is_absolute() else root / triage_path

    base = args.base
    previous = None
    if "verify" in modes:
        try:
            previous = json.loads((out_dir / REPORT).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            print("미실행: verify 는 직전 보고가 필요하다 — %s" % (out_dir / REPORT).as_posix(), file=sys.stderr)
            return EXIT_ENVIRONMENT
        prev_modes = [m for m in previous.get("modes", []) if m != "verify"] or ["full"]
        modes = sorted(set(m for m in modes if m != "verify") | set(prev_modes), key=MODES.index)
        base = base or previous.get("base", "")

    targets, unsupported = detect_targets(root)
    print("== 보안 검사: %s (모드 %s) ==" % (root.as_posix(), ",".join(modes)))
    for t in targets:
        print("  대상  %-6s %s" % (t["stack"], t["dir"]))
    for u in unsupported:
        print("  제외  %-6s %s — 지원하지 않는 대상 (%s)" % (u["kind"], u["dir"], u["reason"]))

    r = Run()
    errors = []
    if not targets:
        errors.append("지원 스택(Spring Boot·Next.js)이 없다")
    else:
        source_modes = [m for m in modes if m in ("changed", "full")]
        changed, done_locks = None, set()
        if "changed" in source_modes and "full" not in source_modes:
            changed, why = changed_files(root, base)
            if changed is None:
                errors.append("변경분을 구하지 못했다 — %s" % why)
        for t in targets:
            if source_modes and not (changed is None and "full" not in source_modes):
                files = _files_of(root, targets, t)
                if changed is not None:
                    keep = set(changed)
                    files = [f for f in files if f in keep]
                run_harness_rules(r, root, t, files)
                run_semgrep(r, root, t, [f for f in files if not is_test_source(f)], args.registry)
                run_gitleaks(r, root, t, files)
            if "dependency" in modes:
                run_trivy(r, root, t, done_locks)

    triage, terr = load_triage(triage_path)
    if terr:
        errors.append(terr)
    findings = dedupe(r.findings)
    nfail, nwarn = judge(findings, triage)
    proposals = check_proposals(root, out_dir / PROPOSED, findings)
    not_run = [s for s in r.steps if s["status"] == "not_run"]

    resolved = remaining = 0
    if previous is not None:
        now = {f["id"] for f in findings}
        prev_list = previous.get("findings") or []
        for pf in prev_list:
            state = "잔존" if pf.get("id") in now else "해소"
            resolved += state == "해소"
            remaining += state == "잔존"
            for f in findings:
                if f["id"] == pf.get("id"):
                    f["verification"] = "잔존"
        verification = [{"id": pf.get("id"), "rule": pf.get("rule"), "file": pf.get("file"), "line": pf.get("line"),
                         "result": "잔존" if pf.get("id") in now else "해소"} for pf in prev_list]
    else:
        verification = []

    if nfail:
        verdict, code = "FAIL", EXIT_FAILURE
    elif errors or not_run:
        verdict, code = "NOT_RUN", EXIT_ENVIRONMENT
    elif nwarn:
        verdict, code = "WARN", EXIT_OK
    else:
        verdict, code = "PASS", EXIT_OK

    now_ts = _dt.datetime.now().astimezone().isoformat(timespec="seconds")
    by_stack = {}
    for t in targets:
        fs = [f for f in findings if f["target"] == t["dir"]]
        st_fail = sum(f["gate"] == "fail" for f in fs)
        st_warn = sum(f["gate"] == "warn" for f in fs)
        st_nr = any(s["target"] == t["dir"] and s["status"] == "not_run" for s in r.steps)
        by_stack[t["dir"]] = {"stack": t["stack"], "fail": st_fail, "warn": st_warn,
                              "verdict": "FAIL" if st_fail else "NOT_RUN" if st_nr else "WARN" if st_warn else "PASS"}
    rev = _git(root, "rev-parse", "--short", "HEAD")
    report = {"version": 1, "tool": NAME, "generated_at": now_ts, "revision": (rev or "").strip(),
              "modes": modes, "base": base, "verdict": verdict, "exit": code,
              "targets": targets, "unsupported": unsupported, "steps": r.steps, "errors": errors,
              "tools": r.tools, "triage_file": _rel(root, triage_path) if str(triage_path).startswith(str(root)) else str(triage_path),
              "counts": {"fail": nfail, "warn": nwarn, "total": len(findings),
                         "by_severity": _count(findings, "severity"), "by_status": _count(findings, "status")},
              "by_target": by_stack, "findings": findings, "verification": verification}
    if proposals is not None:
        report["proposals"] = proposals
    gate = {"tool": NAME, "verdict": verdict, "exit": code, "generated_at": now_ts, "revision": report["revision"],
            "modes": modes, "counts": {"fail": nfail, "warn": nwarn, "not_run": len(not_run) + len(errors),
                                       "resolved": resolved, "remaining": remaining},
            "by_target": by_stack, "not_run": [dict(s) for s in not_run] + [{"detail": e} for e in errors],
            "unsupported": unsupported}
    prev_report = previous
    if prev_report is None:
        try:
            prev_report = json.loads((out_dir / REPORT).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            prev_report = None
    report["changes"] = security_report.changes(prev_report, report)
    _write(out_dir / REPORT, report)
    _write(out_dir / SARIF, sarif(findings, r.tools))
    _write(out_dir / GATE, gate)
    # 사람이 읽는 화면과 실행 이력 (스펙 0071). 포털(dev-docs)이 있으면 개요로 돌아가는 링크만 단다
    security_report.append_history(out_dir, security_report.history_row(report, report["changes"]))
    (out_dir / security_report.REPORT_HTML).write_text(
        security_report.render(report, gate, security_report.read_history(out_dir),
                               portal=(out_dir.parent / "index.html").is_file()), encoding="utf-8", newline="\n")

    print()
    for s in r.steps:
        mark = {"ok": "  ok  ", "not_run": "  미실행"}.get(s["status"], "  ?   ")
        print("%s %-6s %-9s %s — %s" % (mark, s["stack"], s["tool"], s["target"], s["detail"]))
    for e in errors:
        print("  미실행 %s" % e)
    order = {"fail": 0, "warn": 1}
    shown = sorted((f for f in findings if f["gate"] in order),
                   key=lambda f: (order[f["gate"]], SEV_ORDER.index(f["severity"]) if f["severity"] in SEV_ORDER else 9))
    if shown:
        print()
    for f in shown[:50]:
        print("  %s  [%s/%s] %s:%s %s — %s" % ("FAIL" if f["gate"] == "fail" else "WARN", f["stack"], ",".join(f["tools"]),
                                             f["file"], f["line"] or "-", f["rule"], f["title"][:100]))
    if len(shown) > 50:
        print("  … 외 %d건 — %s" % (len(shown) - 50, (out_dir / REPORT).as_posix()))
    if previous is not None:
        print("\n  재검증: 해소 %d / 잔존 %d" % (resolved, remaining))
    if proposals is not None:
        print("\n  판정 제안 %d건 (판정에는 쓰지 않는다)%s" % (
            proposals["items"], " · 이번 보고에 없는 지문 %d건" % len(proposals["stale"]) if proposals["stale"] else ""))
        for e in proposals["errors"][:20]:
            print("  제안 형식 오류  %s" % e)
    print()
    print("== 판정: %s (실패 %d / 경고 %d / 미실행 %d) ==" % (verdict, nfail, nwarn, len(not_run) + len(errors)))
    print("  산출물  %s/{%s,%s,%s,%s}" % (out_dir.as_posix(), security_report.REPORT_HTML, REPORT, SARIF, GATE))
    if verdict == "NOT_RUN":
        print("  미실행은 통과가 아니다 — 도구를 설치하거나 원인을 고친 뒤 다시 돌린다")

    gate_ledger.counts(sum(1 for s in r.steps if s["status"] == "ok"), nfail, None, nwarn)
    for f in findings:
        if f["gate"] == "fail":
            gate_ledger.fail_item(_ledger_item(f))
    if json_out and code != EXIT_ENVIRONMENT:
        checks = [{"section": f["stack"], "status": "fail" if f["gate"] == "fail" else "note",
                   "name": "%s:%s %s" % (f["file"], f["line"], f["rule"]), "detail": f["title"][:200]}
                  for f in shown]
        npass = sum(1 for s in r.steps if s["status"] == "ok")
        _write(Path(json_out), {"tool": NAME, "target": root.as_posix(), "pass": npass, "fail": nfail,
                                "note": nwarn, "warn": nwarn, "checks": checks, "exit": code})
    return code
