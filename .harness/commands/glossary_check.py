"""`harness glossary-check` — 용어사전에서 **이번 변경이 더하거나 고친 행**의 비고를 판정한다 (ADR 0073).

사용법: glossary-check [<대상>] [--base=<ref>|--all] [--glossary=<파일>] [--json=<파일>]
  (기본)        작업 트리의 용어사전을 HEAD 와 대조한다 — 미커밋 변경 행만 판정
  --base=<ref>  <ref> 와의 merge-base 판본과 대조한다 (CI 클린 체크아웃용 — 커밋된 변경 + 미커밋)
  --all         모든 행을 판정한다 — 래칫 없이 정리 대상을 세는 용도다. 게이트로 쓰지 않는다
  --glossary    기본 claude_docs/glossary.md
  --json=<파일> 판정 결과를 JSON 으로 (판정기 공통 계약 — ADR 0011. 미실행(2)에는 쓰지 않는다)

종료 코드: 0 판정 통과 / 1 결함 / 2 미실행(용어사전 없음·git 기준 판본을 못 구함·판정할 행 없음)

FAIL (형태가 결정 가능하다):
  L  비고가 NOTE_MAX 자를 넘는데 이전 판본보다 길어졌다 (새 행이면 넘기만 해도). 래칫이다 —
     이미 긴 행을 고치면서 줄이지 못한 것은 경고로 둔다. 판정은 백틱 코드를 포함한 글자 수다
  H  비고에 경위가 있다 — 날짜(YYYY-MM-DD)·PR/이슈 번호(#123). 경위는 ADR·스펙·git 이 SSOT 다.
     백틱 안(파일명 `20261031-….sql`·색 `#333`)은 보지 않는다
  E  빈 칸 — 논리명·동의어·물리명·약어·비고 중 빈 칸. 해당 없음은 `-` 로 적는다
경고:
  R  비고가 스펙·ADR 번호를 둘 이상 인용한다 — 근거는 하나면 된다. 나머지는 그 ADR 이 잇는다
  L' 이미 상한을 넘던 행을 고쳤는데 줄이지 않았다
  F  첫 금지 문장(위반·쓰지 않는다·폐기…)이 비고 200자 뒤에서 시작한다 — 후보 추출기(1순위 200자)와
     grep 폴백(앞 300자)이 앞부분만 보므로 금지 이름은 앞쪽에 둔다

판정하지 않는 것: 비고의 의미(정의가 맞는가·금지 이름이 옳은가)는 naming-guardian 의 몫이다.
행의 정체는 (절, 논리명) 이고, 절을 옮긴 행은 논리명만으로 이전 판본을 찾는다.
"""

import copy
import os
import re
import subprocess
import sys
from pathlib import Path

from commands.naming_candidates import BAN, NOTE_CHARS
from core import gate_ledger
from core.fsutil import target_root
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK

NAME = "glossary-check"
HELP = "용어사전 변경 행의 비고 판정 — 길이 상한·경위 서술·빈 칸 (ADR 0073)"

DEFAULT_GLOSSARY = "claude_docs/glossary.md"
NOTE_MAX = 600          # 비고 상한 (글자). 설치본 실측 상위 10% 선 — ADR 0073 `## 실측`
FRONT_CHARS = NOTE_CHARS[1]   # 추출기가 1순위 행에 싣는 비고 앞부분과 같은 선
PH = "\u0001"
ESC = "\\|"
HEADING = re.compile(r"^#{1,6} ")
CODE = re.compile(r"`[^`]*`")
DATE = re.compile(r"(?<!\d)20\d\d-\d\d-\d\d(?!\d)")
REF = re.compile(r"(?<![\w&/])#\d+\b")
CITE = re.compile(r"(?:스펙|ADR)\s*h?\d{3,4}")   # h = 하네스 ADR 접두 대역 (스펙 0122)


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=None, help="대상 프로젝트 (claude_docs/glossary.md 가 있는 루트)")
    p.add_argument("--base", metavar="ref", default="", help="변경 기준 — merge-base 판본과 대조 (CI 용)")
    p.add_argument("--all", action="store_true", dest="all_rows", help="모든 행 판정 (래칫 없음 — 정리 대상 세기)")
    p.add_argument("--glossary", metavar="파일", default="", help=f"용어사전 (기본 {DEFAULT_GLOSSARY})")
    p.add_argument("--json", metavar="파일", default="", dest="json_out", help="판정 결과 JSON 출력 경로")
    return p


# ── 재료 ────────────────────────────────────────────────────────────────

def cells(line):
    return [c.strip().replace(PH, ESC) for c in line.replace(ESC, PH).split("|")][1:-1]


def read_rows(text):
    """`비고` 열이 있는 표의 행. 행 = dict(line, section, cols, logical, note, raw)."""
    rows, section, header, in_fence = [], "(머리말)", None, False
    for i, l in enumerate(text.split("\n"), 1):
        if l.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        if HEADING.match(l):
            section, header = l.lstrip("#").strip(), None
            continue
        if not l.startswith("|"):
            header = None
            continue
        c = cells(l.rstrip())
        if header is None:
            header = c if "비고" in c else []
            continue
        if not header or (c and set("".join(c)) <= set("-: ")):
            continue
        if len(c) < len(header):
            c += [""] * (len(header) - len(c))
        ni = header.index("비고")
        note = " | ".join(c[ni:])
        rows.append({"line": i, "section": section, "cols": list(zip(header[:ni], c[:ni])),
                     "logical": c[0], "note": note, "raw": l.rstrip()})
    return rows


def changed_rows(old_rows, new_rows):
    """새 판본에서 원문이 바뀐 행과 그 이전 비고 길이(None = 새 행)."""
    old_raw = {r["raw"] for r in old_rows}
    by_key, by_logical = {}, {}
    for r in old_rows:
        by_key[(r["section"], r["logical"])] = max(by_key.get((r["section"], r["logical"]), 0), len(r["note"]))
        by_logical[r["logical"]] = max(by_logical.get(r["logical"], 0), len(r["note"]))
    out = []
    for r in new_rows:
        if r["raw"] in old_raw:
            continue
        prev = by_key.get((r["section"], r["logical"]))
        if prev is None:
            prev = by_logical.get(r["logical"])
        out.append((r, prev))
    return out


# 장부에 싣는 실패 항목의 이름 (ADR h0143) — 부호만으로는 뜻을 알 수 없어 짧은 설명을 붙인다
FAIL_ITEMS = {"L": "L 비고가 상한보다 길다", "H": "H 비고에 경위가 있다", "E": "E 빈 칸이 있다"}


def judge_row(r, prev):
    """(fails, notes) — 각 항목은 (부호, 문장)."""
    fails, notes = [], []
    n = len(r["note"])
    if n > NOTE_MAX:
        if prev is None or n > prev:
            was = "새 행" if prev is None else "이전 %d자" % prev
            fails.append(("L", "비고 %d자 > 상한 %d자 (%s)" % (n, NOTE_MAX, was)))
        else:
            notes.append(("L'", "비고 %d자 — 상한 %d자를 넘던 행을 고쳤지만 줄이지 않았다 (이전 %d자)"
                          % (n, NOTE_MAX, prev)))
    prose = CODE.sub("", r["note"])
    hist = DATE.findall(prose) + REF.findall(prose)
    if hist:
        fails.append(("H", "비고에 경위 — %s" % " ".join(dict.fromkeys(hist))))
    empty = [h for h, v in r["cols"] if not v] + ([] if r["note"].strip() else ["비고"])
    if empty:
        fails.append(("E", "빈 칸 — %s (해당 없음은 `-`)" % "·".join(empty)))
    ban = BAN.search(r["note"])
    if ban and ban.start() > FRONT_CHARS:
        notes.append(("F", "첫 금지 문장이 비고 %d자 뒤 — 금지 이름은 앞 %d자 안에 둔다" % (ban.start(), FRONT_CHARS)))
    cites = list(dict.fromkeys(re.sub(r"\s+", " ", m) for m in CITE.findall(prose)))
    if len(cites) >= 2:
        notes.append(("R", "스펙·ADR 인용 %d개 — %s (근거는 하나면 된다)" % (len(cites), " · ".join(cites))))
    return fails, notes


# ── git ─────────────────────────────────────────────────────────────────

def _git(*a):
    try:
        r = subprocess.run(["git", "-c", "core.quotepath=off"] + list(a), capture_output=True,
                           text=True, encoding="utf-8", errors="replace")
    except OSError:
        return None
    return r.stdout if r.returncode == 0 else None


def old_text(rel, base):
    """대조할 이전 판본. (본문, 사유) — 본문이 None 이면 사유가 미실행 사유다.
    기준 판본에 파일이 없으면(새 용어사전) 빈 본문이다 — 모든 행이 새 행이다."""
    top = _git("rev-parse", "--show-toplevel")
    if top is None:
        return None, "git 저장소가 아니다 — 변경 행을 가릴 기준이 없다 (전체는 --all)"
    ref = "HEAD"
    if base:
        mb = _git("merge-base", base, "HEAD")
        if mb is None:
            return None, "--base=%s 의 merge-base 를 구하지 못했다" % base
        ref = mb.strip()
    prefix = (_git("rev-parse", "--show-prefix") or "").strip()
    body = _git("show", "%s:%s%s" % (ref, prefix, rel))
    if body is None:
        if _git("cat-file", "-e", ref) is None:
            return None, "기준 커밋 %s 가 없다" % ref
        return "", ""
    return body, ""


# ── 보고 ────────────────────────────────────────────────────────────────

def _jesc(s):
    out = s.replace("\\", "\\\\").replace('"', '\\"')
    return "".join(ch for ch in out if ch not in "\n\r\t")


def write_json(path, checks, npass, nfail, nnote, code):
    gate_ledger.counts(npass, nfail)
    if not path:
        return
    body = "".join('\n    {"section":"%s","status":"%s","name":"%s","detail":"%s"},'
                   % (_jesc(sec), st, _jesc(name), _jesc(detail)) for sec, st, name, detail in checks)
    out = ('{\n  "tool": "glossary-check",\n  "target": "%s",\n' % _jesc(str(Path.cwd())) +
           '  "pass": %d,\n  "fail": %d,\n  "note": %d,\n' % (npass, nfail, nnote) +
           '  "checks": [%s\n  ],\n' % body.rstrip(",") + '  "exit": %d\n}\n' % code)
    Path(path).write_text(out, encoding="utf-8", newline="\n")
    print()
    print("  보고  %s (--json)" % path)


# ── 본체 ────────────────────────────────────────────────────────────────

def gate(args):
    """게이트 장부 선언 (ADR h0140). 판정이면 (노드 id, 대상 경로), 판정하지 않는 호출이면 None."""
    return "glossary-check", target_root(args)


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

    rel = args.glossary or DEFAULT_GLOSSARY
    gp = Path(rel)
    if not gp.is_file():
        print("미실행: 용어사전이 없다 — %s" % rel, file=sys.stderr)
        return EXIT_ENVIRONMENT
    new_rows = read_rows(gp.read_text(encoding="utf-8"))

    if args.all_rows:
        targets, label = [(r, None) for r in new_rows], "전체 %d행" % len(new_rows)
    else:
        prev_body, why = old_text(gp.as_posix(), args.base)
        if prev_body is None:
            print("미실행: %s" % why, file=sys.stderr)
            return EXIT_ENVIRONMENT
        targets = changed_rows(read_rows(prev_body), new_rows)
        label = "%s 대비 바뀐 행 %d개" % ("기준 " + args.base if args.base else "HEAD", len(targets))
    if not targets:
        print("미실행: 판정할 행이 없다 — %s. 용어사전을 고치지 않은 변경이다" % label)
        return EXIT_ENVIRONMENT

    print("== 용어사전 비고 판정: %s (%s) ==" % (rel, label))
    print()
    checks, npass, nfail, nnote = [], 0, 0, 0
    for r, prev in targets:
        fails, notes = judge_row(r, prev)
        name = "L%d [%s] %s" % (r["line"], r["section"][:40], r["logical"][:40])
        if not fails and not notes:
            npass += 1
            checks.append((r["section"], "pass", name, ""))
            continue
        for code, msg in fails:
            gate_ledger.fail_item(FAIL_ITEMS.get(code, code))
            print("  FAIL  %s — %s %s" % (name, code, msg))
            nfail += 1
            checks.append((r["section"], "fail", name, "%s %s" % (code, msg)))
        for code, msg in notes:
            print("  WARN  %s — %s %s" % (name, code, msg))
            nnote += 1
            checks.append((r["section"], "note", name, "%s %s" % (code, msg)))
        if not fails:
            npass += 1

    print()
    print("== 결과: 통과 %d / 실패 %d / 경고 %d ==" % (npass, nfail, nnote))
    if nfail:
        print()
        print("비고에는 현행 규칙만 둔다 — 뜻·쓰는 자리·확정 철자·대표 금지 이름과 대안 (naming-check §6).")
        print("경위(언제·왜 바뀌었나)는 ADR·스펙·git 이 SSOT 다. 판정 기록 전체는 _workspace/02_naming_verdict.md 에 남는다.")
        write_json(json_out, checks, npass, nfail, nnote, EXIT_FAILURE)
        return EXIT_FAILURE
    write_json(json_out, checks, npass, nfail, nnote, EXIT_OK)
    return EXIT_OK
