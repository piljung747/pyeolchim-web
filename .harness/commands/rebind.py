"""`harness rebind` — claude_docs/project.md 의 프로젝트 식별자를 새 값으로 일괄 치환한다.

셸 rebind.sh 의 Python 이관분 (ADR 0029 2단계, 스펙 0004). 셸은 이걸 exec 하는 런처다.
출력·종료 코드·백업 위치가 셸판과 같다 — selftest 의 rebind 케이스가 그 계약을 판정한다.

사용법: harness rebind <대상-프로젝트> <새-프로젝트명(소문자)> [새-조직명]
치환 범위는 §1~§2(식별자·프로젝트 소유 클래스)뿐이다. §4~§6 인벤토리는 코드베이스를
읽어야 하므로 `scan` 이 채운다.
"""

import re
import shutil
import sys
from pathlib import Path

from core.errors import EXIT_FAILURE, EXIT_OK

NAME = "rebind"
HELP = "project.md 의 프로젝트 식별자(§1~§2)를 새 값으로 치환한다 (저장소 전용 설치 도구)"

_NAME_RE = re.compile(r"^[a-z][a-z0-9-]*$")
_ORG_RE = re.compile(r"^[a-z][a-z0-9]*$")


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[common])
    p.add_argument("target", help="대상 프로젝트 (claude_docs/project.md 가 있는 루트)")
    p.add_argument("new", help="새 프로젝트명 — 소문자로 시작하는 [a-z0-9-]")
    p.add_argument("new_org", nargs="?", default="", help="새 조직명 — 소문자로 시작하는 [a-z0-9]")
    return p


def pascal(name):
    """my-service → MyService (하이픈 구분 단어마다 첫 글자만 올린다 — 나머지는 그대로)."""
    return "".join(part[:1].upper() + part[1:] for part in name.split("-"))


def bind_of(text, token):
    """`| \\`{TOKEN}\\` | \\`값\\` | 설명 |` 행의 3번째 칸 — 백틱·공백 제거 (셸 cur() 와 같은 판정)."""
    needle = f"`{token}`"
    for line in text.splitlines():
        if needle in line:
            parts = line.split("|")
            return parts[2].replace("`", "").replace(" ", "") if len(parts) > 2 else ""
    return ""


def subst(text, from_pat, to):
    """정규식 치환 — 셸 sed 's|from|to|g' 와 같다. from 이 to 와 같으면 손대지 않는다."""
    if from_pat == to:
        return text
    return re.sub(from_pat, to, text)


def rebind_text(text, new, new_org=""):
    """치환만 한다 (파일 I/O 없음 — 테스트가 이걸 본다). (새 본문, 안내 줄 목록) 을 준다.

    순서가 규칙이다: PascalCase 를 먼저 치환한다 — 소문자를 먼저 바꾸면 대문자형이 어긋난 채
    남는다. 마지막에 Java 패키지 세그먼트만 하이픈 제거형으로 되돌린다 (plugin id·yml 접두·
    저장소명의 하이픈은 정상이라 건드리지 않는다).
    """
    old = bind_of(text, "{PROJECT}")
    old_org = bind_of(text, "{ORG}")
    if not old:
        raise ValueError("project.md 에서 {PROJECT} 바인딩을 찾지 못했다")
    notes = []
    old_pascal, new_pascal = pascal(old), pascal(new)
    text = subst(text, re.escape(old_pascal), new_pascal)
    text = subst(text, re.escape(old), new)
    if new_org and old_org:
        text = subst(text, re.escape(old_org), new_org)
    new_pkg = new.replace("-", "")
    if new_pkg != new:
        org_eff = new_org or old_org
        text = subst(text, rf"com\.{re.escape(org_eff)}\.{re.escape(new)}", f"com.{org_eff}.{new_pkg}")
        notes.append(f"  보정  패키지 세그먼트 하이픈 제거: com.{org_eff}.{new} → com.{org_eff}.{new_pkg}")
    return text, notes, (old, old_org, old_pascal, new_pascal)


def run(args):
    for s in (sys.stdout, sys.stderr):   # 셸판과 같은 LF 출력 (Windows 텍스트 모드 CRLF 변환 끔)
        try:
            s.reconfigure(newline="\n")
        except (AttributeError, ValueError):
            pass
    target = Path(args.target)
    pm = target / "claude_docs" / "project.md"
    new, new_org = args.new, args.new_org or ""
    if not pm.is_file():
        print(f"오류: project.md 없음 — {pm}")
        return EXIT_FAILURE
    # 입력 검증 — 치환 패턴·메타문자 주입을 원천 차단한다 (셸판은 sed 구분자 때문이었고,
    # 여기서는 정규식 escape 로도 막히지만 규약은 같다: 이름은 [a-z0-9-] 뿐이다)
    if not _NAME_RE.match(new):
        print(f"오류: 프로젝트명은 소문자로 시작하는 [a-z0-9-] 만 허용 — '{new}'")
        return EXIT_FAILURE
    if new_org and not _ORG_RE.match(new_org):
        print(f"오류: 조직명은 소문자로 시작하는 [a-z0-9] 만 허용 — '{new_org}'")
        return EXIT_FAILURE

    text = pm.read_text(encoding="utf-8")
    try:
        new_text, notes, (old, old_org, old_pascal, new_pascal) = rebind_text(text, new, new_org)
    except ValueError as e:
        print(f"오류: {e}")
        return EXIT_FAILURE

    print("== project.md 재바인딩 ==")
    print(f"   대상: {pm}")
    print(f"   프로젝트: {old} → {new}")
    print(f"   PascalCase: {old_pascal} → {new_pascal}")
    if new_org:
        print(f"   조직: {old_org} → {new_org}")
    print()

    # 백업은 claude_docs/ 밖에 둔다 — SSOT 디렉토리 안에 **치환 전 바인딩표**가
    # 남으면 하네스 원본 프로젝트명이 그대로 살아 있는 문서가 하나 더 생긴다.
    bak = target / ".project.md.bak"
    shutil.copy2(pm, bak)
    print(f"  백업  {bak}")
    pm.write_text(new_text, encoding="utf-8", newline="\n")
    for n in notes:
        print(n)
    print("  치환  완료")
    print()
    print("치환된 §1~§2 결과:")
    in_sec = False
    for line in new_text.splitlines():
        if line.startswith("## 1."):
            in_sec = True
        elif line.startswith("## 3."):
            break
        if in_sec and line.startswith("|"):
            print(f"    {line}")
    print()
    print("남은 작업 — 스크립트가 채울 수 없는 부분:")
    print("  §3 조직 공통 자산 — du-nbiz jar 사용 여부에 따라 검토")
    print("  §4 모듈 인벤토리   — settings.gradle 의 include 목록")
    print("  §5 서비스/포트/대역 — application*.yml 의 server.port, *ErrorCodes 의 *_UPPER_CODE")
    print("  §6 클라이언트/벤더  — @FeignClient, external-client 하위 패키지")
    print("  → harness-install 스킬 Phase 3 이 대상 코드베이스를 스캔해 채운다.")
    print(f"  → 확인 후 {bak} 를 삭제한다.")
    return EXIT_OK
