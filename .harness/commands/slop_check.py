"""`harness slop-check` — 산출물 문서에서 정보를 더하지 않는 표현과 숨은 문자를 세어 경고한다 (스펙 0233 · ADR h0185).

사용법: slop-check [<대상>] [--files=<a.md,b.md>] [--changed] [--base=<ref>] [--all] [--json=<파일>]
  (기본)        작업 트리를 HEAD 와 대조해 바뀐 문서의 바뀐 문단만 본다
  --files       판정할 파일을 고른다 (쉼표 구분, 대상 루트 상대). 지정한 파일은 전체를 본다
  --changed     --files 와 함께 쓰면 지정한 파일에서도 바뀐 문단만 본다
  --base=<ref>  바뀐 문단의 기준을 <ref> 와의 merge-base 판본으로 한다
  --all         git 이 추적하는 대상 문서 전체를 본다 (오탐 보정용)
  --json=<파일> 판정 결과를 JSON 으로 (판정기 공통 계약 — ADR 0011. 미실행(2)에는 쓰지 않는다)
  --mode        `slop_review.mode` 한 낱말을 출력한다 (off·manual·advisory·enforce). 판정하지 않는다 (스펙 0234)
  --verdict=<파일>  `ai-slop-review` 가 쓴 판정 JSON 을 확인한다 — 자동 실행의 enforce 가 읽는 종료 코드다 (스펙 0234)

종료 코드: 0 판정함(경고가 있어도 0) / 2 미실행(판정할 문서 없음·git 기준 판본 없음·`slop_review.mode: off`).
  표현 판정은 1 을 쓰지 않는다. 표현 문제만으로는 막지 않는다 (ADR h0185 결정 3).
  --verdict 만 1 을 쓴다: 0 CRITICAL 발견 없음(FAIL 이어도 HIGH 뿐이면 0 이고 경고로 보인다) / 1 표현 영역이 아닌 CRITICAL 발견 /
  2 판정 파일 없음·형식 오류·대상 파일 없음·해시 다름·INCONCLUSIVE·판정 값과 발견의 어긋남·mode off.

대상: Markdown(.md)·텍스트(.txt) 문서다. 기본과 --all 은 하네스 지시문(INSTRUCTION)과 쌓이는 기록을 뺀다.
--files 로 지정하면 그 범위를 묻지 않는다. 문서가 아닌 텍스트 파일(소스코드 등)을 지정하면 H 만 본다.
판정 단위는 산문 문단과 목록 항목이다. 코드 블록·표·제목·frontmatter 와 백틱·따옴표 안은 보지 않는다.

경고:
  V  어휘 항목(`rules/slop-lexicon.json`)이 걸린다 — 관용 표현, 서론·맺음 문구, 대화 응답의 머리말
  T  번역투·결산어·분열문 패턴(`core/korean_style.py`)이 걸린다. `docs/planning/` 은 plan-docs-check 가 세므로 뺀다
  R  같은 문장이 두 번 이상 나온다 (30자 이상인 문장만. 백틱 코드가 든 문장은 명령·식별자를 가리키는 정형 줄이라 뺀다)
  H  숨은 문자가 있다 — 폭 없는 문자·양방향 제어 문자·태그 문자·소프트 하이픈. 코드 블록 안도 본다

판정하지 않는 것: 내용이 충분한가, 근거가 있는가, SSOT 와 맞는가, 뜻이 같은 문장의 반복은 `ai-slop-review` 스킬이
`conventions/slop.md` 로 판정한다. 이 검사의 경고 0건은 그 판정을 대신하지 않는다.
"""

import copy
import hashlib
import json
import os
import re
import sys
from pathlib import Path

from commands import prose_check as pc
from core import config as config_mod
from core import gate_ledger
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK
from core.fsutil import target_root
from core.korean_style import STYLE_QUOTE_RX, STYLE_RULES
from core.resources import resource_path

NAME = "slop-check"
HELP = "산출물 문서의 관용 표현·반복·숨은 문자 경고 — 경고만 낸다 (스펙 0233 · ADR h0185)"

LEXICON = "rules/slop-lexicon.json"
DOC_EXT = (".md", ".txt")
# 하네스 지시문 — 독자가 에이전트라 기본 대상이 아니다 (ADR h0185 결정 12). --files 로 지정하면 본다
INSTRUCTION = (".claude/", ".cursor/", ".harness/", "claude_docs/conventions/", "claude_docs/playbooks/",
               "AGENTS.md", "CLAUDE.md", "claude_docs/conventions.md", "claude_docs/harness-guide.md")
PLANNING_DIR = "docs/planning/"   # 문장 패턴(T)은 plan-docs-check 의 `문장` 주의가 센다 (스펙 0113)
WINDOW = 12        # 어휘 항목의 exclude 를 찾는 앞뒤 글자 수 — 참고 저장소의 값이다
REPEAT_MIN = 30    # 이보다 짧은 문장의 반복은 세지 않는다 ("해당 없음." 같은 정형 문장)
SHOW = 15          # 사람 출력에서 파일마다 보일 경고 수. JSON 에는 전부 싣는다
HIDDEN = ((0x200B, 0x200C, "폭 없는 문자"), (0x2060, 0x2060, "폭 없는 문자"), (0xFEFF, 0xFEFF, "폭 없는 문자"),
          (0x200E, 0x200F, "양방향 제어 문자"), (0x202A, 0x202E, "양방향 제어 문자"),
          (0x2066, 0x2069, "양방향 제어 문자"), (0xE0000, 0xE007F, "태그 문자"), (0x00AD, 0x00AD, "소프트 하이픈"))


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=None, help="대상 프로젝트 루트")
    p.add_argument("--files", metavar="목록", default="", help="판정할 파일 (쉼표 구분) — 전체를 본다")
    p.add_argument("--changed", action="store_true", help="--files 로 지정한 파일에서도 바뀐 문단만 본다")
    p.add_argument("--base", metavar="ref", default="", help="바뀐 문단의 기준 — merge-base 판본")
    p.add_argument("--all", action="store_true", dest="all_files", help="추적되는 대상 문서 전체")
    p.add_argument("--json", metavar="파일", default="", dest="json_out", help="판정 결과 JSON 출력 경로")
    p.add_argument("--mode", action="store_true", dest="show_mode", help="slop_review.mode 를 출력한다")
    p.add_argument("--verdict", metavar="파일", default="", help="ai-slop-review 판정 JSON 을 확인한다")
    return p


# ── 대상 ────────────────────────────────────────────────────────────────

def in_scope(rel):
    if not rel.endswith(DOC_EXT) or rel in pc.EXCLUDE or rel.startswith(pc.RECORD_DIRS):
        return False
    if any(("/" + d) in ("/" + rel) for d in pc.EXCLUDE_DIRS):
        return False
    return not any(rel == i or (i.endswith("/") and rel.startswith(i)) for i in INSTRUCTION)


def load_lexicon(root):
    """[(id, 표제어, regex, exclude 또는 None, 고치는 방법)]. 파일이 없으면 빈 목록."""
    p = resource_path(root, LEXICON)
    if not p or not Path(p).is_file():
        return []
    data = json.loads(Path(p).read_text(encoding="utf-8"))
    return [(e["id"], e["headword"], re.compile(e["regex"]),
             re.compile(e["exclude"]) if e.get("exclude") else None, e.get("fix", "")) for e in data["entries"]]


# ── 판정 ────────────────────────────────────────────────────────────────

def entry_hits(rx, ex, text):
    """exclude 가 앞뒤 WINDOW 자 안에 없는 매치 수."""
    return sum(1 for m in rx.finditer(text)
               if not (ex and ex.search(text[max(0, m.start() - WINDOW): m.end() + WINDOW])))


def hidden_chars(text, skip_lines=()):
    """{(이름, 코드포인트): [줄 번호]}. 파일 맨 앞의 BOM 은 세지 않는다."""
    out = {}
    for no, line in enumerate(text.split("\n"), 1):
        if no in skip_lines:
            continue
        for col, ch in enumerate(line):
            cp = ord(ch)
            if cp < 0xAD or (no == 1 and col == 0 and cp == 0xFEFF):
                continue
            for lo, hi, name in HIDDEN:
                if lo <= cp <= hi:
                    out.setdefault((name, cp), []).append(no)
                    break
    return out


def _lines(nos):
    uniq = sorted(set(nos))
    return ", ".join(str(n) for n in uniq[:5]) + (" …" if len(uniq) > 5 else "")


def judge_doc(rel, new_text, old_text, lexicon, style=True):
    """[(부호, 첫 줄, 건수, 이름, 메시지)] — 경고만이다. old_text 가 None 이면 문서 전체를 본다."""
    old_lines = set(old_text.split("\n")) if old_text is not None else None
    raw = new_text.split("\n")
    paras = []     # (첫 줄, 바뀐 문단인가, 인용을 뺀 글, 문장들)
    for first, nos, para in pc.blocks(new_text)["paras"]:
        changed = old_lines is None or not all(raw[k - 1] in old_lines for k in nos)
        paras.append((first, changed, STYLE_QUOTE_RX.sub(" ", para), pc.SENT_END.split(para)))
    notes = []
    for eid, head, rx, ex, fix in lexicon:
        at = [first for first, changed, scan, _ in paras if changed for _ in range(entry_hits(rx, ex, scan))]
        if at:
            notes.append(("V", at[0], len(at), "%s %s" % (eid, head),
                          "%d곳 (줄 %s) — %s" % (len(at), _lines(at), fix.split(" 예)")[0])))
    if style:
        for name, rx in STYLE_RULES:
            at = [first for first, changed, scan, _ in paras if changed for _ in rx.finditer(scan)]
            if at:
                notes.append(("T", at[0], len(at), name,
                              "%d곳 (줄 %s) — planning-docs.md `## 문장`" % (len(at), _lines(at))))
    seen = {}
    for first, changed, _, sents in paras:
        for s in sents:
            key = re.sub(r"\s+", " ", s).strip()
            if len(key) >= REPEAT_MIN and "`" not in key:
                seen.setdefault(key, []).append((first, changed))
    for key, occ in seen.items():
        if len(occ) >= 2 and any(c for _, c in occ):
            at = [f for f, _ in occ]
            notes.append(("R", at[0], len(occ), "같은 문장의 반복",
                          "%d번 (줄 %s): %s" % (len(occ), _lines(at), key[:60])))
    return notes


def judge_hidden(new_text, old_text):
    skip = ()
    if old_text is not None:
        old_lines = set(old_text.split("\n"))
        skip = {no for no, l in enumerate(new_text.split("\n"), 1) if l in old_lines}
    return [("H", nos[0], len(nos), "숨은 문자 %s" % name,
             "U+%04X %d개 (줄 %s) — 보이지 않는 글자다. 의도한 것이 아니면 지운다" % (cp, len(nos), _lines(nos)))
            for (name, cp), nos in sorted(hidden_chars(new_text, skip).items(), key=lambda kv: kv[1][0])]


# ── 판정 파일 확인 (스펙 0234) ──────────────────────────────────────────

VERDICTS = ("PASS", "WARNING", "FAIL", "INCONCLUSIVE")
SEVERITIES = ("CRITICAL", "HIGH", "MEDIUM", "LOW")
EXPRESSION = ("표현", "expression")


def judge_verdict(data, root):
    """(종료 코드, 사유, 막는 발견 목록). `ai-slop-review` 의 판정 JSON 한 벌을 확인한다."""
    if not isinstance(data, dict) or data.get("tool") != "ai-slop-review":
        return EXIT_ENVIRONMENT, "판정 파일이 아니다 — tool 이 ai-slop-review 가 아니다", []
    verdict, targets, findings = data.get("verdict"), data.get("targets"), data.get("findings")
    if verdict not in VERDICTS:
        return EXIT_ENVIRONMENT, "verdict 가 정해진 값이 아니다 — %r" % (verdict,), []
    if not isinstance(targets, list) or not targets or not isinstance(findings, list):
        return EXIT_ENVIRONMENT, "targets 가 비었거나 findings 가 목록이 아니다", []
    for t in targets:
        if not isinstance(t, dict) or not t.get("path") or not t.get("sha256"):
            return EXIT_ENVIRONMENT, "targets 의 항목에 path 나 sha256 이 없다", []
        p = Path(root) / t["path"]
        if not p.is_file():
            return EXIT_ENVIRONMENT, "대상 파일이 없다 — %s" % t["path"], []
        if hashlib.sha256(p.read_bytes()).hexdigest() != t["sha256"]:
            return EXIT_ENVIRONMENT, "검증한 뒤에 대상이 바뀌었다 — %s (다시 검증한다)" % t["path"], []
    for f in findings:
        if not isinstance(f, dict) or f.get("severity") not in SEVERITIES or not f.get("area") or not f.get("location"):
            return EXIT_ENVIRONMENT, "findings 의 항목에 severity·area·location 이 없거나 값이 틀렸다", []
    if verdict == "INCONCLUSIVE":
        return EXIT_ENVIRONMENT, "판정이 INCONCLUSIVE 다 — 필요한 참조 자료가 없어 판정하지 못했다", []
    heavy = [f for f in findings if f["area"] not in EXPRESSION and f["severity"] in ("CRITICAL", "HIGH")]
    critical = [f for f in heavy if f["severity"] == "CRITICAL"]
    if critical:
        return EXIT_FAILURE, "CRITICAL 발견 %d건" % len(critical), critical
    if (verdict == "FAIL") != bool(heavy):
        return EXIT_ENVIRONMENT, ("판정 값과 발견이 어긋난다 — verdict %s, 표현 밖의 CRITICAL·HIGH 발견 %d건"
                                  % (verdict, len(heavy))), []
    return EXIT_OK, "판정 %s · 발견 %d건 (CRITICAL 0)" % (verdict, len(findings)), []


def run_verdict(root, path, json_out):
    p = Path(path)
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except OSError:
        print("미실행: 판정 파일이 없다 — %s (ai-slop-review 스킬을 먼저 돌린다)" % path)
        return EXIT_ENVIRONMENT
    except ValueError:
        print("미실행: 판정 파일이 JSON 이 아니다 — %s" % path)
        return EXIT_ENVIRONMENT
    code, why, blocking = judge_verdict(data, root)
    if code == EXIT_ENVIRONMENT:
        print("미실행: %s" % why)
        return code
    print("== 산출물 품질 판정 확인: %s ==" % path)
    print()
    checks = []
    for f in blocking:
        gate_ledger.fail_item("산출물 품질 CRITICAL 발견")
        name = "%s %s" % (f.get("id", "-"), f["location"])
        detail = "%s %s — %s" % (f["area"], f.get("type", ""), f.get("evidence", ""))
        checks.append(("verdict", "fail", name, detail))
        print("  FAIL  %s — %s" % (name, detail))
    if code == EXIT_OK:
        checks.append(("verdict", "pass", path, why))
        if data["verdict"] == "FAIL":
            print("  WARN  판정은 FAIL 이지만 CRITICAL 발견이 없어 막지 않는다 — 발견을 보고에 적는다")
    print()
    print("== 결과: %s ==" % why)
    gate_ledger.counts(1 if code == EXIT_OK else 0, len(blocking))
    if json_out:
        out = {"tool": NAME, "target": str(root), "pass": 1 if code == EXIT_OK else 0, "fail": len(blocking), "note": 0,
               "checks": [{"section": s, "status": st, "name": n, "detail": d} for s, st, n, d in checks], "exit": code}
        Path(json_out).parent.mkdir(parents=True, exist_ok=True)
        Path(json_out).write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    return code


# ── 보고 ────────────────────────────────────────────────────────────────

def write_json(path, target, checks, files, npass, nnote):
    gate_ledger.counts(npass, 0, warned=nnote)
    if not path:
        return
    out = {"tool": NAME, "target": target, "pass": npass, "fail": 0, "note": nnote,
           "checks": [{"section": s, "status": st, "name": n, "detail": d} for s, st, n, d in checks],
           "files": files, "exit": EXIT_OK}
    Path(path).parent.mkdir(parents=True, exist_ok=True)    # 스킬이 아직 없는 _workspace/ 를 가리킨다
    Path(path).write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print()
    print("  보고  %s (--json)" % path)


# ── 본체 ────────────────────────────────────────────────────────────────

def gate(args):
    """게이트 장부 선언 (ADR h0140). 판정이면 (노드 id, 대상 경로), 판정하지 않는 호출이면 None."""
    if getattr(args, "show_mode", False):
        return None
    return "slop-check", target_root(args)


def run(args):
    cwd = Path.cwd()
    json_out = args.json_out or ""
    if json_out and not re.match(r"^(/|[A-Za-z]:[/\\])", json_out):
        json_out = str(cwd / json_out)
    try:
        os.chdir(target_root(args))
    except OSError:
        print("미실행: 대상 디렉토리 없음 — %s" % target_root(args), file=sys.stderr)
        return EXIT_ENVIRONMENT
    root = Path.cwd()
    mode = config_mod.load(root).get("slop_review.mode")
    if args.show_mode:
        print(mode)
        return EXIT_OK
    verdict_path = args.verdict or ""
    if verdict_path and not re.match(r"^(/|[A-Za-z]:[/\\])", verdict_path):
        verdict_path = str(cwd / verdict_path)
    if mode == "off":
        print("미실행: .harness/harness.yaml 의 slop_review.mode 가 off 다 — 이 프로젝트는 산출물 품질 검증을 껐다")
        return EXIT_ENVIRONMENT
    if verdict_path:
        return run_verdict(root, verdict_path, json_out)
    picked = [f.strip().replace("\\", "/") for f in (args.files or "").split(",") if f.strip()]
    whole = args.all_files or (bool(picked) and not args.changed)

    ref, prefix = None, ""
    if not whole:
        ref, why = pc.base_ref(args.base)
        if ref is None:
            print("미실행: %s" % why, file=sys.stderr)
            return EXIT_ENVIRONMENT
    if picked:
        files = sorted(f for f in picked if Path(f).is_file())
        label = "지정한 파일 %d개%s" % (len(files), "" if whole else "의 바뀐 문단")
        if not whole:
            _, prefix = pc.changed_files(ref)
    elif args.all_files:
        listed = (pc._git("ls-files") or "").split("\n")
        files = sorted(f for f in listed if f and in_scope(f) and Path(f).is_file())
        label = "전체 %d개 문서" % len(files)
    else:
        changed, prefix = pc.changed_files(ref)
        files = sorted(f for f in changed if in_scope(f) and Path(f).is_file())
        label = "%s 대비 바뀐 문서 %d개" % ("기준 " + args.base if args.base else "HEAD", len(files))
    if not files:
        print("미실행: 판정할 문서가 없다 — %s" % label)
        return EXIT_ENVIRONMENT

    lexicon = load_lexicon(root)
    print("== 산출물 표현 판정: %s ==" % label)
    if not lexicon:
        print("  참고  %s 를 찾지 못해 V 경고를 내지 않는다" % LEXICON)
    print()
    checks, hashes, npass, nnote = [], [], 0, 0
    for rel in files:
        data = Path(rel).read_bytes()
        try:
            new = data.decode("utf-8")
        except UnicodeDecodeError:
            checks.append((rel, "skip", rel, "UTF-8 텍스트가 아니라 보지 않았다"))
            print("  SKIP  %s — UTF-8 텍스트가 아니다" % rel)
            continue
        hashes.append({"path": rel, "sha256": hashlib.sha256(data).hexdigest()})
        old = None if whole else pc.old_body(ref, prefix, rel)
        notes = judge_hidden(new, old)
        if rel.endswith(DOC_EXT):
            notes += judge_doc(rel, new, old, lexicon, style=not rel.startswith(PLANNING_DIR))
        else:
            checks.append((rel, "skip", rel, "문서가 아니라 숨은 문자(H)만 보았다"))
        if not notes:
            npass += 1
            checks.append((rel, "pass", rel, ""))
            continue
        notes.sort(key=lambda x: (x[0] != "H", -x[2], x[1]))
        for i, (code, line, _, name, msg) in enumerate(notes):
            where = "%s:%d" % (rel, line)
            nnote += 1
            checks.append((rel, "note", where, "%s %s — %s" % (code, name, msg)))
            if i < SHOW:
                print("  WARN  %s — %s %s — %s" % (where, code, name, msg))
        if len(notes) > SHOW:
            print("  …     %s — 경고 %d건이 더 있다 (--json 에 전부 싣는다)" % (rel, len(notes) - SHOW))

    if not hashes:
        print("미실행: 판정할 문서가 없다 — 지정한 파일이 전부 UTF-8 텍스트가 아니다")
        return EXIT_ENVIRONMENT
    print()
    print("== 결과: 통과 %d / 경고 %d (경고만 낸다 — 종료 코드 0) ==" % (npass, nnote))
    print("내용·근거·SSOT 정합성은 이 검사가 보지 않는다 — ai-slop-review 스킬과 claude_docs/conventions/slop.md")
    write_json(json_out, str(root), checks, hashes, npass, nnote)
    return EXIT_OK
