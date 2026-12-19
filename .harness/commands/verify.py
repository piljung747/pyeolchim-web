"""`harness verify` — 하네스 정합성 검증 (셸 `verify.sh` 의 Python 진입점).

규칙의 단일 소유자는 validators/harness_verify 다 (P1-4 이관, 2026-08-12). 이 커맨드는
그 보고를 verify.sh 와 **문자 단위로 같은 텍스트**로 낸다 — selftest 의 verify 구간 케이스가
그 출력을 판정하므로 출력 계약이 곧 회귀망이다. `validate --report=verify` 도 그대로 남는다
(기존 호출자 호환). 이 이름이 따로 있는 이유는 Windows 에서 `harness.cmd verify .` 가 되게 —
셸 verify.sh 는 이걸 exec 하는 런처다 (ADR 0029 1단계, 스펙 0003).

인자: verify [<대상>] [--source <원본-하네스-저장소>]   (verify.sh 의 첫째·둘째 인자와 같다)
종료: 0 통과 / 1 확인 필요 항목 있음 / 2 환경(대상 경로 없음 등)
--json: stdout 으로 ADR 0011 모양 {tool,target,pass,fail,checks[{section,status,name,detail}],exit}.
        사람 출력은 --json 이 없을 때와 같다 (JSON 일 때만 텍스트 대신 JSON).
"""

import json
from pathlib import Path

from core.errors import EXIT_FAILURE, EXIT_OK
from core.workspace import Workspace
from validators import harness_verify

NAME = "verify"
HELP = "하네스 정합성 검증 — verify.sh 와 같은 출력 (규칙은 validators/harness_verify)"


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[common])
    p.add_argument("target", nargs="?",
                   help="대상 프로젝트 (기본: 현재 위치에서 탐색) — verify.sh 첫째 인자")
    p.add_argument("--source", metavar="경로",
                   help="원본 하네스 저장소 — ⑥⑦⑧⑫ 원본 대조 기준 (verify.sh 둘째 인자)")
    return p


def run(args):
    ws = Workspace.create(args.target or args.project)
    src = Path(args.source).resolve() if args.source else None
    rep = harness_verify.run_report(ws.root, src)
    rc = EXIT_FAILURE if rep.fail else EXIT_OK
    if args.json:
        fails = sum(1 for c in rep.checks if c["status"] == "fail")
        print(json.dumps({
            "tool": "verify",
            "target": str(ws.root),
            "pass": sum(1 for c in rep.checks if c["status"] == "pass"),
            "fail": fails,
            "checks": rep.checks,
            "exit": rc,
        }, ensure_ascii=False, indent=2))
    else:
        for line in rep.lines:
            print(line)
    return rc
