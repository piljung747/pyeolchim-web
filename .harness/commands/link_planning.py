"""`harness link-planning` — 개발 저장소에 기획 저장소를 읽기 전용으로 등록한다 (스펙 0093 §2.1 · ADR 0096).

사용법: link-planning <개발 저장소> <기획 저장소>
        link-planning <개발 저장소> --remove

등록은 개발 저장소 `claude_docs/project.md` 의 `## 기획 저장소` 절의 `경로: <기획 저장소>` 한 줄이다.
spec-check 가 스펙 머리표의 `기획 근거` 를 이 기획 저장소와 대조한다. 기획 저장소의 파일은 읽기만 한다.
경로는 받은 그대로 적는다 — 상대 경로면 개발 저장소 루트 기준이다. 절대 경로는 머신마다 달라 경고한다.

종료 코드: 0 등록·삭제 / 1 지울 등록이 없음 / 2 미실행(경로 없음, 개발 저장소가 기획 설치본,
           대상이 기획 설치본이 아님, project.md 없음, 줄바꿈이 든 경로)
"""

import copy
import re
from pathlib import Path

from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK
from core.project import installed_stack, manifest_stack

NAME = "link-planning"
HELP = "개발 저장소에 기획 저장소(경로)를 읽기 전용으로 등록한다 — spec-check 가 기획 근거를 대조한다 (ADR 0096)"

PROJECT_MD = "claude_docs/project.md"
SECTION = "## 기획 저장소"
KEY = "경로:"
INTRO = ("`/link-planning` 이 쓴다. 이 저장소의 스펙이 `기획 근거` 로 가리키는 기능의 기획 저장소다. "
         "상대 경로는 이 저장소 루트 기준이다.")
FENCE = re.compile(r"^\s*(```|~~~)")


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", help="개발 저장소 루트")
    p.add_argument("planning", nargs="?", default="", help="기획 저장소 경로 (상대 경로 권장)")
    p.add_argument("--remove", action="store_true", help="기획 저장소 등록을 지운다")
    return p


def is_planning(root):
    return manifest_stack(root) == "planning" or installed_stack(root) == "planning"


def _layout(lines):
    """(절 시작, 절 끝, 등록 줄) — 줄 번호. 없으면 None. 코드 블록 안은 보지 않고, 절은 다음 `#`·`##` 에서 끝난다."""
    fence, start, end, at = False, None, len(lines), None
    for i, l in enumerate(lines):
        if FENCE.match(l):
            fence = not fence
            continue
        if fence:
            continue
        if start is None:
            if l.strip() == SECTION:
                start = i
        elif re.match(r"^#{1,2} ", l):
            end = i
            break
        elif at is None and l.strip().startswith(KEY):
            at = i
    return start, end, at


def registered_path(root):
    """등록된 기획 저장소 경로 문자열 또는 "". spec-check 가 읽는다."""
    pm = Path(root) / PROJECT_MD
    if not pm.is_file():
        return ""
    lines = pm.read_text(encoding="utf-8-sig").split("\n")
    _, _, at = _layout(lines)
    return lines[at].strip()[len(KEY):].strip() if at is not None else ""


def run(args):
    root = Path(args.target).resolve()

    def skip(reason):
        print("미실행: %s" % reason)
        return EXIT_ENVIRONMENT

    if not root.is_dir():
        return skip("개발 저장소 디렉토리가 없다 — %s" % args.target)
    if is_planning(root):
        return skip("%s 는 planning 설치본이다 — 기획 저장소 등록은 개발 저장소(backend·frontend)에 한다" % root)
    pm = root / PROJECT_MD
    if not pm.is_file():
        return skip("%s 가 없다 — harness install 로 설치본을 갱신한다" % PROJECT_MD)
    data = pm.read_bytes()
    bom = data.startswith(b"\xef\xbb\xbf")
    raw = data.decode("utf-8-sig")
    nl = "\r\n" if "\r\n" in raw else "\n"
    lines = raw.replace("\r\n", "\n").split("\n")
    start, end, at = _layout(lines)

    def save(new):
        text = "\n".join(new).rstrip("\n") + "\n"
        pm.write_bytes((b"\xef\xbb\xbf" if bom else b"") + text.replace("\n", nl).encode("utf-8"))

    if args.remove:
        if args.planning:
            return skip("--remove 는 기획 저장소 경로와 함께 주지 않는다")
        if at is None:
            print("FAIL: 기획 저장소 등록이 없다")
            return EXIT_FAILURE
        save(lines[:at] + lines[at + 1:])
        print("삭제  기획 저장소 등록")
        return EXIT_OK

    if not args.planning:
        return skip("기획 저장소 경로를 준다 (link-planning <개발 저장소> <기획 저장소>)")
    given = args.planning
    if "\n" in given or not given.strip():
        return skip("기획 저장소 경로 `%s` 에 줄바꿈이 있거나 비었다" % given)
    plan = Path(given) if Path(given).is_absolute() else root / given
    if not plan.is_dir():
        return skip("기획 저장소 경로가 없다 — %s (상대 경로는 개발 저장소 루트 기준이다)" % given)
    if not is_planning(plan.resolve()):
        return skip("%s 는 planning 스택 설치본이 아니다 — 기획 저장소만 등록한다" % given)
    shown = given.replace("\\", "/")
    row = "%s %s" % (KEY, shown)
    if at is not None:
        new, verb = lines[:at] + [row] + lines[at + 1:], "갱신"
    elif start is not None:
        new, verb = lines[:start + 1] + ["", row] + lines[start + 1:], "등록"
    else:
        while lines and not lines[-1].strip():
            lines = lines[:-1]
        new, verb = lines + ["", SECTION, "", INTRO, "", row, ""], "등록"
    save(new)
    print("%s  기획 저장소 → %s" % (verb, shown))
    if Path(given).is_absolute():
        print("  경고  절대 경로다 — 다른 머신에서는 깨진다. 개발 저장소 루트 기준 상대 경로를 권한다")
    return EXIT_OK
