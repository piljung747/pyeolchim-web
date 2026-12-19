"""`harness scan` — 대상 코드베이스를 스캔해 claude_docs/project.md 초안을 생성한다.

셸 scan.sh 의 Python 이관분 (ADR 0029 2단계, 스펙 0004). 셸은 이걸 exec 하는 런처다.
출력(project.md 본문은 stdout 또는 --write, 요약·경고는 stderr)·종료 코드·백업 위치가
셸판과 같다 — selftest 의 scan 케이스 13건이 그 계약을 판정한다.

사용법: harness scan <대상-프로젝트> [--write] [--org=<조직>] [--project=<프로젝트>]
도출 범위: §1 식별자, §2 프로젝트 소유 클래스, §3 공통 자산 사용 여부, §4 모듈,
§5 서비스/포트/DB/에러코드 대역, §6 클라이언트, §7 기술 스택.
도출 불가(업무 판단이 필요한) 항목은 **추측하지 않고 `미확인`** 으로 남긴다.

코드베이스 판단(제외 디렉토리·Gradle 모듈·앱 모듈·server.port)은 context/selectors 의
것을 부른다 — 셸판이 "scan.sh 와 같은 판단" 으로 두 벌 갖고 있던 규칙(중복 ③)을
여기서 한 벌로 합친다. 스택 판정은 core/project.detect_stack 이다.
"""

import copy
import datetime as _dt
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

from context import selectors
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK
from core.project import detect_stack, repo_name

NAME = "scan"
HELP = "대상 코드베이스 → claude_docs/project.md 초안 (저장소 전용 설치 도구)"
UNKNOWN = "미확인"


def register(sub, common):
    # 공통 부모의 --project(루트 지정)와 scan.sh 의 --project=(프로젝트명)가 이름이 같다 —
    # 부모를 복사해 resolve 한다 (selftest 와 같은 이유: 원본을 건드리면 다른 커맨드가 잃는다)
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", help="대상 프로젝트 루트")
    p.add_argument("--write", action="store_true", help="claude_docs/project.md 로 기록 (.project.md.bak 백업)")
    p.add_argument("--org", default="", metavar="조직", help="{ORG} 를 지정 (도출을 대신한다)")
    p.add_argument("--project", dest="project_name", default="", metavar="프로젝트",
                   help="{PROJECT} 를 지정 (도출을 대신한다)")
    return p


# ── 공통 헬퍼 (셸 finds/greps/first/pascal/val/code 와 같은 판정) ───────────

def pascal(name):
    return "".join(part[:1].upper() + part[1:] for part in name.split("-"))


def val(v):
    return v if v else UNKNOWN


def code(v):
    return f"`{v}`" if v else UNKNOWN


def _read(p):
    try:
        return Path(p).read_text(encoding="utf-8-sig", errors="replace")
    except OSError:
        return ""


def _first(seq):
    for x in seq:
        if x:
            return x
    return ""


def _rel(root, p):
    return Path(p).relative_to(root).as_posix()


def _pad18(k):
    """셸 printf '%-18s' 와 같은 폭 — bash 는 **바이트** 단위로 채운다 (한글 3바이트).
    문자 단위로 채우면 요약 줄의 정렬이 셸판과 달라진다 (실측 diff)."""
    return k + " " * max(0, 18 - len(k.encode("utf-8")))


class _Scan:
    def __init__(self, root, opt_org="", opt_project=""):
        self.root = Path(root)
        self.opt_org = opt_org
        self.opt_project = opt_project
        self.warns = []   # "확인 필요" — 사람이 봐야 하는 것
        self.notes = []   # "참고" — 스캔이 내린 판정 (경고와 섞으면 진짜 경고가 묻힌다)
        self.early = []   # 계산 중 stderr 로 바로 찍던 참고 줄
        self._files = None

    def warn(self, msg):
        self.warns.append(msg)

    def note(self, msg):
        self.notes.append(msg)

    # 제외 규칙은 selectors.walk_files 하나다 — build/.git/node_modules/out/.claude/.cursor/
    # .harness/_workspace/_workspace_prev 는 셸 finds() 와 같고, 그 위에 엔진의 제외가 더 있다.
    def files(self):
        if self._files is None:
            self._files = list(selectors.walk_files(self.root))
        return self._files

    def finds(self, *names):
        """파일명 glob 여러 개 중 하나라도 맞는 파일 (셸 finds -name a -o -name b)."""
        import fnmatch
        return [p for p in self.files() if any(fnmatch.fnmatch(p.name, n) for n in names)]

    def greps(self, pattern, includes=(), flags=0):
        """(파일, 매치목록) — includes 는 파일명 glob. 셸 greps -hoE 의 소재."""
        import fnmatch
        rx = re.compile(pattern, flags)
        out = []
        for p in self.files():
            if includes and not any(fnmatch.fnmatch(p.name, g) for g in includes):
                continue
            text = _read(p)
            ms = rx.findall(text) if rx.groups == 0 else [m.group(0) for m in rx.finditer(text)]
            if ms:
                out.append((p, ms))
        return out

    # ── 프론트 ───────────────────────────────────────────────────────────

    def frontend(self):
        root = self.root
        pkg = _read(root / "package.json")

        def pj(key, text=pkg):
            for line in text.splitlines():
                if f'"{key}"' in line:
                    return re.sub(r'".*', "", re.sub(r'.*: *"', "", line, count=1), count=1)
            return ""

        repo = repo_name(root, "frontend")   # 도출 규칙 SSOT 는 core/project (ADR 0046)
        m = re.match(r"^@([^/]+)/(.+)$", repo)
        if m:
            org, project = m.group(1), m.group(2)
        else:
            org, project = "", repo
        if self.opt_org:
            org = self.opt_org
        org_warned = False
        if not org:
            scopes = set()
            for f in sorted(root.glob("packages/*/package.json")) + sorted(root.glob("apps/*/package.json")):
                n = pj("name", _read(f))
                if n.startswith("@"):
                    scopes.add(n[1:].split("/", 1)[0])
            scopes = sorted(scopes)
            if len(scopes) == 1:
                org = scopes[0]
                self.early.append(f"   참고: {{ORG}} 를 워크스페이스 패키지 스코프에서 읽었다 — '@{org}/*'")
            elif len(scopes) > 1:
                self.warn(f"워크스페이스 스코프가 여럿이라 {{ORG}} 를 정하지 못했다 ({' '.join(scopes)}) — 제품 스코프를 --org= 로 지정한다")
                org_warned = True
        if not org and not org_warned:
            self.warn("{ORG} 를 도출할 수 없다 — package.json name 이 `@조직/이름` 스코프가 아니고 워크스페이스 스코프도 없다. --org= 로 지정한다")
        if self.opt_org:
            org = self.opt_org
        if self.opt_project:
            project = self.opt_project
        project_pascal = pascal(project) if project else ""

        apps, pkgs, layout = [], [], "단일 앱"
        if (root / "apps").is_dir():
            layout = "모노레포"
            apps = sorted(d.name for d in (root / "apps").iterdir() if d.is_dir())
        if (root / "packages").is_dir():
            pkgs = sorted(d.name for d in (root / "packages").iterdir() if d.is_dir())
        if layout == "단일 앱":
            apps = [repo]

        def app_port(d):
            m2 = re.search(r"(-p|--port)[= ]+[0-9]{2,5}", _read(Path(d) / "package.json"))
            return re.search(r"[0-9]{2,5}", m2.group(0)).group(0) if m2 else ""

        def app_router(d):
            d = Path(d)
            if (d / "app").is_dir():
                return "Next App Router"
            if (d / "src/app").is_dir():
                return "Next App Router (src/ 접두)"
            if (d / "pages").is_dir():
                return "Next Pages Router"
            if (d / "src/pages").is_dir():
                return "Next Pages Router (src/ 접두)"
            if (d / "src/routes").is_dir():
                return "파일 기반 라우팅"
            return UNKNOWN

        app_rows = ""
        for a in apps:
            d = root / "apps" / a if layout == "모노레포" else root
            app_rows += f"| `{a}` | {val(app_port(d))} | {app_router(d)} | {UNKNOWN} |\n"
            if not app_port(d):
                self.warn(f"{a} 의 개발 포트를 읽지 못했다 (프레임워크 기본값 사용 중일 수 있다)")
        if not app_rows:
            app_rows = f"| {UNKNOWN} | {UNKNOWN} | {UNKNOWN} | {UNKNOWN} |\n"
        pkg_rows = "".join(f"| `packages/{p}` | {UNKNOWN} | {UNKNOWN} |\n" for p in pkgs)
        if not pkg_rows:
            pkg_rows = "| *(없음 — 단일 앱이거나 아직 공유 패키지가 없다)* | - | - |\n"

        def dep_line(name, label):
            v = pj_ver(name, pkg)
            if not v:
                for f in sorted(root.glob("apps/*/package.json")) + sorted(root.glob("packages/*/package.json")):
                    v = pj_ver(name, _read(f))
                    if v:
                        break
            return f"- {label} `{v}`\n" if v else ""

        def pj_ver(name, text):
            for line in text.splitlines():
                if f'"{name}":' in line:
                    return re.sub(r'".*', "", re.sub(r'.*: *"', "", line, count=1), count=1)
            return ""

        stack_lines = "".join([
            dep_line("react", "React"), dep_line("next", "Next.js"), dep_line("vite", "Vite"),
            dep_line("typescript", "TypeScript"),
            dep_line("@tanstack/react-query", "TanStack Query — 서버 상태. 캐시가 SSOT"),
            dep_line("zustand", "Zustand — 화면 전용 상태. 서버 데이터를 복사하지 않는다"),
            dep_line("react-hook-form", "react-hook-form"), dep_line("zod", "zod"),
            dep_line("tailwindcss", "Tailwind"), dep_line("turbo", "Turborepo"),
        ]).rstrip("\n")
        if not stack_lines:
            stack_lines = f"- {UNKNOWN} — package.json 의존성을 읽지 못했다"
        envelope = ""
        if self.greps(r"interface ApiResponse", includes=("*.ts",)):
            envelope = "- 응답 봉투는 제공 측 `@DatauApiResponse` 를 그대로 안다 (`code`/`message`/`data`/`errors`)"

        if layout == "모노레포":
            tree = "├── apps/                 # 앱 (아래 §5)\n└── packages/             # 앱 간 공용 (아래 §6)\n"
        elif not (root / "app").is_dir() and (root / "src").is_dir() and ((root / "src/app").is_dir() or (root / "src/pages").is_dir()):
            tree = "└── src/                  # 단일 앱 — 코드 트리가 src/ 아래다 (계층·라우팅·생성기 대상 전부)\n"
        else:
            tree = "└── (단일 앱 — 루트가 곧 앱이다. apps/ 가 없다)\n"

        body = f"""# 프로젝트 프로파일 (토큰 바인딩)

`claude_docs/`의 문서 본문은 프로젝트 종속 명칭을 `{{TOKEN}}` 형태로 쓴다.
**이 파일이 그 토큰의 실제 값을 바인딩하는 유일한 곳이다.**

- 문서 본문에서 `{{TOKEN}}`을 만나면 항상 이 표로 해석한다.
- 다른 프로젝트로 이관할 때는 **이 파일만 교체**한다. 나머지 문서는 그대로 재사용한다.
- `미확인`은 **채우라는 뜻이다.** 추측한 값을 적는 것보다 비어 있는 편이 낫다.

## 1. 식별자 토큰

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `{{REPO}}` | {code(repo)} | 저장소 식별자 — 빌드 파일이 선언한 이름(`rootProject.name`·package.json `name`), 없으면 디렉토리명 |
| `{{ORG}}` | {code(org)} | 조직 식별자 |
| `{{PROJECT}}` | {code(project)} | 소문자 프로젝트 식별자 |
| `{{Project}}` | {code(project_pascal)} | PascalCase 프로젝트 식별자 |

## 4. 모듈 인벤토리

```
{repo}/
{tree}```

레이아웃: **{layout}**. 생성기·검증 스크립트도 `apps/` 유무(단일 앱은 `src/` 접두까지)로 같게 판정한다.

## 5. 앱 인벤토리

| 앱 | 개발 포트 | 라우팅 | 책임 |
|---|---|---|---|
{app_rows}
새 앱을 추가하면 여기에 먼저 등록한다. 포트가 겹치면 둘을 같이 띄울 수 없다.

## 6. 공유 패키지

| 패키지 | 담는 것 | 쓰는 앱 |
|---|---|---|
{pkg_rows}
**앱이 둘 이상 쓰는가**가 `packages/` 로 올리는 유일한 기준이다. 하나만 쓰면 그 앱의 `shared/` 에 둔다.

소비하는 서버 API 는 여기가 아니라 `contracts.md` 다 — 그쪽이 계약 SSOT 다.

## 7. 기술 스택

{stack_lines}
{envelope}
"""
        summary = [
            "", "== 스캔 요약 (스택: 프론트) ==",
            f"   {_pad18('{REPO}')} {val(repo)}", f"   {_pad18('{ORG}')} {val(org)}",
            f"   {_pad18('{PROJECT}')} {val(project)}", f"   {_pad18('레이아웃')} {layout}",
            f"   {_pad18('앱')} {' '.join(apps)}", f"   {_pad18('공유 패키지')} {' '.join(pkgs)}",
        ]
        if self.warns:
            summary += ["", "== 확인 필요 =="] + [f"  - {w}" for w in self.warns]
        summary += [
            "", "== 사람이 채울 항목 (코드로 판정 불가) ==",
            "  §5 '책임' 열      — 각 앱이 무엇을 담당하는지",
            "  §6 '담는 것'·'쓰는 앱' — 패키지의 역할과 소비자",
            "  contracts.md      — 소비하는 서버 API 와 **제공자** (scan 대상 아님)",
            "  glossary.md       — 업무 도메인 용어 (scan 대상 아님)",
        ]
        return body, summary

    # ── 백엔드 ───────────────────────────────────────────────────────────

    def backend(self):
        root = self.root
        settings = ""
        for n in ("settings.gradle", "settings.gradle.kts"):
            settings += _read(root / n)
        repo = repo_name(root, "backend")   # 도출 규칙 SSOT 는 core/project (ADR 0046)

        app_files = sorted(self.finds("*Application.java", "*Application.kt"))
        pkgs = sorted({
            re.sub(r"[;\s]*$", "", re.sub(r"^package\s*", "", ln))
            for f in app_files for ln in [_first(l for l in _read(f).splitlines() if l.startswith("package"))] if ln
        })
        base_package = _common_prefix(pkgs)
        if len(pkgs) == 1:
            segs = base_package.split(".")
            if len(segs) > 3:
                base_package = ".".join(segs[:-1])
        segs = base_package.split(".") if base_package else []
        org = ".".join(segs[1:-1]) if len(segs) >= 3 else ""
        project = segs[-1] if len(segs) >= 3 else ""
        pkg_depth = len(segs)
        if self.opt_org:
            org = self.opt_org
        if self.opt_project:
            project = self.opt_project
        if not project:
            if not app_files:
                self.warn("{PROJECT} 를 도출하지 못했다 — *Application.java/kt 를 찾지 못했다. --project= 로 지정한다")
            else:
                self.warn("{PROJECT} 를 도출하지 못했다 — 앱은 찾았으나 package 선언을 읽지 못했다. --project= 로 지정한다")
        elif pkg_depth > 3 and not (self.opt_org or self.opt_project):
            self.warn(f"베이스 패키지가 {pkg_depth}단이라 {{ORG}}/{{PROJECT}} 분리가 관례(3단)와 다르다 — ORG='{org}' PROJECT='{project}' 가 맞는지 확인한다 (--org=/--project= 로 지정 가능)")
        project_pascal = pascal(project) if project else ""

        config_prefix = ""
        if org:
            cnt = Counter()
            for _, ms in self.greps(r"\$\{" + re.escape(org) + r"\.[a-zA-Z0-9_-]+\.",
                                    includes=("*.yml", "*.yaml", "*.java", "*.kt")):
                for m in ms:
                    cnt[m[2:].rstrip(".")] += 1
            if cnt:
                config_prefix = max(cnt.items(), key=lambda kv: (kv[1], kv[0]))[0]
        if not config_prefix and org and project:
            config_prefix = f"{org}.{project}"
            self.warn("{CONFIG_PREFIX} 를 실제 프로퍼티에서 찾지 못해 '{ORG}.{PROJECT}' 로 추정했다 — yml 확인 필요")

        def strip_ext(p):
            return re.sub(r"\.(java|kt)$", "", Path(p).name)

        def pick_class(pat, label):
            hits = sorted({strip_ext(p) for p in self.finds(pat)})
            if len(hits) > 1:
                self.warn(f"{label} 후보가 여러 개다: {' '.join(hits)} — 첫 번째를 썼다")
            return hits[0] if hits else ""

        error_codes = pick_class("*ErrorCodes.java", "{ERROR_CODES}") or pick_class("*ErrorCodes.kt", "{ERROR_CODES}")
        masking = pick_class("*MaskingPolic*.java", "{MASKING_POLICIES}") or pick_class("*MaskingPolic*.kt", "{MASKING_POLICIES}")
        ext_uses = sorted({m for _, ms in self.greps(r"@Enable[A-Za-z]*ExternalClients", includes=("*.java", "*.kt")) for m in ms})
        external_enable = ext_uses[0] if ext_uses else ""
        if not external_enable:
            defs = sorted({strip_ext(p) for p in self.finds("Enable*ExternalClients.java", "Enable*ExternalClients.kt")})
            if defs:
                external_enable = "@" + defs[0]
                self.warn("{EXTERNAL_ENABLE} 정의는 있으나 사용처가 없다 — 아직 어떤 앱도 활성화하지 않았다")

        plugin_ids = sorted({
            re.sub(r"\.gradle(\.kts)?$", "", p.name)
            for p in self.files() if p.name.endswith((".gradle", ".gradle.kts"))
            and _rel(root, p).startswith("build-logic/src/main/")
        })
        java_plugin = _first(x for x in plugin_ids if "java" in x)
        app_plugin = _first(x for x in plugin_ids if re.search(r"app|boot", x))
        other_plugins = [x for x in plugin_ids if x not in (java_plugin, app_plugin)]

        du_nbiz = bool(list(root.glob("libs/du-nbiz-*.jar")))
        if not du_nbiz and self.greps(r"du-nbiz", includes=("build.gradle", "build.gradle.kts")):
            du_nbiz = True

        includes = []
        for line in settings.splitlines():
            if not re.match(r"^\s*include[\s(\"']", line):
                continue
            s = re.sub(r"^\s*include\s*\(?", "", line)
            s = re.sub(r"[)\"']", "", s)
            for part in s.split(","):
                part = part.strip().lstrip(":")
                if part:
                    includes.append(part)
        top_modules = sorted({i for i in includes if ":" not in i})
        mod_dir = lambda inc: root.joinpath(*inc.lstrip(":").split(":"))  # noqa: E731
        app_modules = sorted({i[len("apps:"):] for i in includes if i.startswith("apps:")})
        apps_dir_layout = True
        if not app_modules:
            apps_dir_layout = False
            # 앱 여부는 디렉토리 이름이 아니라 Application 클래스 유무 — selectors.app_modules 와 같은 판단
            app_modules = sorted({
                inc for inc in includes if mod_dir(inc).is_dir()
                and any(p.name.endswith(("Application.java", "Application.kt"))
                        for p in selectors.walk_files(mod_dir(inc) / "src" / "main"))
            })
        single = False
        if not app_modules and not includes and (root / "src/main").is_dir() \
                and any(p.name.endswith(("Application.java", "Application.kt")) for p in selectors.walk_files(root / "src/main")):
            single = True
            apps_dir_layout = False
            app_modules = [repo]
        if not includes:
            if single:
                self.note("단일 모듈 프로젝트다 (settings.gradle 에 include 없음) — 루트를 앱으로 본다")
            else:
                self.warn("settings.gradle 의 include 목록을 읽지 못했다 — §4 모듈 인벤토리 직접 확인")

        def server_port(f):
            f = Path(f)
            if f.suffix == ".properties":
                m2 = re.search(r"^\s*server\.port\s*=\s*([0-9]+)", _read(f), re.M)
                return m2.group(1) if m2 else ""
            v = selectors.read_server_port(f)
            return str(v) if v is not None else ""

        ec_file = _first(sorted(self.finds(f"{error_codes}.java", f"{error_codes}.kt"))) if error_codes else ""
        ec_path = f"`{_rel(root, ec_file)}`" if ec_file else "위치 미확인"
        upper_map = []
        if ec_file:
            for m in re.finditer(r"([A-Z][A-Z0-9_]*)_UPPER_CODE\s*=\s*([0-9]+)", _read(ec_file)):
                upper_map.append((m.group(1).lower(), m.group(2), m.group(1).upper()))

        service_rows = ""
        used_upper = set()
        for inc in app_modules:
            if single:
                d, m = root, inc
            elif apps_dir_layout:
                d, m = root / "apps" / inc, inc
            else:
                d, m = mod_dir(inc), inc.split(":")[-1]
            if not d.is_dir():
                continue
            port = ""
            res = d / "src/main/resources"
            for y in ("application.yml", "application.yaml", "application.properties"):
                if (res / y).is_file():
                    port = server_port(res / y)
                    if port:
                        break
            if not port and res.is_dir():
                for y in sorted(p for p in res.iterdir() if re.match(r"application-.*\.(ya?ml|properties)$", p.name)):
                    port = server_port(y)
                    if port:
                        break
            db = "X"
            bg = _read(d / "build.gradle") + _read(d / "build.gradle.kts")
            if re.search(r"mysql-connector|postgresql|mariadb|mybatis|spring-boot-starter-data-jpa|h2database", bg) \
                    or (res.is_dir() and any("datasource" in _read(p) for p in res.glob("application*.y*ml"))):
                db = "O"
            key = re.sub(r"-service$", "", m).replace("-", "")
            const = upper = ""
            for lc, num, uc in upper_map:
                if lc == key:
                    const, upper = f"{uc}_UPPER_CODE", num
                    used_upper.add(uc)
                    break
            service_rows += (f"| `{m}` | {val(port)} | {db} | "
                             f"{f'`{const}`' if const else '*(미할당)*'} | {upper if upper else '*(미할당)*'} | {UNKNOWN} |\n")
            if not port:
                self.warn(f"{m} 의 server.port 를 찾지 못했다 (Vault/환경변수 주입?)")
        for lc, num, uc in upper_map:
            if uc in used_upper:
                continue
            service_rows += f"| *(서비스 무관)* | - | - | `{uc}_UPPER_CODE` | {num} | {UNKNOWN} |\n"
        if not service_rows:
            service_rows = f"| {UNKNOWN} | {UNKNOWN} | {UNKNOWN} | {UNKNOWN} | {UNKNOWN} | {UNKNOWN} |\n"

        feign_rows = ""
        for f, _ in sorted(self.greps(r"@FeignClient", includes=("*.java", "*.kt")), key=lambda t: _rel(root, t[0])):
            text = _read(f)
            m1 = re.search(r'@FeignClient\([^)]*name\s*=\s*"([^"]+)"', text)
            m2 = re.search(r'@(Get|Post|Put|Patch|Delete|Request)Mapping\("([^"]+)"', text)
            loc = re.sub(r"/src/main/.*", "", _rel(root, f))
            feign_rows += f"| `{strip_ext(f)}` | {val(m1.group(1) if m1 else '')} | {val(m2.group(2) if m2 else '')} | `{loc}` |\n"
        if not feign_rows:
            feign_rows = "| *(없음)* | - | - | - |\n"

        vendor_rows = ""
        ext_root = None
        ext_base = root / "external-client"
        if ext_base.is_dir():
            import os
            for dirpath, dirnames, _ in os.walk(ext_base):
                dirnames[:] = sorted(d for d in dirnames if d not in selectors.EXCLUDE_DIRS)
                if Path(dirpath).name == "client" and Path(dirpath) != ext_base:
                    ext_root = Path(dirpath)
                    break
        if ext_root:
            for d in sorted(p for p in ext_root.iterdir() if p.is_dir()):
                v = d.name
                if v in ("support", "config", "common"):
                    continue
                cls = " ".join(sorted({strip_ext(p) for p in selectors.walk_files(d)
                                       if p.name.endswith(("Client.java", "Client.kt"))}))
                vendor_rows += f"| {UNKNOWN} | `{v}` | {val(cls)} | external-client |\n"
        if not vendor_rows:
            vendor_rows = "| *(없음)* | - | - | - |\n"

        gradle_files = [p for p in self.files() if p.name.endswith((".gradle", ".gradle.kts"))]
        if not gradle_files:
            self.warn("Gradle 빌드 파일을 찾지 못했다 — §7 기술 스택 직접 확인 (Maven 프로젝트?)")
        gtext = "\n".join(_read(p) for p in gradle_files)
        java_ver = ""
        for m in re.finditer(r"JavaLanguageVersion\.of\(([0-9]+)\)|sourceCompatibility\s*=\s*[^ ]*([0-9]+)", gtext):
            n = re.search(r"[0-9]+", m.group(0))
            if n:
                java_ver = n.group(0)
                break
        boot_ver = ""
        for m in re.finditer(r"spring-boot-dependencies:[0-9][0-9.A-Za-z-]*|org\.springframework\.boot.{0,3} version .[0-9][0-9.A-Za-z-]*", gtext):
            n = re.search(r"[0-9]+\.[0-9]+\.[0-9A-Za-z.-]+", m.group(0))
            if n:
                boot_ver = n.group(0)
                break
        has = lambda rx: bool(re.search(rx, gtext))  # noqa: E731
        stack = [f"Spring Boot {val(boot_ver)} / Java {val(java_ver)} / Gradle{' (convention plugin 기반)' if plugin_ids else ''}"]
        if du_nbiz:
            stack.append("**du-nbiz-java-common** (spring 기본, 현재 1.3.0) — API 응답·예외·세션·externalRestTemplate·Feign 래퍼·로깅·분산 추적")
        if has("mybatis"):
            stack.append("MyBatis")
        if has("spring-boot-starter-data-jpa"):
            stack.append("JPA (Hibernate)")
        dbs = "".join(f" {n}" for rx, n in (("mysql-connector", "MySQL"), ("postgresql", "PostgreSQL"),
                                            ("mariadb", "MariaDB"), ("h2database", "H2")) if has(rx))
        if dbs:
            stack.append(f"DB —{dbs}")
        for rx, label in (("data-redis", "Redis"), ("spring-cloud-starter-gateway", "Spring Cloud Gateway"),
                          ("openfeign", "OpenFeign"), ("micrometer|opentelemetry|otlp", "Micrometer Tracing / OpenTelemetry(OTLP)"),
                          ("lombok", "Lombok"), ("vault", "Spring Cloud Vault")):
            if has(rx):
                stack.append(label)
        profiles = sorted({
            re.sub(r"\.y.*ml$", "", p.name[len("application-"):])
            for p in self.files() if re.match(r"application-.*\.ya?ml$", p.name)
        })
        profiles = [x for x in profiles if "-" not in x and x not in ("common", "data")]
        if profiles:
            stack.append(f"프로파일: {' '.join(profiles)}")
        stack_text = "".join(f"- {s}\n" for s in stack)

        if du_nbiz:
            common_assets = _COMMON_ASSETS_DU
        else:
            common_assets = _COMMON_ASSETS_NONE
            self.warn("du-nbiz 공통 jar 사용 흔적이 없다 — §3 을 대상 프로젝트 공통 자산으로 교체해야 한다")

        tree = "{REPO}/\n"
        if plugin_ids:
            tree += "├── build-logic/          # Gradle convention plugins ({JAVA_PLUGIN}, {APP_PLUGIN})\n"
        for m in top_modules:
            tree += f"├── {m}/\n"
        if (root / "libs").is_dir():
            tree += "├── libs/                 # 내부 jar\n"
        if app_modules:
            tree += "└── apps/                 # 앱 서비스 (§5 표)\n"

        other_line = ""
        if other_plugins:
            other_line = f"\n그 밖의 convention plugin: {' '.join(other_plugins)} "
        today = _dt.date.today().strftime("%Y-%m-%d")
        body = f"""# 프로젝트 프로파일 (토큰 바인딩)

`claude_docs/`의 문서 본문은 프로젝트 종속 명칭을 `{{TOKEN}}` 형태로 쓴다.
**이 파일이 그 토큰의 실제 값을 바인딩하는 유일한 곳이다.**

- 문서 본문에서 `{{TOKEN}}`을 만나면 항상 이 표로 해석한다.
- 다른 프로젝트로 이관할 때는 **이 파일만 교체**한다. 나머지 문서는 그대로 재사용한다.
- 새 토큰이 필요하면 문서보다 먼저 (또는 같은 PR에서) 이 파일에 추가한다.

현재 바인딩 대상: **{repo}**

> 이 파일은 `harness-install/scripts/scan.sh` 가 {today} 에 코드베이스에서 도출했다.
> `미확인` 표시는 코드로 판정할 수 없는 항목이다 — 사람이 채운다.

## 1. 식별자 토큰

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `{{REPO}}` | {code(repo)} | 저장소 식별자 — 빌드 파일이 선언한 이름(`rootProject.name`·package.json `name`), 없으면 디렉토리명 |
| `{{ORG}}` | {code(org)} | 조직 식별자 (패키지·프로퍼티 1단계) |
| `{{PROJECT}}` | {code(project)} | 소문자 프로젝트 식별자 (패키지 세그먼트, Gradle plugin 접두) |
| `{{Project}}` | {code(project_pascal)} | PascalCase 프로젝트 식별자 (클래스명 접두) |
| `{{BASE_PACKAGE}}` | {code(base_package)} | 베이스 패키지 |
| `{{CONFIG_PREFIX}}` | {code(config_prefix)} | yml 프로퍼티 접두 |

## 2. 프로젝트 소유 클래스/어노테이션

프로젝트가 직접 소유하므로 이관 시 이름이 바뀐다.

| 토큰 | 값 | 위치 |
|---|---|---|
| `{{ERROR_CODES}}` | {code(error_codes)} | 에러코드 SSOT — {ec_path} |
| `{{MASKING_POLICIES}}` | {code(masking)} | API 응답 마스킹 |
| `{{EXTERNAL_ENABLE}}` | {code(external_enable)} | 외부 벤더 클라이언트 활성화 |
| `{{JAVA_PLUGIN}}` | {code(java_plugin)} | Gradle convention plugin |
| `{{APP_PLUGIN}}` | {code(app_plugin)} | Gradle convention plugin |
{other_line}
## 3. 공통 자산 — 토큰 아님 (교체하지 않는다)

{common_assets}

## 4. 모듈 인벤토리

```
{tree}```

## 5. 서비스 / 포트 / 에러코드 대역

| 서비스 | Port | DB | 에러코드 상수 | UPPER_CODE | 책임 |
|---|---|---|---|---|---|
{service_rows}
새 서비스 추가 시 이 표에 포트·대역을 먼저 등록한 뒤 코드를 작성한다.

## 6. 외부 벤더 / 서비스 간 클라이언트

| 벤더 | 패키지 | 클라이언트 | 모듈 |
|---|---|---|---|
{vendor_rows}
| 클라이언트 | 대상 | 경로 | 모듈 |
|---|---|---|---|
{feign_rows}
## 7. 기술 스택

{stack_text}
"""
        summary = ["", "== 스캔 요약 =="]
        for k, v in (("{REPO}", val(repo)), ("{ORG}", val(org)), ("{PROJECT}", val(project)),
                     ("{BASE_PACKAGE}", val(base_package)), ("{CONFIG_PREFIX}", val(config_prefix)),
                     ("{ERROR_CODES}", val(error_codes)), ("{EXTERNAL_ENABLE}", val(external_enable)),
                     ("모듈", " ".join(top_modules)), ("앱", " ".join(app_modules))):
            summary.append(f"   {_pad18(k)} {v}")
        if self.notes:
            summary += ["", "== 참고 (스캔이 내린 판정) =="] + [f"  - {n}" for n in self.notes]
        if self.warns:
            summary += ["", "== 확인 필요 =="] + [f"  - {w}" for w in self.warns]
        summary += [
            "", "== 사람이 채울 항목 (코드로 판정 불가) ==",
            "  §5 '책임' 열 — 각 서비스가 무슨 일을 하는지",
            "  §6 '벤더' 열 — 패키지명에 대응하는 벤더 한글 표기",
            "  glossary.md  — 업무 도메인 용어 (scan 대상 아님)",
        ]
        return body, summary


def _common_prefix(pkgs):
    """여러 앱 패키지의 최장 공통 접두 (세그먼트 단위) — 셸 awk 와 같은 판정."""
    if not pkgs:
        return ""
    parts = [p.split(".") for p in pkgs]
    n = min(len(p) for p in parts)
    for i in range(n):
        if any(p[i] != parts[0][i] for p in parts):
            n = i
            break
    return ".".join(parts[0][:n]) if n > 0 else ""


_COMMON_ASSETS_DU = """**신규 Spring Boot 백엔드의 기본 전제다.** REST API 서비스는 시작 시 `du-nbiz-java-common-spring`을 반드시 쓴다.
`spring`이 `core`·`observability`를 전이 포함하므로, Maven/Gradle 좌표 의존이면 `spring`만 선언한다. (`libs/` file 의존이면 jar 3개 — `conventions/build.md`)

| 항목 | 값 |
|---|---|
| group | `com.datau` |
| 현재 버전 | `1.3.0` |
| 기본 아티팩트 (REST API) | `du-nbiz-java-common-spring` |

프로젝트가 바뀌어도 이름이 유지되므로 문서에 **literal로 쓴다.** 적용 체크리스트는 `playbooks/bootstrap-common-lib.md`.

| 이름 | 제공 jar |
|---|---|
| `@EnableDatauFeignClients` | du-nbiz-java-common-spring |
| `@DatauApiResponse`, `ApiResponse`, `GlobalResponseBodyHandler` | du-nbiz-java-common-spring |
| `BizException`, `ErrorCode`, `SimpleErrorCode`, `ErrorCodeHolder`, `StandardErrorType` | du-nbiz-java-common-core (+ spring 예외 처리) |
| `GlobalExceptionHandler` | du-nbiz-java-common-spring |
| `SessionContext`, `@DatauSession`, `SessionStore` | du-nbiz-java-common-spring |
| `Page`, `PaginationRequest` | du-nbiz-java-common-core |
| `externalRestTemplate` (빈) | du-nbiz-java-common-spring |
| `@Mask`, `MaskingType` | du-nbiz-java-common-core |
| `AES256Util`, `JwtUtil` | du-nbiz-java-common-core |
| `DatauLogger`, `AccessLogFilter` | du-nbiz-java-common-spring |
| `TraceContextBridgeFilter` | du-nbiz-java-common-observability |

> `ExternalApiClient` / `ExternalRestTemplateProvider`는 공통 jar가 아니다. 소비 프로젝트 `external-client` 베이스다."""

_COMMON_ASSETS_NONE = """> **미확인 — du-nbiz 공통 jar 미사용.** 이 프로젝트가 쓰는 공통 자산으로 교체한다.
> 판단 기준: 다른 프로젝트로 옮겼을 때 이름이 바뀌면 §1·§2에 토큰으로, 유지되면 여기에 literal로.

| 이름 | 제공 jar |
|---|---|
| 미확인 | 미확인 |"""


def _lf_streams():
    """셸판과 바이트 단위로 같은 출력 — Windows 텍스트 모드의 CRLF 변환을 끈다."""
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(newline="\n")
        except (AttributeError, ValueError):
            pass


def run(args):
    _lf_streams()
    if not args.target:
        print("사용법: scan.sh <대상-프로젝트> [--write] [--org=X] [--project=Y]", file=sys.stderr)
        return EXIT_FAILURE
    root = Path(args.target)
    if not root.is_dir():
        print(f"오류: 대상 디렉토리 없음 — {args.target}", file=sys.stderr)
        return EXIT_FAILURE
    root = root.resolve()
    sc = _Scan(root, args.org, args.project_name)
    stack = detect_stack(root)   # 스택 판정은 core/project 하나 (ADR 0046)
    out_path = root / "claude_docs" / "project.md"
    bak = root / ".project.md.bak"   # claude_docs/ 밖 — SSOT 디렉토리에 원본 바인딩표를 남기지 않는다

    if stack == "mobile":
        # 모바일 도출기는 아직 없다. **백엔드 가지로 떨어뜨리지 않는다** — 그러면 RN
        # 저장소에 Gradle 모듈 인벤토리와 Spring 서비스·에러코드 대역 표가 깔린다.
        # 프론트 가지도 맞지 않는다: §5 의 '개발 포트'·'라우팅' 과 §6 '공유 패키지' 는
        # RN 에 해당하지 않는 항목이고, 그 자리에 무엇이 와야 하는지는 실물 RN
        # 저장소를 봐야 정해진다. 지금 정하면 추측이라 첫 저장소에서 버리게 된다.
        # 틀린 문서를 만드느니 미실행(2)으로 멈춘다 (스펙 0142 — scan 은 범위 밖).
        print("미실행: 모바일 저장소의 project.md 도출기는 아직 없다.", file=sys.stderr)
        print("        claude_docs/project.md 를 손으로 작성한다. conventions/mobile.md 가",
              file=sys.stderr)
        print("        §7 기술 스택을 참조하므로 §7 은 반드시 채운다 — 라이브러리를 규약에",
              file=sys.stderr)
        print("        박지 않고 그 절을 가리키기 때문이다.", file=sys.stderr)
        print("        도출기는 관례가 실물에서 확정된 뒤에 만든다.", file=sys.stderr)
        return EXIT_ENVIRONMENT

    if stack == "frontend":
        body, summary = sc.frontend()
        for line in sc.early:
            print(line, file=sys.stderr)
        if args.write:
            if out_path.is_file():
                shutil.copy2(out_path, bak)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(body, encoding="utf-8", newline="\n")
            print("== project.md 생성 (프론트) ==", file=sys.stderr)
            print(f"   대상: {out_path}", file=sys.stderr)
            if bak.is_file():
                print(f"   백업: {bak}  (claude_docs/ 밖 — 확인 후 지운다)", file=sys.stderr)
        else:
            sys.stdout.write(body)
        for line in summary:
            print(line, file=sys.stderr)
        return EXIT_OK

    body, summary = sc.backend()
    if args.write:
        if not (root / "claude_docs").is_dir():
            print("오류: claude_docs 없음 — install.sh 를 먼저 실행한다", file=sys.stderr)
            return EXIT_FAILURE
        if out_path.is_file():
            shutil.copy2(out_path, bak)
        out_path.write_text(body, encoding="utf-8", newline="\n")
        print("== project.md 생성 ==")
        print(f"   대상: {out_path}")
        if bak.is_file():
            print(f"   백업: {bak}  (claude_docs/ 밖 — 확인 후 지운다)")
    else:
        sys.stdout.write(body)
    for line in summary:
        print(line, file=sys.stderr)
    return EXIT_OK
