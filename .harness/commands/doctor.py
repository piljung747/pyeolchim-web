"""`harness doctor` — 환경·설치 상태·기존 셸 하네스와의 충돌 여부 점검.

읽기 전용이다. 어떤 파일도 만들거나 고치지 않는다.
종료 코드: FAIL 이 하나라도 있으면 1, 아니면 0. (환경 자체가 없어 점검을
못 한 항목은 FAIL 이 아니라 WARN — 미실행을 실패로 세지 않는다.)
"""

import json
import platform
import re
import sys

from core import proc
from core.errors import EXIT_FAILURE, EXIT_OK, HarnessError
from core.workspace import Workspace

NAME = "doctor"
HELP = "환경·설치 상태와 기존 셸 하네스와의 충돌 여부를 점검한다"

OK, WARN, FAIL = "OK", "WARN", "FAIL"
_MARK = {OK: "✓", WARN: "△", FAIL: "✗"}


def register(sub, common):
    return sub.add_parser(NAME, help=HELP, parents=[common])


def run(args):
    checks = []

    def add(name, status, detail=""):
        checks.append({"check": name, "status": status, "detail": detail})

    v = sys.version_info
    add("python", OK if v >= (3, 9) else FAIL, f"{sys.version.split()[0]} ({sys.executable})")
    add("platform", OK, platform.platform())

    ws = None
    try:
        ws = Workspace.create(args.project)
        add("project-root", OK, str(ws.root))
    except HarnessError as e:
        add("project-root", FAIL, str(e))

    if ws:
        _check_workspace(ws, add)

    failures = [c for c in checks if c["status"] == FAIL]
    if args.json:
        print(json.dumps({"checks": checks, "failures": len(failures)}, ensure_ascii=False, indent=2))
    else:
        for c in checks:
            print(f"  {_MARK[c['status']]} {c['check']:<16} {c['detail']}")
        print(f"\n결과: {'실패 ' + str(len(failures)) + '건' if failures else '통과'} "
              f"(전체 {len(checks)}건, 경고 {sum(1 for c in checks if c['status'] == WARN)}건)")
    return EXIT_FAILURE if failures else EXIT_OK


def _check_workspace(ws, add):
    add("stack", OK, ws.stack + (" — 하네스 원본 저장소" if ws.harness_repo else ""))

    if ws.config.path:
        add("config", OK, f"{ws.config.path} 로드됨")
    else:
        add("config", WARN, ".harness/harness.yaml 없음 — 기본값으로 동작")

    if proc.which("git"):
        r = proc.run(["git", "--version"])
        add("git", OK if r.ok else WARN, (r.stdout or r.stderr).strip())
    else:
        add("git", WARN, "git 미설치 — 이력 기반 기능은 쓸 수 없다")
    add("git-repo", OK if (ws.root / ".git").exists() else WARN,
        ".git 있음" if (ws.root / ".git").exists() else "git 저장소가 아니다")

    # 기존 셸 하네스 자산 — 있으면 개수를 보고한다 (없어도 결함은 아니다: 미설치 대상일 수 있다)
    n_docs = len(list(ws.docs_dir.rglob("*.md"))) if ws.docs_dir.is_dir() else 0
    n_skills = len([d for d in ws.skills_dir.iterdir() if d.is_dir()]) if ws.skills_dir.is_dir() else 0
    n_scripts = len(list(ws.skills_dir.rglob("*.sh"))) if ws.skills_dir.is_dir() else 0
    add("shell-harness", OK if n_docs else WARN,
        f"claude_docs md {n_docs} / 스킬 {n_skills} / 셸 스크립트 {n_scripts}")

    # ── 충돌 점검 (전부 읽기만 한다) ──────────────────────────────
    # ① .gitignore 가 .harness 를 무시하면 엔진이 커밋에서 빠진다
    gi = ws.root / ".gitignore"
    ignored = False
    if gi.is_file():
        pats = [ln.strip().rstrip("/") for ln in gi.read_text(encoding="utf-8").splitlines()
                if ln.strip() and not ln.lstrip().startswith("#")]
        ignored = ".harness" in pats
    add("gitignore", FAIL if ignored else OK,
        ".gitignore 가 .harness 를 무시한다 — 커밋되지 않는다" if ignored
        else ".harness 는 무시 규칙에 없다 (커밋 대상)")

    # ② ADR 0003: .harness 는 backend 설치에 배포된다 — install.sh 에 배포 블록이
    #    **있어야** 정상이다. 구판 검사는 반대였다("배포되지 않는다"가 전제라 참조
    #    자체를 경고) — ADR 0003 이후 정상 상태를 경고하는 오탐이 됐고, 오탐은
    #    진짜 경고를 묻는다. 이 검사는 하네스 저장소에서만 돈다 — harness-install
    #    은 REPO_ONLY 라 대상에는 install.sh 자체가 없다.
    #    배포 규칙의 SSOT 는 core/deploy.py 다 (ADR 0029 2단계) — 셸 텍스트를 읽지 않는다.
    if ws.harness_repo:
        from core import deploy
        ok_ = "backend" in deploy.ENGINE_STACKS
        add("engine-deploy", OK if ok_ else WARN,
            "core/deploy.py ENGINE_STACKS 에 backend 있음 (ADR 0003 — backend 설치에 엔진 배포)" if ok_
            else "core/deploy.py ENGINE_STACKS 에 backend 가 없다 — 엔진이 대상에 안 간다 (ADR 0003 회귀)")
    else:
        add("engine-deploy", OK, "harness-install 미설치 저장소 — 충돌 지점 없음")

    if ws.stack == "backend":
        gw = ws.root / "gradlew"
        add("gradlew", OK if gw.is_file() else WARN,
            "gradle wrapper 있음" if gw.is_file() else "gradlew 없음 — 빌드 관련 기능 제한")
