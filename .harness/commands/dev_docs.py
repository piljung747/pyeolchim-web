"""`harness dev-docs` — 개발 산출물 생성·검증 (ADR 0081 · 스펙 0044~0048).

사용법: dev-docs <동작> [--be=<백엔드>] [--fe=<프론트>] [--out=<산출물 경로>] [옵션]
  analyze         공통 메타데이터만 만든다 (metadata/metadata.json)
  build           분석 → HTML·Mermaid 생성 → 판정 → 이력 한 행
                    --only=erd,tables,apis,sequences,glossary,errors,batch,monitoring,external,release,config,architecture,operations  고른 산출물만 다시 쓴다
                    --changed                             메타데이터 다이제스트가 바뀐 산출물만 다시 쓴다
                    --service=<서비스>[,…]                그 서비스만 — 산출물은 <out>/by-service/<서비스> 에 따로 쓴다
                    --no-mermaid-check                    Playwright 구문 검증을 건너뛴다 (NOT_VERIFIED 로 남는다)
  check           판정기 — 지금 코드와 커밋된 산출물을 대조한다. 기본은 파일을 쓰지 않는다
                    --json=<파일>  판정 결과 JSON (판정한 실행에서만)   --record  보고서·이력도 쓴다
  flows-propose   업무 흐름 후보 sequences/flows.proposed.json (전부 confirmed=false, 사람에게 올린 적 없는 후보는 new=true)
  test-capture    테스트 실행으로 API 요청·응답 예시를 캡처한다 (스펙 0050). 기본은 계획·안전 판정만 보인다
                    --run          계획대로 실행한다 (안전 판정 통과일 때만)
                    --approve-env  계획에 나온 팀 개발 인프라(비밀 저장소 등) 접속을 사람이 승인했다
                    --tests=<Gradle 필터>[,…]  --service=<서비스>[,…]  결과는 api/test-examples.json
  serve           개발 산출물 미리보기 — 포털(/)을 로컬 HTTP 서버로 연다
                    --port=<포트>  기본 6010(쓰이고 있으면 다음 포트). 127.0.0.1 에만 연다   --open  브라우저로 연다
  status          직전 실행과의 차이

기본값: --be 는 현재 위치, --out 은 <be>/docs/development-docs.
  현재 위치가 프론트 저장소(package.json 만 있음)면 --be 는 project.md '## 페어 백엔드' 의 경로, --fe 는 현재 위치다.
  페어 백엔드가 없으면 미실행이다 — 산출물은 백엔드 저장소에만 만든다.
종료 코드: 0 통과 / 1 판정 실패·거부 / 2 미실행(대상 아님·판정할 재료 없음)
"""

import copy
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from core import gate_ledger
from core.devdocs import backend as be_mod
from core.devdocs import api_examples
from core.devdocs import batch as batch_mod
from core.devdocs import changes as changes_mod
from core.devdocs import render_batch
from core.devdocs import monitoring as monitoring_mod
from core.devdocs import fe_sentry
from core.devdocs import render_monitoring
from core.devdocs import external as external_mod
from core.devdocs import render_external
from core.devdocs import release as release_mod
from core.devdocs import render_release
from core.devdocs import envconfig as envconfig_mod
from core.devdocs import render_envconfig
from core.devdocs import architecture as architecture_mod
from core.devdocs import render_architecture
from core.devdocs import drawio_architecture
from core.devdocs import operations as operations_mod
from core.devdocs import portal as portal_mod
from core.devdocs import render_operations
from core.devdocs import search_index
from core.devdocs import (checker, e2e_examples, erd, errorcatalog, frontend, glossary, naming, render, render_erd, render_terms, schema_history,
                          schema_sql, sequence, testcap, testcases)
from core import project, security_report
from core.devdocs.model import INFERRED, KINDS, SCHEMA_VERSION, STATUSES, digest, git_rev
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK
from core.resources import harness_version

NAME = "dev-docs"
HELP = "개발 산출물 생성·정합성 판정 (ADR 0081)"
ACTIONS = ("analyze", "build", "check", "flows-propose", "status", "test-capture", "serve")
# 페이지를 만드는 산출물 — 화면은 분석(교차 판정 재료)만 하고 페이지를 만들지 않는다 (요청자 2026-11-10)
PAGE_KINDS = ("erd", "tables", "apis", "sequences", "glossary", "errors", "batch", "monitoring", "external", "release", "config", "architecture",
              "operations")
# 지난 판이 만들던 페이지 — 다음 build 가 지운다. dev-docs 가 만든 파일만 이 이름을 쓴다
# storybook/index.html·assets/storybook.js — Storybook 을 산출물에서 뺐다 (2026-11-18, 별도 스킬로 분리)
# erd/plan.json·plan.md·erdcloud.json — ERDCloud 연동을 HTML 캔버스로 바꿨다 (2026-11-18, 스펙 0079). erd/index.html 은 다시 만든다
RETIRED = ("screens/index.html", "reports/index.html", "reports/check.json", "storybook/index.html",
           "assets/storybook.js", "erd/plan.json", "erd/plan.md", "erd/erdcloud.json")
ENGINE = Path(__file__).resolve().parents[1]


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("action", choices=ACTIONS)
    p.add_argument("--be", default="", help="백엔드 저장소 (기본 현재 위치, 프론트 저장소면 project.md 의 페어 백엔드)")
    p.add_argument("--fe", default="", help="프론트 저장소 (화면목록·화면↔API 대조)")
    p.add_argument("--out", default="", help="산출물 경로 (기본 <be>/docs/development-docs)")
    p.add_argument("--only", default="", help="쉼표 목록: erd,tables,apis,sequences,glossary,errors,batch,monitoring,external,release,config,architecture,operations")
    p.add_argument("--changed", action="store_true", help="바뀐 산출물만 다시 쓴다")
    p.add_argument("--service", default="", help="쉼표 목록 — 그 서비스만")
    p.add_argument("--no-mermaid-check", action="store_true", dest="no_mermaid")
    p.add_argument("--json", metavar="파일", default="", dest="json_out")
    p.add_argument("--record", action="store_true", help="check: 보고서·이력도 쓴다")
    p.add_argument("--agent", default="", help="이력에 남길 실행 주체 (에이전트·모델)")
    p.add_argument("--run", action="store_true", help="test-capture: 실제로 테스트를 돌린다")
    p.add_argument("--approve-env", action="store_true", dest="approve_env",
                   help="test-capture: 계획에 나온 팀 개발 인프라 접속을 사람이 승인했다")
    p.add_argument("--port", type=int, default=6010, help="serve: 포트")
    p.add_argument("--open", action="store_true", help="serve: 브라우저로 연다")
    p.add_argument("--feed", default="", choices=("", "on", "off"),
                   help="build: 피드형 화면도 함께 싣는가 — site.json 의 feed 에 남기고 다음 build 부터 그 값을 쓴다 (기본 화면은 늘 문서형)")
    p.add_argument("--tests", default="", help="test-capture: Gradle --tests 필터 (쉼표 목록)")
    return p


# ── 경로·메타 ─────────────────────────────────────────────────────
def _paths(args):
    """(be, fe, out, 미실행 사유). --be 를 주지 않았는데 현재 위치가 프론트 저장소면 project.md 의
    `## 페어 백엔드` 를 백엔드로, 현재 위치를 프론트로 쓴다. 페어가 없으면 미실행이다 — 현재 위치를
    백엔드로 보면 `--fe` 만 준 실행이 프론트 저장소 안에 화면 분석뿐인 산출물을 만든다."""
    fe = Path(args.fe).resolve() if args.fe else None
    if args.be:
        be = Path(args.be).resolve()
    else:
        be = Path.cwd().resolve()
        if project.detect_stack(be) == "frontend":
            here, raw = be, project.pair_backend(be)
            if raw in ("", "-"):
                return here, fe, None, ("프론트 저장소다 — %s 에 '## 페어 백엔드' 가 없다. /link-backend 로 등록하거나 --be 로 "
                                        "백엔드 저장소를 준다 (산출물은 백엔드 저장소에 만든다)" % (here / "claude_docs" / "project.md"))
            be = (here / raw).resolve()
            if not be.is_dir():
                return here, fe, None, "페어 백엔드 경로가 없다 — %s (project.md '## 페어 백엔드' 의 경로 %s)" % (be, raw)
            if fe is None:
                fe = here
            print("백엔드: project.md 페어 백엔드 — %s (프론트: %s)" % (be, fe), file=sys.stderr)
    out = Path(args.out).resolve() if args.out else be / "docs" / "development-docs"
    return be, fe, out, None


def _project_name(be):
    p = be / "claude_docs" / "project.md"
    try:
        import re
        m = re.search(r"\|\s*`\{PROJECT\}`\s*\|\s*`([^`]+)`", p.read_text(encoding="utf-8"))
        if m:
            return m.group(1)
    except OSError:
        pass
    return be.name


def _now():
    return datetime.datetime.now().astimezone().replace(microsecond=0).isoformat()


def _names_root(out):
    return out.parents[1] if out.parent.name == "by-service" else out


def _read_json(p, default=None):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def _write(p, text):
    """내용이 같으면 쓰지 않는다 — 바뀌지 않은 산출물의 바이트·수정 시각을 지킨다 (스펙 0048 A4)."""
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    data = text.encode("utf-8") if isinstance(text, str) else text
    if p.is_file() and p.read_bytes() == data:
        return False
    p.write_bytes(data)
    return True


def _write_json(p, obj):
    return _write(p, json.dumps(obj, ensure_ascii=False, indent=1, sort_keys=True) + "\n")


# ── 분석 ─────────────────────────────────────────────────────────
def analyze_all(be, fe, out, services=None):
    has_schema = any(be.glob(schema_sql.SCHEMA_GLOB))
    has_java = (be / "apps").is_dir() and any(be.glob("apps/*/src/main/java"))
    if not has_schema and not has_java and fe is None:
        return None
    tables = schema_sql.analyze(be) if has_schema else []
    backend = be_mod.Backend(be) if has_java else None
    apis = backend.apis() if backend else []
    if backend:
        mt = backend.mapper_tables()
        ents = backend.entities()
        for t in tables:
            t["mappers"] = sorted(mt.get(t["name"], []), key=lambda m: m["mapper"])
            t["entities"] = [e for e in ents if e["table"] == t["name"]]
    screens = frontend.analyze(fe, apis if backend else None, backend.rewrite if backend else None) if fe else []
    tmap = {t["name"]: t for t in tables}
    for t in tables:
        t["apis"] = []
    for a in apis:
        for tn in a["tables"]:
            if tn in tmap:
                tmap[tn]["apis"].append(a["id"])
    amap = {a["id"]: a for a in apis}
    names_root = out.parents[1] if out.parent.name == "by-service" else out
    namer = naming.Namer(be, names_root, tables)
    for a in apis:
        a["title"], a["titleStatus"], a["titleSource"] = namer.name(a)
    # 요청 예시 값 — e2e 소스의 리터럴만 (요청자 2026-11-10, 스펙 0045 A10)
    examples = e2e_examples.collect(fe, apis, backend.rewrite if backend else None) if fe else {}
    for a in apis:
        a["e2eExample"] = examples.get(a["id"])
    # 테스트 기반 요청·응답 예시 — 정적 분석은 매번, 실행 캡처는 test-capture 가 남긴 파일을 읽는다 (스펙 0050)
    linked, orphans = testcases.analyze(be, apis, backend.error_codes.values() if backend else []) if backend else ({}, [])
    api_examples.attach(apis, linked, _read_json(names_root / "api" / "test-examples.json", None), be)
    if backend:
        errorcatalog.add_observed_errors(apis, list(backend.error_codes.values()))
    for s in screens:
        for c in s["apis"]:
            if c.get("apiId") in amap and s["id"] not in amap[c["apiId"]]["screens"]:
                amap[c["apiId"]]["screens"].append(s["id"])
    # 테이블별 스키마 변경 이력 — schema.sql 의 커밋 판본을 비교해 복원·누적한다 (스펙 0061). 쓰는 것은 build·analyze 다
    sres = schema_history.collect(be, names_root, tables, _now()) if has_schema else None
    all_tables = tables
    if services:
        tables = [t for t in tables if t["service"] in services]
        apis = [a for a in apis if a["service"] in services]
        keep = {a["id"] for a in apis}
        screens = [s for s in screens if any(c.get("apiId") in keep for c in s["apis"])]
    # ERD 관계 — 대상 찾기는 범위로 거르기 전 테이블 전부로 한다. 범위 밖 대상은 회색 상자가 된다 (스펙 0079)
    erd_md = erd.analyze(all_tables, _read_json(Path(names_root) / erd.GUIDES, {}) or {},
                         erd.join_pairs(backend.mapper_sql) if backend else {}, {t["name"] for t in tables})
    flows_def = _read_json(out / "sequences" / "flows.json", {"flows": []}).get("flows", [])
    ctx = sequence.Context(namer, tables, apis, _project_name(be), be, fe)
    seqs = sequence.build(flows_def, apis, screens, bool(backend and backend.gateway), ctx)
    for s in seqs:
        for aid in s["refs"]["apis"]:
            amap[aid].setdefault("sequences", []).append(s["id"]) if aid in amap else None
        for sid in s["refs"]["screens"]:
            for sc in screens:
                if sc["id"] == sid:
                    sc["sequences"].append(s["id"])
    md = {"schemaVersion": SCHEMA_VERSION, "tables": tables, "apis": apis, "screens": screens, "sequences": seqs,
          "testOrphans": orphans,
          "feignClients": backend.feign_clients() if backend else [],
          "errorCodes": sorted(backend.error_codes.values(), key=lambda e: e["name"]) if backend else [],
          "gateway": backend.gateway if backend else None, "erd": erd_md, "services": sorted({t["service"] for t in tables} | {a["service"] for a in apis})}
    # 용어사전·에러 코드 정의서 (스펙 0052·0053) — 원본은 glossary.md 와 오류코드 상수다. 새로 정의하지 않는다
    src, rows = glossary.load(be)
    guides = (_read_json(Path(out) / "errors" / "error-guides.json", {}) or {}).get("guides") or {}
    md["errors"] = errorcatalog.build(be, backend, md, rows, guides) if backend else {"codes": [], "undefined": [], "library": [], "observedUndefined": [],
                                                                            "handlers": [], "classes": []}
    # 용어사전은 에러 코드 정의서 뒤에 만든다 — 오류코드 행을 정의서로 잇는다 (스펙 0056)
    tguides = (_read_json(Path(out) / "glossary" / "term-guides.json", {}) or {}).get("guides") or {}
    tdecisions = (_read_json(Path(out) / glossary.DECISIONS, {}) or {}).get("decisions") or {}
    md["glossary"] = glossary.build(be, md, rows, src, tguides, decisions=tdecisions)
    # 배치 작업 명세서 — Job 설정과 스케줄러 매니페스트를 읽는다. 이름·설명은 사람이 적은 job-guides.json 에서만 (스펙 0073)
    bguides = (_read_json(Path(names_root) / batch_mod.GUIDES, {}) or {}).get("guides") or {}
    md["batch"] = batch_mod.analyze(be, backend, bguides)
    # 로그 및 모니터링 명세서 — 로그 모양은 lib jar 상수, 저장소 밖 구성은 monitoring-guides.json 과 내보낸 대시보드에서만 (스펙 0074)
    mguides = _read_json(Path(names_root) / monitoring_mod.GUIDES, {}) or {}
    md["monitoring"] = monitoring_mod.analyze(be, md, mguides, monitoring_mod.load_dashboards(names_root), fe_sentry.analyze(fe))
    # 외부시스템 연동 명세서 — 벤더 설정 prefix 의 mode 전환을 표지로 읽는다. 이름·용도는 vendor-guides.json 에서만 (스펙 0075)
    xg = _read_json(Path(names_root) / external_mod.GUIDES, {}) or {}
    md["external"] = external_mod.analyze(be, backend, md, xg.get("guides") or {}, xg.get("webhooks") or {})
    # 형상관리 및 배포 명세서 — 워크플로·매니페스트·git 태그에서 읽고, 브랜치 역할·승인·롤백은 release-guides.json 에서만 (스펙 0076)
    md["release"] = release_mod.analyze(be, md, _read_json(Path(names_root) / release_mod.GUIDES, {}) or {})
    # 환경설정 명세서 — yml 층·배포 매니페스트·Vault import 에서. 설명만 config-guides.json 에서 받는다 (스펙 0077)
    md["config"] = envconfig_mod.analyze(be, _read_json(Path(names_root) / envconfig_mod.GUIDES, {}) or {})
    # 소프트웨어 구성도 — 다른 산출물의 메타데이터를 C4 세 단계로 엮는다. 사람·표시 이름·설명은 architecture-guides.json 에서만 (스펙 0078)
    # 외부시스템 연동 명세서 뒤에 만든다 — 벤더·웹훅을 외부 시스템으로 쓴다
    ag = _read_json(Path(names_root) / architecture_mod.GUIDES, {}) or {}
    md["architecture"] = architecture_mod.analyze(be, backend, md, ag)
    # 운영 매뉴얼 — 운영 산출물 4종의 입구와 DB 변경 적용. 4종을 분석한 뒤에 만든다 — 없는 산출물의 줄을 뺀다 (스펙 0080)
    # 포털 프로젝트 문서 — 사람이 적은 portal-guides.json 의 extraDocs. 서비스별 산출물(by-service)에는 싣지 않는다 (스펙 0121)
    md["portal"] = portal_mod.empty() if out.parent.name == "by-service" else portal_mod.load(out)
    md["operations"] = operations_mod.analyze(be, md)
    if sres:
        # 전체 이벤트는 history/schema/ 에 있다 — 메타데이터에는 요약만 싣고, 화면용 전체는 밑줄 키로 넘긴다(파일에 쓰지 않는다)
        md["_schemaRes"], md["_schemaView"] = sres, schema_history.view(sres, tables, be)
        md["schemaHistory"] = {"total": len(sres["events"]), "added": len(sres["added"]), "pending": len(sres["pending"]),
                               "lastCommit": sres["state"]["lastCommit"], "git": sres["state"]["git"], "note": sres.get("note"),
                               "store": schema_history.STORE.as_posix()}
    md["digests"] = {k: digest(_digest_view(md, k)) for k in KINDS}
    md["stats"] = _stats(md)
    return md, flows_def, backend


def _public(md):
    """메타데이터 파일에 쓰는 값 — 밑줄 키(화면용 전체 이력)는 history/schema/ 에 따로 있다."""
    return {k: v for k, v in md.items() if not k.startswith("_")}


def _save_schema_history(out, md):
    if md.get("_schemaRes"):
        schema_history.save(out.parents[1] if out.parent.name == "by-service" else out, md["_schemaRes"])


def _digest_view(md, kind):
    if kind == "erd":
        return {"tables": md["tables"], "erd": md.get("erd")}
    if kind == "sequences":
        return [{k: v for k, v in s.items() if k != "syntax"} for s in md["sequences"]]
    if kind == "tables":
        # 스키마 이력이 늘면 테이블명세서를 다시 그린다 — 이벤트 ID 와 미커밋 차이만 본다
        sv = md.get("_schemaView") or {}
        return {"tables": md["tables"], "history": sorted(e["id"] for es in (sv.get("byTable") or {}).values() for e in es),
                "pending": sorted(e["id"] for es in (sv.get("pending") or {}).values() for e in es)}
    return md[kind]


def _stats(md):
    st = {"테이블": len(md["tables"]), "컬럼": sum(len(t["columns"]) for t in md["tables"]),
          "물리 FK": sum(len(t["foreignKeys"]) for t in md["tables"]),
          "서비스 간 논리 참조": sum(len(t["logicalRefs"]) for t in md["tables"]),
          "관계": len((md.get("erd") or {}).get("relations") or []),
          "추정 관계": sum(1 for r in (md.get("erd") or {}).get("relations") or [] if not r["verified"]),
          "API(외부)": sum(1 for a in md["apis"] if not a["internal"]), "API(내부)": sum(1 for a in md["apis"] if a["internal"]),
          "화면": sum(1 for s in md["screens"] if s["kind"] != "layout"), "시퀀스": len(md["sequences"]),
          "e2e 호출이 있는 API": sum(1 for a in md["apis"] if a.get("e2eExample")),
          "e2e 실제 값이 있는 API": sum(1 for a in md["apis"] if (a.get("e2eExample") or {}).get("literals"))}
    counts = {s: 0 for s in STATUSES}
    for t in md["tables"]:
        for c in t["columns"]:
            counts[c["logicalStatus"]] += 1
    for a in md["apis"]:
        counts[a["authStatus"]] += 1
    for s in md["screens"]:
        if s["accessStatus"]:
            counts[s["accessStatus"]] += 1
        for c in s["apis"]:
            counts[c["status"]] += 1
    for k, v in counts.items():
        st["상태 %s" % k] = v
    return st


def _meta(be, fe, project):
    srcs = {"backend": git_rev(be) or {}, "frontend": (git_rev(fe) or {}) if fe else None}
    for k, p in (("backend", be), ("frontend", fe)):
        if srcs.get(k) is not None and p is not None:
            srcs[k]["path"] = p.name
    if fe is not None and srcs.get("frontend") is not None:
        # 다음 check·build 가 --fe 없이도 같은 프론트를 보도록 백엔드 기준 상대 경로를 남긴다 (절대 경로는 PC 마다 다르다)
        try:
            srcs["frontend"]["relPath"] = os.path.relpath(fe, be).replace(os.sep, "/")
        except ValueError:
            pass   # Windows 에서 드라이브가 다르면 상대 경로가 없다 — 다음 실행은 --fe 를 다시 받는다
    return {"project": project, "generatedAt": _now(), "harnessVersion": harness_version(), "sources": srcs,
            "version": version_of(srcs), "sourceBase": source_base(be, (srcs.get("backend") or {}).get("commit"))}


def source_base(root, commit):
    """코드 근거 바로가기의 기준 주소 — origin 이 GitHub 이면 그 커밋의 blob 주소다.

    원격 주소의 사용자 정보(토큰 등)는 쓰지 않고 소유자·저장소 이름만 꺼낸다. GitHub 이 아니면 None 이고 경로만 보인다."""
    if not commit:
        return None
    try:
        url = subprocess.run(["git", "-C", str(root), "remote", "get-url", "origin"], capture_output=True, text=True,
                             timeout=30).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return None
    m = re.match(r"^(?:https?://(?:[^@/]+@)?github\.com/|git@github\.com:|ssh://git@github\.com/)([\w.-]+)/([\w.-]+?)(?:\.git)?/?$", url)
    return "https://github.com/%s/%s/blob/%s/" % (m.group(1), m.group(2), commit) if m else None


def version_of(srcs):
    """산출물 버전 = 백엔드 HEAD 커밋 (요청자 2026-11-10). 미커밋 변경이 있으면 -dirty 를 붙여 그 커밋과 구분한다.

    git 이 아니면 None 이다 — 시각으로 지어내지 않는다."""
    b = (srcs or {}).get("backend") or {}
    if not b.get("commit"):
        return None
    return b["commit"] + ("-dirty" if b.get("dirty") else "")


# ── Mermaid 구문 검증 ─────────────────────────────────────────────
def _skill_dir():
    for cand in (ENGINE.parent / ".claude" / "skills" / "dev-docs",):
        if cand.is_dir():
            return cand
    return None


def mermaid_check(fe, seqs, log):
    """Playwright 로 번들 Mermaid parse. 못 돌리면 None (NOT_VERIFIED)."""
    sk = _skill_dir()
    if not seqs:
        return {}
    if fe is None or sk is None or shutil.which("node") is None:
        log("Mermaid parse 미실행 — %s" % ("프론트 저장소 미지정" if fe is None else "node·스킬 자산 없음"))
        return None
    tmp = Path(tempfile.mkdtemp())
    try:
        (tmp / "in.json").write_text(json.dumps({view_key(s["id"], v): t for s in seqs for v, t in s["views"].items()},
                                                ensure_ascii=False), encoding="utf-8")
        r = subprocess.run(["node", str(sk / "scripts" / "mermaid-check.cjs"), str(fe), str(sk / "assets" / "mermaid.min.js"),
                            str(tmp / "in.json"), str(tmp / "out.json")], capture_output=True, text=True, timeout=300,
                           encoding="utf-8", errors="replace")
        if r.returncode != 0:
            log((r.stderr or "").strip() or "Mermaid parse 미실행")
            return None
        return _read_json(tmp / "out.json", {}).get("results")
    except (OSError, subprocess.SubprocessError) as e:
        log("Mermaid parse 미실행 — %s" % e)
        return None
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def view_key(fid, view):
    """Mermaid 검증 입력의 키이자 .mmd 파일 이름 — 기술 시퀀스는 흐름 ID 그대로다."""
    return fid if view == "technical" else "%s.%s" % (fid, view)


def _apply_mermaid(seqs, results):
    """parse·렌더 결과를 흐름마다 모은다. 렌더 점검(참여자 겹침·글자 잘림)은 보기마다 남긴다."""
    for s in seqs:
        if results is None:
            s["syntax"]["mermaid"] = "NOT_VERIFIED"
            continue
        rs = {v: results.get(view_key(s["id"], v)) or {} for v in s["views"]}
        bad = {v: r for v, r in rs.items() if not r.get("ok")}
        s["syntax"]["mermaid"] = "FAIL" if bad else "PASS"
        if bad:
            s["syntax"]["mermaidError"] = "; ".join("%s: %s" % (v, r.get("error")) for v, r in bad.items())
        s["render"] = {v: r.get("render") for v, r in rs.items() if r.get("render") is not None}


# ── 쓰기 ─────────────────────────────────────────────────────────
FEED_ASSETS = ("feed.css", "feed.js")


def _copy_assets(out, feed=False):
    sk = _skill_dir()
    if sk is None:
        raise RuntimeError("dev-docs 스킬 자산(.claude/skills/dev-docs/assets)이 없다")
    for name in ("docs.css", "docs.js", "sequences.js", "schema-history.js", "monitoring.js", "release.js", "config.js", "architecture.js", "operations.js", "ops-embed.js", "erd.js", "erd.css", "mermaid.min.js", "mermaid.LICENSE"):
        _write(out / "assets" / name, (sk / "assets" / name).read_bytes())
    # 피드형 자산 — site.json 의 feed 가 켜졌을 때만 싣고, 꺼지면 지난 build 가 둔 것을 지운다
    for name in FEED_ASSETS:
        if feed:
            _write(out / "assets" / name, (sk / "assets" / name).read_bytes())
        elif (out / "assets" / name).is_file():
            (out / "assets" / name).unlink()


# ── 사이트 설정 (site.json) ──────────────────────────────────────
# 사람이 정하는 표시 설정이다. 판정에 쓰지 않는다. 키:
#   feed            피드형 화면도 싣는가 (true/false). 없으면 문서형만 만든다 — 처음 build 때 스킬이 사람에게 묻고 --feed 로 넘긴다
#   name            머리·개요 제목의 이름 (없으면 프로젝트 이름)
#   brand.logo      머리 이름 자리에 싣는 SVG 파일 (산출물 기준 경로)
#   brand.mark      파비콘·피드형 개요 아바타로 쓰는 SVG 파일 (산출물 기준 경로)
#   brand.color     대표색 #RRGGBB — 피드형 배너 그라데이션·아이콘의 주색 (없으면 중립 회청색)
#   brand.tones     대표색의 톤 {dark, light, lighter} (#RRGGBB) — 피드형 아이콘 톤. 없으면 대표색에서 섞어 만든다
#   feedPrefix      피드형 커뮤니티 이름 앞머리 (예: "m/"). 없으면 붙이지 않는다
SITE_FILE = "site.json"


def _site_settings(out, project, feed_arg, log):
    path = out / SITE_FILE
    cfg = _read_json(path, {}) or {}
    if feed_arg:
        cfg["feed"] = feed_arg == "on"
        _write_json(path, cfg)
        log("사이트 설정: 피드형 %s → %s" % ("켬" if cfg["feed"] else "끔", path))
    elif "feed" not in cfg:
        log("사이트 설정: 피드형 여부가 정해지지 않았다 — 문서형만 만든다 (build --feed=on|off 로 정하면 %s 에 남는다)" % SITE_FILE)
    brand = cfg.get("brand") or {}
    if cfg.get("feed") and not (cfg.get("name") or brand):
        log("사이트 설정: 피드형이 켜졌지만 name·brand 가 없다 — 프로젝트 이름과 기본색으로 그린다 (dev-docs 스킬의 사이트 표시 초안을 거친다)")
    logo = None
    if brand.get("logo") and (out / brand["logo"]).is_file():
        logo = (out / brand["logo"]).read_text(encoding="utf-8")
        logo = re.sub(r"<\?xml[^>]*>\s*", "", logo).strip()
    elif brand.get("logo"):
        log("사이트 설정: brand.logo 파일이 없다 — 글자 이름을 쓴다 (%s)" % brand["logo"])
    mark = brand.get("mark") if brand.get("mark") and (out / brand["mark"]).is_file() else None
    color = brand.get("color")
    if color and not re.fullmatch(r"#[0-9A-Fa-f]{6}", color):
        log("사이트 설정: brand.color 는 #RRGGBB 여야 한다 — 기본색을 쓴다 (%s)" % color)
        color = None
    prefix = cfg.get("feedPrefix") or ""
    tones = {}
    for k, v in (brand.get("tones") or {}).items():
        if k in ("dark", "light", "lighter") and isinstance(v, str) and re.fullmatch(r"#[0-9A-Fa-f]{6}", v):
            tones[k] = v
        else:
            log("사이트 설정: brand.tones.%s 는 #RRGGBB 여야 한다 — 대표색에서 섞어 만든다" % k)
    return {"name": cfg.get("name"), "logo": logo, "mark": mark, "feed": bool(cfg.get("feed")), "prefix": prefix, "color": color, "tones": tones}


def _merged_ddl(md):
    lines = ["-- 개발 산출물 병합 DDL: dev-docs 가 서비스별 schema.sql 을 한 파일로 모은 보조 산출물이다", ""]
    for t in md["tables"]:
        lines.append("-- [%s] %s" % (t["service"], t["logical"]))
        lines.append(erd.table_ddl(t, t["foreignKeys"]).replace("(", "(\n  ", 1).replace(",", ",\n  ") + "\n")
    return "\n".join(lines)


def write_docs(out, md, meta, kinds, flows_def, report, history):
    written = []
    _copy_assets(out, feed=render.SITE.get("feed"))
    meta = dict(meta, security=security_report.portal_summary(out / "security"))
    pages = {"erd": ("erd/index.html", lambda: render_erd.index_page(meta, md)),
             "tables": ("tables/index.html", lambda: render.tables_page(meta, md)),
             "apis": ("api/index.html", lambda: render.apis_page(meta, md)),
             "sequences": ("sequences/index.html", lambda: render.sequences_page(meta, md, flows_def)),
             "glossary": ("glossary/index.html", lambda: render_terms.glossary_page(meta, md)),
             "errors": ("errors/index.html", lambda: render_terms.errors_page(meta, md)),
             "batch": ("batch/index.html", lambda: render_batch.batch_page(meta, md)),
             "monitoring": ("monitoring/index.html", lambda: render_monitoring.monitoring_page(meta, md)),
             "external": ("external/index.html", lambda: render_external.external_page(meta, md)),
             "release": ("release/index.html", lambda: render_release.release_page(meta, md)),
             "config": ("config/index.html", lambda: render_envconfig.config_page(meta, md)),
             "architecture": ("architecture/index.html", lambda: render_architecture.architecture_page(meta, md)),
             "operations": ("operations/index.html", lambda: render_operations.operations_page(meta, md))}
    for k in kinds:
        if k not in pages:
            continue
        rel, fn = pages[k]
        if _write(out / rel, fn()):
            written.append(k)
    if "operations" in kinds and _write(out / "operations" / render_operations.DB_PAGE, render_operations.db_changes_page(meta, md))             and "operations" not in written:
        written.append("operations")
    if "operations" in kinds:
        # 링크 모음 — 사람이 주소를 적는 파일이라 없을 때만 첫 판을 쓰고, 있으면 건드리지 않는다
        lpath = Path(_names_root(out)) / operations_mod.LINKS_FILE
        if not lpath.is_file():
            _write(lpath, json.dumps(operations_mod.LINKS_TEMPLATE, ensure_ascii=False, indent=2) + "\n")
        groups, lerr = operations_mod.read_links(lpath)
        if _write(out / "operations" / operations_mod.LINKS_PAGE, render_operations.links_page(meta, groups, lerr)) \
                and "operations" not in written:
            written.append("operations")
    if "sequences" in kinds:
        keep = set()
        for s in md["sequences"]:
            for v, text in s["views"].items():
                name = "%s.mmd" % view_key(s["id"], v)
                _write(out / "sequences" / name, text)
                keep.add(name)
        for old in (out / "sequences").glob("*.mmd"):
            if old.name not in keep:
                old.unlink()   # 확정이 풀린 흐름의 생성물 — dev-docs 가 만든 파일만 이 폴더에 있다
    if "tables" in kinds or "erd" in kinds:
        _write(out / "erd" / "schema.sql", _merged_ddl(md))
    if "erd" in kinds and (md.get("erd") or {}).get("present"):
        # 캔버스와 데이터 — 안내 화면(erd/index.html)은 위 pages 가 쓴다 (스펙 0079)
        for rel, text in (("erd/canvas.html", render_erd.canvas_page(meta)), ("erd/erd-data.js", render_erd.data_js(meta, md))):
            if _write(out / rel, text) and "erd" not in written:
                written.append("erd")
        # 분석자 후보 — 관계 안내 질문의 수치, 근거 없는 관계, 관계로 잡히지 않은 JOIN 쌍. 근거는 erd-guides.json 의 relations 로 옮긴다
        _write_json(out / "erd" / "erd-guides.proposed.json",
                    dict({"note": "unverified 의 evidence 를 코드 근거로 채워 erd-guides.json 의 relations 에 {테이블.컬럼: 근거} 로 옮긴다. "
                                  "대상이 틀렸으면 overrides 로 바로잡는다. joinOnly 는 관계로 잡히지 않은 JOIN 쌍이다"},
                         **erd.proposals(md["erd"])))
    if "glossary" in kinds and md.get("glossary", {}).get("terms"):
        # 쉬운 설명 후보 — 원문 첫 문장이 정의가 아닌 용어. dev-docs-analyst 가 채우고 사람이 확정해 term-guides.json 에 옮긴다 (스펙 0056)
        _write_json(out / "glossary" / "term-guides.proposed.json",
                    {"note": "쉬운 설명이 없거나 원문에서 구성한 용어다. summary 를 채운 항목을 term-guides.json 의 guides 에 옮기고, 사람이 검토하면 status=확정·reviewedBy 를 적는다",
                     "guides": glossary.proposals(md["glossary"]["terms"])})
    if "errors" in kinds and md.get("errors", {}).get("codes"):
        # 쉬운 설명 후보 — dev-docs-analyst 가 코드 근거로 채우고 사람이 확정해 error-guides.json 에 옮긴다 (스펙 0055)
        _write_json(out / "errors" / "error-guides.proposed.json",
                    {"note": "가이드가 없거나 낡은 오류다. 문장은 비어 있다. 채운 항목을 error-guides.json 의 guides 에 옮기고, 사람이 검토하면 status=확정·reviewedBy 를 적는다",
                     "guides": errorcatalog.proposals(md["errors"]["codes"])})
    if "batch" in kinds and (md.get("batch") or {}).get("present"):
        # 이름 후보 — 문장은 비워 둔다. 사람이 채워 job-guides.json 에 옮긴다 (스펙 0073)
        _write_json(out / "batch" / "job-guides.proposed.json",
                    {"note": "이름이 없는 Job 이다. name·description 을 채워 job-guides.json 의 guides 에 {Job 이름: {name, description}} 으로 옮긴다",
                     "guides": batch_mod.proposals(md["batch"])})
    if "external" in kinds and (md.get("external") or {}).get("present"):
        # 이름이 없는 벤더는 추정 이름을 vendor-guides.json 에 바로 채운다 — 사람이 적은 항목은 건드리지 않는다 (스펙 0075)
        gpath = Path(_names_root(out)) / external_mod.GUIDES
        filled = external_mod.fill_guides(_read_json(gpath, {}), md["external"])
        if filled is not None:
            _write_json(gpath, filled)
    if "architecture" in kinds:
        # 편집용 원본 — 구성도 페이지의 그림과 같은 셀 모델이다. 구성도가 없으면 쓰지 않고, 이름이 바뀐 지난 파일은 지운다 (스펙 0081)
        pages = drawio_architecture.build_pages(md.get("architecture") or {}, meta.get("project"))
        keep = drawio_architecture.drawio_name(meta.get("project")) if pages else None
        if pages and _write(out / "architecture" / keep, drawio_architecture.drawio_xml(pages)) and "architecture" not in written:
            written.append("architecture")
        for old in (out / "architecture").glob("*-architecture.drawio") if (out / "architecture").is_dir() else ():
            if old.name != keep:
                old.unlink()
    if "architecture" in kinds and (md.get("architecture") or {}).get("present"):
        # 설명이 없는 구성 요소·목적이 빈 호출·선 위 문구가 없는 호출 — 값은 비워 둔다. 채워 architecture-guides.json 으로 옮긴다 (스펙 0078·0081·0115)
        ag = _read_json(Path(_names_root(out)) / architecture_mod.GUIDES, {}) or {}
        pp = architecture_mod.purpose_proposals(md["architecture"])
        _write_json(out / "architecture" / "architecture-guides.proposed.json",
                    {"note": "설명이 없는 구성 요소와 목적이 빈 호출이다. elements 는 name·description·tech 를 채워 architecture-guides.json 의 elements 로, "
                             "purposes 는 무엇 때문에 부르는지를 채워 같은 파일의 purposes 로, protocols 는 통신 방식(예: HTTPS, TCP 고정길이 전문)을 채워 protocols 로 옮긴다. "
                             "사람(people)은 코드로 알 수 없어 직접 적는다. "
                             "labels 는 구성도 선 위에 적는 짧은 문구다. 분석자가 architecture-guides.json 의 labels 에 {text, status: \"추정\"} 으로 초안을 적고, "
                             "사람이 값을 문자열로 바꾸면 확정된다",
                     "elements": architecture_mod.proposals(md["architecture"], ag),
                     "purposes": {k: v for k, v in pp.items() if k != "protocols"}, "protocols": pp["protocols"],
                     "labels": architecture_mod.label_proposals(md["architecture"])})
    if "apis" in kinds:
        # 추정 명칭 후보 — 사람이 고쳐 api-names.json 에 옮기면 그 명칭이 이긴다 (스펙 0045 A8)
        cands = {a["id"]: {"title": a["title"], "method": a["method"], "path": a["path"]}
                 for a in md["apis"] if a.get("titleStatus") == INFERRED}
        _write_json(out / "api" / "api-names.proposed.json",
                    {"note": "추정 명칭이다. 고친 것을 api-names.json 의 names 에 {API ID: 명칭} 으로 옮긴다. 초안이면 {API ID: {name, status: 추정}} 으로 적는다", "names": cands})
    # 은퇴한 엔진 파일을 지운다. 다만 프로젝트 문서로 등록한 경로(예: screens/index.html 화면 정의서)는 엔진 파일이 아니다 (스펙 0121)
    registered = {d["href"] for d in (md.get("portal") or {}).get("docs") or []}
    for rel in RETIRED:
        if rel not in registered and (out / rel).is_file():
            (out / rel).unlink()
    for d in ("screens", "reports"):
        if (out / d).is_dir() and not any((out / d).iterdir()):
            (out / d).rmdir()
    _write(out / "index.html", render.index_page(meta, md, report, history))
    _write(out / render.SEARCH_PAGE, render.search_page(meta))
    # 전체 검색 색인 — 디스크의 모든 페이지에서 다시 만든다. --only 부분 빌드여도 다른 산출물 항목이 빠지지 않는다
    search_index.write(out, _write)
    return written


# ── 동작 ─────────────────────────────────────────────────────────
def gate(args):
    """게이트 장부 선언 (ADR h0140). 판정이면 (노드 id, 대상 경로), 판정하지 않는 호출이면 None."""
    if args.action != "check":
        return None
    if args.be:
        return "dev-docs-check", args.be
    # --be 없이 프론트 저장소에서 돌리면 실제 판정 대상은 페어 백엔드다 (_resolve 와 같은 규칙).
    # 장부는 판정한 저장소에 남긴다. 페어를 못 찾아 미실행으로 끝나는 실행은 현재 위치에 남는다
    here = Path.cwd()
    if project.detect_stack(here) == "frontend":
        raw = project.pair_backend(here)
        if raw not in ("", "-") and (here / raw).is_dir():
            return "dev-docs-check", here / raw
    return "dev-docs-check", "."


def run(args):
    be, fe, out, why = _paths(args)
    if why:
        print("미실행: %s" % why, file=sys.stderr)
        return EXIT_ENVIRONMENT
    log = lambda m: print(m, file=sys.stderr)
    if fe is not None and not fe.is_dir():
        print("오류: --fe 경로가 없다: %s" % fe, file=sys.stderr)
        return EXIT_FAILURE
    services = [s.strip() for s in args.service.split(",") if s.strip()] or None
    if services and not args.out and args.action != "test-capture":
        out = out / "by-service" / "+".join(services)
    t0 = time.time()
    if args.action == "status":
        return _status(out)
    prev_meta = (_read_json(out / "metadata" / "metadata.json", {}) or {}).get("meta") or {}
    if args.action == "check" and not prev_meta:
        # 산출물을 채택하지 않은 저장소다 — FAIL 로 내면 CI 게이트에 상시 빨간불이 선다 (ADR 0019 와 같은 선)
        print("미실행: 산출물 메타데이터가 없다 — %s (먼저 build 로 만든다)" % (out / "metadata" / "metadata.json"), file=sys.stderr)
        return EXIT_ENVIRONMENT
    if fe is None:
        rel = ((prev_meta.get("sources") or {}).get("frontend") or {}).get("relPath")
        if rel and (be / rel).is_dir():
            fe = (be / rel).resolve()
            log("프론트: 지난 build 가 남긴 경로를 쓴다 — %s" % fe)
    if args.action == "serve":
        return _serve(args, out)
    res = analyze_all(be, fe, out, services)
    if res is None:
        print("미실행: 분석할 재료가 없다 — %s 에 apps/*/src/main/resources/db/schema.sql·apps/*/src/main/java 가 없고 --fe 도 없다" % be,
              file=sys.stderr)
        return EXIT_ENVIRONMENT
    md, flows_def, backend = res
    meta = _meta(be, fe, _project_name(be))
    if args.action == "analyze":
        _save_schema_history(out, md)
        _write_json(out / "metadata" / "metadata.json", {"meta": meta, **_public(md)})
        print("메타데이터: 테이블 %d · API %d · 화면 %d · 시퀀스 %d → %s" % (len(md["tables"]), len(md["apis"]), len(md["screens"]),
                                                                  len(md["sequences"]), out / "metadata" / "metadata.json"))
        return EXIT_OK
    if args.action == "flows-propose":
        cands = sequence.propose(md["screens"], {a["id"]: a for a in md["apis"]})
        # 새 후보 — 사람에게 올린 적 없는 후보만 다시 묻는다. 올린 적 있는 것은 flows.json 의 흐름 id·steps 에 들었거나
        # reviewed(올렸지만 고르지 않은 후보 id)에 있다. 판정 근거를 flows.json 에 두는 것은, 후보 파일은 실행마다 덮이기 때문이다
        flows_doc = _read_json(out / "sequences" / "flows.json", {}) or {}
        seen = {f.get("id") for f in flows_def} | set(flows_doc.get("reviewed") or [])
        for c in cands:
            c["new"] = not (c["id"] in seen or any(set(c["steps"]) <= set(f.get("steps") or []) for f in flows_def))
        _write_json(out / "sequences" / "flows.proposed.json",
                    {"note": "후보다. 사람이 고르고 다듬어 flows.json 에 confirmed=true 로 옮긴다. 올렸지만 고르지 않은 후보 id 는 "
                             "flows.json 의 reviewed 에 더한다. new=true 는 아직 사람에게 올리지 않은 후보다",
                     "generatedAt": meta["generatedAt"], "flows": cands})
        print("흐름 후보 %d건 (새 후보 %d건) → %s" % (len(cands), sum(c["new"] for c in cands), out / "sequences" / "flows.proposed.json"))
        if not (out / "sequences" / "flows.json").is_file():
            print("  flows.json 이 아직 없다 — 확정한 흐름만 그 파일에 둔다")
        return EXIT_OK
    if args.action == "test-capture":
        return _test_capture(args, be, out, md, services)
    mres = None if args.no_mermaid else mermaid_check(fe, md["sequences"], log)
    _apply_mermaid(md["sequences"], mres)
    history = _read_history(out)
    if args.action == "check":
        render.configure_portal(md["portal"]["docs"])   # check --record 가 개요를 다시 그릴 때 메뉴가 지난 실행의 목록을 쓰지 않게 한다
        rep = checker.run(out, md, flows_def, fe is not None, mres)
        return _finish_check(args, out, md, meta, rep, flows_def, history, mres, t0, fe, kinds_written=None,
                             changed=None, record=args.record)
    # build
    prev = _read_json(out / "metadata" / "metadata.json", {}) or {}
    prev_d = prev.get("digests") or {}
    kinds = [k for k in (args.only.split(",") if args.only else PAGE_KINDS) if k]
    bad = [k for k in kinds if k not in PAGE_KINDS]
    if bad:
        print("오류: --only 값이 틀렸다: %s (허용: %s)" % (",".join(bad), ",".join(PAGE_KINDS)), file=sys.stderr)
        return EXIT_FAILURE
    changed = [k for k in KINDS if prev_d.get(k) != md["digests"][k]]
    item_changes = changes_mod.diff(prev, md)
    if args.changed and (prev.get("portal") or {}).get("docs") == md["portal"]["docs"]:
        # 프로젝트 문서 목록이 바뀌면 모든 페이지의 좌측 메뉴가 바뀌므로 변경분만 고르지 않는다 (스펙 0121)
        kinds = [k for k in kinds if k in changed or not _page_exists(out, k)]
    _save_schema_history(out, md)   # 이력을 먼저 쓴다 — 페이지 쓰기가 실패해도 다음 실행이 저장된 이력으로 다시 그린다
    _write_json(out / "metadata" / "metadata.json", {"meta": meta, **_public(md)})
    render.configure_site(**_site_settings(out, meta.get("project"), getattr(args, "feed", ""), log))
    render.configure_portal(md["portal"]["docs"])
    # 판정은 쓴 뒤의 문서로 한다 — 먼저 쓰고, 판정하고, 판정 결과를 보고서·개요에 반영한다
    written = write_docs(out, md, meta, kinds, flows_def, None, history)
    rep = checker.run(out, md, flows_def, fe is not None, mres)
    return _finish_check(args, out, md, meta, rep, flows_def, history, mres, t0, fe,
                         kinds_written=written, changed=changed, record=True, kinds=kinds, item_changes=item_changes)


def make_preview_server(out, port):
    """포털(out)을 / 에 내는 서버. 127.0.0.1 에만 연다. 포트가 쓰이고 있으면 다음 포트를 차례로 쓴다(20개까지)."""
    import functools
    import http.server

    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    class Server(http.server.ThreadingHTTPServer):
        def handle_error(self, request, client_address):
            # 브라우저가 페이지를 닫으며 끊은 연결은 서버 오류가 아니다
            if isinstance(sys.exc_info()[1], (ConnectionAbortedError, ConnectionResetError, BrokenPipeError)):
                return
            super().handle_error(request, client_address)

    last = None
    for p in ([port] if port == 0 else range(port, port + 20)):
        try:
            return Server(("127.0.0.1", p), functools.partial(Handler, directory=str(out)))
        except OSError as e:   # 포트 사용 중 — 다음 포트
            last = e
    raise last


def _serve(args, out):
    """개발 산출물 미리보기 서버 — 포털을 로컬 HTTP 서버로 연다."""
    if not (out / "index.html").is_file():
        print("미실행: 산출물이 없다 — 먼저 build 한다 (%s)" % out, file=sys.stderr)
        return EXIT_ENVIRONMENT
    try:
        httpd = make_preview_server(out, args.port)
    except OSError as e:
        print("미실행: %d~%d 포트를 열 수 없다 — %s (--port 로 다른 포트를 준다)" % (args.port, args.port + 19, e), file=sys.stderr)
        return EXIT_ENVIRONMENT
    port = httpd.server_address[1]
    if port != args.port:
        print("포트 %d 이 사용 중이라 %d 을 쓴다" % (args.port, port))
    print("개발 산출물 미리보기: http://127.0.0.1:%d/" % port)
    print("끝내려면 Ctrl+C")
    if getattr(args, "open", False):
        import webbrowser
        webbrowser.open("http://127.0.0.1:%d/" % port)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return EXIT_OK


def _test_capture(args, be, out, md, services):
    """테스트 실행 캡처. 기본은 계획과 안전 판정만 보인다 — 실행은 사람이 --run 으로 고른다 (ADR 0009 계획 기본)."""
    work = be / "build" / "dev-docs-capture"
    tests = [t.strip() for t in args.tests.split(",") if t.strip()]
    p = testcap.plan(be, services, tests, work, testcap.load_config(out))
    s = p["safety"]
    print("대상 서비스: %s" % ", ".join(p["services"]))
    print("DB: %s" % ("; ".join("%s (%s)" % (d["url"].split(";")[0], d["file"]) for d in s["datasources"]) or "설정 없음"))
    for k, v in sorted(s["blackholed"].items()):
        print("외부 벤더 주소 차단: %s=%s (원래 %s)" % (k, testcap.BLACKHOLE, v))
    for x in sorted({x["url"] for x in s["infra"]}):
        print("팀 개발 인프라 접속: %s — 테스트가 원래 쓰는 비밀 저장소·키 관리다. 실행하려면 --approve-env" % x)
    for x in sorted({x["url"] for x in s.get("disconnected") or []}):
        print("팀 개발 인프라 접속 끊음: %s — api/test-capture.json 의 offline 설정" % x)
    for k in sorted((p["config"].get("systemProperties") or {})):
        print("테스트 JVM 속성: %s (값은 출력하지 않는다)" % k)
    for x in s["unsafe"] + s["unsafeDatasources"]:
        print("차단할 수 없는 외부 주소: %s (%s)" % (x["url"], x["file"]), file=sys.stderr)
    print("명령: %s" % " ".join(p["command"]))
    if not s["safe"]:
        print("미실행: 안전한 테스트 환경을 확인하지 못했다 — 위의 외부 주소·DB 를 테스트에서 끊을 수 없다", file=sys.stderr)
        return EXIT_ENVIRONMENT
    if not args.run:
        print("계획만 보였다. 실행은 --run (팀 개발 인프라 접속이 있으면 --approve-env 도)")
        return EXIT_OK
    if s["infra"] and not args.approve_env:
        print("미실행: 팀 개발 인프라 접속을 사람이 승인하지 않았다 (--approve-env)", file=sys.stderr)
        return EXIT_ENVIRONMENT
    at = _now()
    try:
        rc, rows = testcap.run(be, p, work, lambda m: print(m, file=sys.stderr))
    except (OSError, subprocess.SubprocessError) as e:
        print("미실행: 테스트를 실행하지 못했다 — %s" % e, file=sys.stderr)
        return EXIT_ENVIRONMENT
    data = testcap.read_capture(p["captureFile"])
    if not data:
        print("미실행: 캡처가 비었다 (gradle exit %d) — 로그 %s" % (rc, work / "gradle.log"), file=sys.stderr)
        return EXIT_ENVIRONMENT
    meta = testcap.run_meta(be, p, rc, data, at)
    agg = testcap.aggregate(data, md["apis"], be, meta)
    path = out / "api" / "test-examples.json"
    _write_json(path, testcap.merge(_read_json(path, None), agg))
    n_ex = sum(len(v["examples"]) for v in agg["apis"].values())
    print("테스트 %d (통과 %d) · HTTP %d 행 · API %d 개 · 예시 %d 건 → %s" % (meta["testsRun"], meta["testsPassed"], meta["httpRows"],
                                                                 len(agg["apis"]), n_ex, path))
    if rc != 0:
        print("주의: gradle 이 %d 로 끝났다 — 실패한 테스트의 응답은 예시로 쓰지 않았다. 로그 %s" % (rc, work / "gradle.log"))
    print("다음: build 로 API명세서에 반영한다")
    return EXIT_OK


def _page_exists(out, k):
    return (out / {"erd": "erd", "tables": "tables", "apis": "api", "sequences": "sequences", "glossary": "glossary",
                   "errors": "errors", "batch": "batch", "monitoring": "monitoring", "external": "external", "release": "release", "config": "config", "architecture": "architecture",
                   "operations": "operations"}[k] / "index.html").is_file()


def _finish_check(args, out, md, meta, rep, flows_def, history, mres, t0, fe, kinds_written, changed,
                  record, kinds=None, item_changes=None):
    summary = rep.summary()
    code = rep.exit_code()
    gate_ledger.counts(summary["PASS"], summary["FAIL"])
    report = {"tool": "dev-docs", "target": str(out), "checkedAt": _now(), "summary": summary, "exit": code,
              "pass": summary["PASS"], "fail": summary["FAIL"],
              "checks": rep.checks}
    for c in rep.checks:
        mark = {"PASS": "  ok ", "WARN": " warn", "FAIL": " FAIL", "NOT_VERIFIED": "  n/v"}[c["verdict"]]
        print("%s [%s] %s%s" % (mark, c["area"], c["name"], (" — " + c["detail"]) if c["detail"] and c["verdict"] != "PASS" else ""))
    print("판정: PASS %d · WARN %d · FAIL %d · NOT_VERIFIED %d → exit %d" % (summary["PASS"], summary["WARN"], summary["FAIL"],
                                                                         summary["NOT_VERIFIED"], code))
    if args.json_out and code != EXIT_ENVIRONMENT:
        Path(args.json_out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.json_out).write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
        print("보고서: %s" % args.json_out)
    if record:
        m = checker.metrics(md, rep, fe is not None, flows_def, mres, time.time() - t0)
        # 실행 ID 는 산출물 버전(백엔드 커밋)이다. 같은 커밋을 여러 번 돌리면 같은 ID 가 이어진다 — 시각 열로 구분한다
        row = {"runId": meta.get("version") or "nogit-%s" % datetime.datetime.now().strftime("%Y%m%d-%H%M%S"),
               "version": meta.get("version"), "at": meta["generatedAt"], "action": args.action,
               "sources": {k: {"commit": (v or {}).get("commit"), "dirty": (v or {}).get("dirty")} for k, v in meta["sources"].items() if v},
               "generator": "harness dev-docs %s" % meta["harnessVersion"], "agent": args.agent or None,
               "targets": kinds, "written": kinds_written, "changed": changed,
               "verdicts": summary, "exit": code, "metrics": m, "checks": checker.check_keys(rep.checks)}
        if item_changes is not None:
            row["changes"] = item_changes
        hist = out / "history" / "runs.jsonl"
        hist.parent.mkdir(parents=True, exist_ok=True)
        with open(hist, "a", encoding="utf-8", newline="\n") as fh:
            fh.write(json.dumps(row, ensure_ascii=False, sort_keys=True) + "\n")
        history = history + [row]
        # 판정 결과는 개요 한 줄과 이력 행으로 남긴다 — 검증 보고서 페이지는 두지 않는다 (요청자 2026-11-10)
        _write(out / "index.html", render.index_page(dict(meta, security=security_report.portal_summary(out / "security")), md, report,
                                                     history))
        if kinds_written is not None:
            print("다시 쓴 산출물: %s (바뀐 메타데이터: %s) → %s" % (", ".join(kinds_written) or "없음", ", ".join(changed or []) or "없음",
                                                             out / "index.html"))
    if args.action == "build":
        # build 의 종료 코드는 생성 결과다. 판정 실패는 보고에 남기고 check 가 게이트로 막는다
        return EXIT_OK
    return code


def _read_history(out):
    p = out / "history" / "runs.jsonl"
    if not p.is_file():
        return []
    rows = []
    for line in p.read_text(encoding="utf-8").splitlines():
        try:
            rows.append(json.loads(line))
        except ValueError:
            continue
    return rows


def _status(out):
    rows = _read_history(out)
    if not rows:
        print("미실행: 실행 이력이 없다 — %s" % (out / "history" / "runs.jsonl"), file=sys.stderr)
        return EXIT_ENVIRONMENT
    last = rows[-1]
    prev = rows[-2] if len(rows) > 1 else None
    print("마지막 실행 %s (%s) · exit %s · %s" % (last["runId"], last["at"], last["exit"], last["verdicts"]))
    if prev:
        print("직전 실행 %s (%s) · exit %s" % (prev["runId"], prev["at"], prev["exit"]))
        for k in sorted(set(last["metrics"]) | set(prev["metrics"])):
            a, b = prev["metrics"].get(k), last["metrics"].get(k)
            if a != b:
                print("  %s: %s → %s" % (k, a, b))
        for k in ("FAIL", "WARN", "NOT_VERIFIED", "PASS"):
            if prev["verdicts"].get(k) != last["verdicts"].get(k):
                print("  판정 %s: %s → %s" % (k, prev["verdicts"].get(k), last["verdicts"].get(k)))
    print("바뀐 산출물: %s" % (", ".join(last.get("changed") or []) or "없음"))
    return EXIT_OK
