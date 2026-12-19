"""`harness flow-trace` — Claude Code 세션 기록에서 실행 흐름 trace 를 만든다 (ADR h0180, 스펙 0212).

사용법: flow-trace [<대상>] [--task=<한 줄>] [--slug=<작업슬러그>] [--transcript=<jsonl>] [--since=<ISO 시각>]
                   [--out=<파일>]
  (기본)          대상 폴더에서 연 Claude Code 세션 가운데 가장 최근에 쓰인 기록을 읽는다
                  (`<설정 폴더>/projects/<대상 경로를 바꾼 이름>/<세션>.jsonl`, 설정 폴더는 CLAUDE_CONFIG_DIR 또는 ~/.claude)
  --transcript    읽을 세션 기록을 직접 고른다. 같은 폴더에서 세션 둘이 동시에 돌 때 쓴다
  --since         이 시각 뒤의 스텝만 싣는다. 없으면 마지막 오케스트레이터 스킬 호출부터, 그것도 없으면 세션 전체다
  --task          trace 의 task 칸 (사용자 요청 요약). 없으면 비워 둔다
  --slug          파일 이름의 작업슬러그. 없으면 오케스트레이터 이름이다
  --out           출력 파일. 기본은 `_workspace/metrics/flows/<YYYYMMDD-HHMM>-<슬러그>.json`

종료 코드: 0 trace 를 썼다 / 2 미실행(대상·세션 기록 없음) / 1 인자 오류.
  판정하지 않는다. trace 는 기록이고 게이트가 아니다 (ADR 0022·0024).

스텝을 만드는 규칙:
  orchestrator  오케스트레이터 스킬 호출 하나. 시간은 그 호출부터 기록 끝까지, 토큰은 그 사이 메인 세션의 합이다
  agent         서브에이전트의 한 차례 (`<세션>/subagents/agent-*.meta.json` 의 agentType). 처음 부른 때와 SendMessage 로
                이어 부른 때(재작업·재판정)가 각각 한 차례다. 시간과 토큰은 그 에이전트의 기록을 차례별로 잘라 센다
  gate          Bash 명령이 graph.yaml 의 판정기 노드를 부른 것(`harness <노드>`·`graph-run.sh <노드>`·런처 스크립트)과
                테스트 명령(`verify-scope.sh`, gradle 의 test·check). 종료 코드 0 은 success, 2 는 unrun, 그 밖은 fail 이다.
                출력에 `exit=N` 이 있으면 그 값을 쓰고, 파이프나 `;` 가 종료 코드를 가렸으면 unknown 이다.
                메인 세션과 서브에이전트의 명령을 모두 보고, 명령 하나가 판정기 여럿을 부르면 각각 unknown 으로 적는다
  같은 name 이 다시 나오면 attempt 가 오른다 (Retry). 게이트는 앞선 같은 게이트가 fail 일 때만 오르고 그 밖에는 1 로 돌아간다.
  모르는 값은 null 로 둔다.
"""

import copy
import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path

from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK
from core.fsutil import target_root

NAME = "flow-trace"
HELP = "Claude Code 세션 기록에서 실행 흐름 trace(_workspace/metrics/flows)를 만든다 (ADR h0180)"

ORCHESTRATORS = ("backend-dev-team", "front-dev-team", "fullstack-dev-team", "mobile-dev-team", "security-audit")
GRAPH = ".claude/skills/graph-check/graph.yaml"
FAIL_REASON_MAX = 300
# 스크립트를 실행한 것만 센다: 명령의 맨 앞(`;`·`&&`·`|`·`(` 뒤 포함)이거나 bash·sh 의 인자다.
# `cat …/verify-scope.sh` 처럼 파일을 읽거나 Grep 한 명령은 게이트가 아니다
RUN_SCRIPT = r"(?:^|[;&|(]\s*|\b(?:bash|sh)\s+)(?:[^\s;&|]*/)?%s(?![\w.-])"
# graph.yaml 의 판정기 노드가 아니지만 테스트를 돌리는 명령. 노드 이름처럼 이름을 하나로 고정한다
EXTRA_GATES = [
    ("verify-scope", re.compile(RUN_SCRIPT % re.escape("verify-scope.sh"))),
    ("test", re.compile(r"gradlew(?:\.bat)?\b[^|;&\n]*\s(?:[\w:-]*:)?(?:test|check)(?![\w-])")),
]


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=None, help="대상 프로젝트 루트")
    p.add_argument("--task", default="", help="사용자 요청 요약 한 줄")
    p.add_argument("--slug", default="", help="파일 이름의 작업슬러그")
    p.add_argument("--transcript", default="", help="읽을 세션 기록(jsonl)")
    p.add_argument("--since", default="", help="이 시각(ISO) 뒤의 스텝만 싣는다")
    p.add_argument("--out", default="", help="출력 파일")
    return p


# ── 세션 기록 찾기 ────────────────────────────────────────────────

def config_dir():
    custom = os.environ.get("CLAUDE_CONFIG_DIR")
    return Path(custom) if custom else Path.home() / ".claude"


def project_dir_name(root):
    """Claude Code 가 세션 기록 폴더 이름으로 쓰는 꼴: 경로의 영숫자 아닌 글자를 모두 `-` 로 바꾼다."""
    return re.sub(r"[^A-Za-z0-9]", "-", str(root))


def find_transcript(root):
    d = config_dir() / "projects" / project_dir_name(root)
    files = sorted(d.glob("*.jsonl"), key=lambda f: f.stat().st_mtime) if d.is_dir() else []
    return (files[-1] if files else None), d


def read_jsonl(path):
    out = []
    try:
        with open(path, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                try:
                    out.append(json.loads(line))
                except ValueError:
                    continue   # 쓰는 중인 마지막 줄은 깨져 있을 수 있다
    except OSError:
        return []
    return out


# ── 판정기 목록 ──────────────────────────────────────────────────

def verifier_patterns(root):
    """graph.yaml 의 verifier 노드를 명령 패턴으로 바꾼다. script 가 harness 면 `harness <노드>`, 아니면 스크립트 파일명이다."""
    pats = []
    try:
        text = (root / GRAPH).read_text(encoding="utf-8")
    except OSError:
        return pats
    for block in re.split(r"(?m)^node:\s*", text)[1:]:
        name = block.split("\n", 1)[0].strip()
        kind = re.search(r"(?m)^\s+kind:\s*(\S+)", block)
        script = re.search(r"(?m)^\s+script:\s*(\S+)", block)
        if not (kind and kind.group(1) == "verifier" and script):
            continue
        # 같은 판정기를 엔진(`harness <노드>`), graph-run(`graph-run.sh <노드>`), 런처 스크립트 셋 가운데 어느 것으로도 부른다
        forms = [r"(?:^|[\s/;&|(])harness(?:\.cmd)?\s+%s(?![\w-])" % re.escape(name),
                 r"graph-run\.sh\s+%s(?![\w-])" % re.escape(name)]
        if script.group(1) not in ("harness", "-"):
            forms.append(RUN_SCRIPT % re.escape(Path(script.group(1)).name))
        pats.append((name, re.compile("|".join(forms))))
    pats += EXTRA_GATES
    return pats


def verdict_in(text):
    """종료 코드가 가려졌을 때 판정기 출력의 결과 줄로 정한다. 실패 표시가 먼저다. 못 정하면 None."""
    if re.search(r"BUILD FAILED|실패\s*[1-9]|^\s*(?:FAIL|✕)\s", text, re.M):
        return 1
    if re.search(r"^\s*미실행", text, re.M):
        return 2
    # verify-scope 는 통과·실패가 아니라 등급을 낸다. 등급 파일을 썼으면 끝까지 돈 것이다
    if re.search(r"BUILD SUCCESSFUL|결과:\s*통과|실패\s*0(?!\d)|→ _workspace/16_verify_scope\.md", text):
        return 0
    return None


# 한 판정기의 결과 줄. 명령 하나가 판정기 여럿을 돌렸을 때 출력에서 이 줄을 차례로 찾아 짝짓는다
RESULT_LINE = re.compile(r"결과:\s*(?:통과|실패)|BUILD (?:SUCCESSFUL|FAILED)|^\s*미실행|→ _workspace/16_verify_scope\.md", re.M)
# 판정이 아닌 부름: 사용법 보기, 계획만 출력, 번호만 고르기
NOT_A_RUN = re.compile(r"(?:^|\s)(?:--help|-h|--plan|--next(?:=\S*)?)(?=\s|$)")


def gates_in(command, pats):
    """명령을 `;`·`&&`·`||`·`|`·줄바꿈으로 나눈 조각마다 판정기를 찾아, 명령에 쓰인 순서대로 돌려준다."""
    names = []
    for seg in re.split(r"\|\||&&|;|\n|\|", command):
        if NOT_A_RUN.search(seg):
            continue
        names += [name for name, rx in pats if rx.search(seg)]
    return names


def verdicts_in_order(text, n):
    """출력의 결과 줄이 판정기 수와 같을 때만 차례로 짝지어 종료 코드 목록을 돌려준다. 다르면 None."""
    lines = [ln for ln in text.splitlines() if RESULT_LINE.search(ln)]
    if len(lines) != n:
        return None
    codes = [verdict_in(ln) for ln in lines]
    return None if None in codes else codes


# ── 기록 읽기 ────────────────────────────────────────────────────

def parse_ts(s):
    if not s:
        return None
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except ValueError:
        return None


def tool_uses(entries):
    for e in entries:
        if e.get("type") != "assistant":
            continue
        for c in (e.get("message") or {}).get("content") or []:
            if isinstance(c, dict) and c.get("type") == "tool_use":
                yield e, c


def tool_results(entries):
    """tool_use_id → (결과 항목, 결과 블록)."""
    out = {}
    for e in entries:
        if e.get("type") != "user":
            continue
        content = (e.get("message") or {}).get("content")
        if not isinstance(content, list):
            continue
        for c in content:
            if isinstance(c, dict) and c.get("type") == "tool_result":
                out[c.get("tool_use_id")] = (e, c)
    return out


def result_text(block):
    c = block.get("content")
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(x.get("text", "") for x in c if isinstance(x, dict))
    return ""


def usage_sum(entries, since=None):
    """assistant 응답의 토큰 합. 한 응답이 내용 블록마다 여러 줄로 남으므로 message.id 로 한 번만 센다."""
    seen, inp, out = set(), 0, 0
    for e in entries:
        if e.get("type") != "assistant":
            continue
        if since and (parse_ts(e.get("timestamp")) or since) < since:
            continue
        msg = e.get("message") or {}
        mid = msg.get("id")
        u = msg.get("usage")
        if not u or mid in seen:
            continue
        seen.add(mid)
        inp += (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) \
            + (u.get("cache_read_input_tokens") or 0)
        out += u.get("output_tokens") or 0
    return ({"input": inp, "output": out} if seen else {"input": None, "output": None})


def span_ms(entries, since=None):
    ts = [t for t in (parse_ts(e.get("timestamp")) for e in entries) if t and (not since or t >= since)]
    return int((max(ts) - min(ts)).total_seconds() * 1000) if len(ts) >= 2 else None


def start_marker(entries):
    """마지막 오케스트레이터 시작 시각과 이름. Skill 호출이나 사용자가 친 /<스킬> 을 본다."""
    found = (None, None)
    for e in entries:
        ts = parse_ts(e.get("timestamp"))
        if e.get("type") == "assistant":
            for c in (e.get("message") or {}).get("content") or []:
                if isinstance(c, dict) and c.get("type") == "tool_use" and c.get("name") == "Skill":
                    skill = str((c.get("input") or {}).get("skill", "")).split(":")[-1]
                    if skill in ORCHESTRATORS:
                        found = (ts, skill)
        elif e.get("type") == "user":
            content = (e.get("message") or {}).get("content")
            text = content if isinstance(content, str) else ""
            m = re.search(r"<command-name>/?([\w-]+)</command-name>", text)
            if m and m.group(1) in ORCHESTRATORS:
                found = (ts, m.group(1))
    return found


def gate_steps(entries, pats, since, by):
    results = tool_results(entries)
    steps = []
    for e, c in tool_uses(entries):
        if c.get("name") not in ("Bash", "PowerShell"):
            continue
        ts = parse_ts(e.get("timestamp"))
        if since and ts and ts < since:
            continue
        names = gates_in(str((c.get("input") or {}).get("command", "")), pats)
        if not names:
            continue
        res = results.get(c.get("id"))
        if not res:
            continue   # 결과가 없는 호출(권한 거부 직전에 끊긴 것 등)은 돈 것으로 치지 않는다
        text = result_text(res[1])
        m = re.match(r"Exit code (\d+)", text)
        if res[1].get("is_error") and not m:
            continue   # 권한 거부·승인 대기로 실행되지 않은 명령이다. 돌지 않은 게이트를 fail 로 적지 않는다
        if not RESULT_LINE.search(text) and re.search(r"^\s*(?:오류:|usage:)", text, re.M):
            continue   # 인자를 잘못 줘 판정 전에 끝난 부름이다. 판정기가 돈 것이 아니다
        code = int(m.group(1)) if m else 0
        command = str((c.get("input") or {}).get("command", ""))
        echoed = re.findall(r"(?m)^\s*exit[=:]\s*(\d+)\s*$", text)
        if len(names) > 1:
            # 종료 코드는 명령 전체의 것 하나다. 결과 줄이 판정기 수만큼 있을 때만 차례로 짝짓고, 아니면 unknown
            codes = verdicts_in_order(text, len(names)) or [None] * len(names)
        elif echoed:
            codes = [int(echoed[-1])]   # `; echo "exit=$?"` 로 판정기의 종료 코드를 출력에 남긴 경우
        elif code == 0 and re.search(r"(?<!\|)\|(?!\|)|;", command):
            codes = [verdict_in(text)]  # 파이프·`;` 뒤의 명령이 종료 코드를 가렸다. 판정기의 결과 줄로 정하고, 없으면 unknown
        else:
            codes = [code]
        tail = " / ".join([ln.strip() for ln in text.splitlines() if ln.strip()][-2:])[:FAIL_REASON_MAX]
        done = parse_ts(res[0].get("timestamp"))
        dur = int((done - ts).total_seconds() * 1000) if ts and done and len(names) == 1 else None
        for name, code in zip(names, codes):
            status = "unknown" if code is None else "success" if code == 0 else "unrun" if code == 2 else "fail"
            steps.append({"ts": ts, "type": "gate", "name": name, "status": status,
                          "duration_ms": dur, "tokens": {"input": None, "output": None},
                          "fail_reason": tail if status != "success" and len(names) == 1 else "", "by": by})
    return steps


def agent_steps(session_dir, main_uses, resumes, since, pats):
    """서브에이전트의 한 차례가 스텝 하나다. 처음 부른 때와 SendMessage 로 이어 부른 때(재작업·재판정)마다 차례가 나뉜다.

    그 에이전트의 기록을 차례 시작 시각으로 잘라 차례마다 시간과 토큰을 센다.
    """
    steps, gates = [], []
    sub = session_dir / "subagents"
    if not sub.is_dir():
        return steps, gates
    for meta_path in sorted(sub.glob("agent-*.meta.json")):
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        name = meta.get("agentType") or "unknown-agent"
        agent_id = meta_path.name[len("agent-"): -len(".meta.json")]
        entries = read_jsonl(meta_path.with_name("agent-%s.jsonl" % agent_id))
        call = main_uses.get(meta.get("toolUseId"))
        first = call["ts"] if call else min((t for t in (parse_ts(e.get("timestamp")) for e in entries) if t), default=None)
        starts = [first] + sorted(t for t in resumes.get(agent_id, []) if t and (not first or t > first))
        for i, ts in enumerate(starts):
            if since and ts and ts < since:
                continue
            nxt = starts[i + 1] if i + 1 < len(starts) else None
            part = [e for e in entries
                    if not ts or not parse_ts(e.get("timestamp")) or
                    (parse_ts(e.get("timestamp")) >= ts and (not nxt or parse_ts(e.get("timestamp")) < nxt))]
            if i == 0 and call and call["is_error"]:
                status = "fail"
            elif i == len(starts) - 1 and meta.get("finished") is False:
                status = "unknown"
            else:
                status = "success"
            steps.append({"ts": ts, "type": "agent", "name": name, "status": status,
                          "duration_ms": span_ms(part), "tokens": usage_sum(part),
                          "fail_reason": call["reason"] if i == 0 and call and call["is_error"] else ""})
            gates += gate_steps(part, pats, since, name)
    return steps, gates


def build(root, transcript, since_arg, task):
    entries = read_jsonl(transcript)
    marker_ts, orch = start_marker(entries)
    since = parse_ts(since_arg) if since_arg else marker_ts
    if since and since.tzinfo is None:
        since = since.astimezone()
    pats = verifier_patterns(root)

    results = tool_results(entries)
    main_uses = {}
    for e, c in tool_uses(entries):
        if c.get("name") in ("Agent", "Task"):
            res = results.get(c.get("id"))
            err = bool(res and res[1].get("is_error"))
            main_uses[c.get("id")] = {"ts": parse_ts(e.get("timestamp")), "is_error": err,
                                     "reason": result_text(res[1])[:FAIL_REASON_MAX] if err else ""}

    resumes = {}
    for e, c in tool_uses(entries):
        if c.get("name") == "SendMessage":
            to = (c.get("input") or {}).get("to") or (c.get("input") or {}).get("recipient")
            if to:
                resumes.setdefault(str(to), []).append(parse_ts(e.get("timestamp")))
    session_dir = transcript.with_suffix("")
    agents, sub_gates = agent_steps(session_dir, main_uses, resumes, since, pats)
    main_gates = gate_steps(entries, pats, since, orch or "main")

    first = since or min((t for t in (parse_ts(e.get("timestamp")) for e in entries) if t), default=None)
    steps = [{"ts": first, "type": "orchestrator", "name": orch or "main-session", "status": "success",
              "duration_ms": span_ms(entries, since), "tokens": usage_sum(entries, since), "fail_reason": ""}]
    far = datetime.max.replace(tzinfo=first.tzinfo) if first and first.tzinfo else datetime.max
    rest = sorted(agents + main_gates + sub_gates, key=lambda s: s["ts"] or far)
    steps += rest

    attempts, last_gate = {}, {}
    out_steps = []
    for i, s in enumerate(steps, 1):
        key = (s["type"], s["name"])
        # 게이트는 앞선 같은 게이트가 실패했을 때만 Retry 다. spec-check 처럼 단계마다 다시 도는 게이트를 Retry 로 세지 않는다
        if s["type"] == "gate" and last_gate.get(s["name"]) not in ("fail", None):
            attempts[key] = 1
        else:
            attempts[key] = attempts.get(key, 0) + 1
        row = {"seq": i, "type": s["type"], "name": s["name"], "status": s["status"], "attempt": attempts[key],
               "duration_ms": s["duration_ms"], "tokens": s["tokens"], "fail_reason": s["fail_reason"]}
        if s.get("by"):
            row["by"] = s["by"]
        out_steps.append(row)
        if s["type"] == "gate":
            last_gate[s["name"]] = s["status"]
    final = "fail" if "fail" in last_gate.values() else "success"
    when = first.astimezone() if first else datetime.now().astimezone()
    trace = {"id": "", "example": False, "task": task, "orchestrator": orch or "", "ts": when.isoformat(timespec="seconds"),
             "final": final, "source": {"transcript": transcript.name, "generated_by": "harness flow-trace"},
             "steps": out_steps}
    return trace, when, orch, marker_ts is not None or bool(since_arg)


def run(args):
    cwd = Path.cwd()
    try:
        os.chdir(target_root(args))
    except OSError:
        print("미실행: 대상 디렉토리 없음 — %s" % target_root(args), file=sys.stderr)
        return EXIT_ENVIRONMENT
    root = Path.cwd()
    if args.since and not parse_ts(args.since):
        print("오류: --since 는 ISO 시각이다 — 받은 값: %s" % args.since, file=sys.stderr)
        return EXIT_FAILURE

    if args.transcript:
        transcript = Path(args.transcript)
        if not transcript.is_absolute():
            transcript = cwd / transcript
        if not transcript.is_file():
            print("미실행: 세션 기록이 없다 — %s" % transcript)
            return EXIT_ENVIRONMENT
    else:
        transcript, d = find_transcript(root)
        if not transcript:
            print("미실행: 이 폴더의 Claude Code 세션 기록을 찾지 못했다 — %s" % d)
            print("        세션을 다른 폴더에서 열었으면 --transcript=<세션 기록 경로> 로 고른다")
            return EXIT_ENVIRONMENT

    trace, when, orch, bounded = build(root, transcript, args.since, args.task)
    slug = re.sub(r"[^\w.-]+", "-", args.slug or orch or "session").strip("-") or "session"
    trace["id"] = "%s-%s" % (when.strftime("%Y%m%d-%H%M"), slug)
    out = Path(args.out) if args.out else root / "_workspace" / "metrics" / "flows" / ("%s.json" % trace["id"])
    if not out.is_absolute():
        out = cwd / out
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(trace, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    counts = {}
    for s in trace["steps"]:
        counts[s["type"]] = counts.get(s["type"], 0) + 1
    print("== 실행 흐름 trace (ADR h0180) ==")
    print("  세션 기록 : %s" % transcript)
    print("  범위      : %s" % ("%s 부터" % trace["ts"] if bounded else "세션 전체 (오케스트레이터 호출을 찾지 못했다)"))
    print("  스텝      : 에이전트 %d · 게이트 %d (최종 %s)" % (counts.get("agent", 0), counts.get("gate", 0), trace["final"]))
    print("  출력      : %s" % out)
    return EXIT_OK
