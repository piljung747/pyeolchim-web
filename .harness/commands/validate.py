"""`harness validate` — 등록된 검증기를 실행한다.

validators/ 레지스트리의 플러그인 구조를 통과시키는 커맨드다.
verify 정합성 항목(①~⑬)의 실행 진입점이다 (이관 완료 — 셸 verify.sh 는 이걸 부르는 래퍼).
fe-check.sh 는 아직 셸이다 — 이관 순서 4이고 착수 미확정이다 (ADR 0033 이 0006 을 대체).
종료 코드: fail 판정이 있으면 1, 없으면 0.
"""

import json

import validators
from core.errors import EXIT_FAILURE, EXIT_OK
from core.workspace import Workspace

NAME = "validate"
HELP = "등록된 검증기를 실행한다 (--list 로 목록 확인)"

_MARK = {"fail": "✗", "warn": "△", "info": "·"}


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[common])
    p.add_argument("--list", action="store_true", dest="list_only", help="검증기 목록만 출력")
    p.add_argument("--only", metavar="이름", help="지정한 검증기만 실행")
    p.add_argument("--source", metavar="경로",
                   help="원본 하네스 저장소 — 재바인딩·이력·jar 대조의 기준 (verify.sh 2번째 인자)")
    p.add_argument("--report", choices=["verify"],
                   help="verify: 셸 verify.sh 와 동일한 텍스트 보고 (래퍼가 쓴다)")
    return p


def run(args):
    # --report=verify — verify.sh 래퍼 전용 경로. 규칙의 단일 소유자는
    # validators/harness_verify 이고, 출력 텍스트는 셸 판과 문자 단위로 같다
    # (selftest 의 기존 케이스들이 그 출력을 판정한다 — 출력 계약이 곧 회귀망).
    if args.report == "verify":
        from pathlib import Path

        from validators import harness_verify
        ws = Workspace.create(args.project)
        src = Path(args.source).resolve() if args.source else None
        lines, failed = harness_verify.report(ws.root, src)
        for line in lines:
            print(line)
        return EXIT_FAILURE if failed else EXIT_OK

    items = validators.all_validators()
    if args.list_only:
        for name, fn in items:
            # 공백뿐인 docstring 은 truthy 라 `if fn.__doc__` 만으로는 못 거른다 —
            # strip 결과가 비면 splitlines()[0] 이 IndexError 다. strip 먼저.
            doc = (fn.__doc__ or "").strip()
            print(f"  {name:<24} {doc.splitlines()[0] if doc else ''}")
        return EXIT_OK

    ws = Workspace.create(args.project)
    if args.source:
        from pathlib import Path
        ws.verify_source = Path(args.source).resolve()  # harness_verify 가 읽는다
    findings = []
    ran = []
    for name, fn in items:
        if args.only and name != args.only:
            continue
        ran.append(name)
        findings.extend(fn(ws))
    if args.only and not ran:
        print(f"오류: 검증기가 없다 — {args.only} (--list 로 확인)")
        return EXIT_FAILURE

    fails = [f for f in findings if f.level == "fail"]
    if args.json:
        print(json.dumps(
            {"ran": ran,
             "findings": [{"validator": f.validator, "level": f.level, "message": f.message}
                          for f in findings],
             "failures": len(fails)},
            ensure_ascii=False, indent=2))
    else:
        for f in findings:
            print(f"  {_MARK.get(f.level, '?')} [{f.validator}] {f.message}")
        print(f"\n결과: {'실패 ' + str(len(fails)) + '건' if fails else '통과'} "
              f"(검증기 {len(ran)}종, 판정 {len(findings)}건)")
    return EXIT_FAILURE if fails else EXIT_OK
