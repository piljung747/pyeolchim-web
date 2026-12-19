"""`harness naming-candidates` — 제안 이름마다 용어사전에서 **후보 행**을 기계로 뽑아 한 파일로 낸다 (ADR 0062).

사용법: naming-candidates [<대상>] --names=<파일> [--out=<파일>] [--glossary=<파일>]
  <파일>(names): 한 줄에 제안 이름 하나 — 백틱 안이 이름, 나머지 한국어는 문맥
                 예) `memberInformation` — 회원 조회 응답 필드
  --out       기본 _workspace/02_naming_candidates.md
  --glossary  기본 claude_docs/glossary.md

종료 코드: 0 산출 / 1 이름 파일에 이름이 하나도 없음 / 2 미실행(용어사전·이름 파일 없음)

왜 있나:
  설치본 용어사전은 1MB 를 넘어 `Read` 가 거부하고(ADR 0061), naming-guardian 이 이름마다
  grep 을 돌리면 행 하나가 수천 자라 토큰이 샌다. 이 커맨드는 그 grep 을 기계가 한 번에
  대신하고 행은 앞부분만 싣는다. **판정은 하지 않는다** — 산출물은 판정의 입력이다.
  실측(이름 11개 × 3회): 절 머리말 + grep 절차 10.7만 토큰·107초 → 후보 파일 10.2만·64초.

무엇을 싣나:
  ① 공통 표(`## 공통 용어` 절, 없으면 머리말 뒤 첫 제목 전까지의 표) — 약어 규칙의 대부분.
     행이 COMMON_FILTER_ROWS 를 넘으면 어느 이름의 후보 조각·문맥 논리명에도 안 걸리는 행은 뺀다(FE 설치본 176행 → 14행)
  ①-2 규칙 절(제목에 규칙·원칙·접미·접두·전역·어순)의 표 밖 줄 전부 — 머리말·글머리·문단에 적힌 규칙
  ② 이름마다: 조각(camel/snake 분해), 풀네임·약어 후보(용어사전의 물리명↔약어 쌍에서 파생),
     걸린 규칙 줄(표 밖 줄을 조각 겹침·이름 형태·규칙 표지로 점수 매긴 상위 6줄 — 긴 줄은 조각 주변 300자),
     걸린 행(우선순위별 상한) — `L줄 [절] | 논리명 | 동의어 | 물리명 | 약어 | 비고 앞 200자(1순위)·100자`,
     금지·폐기 문장이 비고 뒤쪽에 있으면 그 조각(이름 조각과 겹치는 기호가 든 문장부터 둘 — ADR 0073 추기), 걸린 절의 머리말 인용문
  우선순위: 1 이름 글자가 행에 그대로 있음 > 2 행의 물리명 조각(일반어 제외, 경로형 기호도 쪼갠다)이 전부 후보 안에 있음 — 구체적인 행부터
            > 3 문맥의 한국어 낱말이 논리명 > 4 후보 철자가 비고에 백틱으로 있음
            > 5 이름 조각이 비고 안에서 정의됨(메모=`memo` — 자기 행 없이 남의 행 비고에 등록된 낱말, 정의 주변을 싣는다)
  상한을 넘겨 뺀 행은 수를 적는다 — 보류면 naming-guardian 이 그 조각을 grep 으로 더 본다.
"""

import copy
import re
import sys
from pathlib import Path

from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK

NAME = "naming-candidates"
HELP = "네이밍 판정 입력 — 제안 이름마다 용어사전 후보 행을 뽑아 한 파일로 (ADR 0062)"

DEFAULT_OUT = "_workspace/02_naming_candidates.md"
DEFAULT_GLOSSARY = "claude_docs/glossary.md"
PH = "\u0001"
ESC = "\\|"
BAN = re.compile(r"(위반|쓰지 않는다|폐기|금지|되살리지 않는다|쓸 수 없다)")
IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
# 비고 안의 정의 — 메모=`memo` 처럼 낱말을 자기 행 없이 다른 행 비고에서 정한다 (5순위 — ADR 0073 추기)
NOTE_DEF = re.compile(r"[가-힣]+\s?=\s?`([A-Za-z][A-Za-z0-9_]*)`")
HEADING = re.compile(r"^#{2,4} ")
COMMON_TITLE = "공통 용어"
# 문맥 낱말 중 논리명 대조에서 빼는 일반어 — 이것까지 걸면 모든 행이 3순위로 걸린다
CTX_STOP = {"필드", "클래스", "메서드", "컬럼", "서비스", "응답", "요청", "테이블", "회원", "매물", "도우미",
            "이름", "변수", "상수", "파라미터", "경로", "타입"}
CAPS = {1: 6, 2: 6, 3: 1, 4: 1, 5: 2}
# 물리명 조각 대조에서 빼는 일반어 — 이것만 겹치는 행은 어느 이름에나 걸린다
GENERIC = {"use", "get", "list", "api", "data", "schema", "service", "services", "hook", "page", "key", "keys",
           "type", "types", "response", "request", "id", "by", "admin", "me", "ts", "index", "constants"}
NOTE_CHARS = {1: 200, 2: 100, 3: 100, 4: 100, 5: 100}   # 1순위(이름 글자가 든 행)만 200자 — 2순위도 200자로 재 봤지만 에이전트가 `…` 행을 여전히 열어 이득이 없었다 (ADR 0062 추기)
QUOTE_CHARS = 200
RULE_QUOTE_CHARS = 300          # 걸린 규칙 줄 — 조각이 처음 걸린 자리 주변만. 전문은 L줄로 연다
COMMON_FILTER_ROWS = 40         # 공통 표 행이 이보다 많으면 후보 조각이 걸리는 행만 싣는다 (FE 설치본 176행·35KB 실측)
# 규칙 절 — 제목에 이 낱말이 있으면 머리말 인용문을 항상 싣는다 (ADR 0061 결정 2 의 "규칙 절")
RULE_HEADING = re.compile(r"규칙|원칙|접미|접두|전역|어순")
RULE_MARK = re.compile(r"금지|쓰지 않는다|전용|어순|접두|접미|규칙|복수형|단수형|위반")
QUOTE_HITS = 6
# 이름 형태 → 인용문에서 찾을 한국어 낱말. 글자 조각이 안 겹쳐도 형태 규칙(복수형·상수 어순)이 걸리게 한다
SHAPE_WORDS = [
    (re.compile(r"^[A-Z][A-Za-z0-9]*s$"), ("복수형",)),
    (re.compile(r"^[A-Z0-9_]+$"), ("상수", "어순")),
    (re.compile(r"(MAX|MIN)"), ("상한", "하한", "정의역", "측정")),
    (re.compile(r"(DESC|ASC)$"), ("정렬",)),
    (re.compile(r"Test$"), ("테스트",)),
    (re.compile(r"^[A-Z]"), ("클래스",)),
    (re.compile(r"[a-z]{3,}s(\.|$|[A-Z])"), ("복수형", "단수", "List")),   # 조각 하나가 복수형
    (re.compile(r"\."), ("쿼리 키", "경로")),
]


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=".", help="대상 프로젝트 (claude_docs/glossary.md 가 있는 루트)")
    p.add_argument("--names", metavar="파일", required=True, help="제안 이름 목록 — 한 줄에 `이름` 하나와 문맥")
    p.add_argument("--out", metavar="파일", default="", help=f"산출 파일 (기본 {DEFAULT_OUT})")
    p.add_argument("--glossary", metavar="파일", default="", help=f"용어사전 (기본 {DEFAULT_GLOSSARY})")
    return p


# ── 재료 ────────────────────────────────────────────────────────────────

def cells(line):
    return [c.strip().replace(PH, ESC) for c in line.replace(ESC, PH).split("|")][1:-1]


def tokens(name):
    parts = re.findall(r"[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|\d+", name.replace("_", " ").replace("-", " "))
    return [p.lower() for p in parts if p]


def read_glossary(text):
    """행·절 머리말·공통 표를 뽑는다. 행 = dict(line, section, logical, syn, phys, abbr, note, raw).
    quotes = {절: [(줄, 줄 원문)]} — 표 밖의 줄 전부(머리말 인용문·글머리·문단 — 규칙이 여기 있다. 상한은 싣는 쪽이 건다)."""
    lines = text.split("\n")
    rows, quotes, common = [], {}, []
    section, in_common, seen_heading, in_fence = "(머리말)", False, False, False
    for i, l in enumerate(lines, 1):
        if l.startswith("```"):
            in_fence = not in_fence
            continue
        if HEADING.match(l):
            seen_heading = True
            section = l.lstrip("#").strip()
            in_common = section == COMMON_TITLE
            continue
        if in_common or not seen_heading:
            common.append(l)
        if l.startswith("> ") or (l.strip() and not l.startswith(("|", "#", "```", "<!--")) and not in_fence):
            quotes.setdefault(section, []).append((i, l))
        if l.startswith("| ") and not l.startswith("| 논리명") and not l.startswith("|---"):
            c = cells(l)
            if len(c) < 4:
                continue
            if len(c) == 4:  # 에러코드 표: 논리명 | 물리명 | 축 | 비고
                logical, syn, phys, abbr, note = c[0], "", c[1], c[2], c[3]
            else:
                logical, syn, phys, abbr, note = c[0], c[1], c[2], c[3], " | ".join(c[4:])
            rows.append(dict(line=i, section=section, logical=logical, syn=syn, phys=phys, abbr=abbr,
                             note=note, raw=l))
    return rows, quotes, common


def read_names(text):
    """한 줄 = (이름, 원문, 문맥 한국어 낱말들). 백틱이 없는 줄은 건너뛴다."""
    names = []
    for l in text.splitlines():
        m = re.search(r"`([^`]+)`", l)
        if not m:
            continue
        ctx = re.sub(r"`[^`]+`", " ", l)
        kws = [w for w in re.findall(r"[가-힣]{2,}", ctx) if w not in CTX_STOP]
        names.append((m.group(1), l.strip(), kws))
    return names


def ban_spans(note, limit=3):
    out = []
    for m in BAN.finditer(note):
        s = max(0, m.start() - 100)
        e = min(len(note), m.end() + 30)
        seg = note[s:e].strip()
        if any(seg in o or o in seg for o in out):
            continue
        out.append(seg)
        if len(out) >= limit:
            break
    return out


def _tok_match(a, b):
    """조각 대응 — 같거나, 4자 이상 조각이 다른 조각의 머리다(`send` ↔ `senders`)."""
    return a == b or (min(len(a), len(b)) >= 4 and (a.startswith(b) or b.startswith(a)))


def ban_spans_for(note, cand, limit=2):
    """금지 문장 조각을 **이 이름과의 관련도** 순으로 고른다. 관련도는 조각 안 백틱 기호의 조각이 후보와
    겹치는 수(일반어 제외)다. 겹치는 조각이 없으면 첫 금지 문장 하나 — 비고 앞쪽의 다른 대상 금지(메서드 폐기)가
    이 이름의 금지(클래스명 위반)를 가리던 자리다 (ADR 0073 추기)."""
    spans = ban_spans(note, 9)
    keys = {c for c in cand if len(c) >= 3} - GENERIC
    scored = []
    for i, sp in enumerate(spans):
        toks = set()
        for ident in re.findall(r"`([^`]+)`", sp):
            toks |= set(tokens(ident))
        score = sum(1 for t in toks - GENERIC if any(_tok_match(t, k) for k in keys))
        scored.append((-score, i, sp))
    scored.sort()
    picked = [sp for sc, _, sp in scored if sc < 0][:limit]
    return picked or spans[:1]


def note_defs(note):
    return {m.group(1).lower() for m in NOTE_DEF.finditer(note)}


def def_clip(note, defs, width=100):
    """5순위 행은 정의 자리 주변을 싣는다 — 정의가 비고 뒤쪽에 있어도 보이게."""
    for m in NOTE_DEF.finditer(note):
        if m.group(1).lower() in defs:
            s = max(0, m.start() - 40)
            return ("…" if s else "") + note[s:s + width] + ("…" if s + width < len(note) else "")
    return note[:width]


def phys_token_sets(r):
    """물리명·약어 칸의 기호마다 조각 집합. 경로형(`services/a-b/`·`X_API.{LIST}`)은 조각으로 쪼개 받는다."""
    out = set()
    for cell in (r["phys"], r["abbr"]):
        idents = re.findall(r"`([^`]+)`", cell) or [cell]
        for ident in idents:
            ident = re.sub(r"\{[^}]*\}", " ", ident)
            for piece in re.split(r"[/.(),:\s]+", ident):
                piece = piece.strip("/{}*")
                if re.match(r"^[A-Za-z][A-Za-z0-9_-]*$", piece):
                    ts = frozenset(tokens(piece))
                    if ts:
                        out.add(ts)
    return out


def phys_specificity(r, cand):
    """2순위 — 기호의 일반어 아닌 조각이 전부 후보 안에 들면 그 수(클수록 구체적). 0 이면 안 걸린다."""
    best = 0
    for ts in phys_token_sets(r):
        spec = ts - GENERIC
        if spec and spec <= cand:
            best = max(best, len(spec))
    return best


def abbr_pairs(rows):
    """물리명↔약어 쌍에서 조각 단위 대응(information↔info)을 만든다."""
    pair = {}
    for r in rows:
        p, a = r["phys"].strip("`"), r["abbr"].strip("`")
        if p and a and a != "-" and IDENT.match(p) and IDENT.match(a):
            tp, ta = tokens(p), tokens(a)
            pair.setdefault(p.lower(), set()).add(a.lower())
            pair.setdefault(a.lower(), set()).add(p.lower())
            if len(tp) == len(ta):
                for x, y in zip(tp, ta):
                    if x != y:
                        pair.setdefault(x, set()).add(y)
                        pair.setdefault(y, set()).add(x)
    return pair


def candidates_for(name, pair):
    toks = tokens(name)
    cand = set(toks)
    for t in toks:
        cand |= pair.get(t, set())
        if t.endswith("ed") and len(t) > 4:
            cand |= {t[:-1], t[:-2]}
        if t.endswith("s") and len(t) > 4:
            cand.add(t[:-1])
    compounds = set()
    for i in range(len(toks) - 1):
        compounds.add(toks[i] + toks[i + 1][:1].upper() + toks[i + 1][1:])
        compounds.add(toks[i] + "_" + toks[i + 1])
    return toks, cand, compounds


def hits_for(name, kws, rows, pair):
    toks, cand, compounds = candidates_for(name, pair)
    hits = []
    nl = name.lower()
    for r in rows:
        pri, spec = None, 0
        if nl in r["raw"].lower():
            pri = 1
        elif r["section"] != COMMON_TITLE:
            spec = phys_specificity(r, cand)
            if spec:
                pri = 2
            elif any(("`" + c + "`") in r["note"] for c in compounds):
                pri, spec = 2, 2
            elif kws and any(k == r["logical"] or r["logical"].startswith(k + " ") for k in kws):
                pri = 3
            elif any(("`" + c + "`") in r["note"] for c in cand if len(c) >= 5):
                pri = 4
            elif note_defs(r["note"]) & ({t for t in toks if len(t) >= 3} - GENERIC):
                pri = 5
        if pri:
            hits.append((pri, r, spec if pri == 2 else 0))

    def rank(h):
        pri, r, spec = h
        if pri == 2:
            return (2, -spec, r["line"])
        if pri == 1:
            in_ban = any(nl in sp.lower() for sp in ban_spans(r["note"], 9))
            in_phys = nl in (r["phys"] + r["abbr"]).lower()
            exact = nl in [x.strip("`").lower() for x in re.split(r"[·,/ ]+", r["phys"] + " " + r["abbr"])]
            return (1, 0 if exact else (1 if in_ban else (2 if in_phys else 3)), r["line"])
        return (pri, 0, r["line"])

    hits.sort(key=rank)
    return toks, cand, compounds, [(p, r) for p, r, _ in hits]


def quote_tokens(quote):
    qt = set()
    for ident in re.findall(r"`([^`]+)`", quote):
        qt |= set(tokens(ident))
    return qt


def token_weights(quotes):
    """조각의 희소성 — 인용문 여러 곳에 나오는 조각(admin·member·listing)은 어느 절이나 걸리므로 가볍게."""
    df = {}
    for qs in quotes.values():
        for _, q in qs:
            for tok in quote_tokens(q):
                df[tok] = df.get(tok, 0) + 1
    return {tok: (1.0 if n <= 5 else 0.5 if n <= 20 else 0.25) for tok, n in df.items()}


def quote_score(name, cand, quote, weights):
    """인용문이 이 이름의 규칙일 가능성 — 조각 겹침(희소 가중)·형태 낱말·규칙 표지의 합. 0 이면 안 싣는다."""
    overlap = sum(weights.get(tok, 1.0) for tok in quote_tokens(quote) & {c for c in cand if len(c) >= 3})
    shape = 0
    for pat, words in SHAPE_WORDS:
        if pat.search(name):
            shape += sum(1 for w in words if w in quote)
    if overlap == 0 and shape == 0:
        return 0
    return overlap * 2 + shape * 2 + (1 if RULE_MARK.search(quote) else 0)


def quote_hits(name, cand, quotes, weights):
    scored = []
    for section, qs in quotes.items():
        for ln, q in qs:
            s = quote_score(name, cand, q, weights)
            if s >= 2:
                scored.append((-s, ln, section, q))
    scored.sort()
    return [(ln, sec, q) for _, ln, sec, q in scored[:QUOTE_HITS]]


def clip_quote(name, cand, quote, limit=RULE_QUOTE_CHARS):
    """긴 규칙 줄은 조각(백틱 기호)이나 형태 낱말이 처음 걸린 자리 주변 `limit` 자만 싣는다. 전문은 L줄로 연다."""
    if len(quote) <= limit:
        return quote
    pos = None
    for m in re.finditer(r"`([^`]+)`", quote):
        if set(tokens(m.group(1))) & {c for c in cand if len(c) >= 3}:
            pos = m.start()
            break
    if pos is None:
        for pat, words in SHAPE_WORDS:
            if pat.search(name):
                idx = [quote.find(w) for w in words if w in quote]
                if idx:
                    pos = min(idx)
                    break
    if pos is None:
        pos = 0
    start = max(0, min(pos - limit // 3, len(quote) - limit))
    end = start + limit
    return ("…" if start > 0 else "") + quote[start:end] + ("…" if end < len(quote) else "")


def common_rows_for(common, rows, all_cand, all_kws, names_lower):
    """공통 표가 크면 후보 조각이 물리명·약어·논리명에 걸리는 행만 남긴다. 걸리지 않는 행은 어느 이름에도 적용되지 않는다.
    반환: (실을 줄들, 전체 행 수, 남긴 행 수) — 작은 표(COMMON_FILTER_ROWS 이하)는 원문 그대로다."""
    table = [l for l in common if l.startswith("| ") and not l.startswith("| 논리명") and not l.startswith("|---")]
    if len(table) <= COMMON_FILTER_ROWS:
        return [l for l in common if l.strip()], len(table), len(table)
    by_raw = {r["raw"]: r for r in rows if r["section"] in (COMMON_TITLE, "(머리말)")}
    keep_cand = all_cand - GENERIC
    kept, out = 0, []
    for l in common:
        if not l.strip():
            continue
        r = by_raw.get(l)
        if r is None:
            out.append(l)
            continue
        hit = any(n in l.lower() for n in names_lower)
        hit = hit or any(ts & keep_cand for ts in phys_token_sets(r))
        hit = hit or any(k == r["logical"] or r["logical"].startswith(k + " ") for k in all_kws)
        if hit:
            kept += 1
            out.append(l)
    return out, len(table), kept


# ── 산출 ────────────────────────────────────────────────────────────────

def render(rows, quotes, common, names, glossary_rel):
    pair = abbr_pairs(rows)
    out = ["# 네이밍 후보 행 (기계 추출 — 판정 입력, `harness naming-candidates`)", "",
           f"> 출처 `{glossary_rel}` 행 {len(rows)}개. 제안 이름의 조각(풀네임·약어 후보 포함)이 물리명·약어·비고에 걸린 행만 "
           f"뽑았다. 비고는 앞 {NOTE_CHARS[1]}자(이름 글자가 든 행)·{NOTE_CHARS[2]}자(그 밖)와 금지 문장 조각이고, 긴 규칙 줄은 조각 주변 {RULE_QUOTE_CHARS}자다. "
           "행·줄 전체가 필요하면 그 `L줄` 하나만 `Read` offset=줄·limit=1 로 "
           "읽는다. 이 파일은 판정이 아니라 판정의 입력이다 — 읽은 범위는 '공통 표 + 이름별 후보 행' 으로 적는다 (ADR 0061·0062).",
           "", "## 공통 표 (원문)", ""]
    all_cand, all_kws, names_lower = set(), set(), set()
    for name, _, kws in names:
        toks, cand, compounds = candidates_for(name, pair)
        all_cand |= cand | compounds
        all_kws |= set(kws)
        names_lower.add(name.lower())
    common_lines, n_common, n_kept = common_rows_for(common, rows, all_cand, all_kws, names_lower)
    if n_kept < n_common:
        out.append(f"(공통 표 {n_common}행 중 후보 조각·문맥 논리명이 걸리는 {n_kept}행만 실었다 — 걸리지 않는 행은 어느 제안 이름에도 적용되지 않는다. "
                   "전체 표가 필요하면 `## 공통 용어` 절을 Read 한다)")
        out.append("")
    out += common_lines
    # 규칙 절 머리말 — 항상 싣는다. 금지 행 없이 절 선언에만 있는 규칙(상수 어순·복수형·동사 선택)이 여기 있다
    rule_lines = set()
    out += ["", "## 규칙 절 머리말·본문 (원문)", ""]
    for section, qs in quotes.items():
        if RULE_HEADING.search(section):
            out.append(f"[{section}]")
            for ln, q in qs:
                rule_lines.add(ln)
                out.append(f"  L{ln} {q}")
    out += ["", "## 이름별 후보 행", ""]
    quoted, shown_rows = set(), set()
    weights = token_weights(quotes)
    for name, orig, kws in names:
        toks, cand, compounds, hits = hits_for(name, kws, rows, pair)
        out.append(f"### {orig}")
        extra = sorted((cand | compounds) - set(toks))
        out.append(f'조각: {", ".join(toks)} / 후보 철자: {", ".join(extra) or "-"}')
        out.append("")
        # 이 이름에 걸리는 절 머리말 — 규칙 절 블록에 이미 실은 줄은 번호만, 앞 이름에서 실은 줄도 번호만
        qh = quote_hits(name, cand, quotes, weights)
        if qh:
            out.append("[걸린 절 머리말·규칙 줄]")
            for ln, sec, q in qh:
                if ln in rule_lines or ln in quoted:
                    out.append(f"  L{ln} [{sec}] (위에 실음)")
                else:
                    quoted.add(ln)
                    out.append(f"  L{ln} [{sec}] {clip_quote(name, cand, q)}")
        counts, shown = {}, set()
        for pri, r in hits:
            if r["line"] in shown_rows:  # 앞 이름에서 실은 행 — 상한을 먹지 않고 번호만
                out.append(f'- L{r["line"]} [{r["section"]}] (위에 실음)')
                continue
            counts[pri] = counts.get(pri, 0) + 1
            if counts[pri] > CAPS[pri]:
                continue
            shown_rows.add(r["line"])
            if r["section"] not in shown and r["section"] in quotes:
                shown.add(r["section"])
                out.append(f'[절 머리말 · {r["section"]}]')
                for ln, q in quotes[r["section"]][:1]:
                    if ln in rule_lines or ln in quoted:
                        out.append(f"  L{ln} (위에 실음)")
                    else:
                        out.append(f"  L{ln} {q[:QUOTE_CHARS]}" + ("…" if len(q) > QUOTE_CHARS else ""))
            note, nc = r["note"], NOTE_CHARS[pri]
            short = note[:nc] + ("…" if len(note) > nc else "")
            if pri == 5:
                short = def_clip(note, note_defs(note) & set(toks), nc)
            out.append(f'- L{r["line"]} [{r["section"]}] | {r["logical"]} | {r["syn"]} | {r["phys"]} | {r["abbr"]} | {short}')
            for sp in ban_spans_for(note, cand | compounds):
                if sp not in short:
                    out.append(f"    금지 조각: …{sp}…")
        if not hits:
            out.append("- (걸린 행 없음 — 미등록 후보. 조각을 grep 으로 한 번 더 보고 없으면 등록 대상이다)")
        skipped = {p: counts[p] - CAPS[p] for p in counts if counts[p] > CAPS[p]}
        if skipped:
            out.append(f"  (상한 초과로 뺀 행: {skipped} — 보류면 grep 으로 더 본다)")
        out.append("")
    return "\n".join(out) + "\n"


def run(args):
    root = Path(args.project or args.target).resolve()
    gpath = Path(args.glossary) if args.glossary else root / DEFAULT_GLOSSARY
    npath = Path(args.names)
    opath = Path(args.out) if args.out else root / DEFAULT_OUT
    if not gpath.is_file():
        print(f"미실행: 용어사전이 없다 — {gpath}", file=sys.stderr)
        return EXIT_ENVIRONMENT
    if not npath.is_file():
        print(f"미실행: 이름 파일이 없다 — {npath}", file=sys.stderr)
        return EXIT_ENVIRONMENT
    gtext = gpath.read_text(encoding="utf-8", errors="replace")
    names = read_names(npath.read_text(encoding="utf-8", errors="replace"))
    if not names:
        print(f"오류: 이름 파일에 백틱으로 감싼 이름이 없다 — {npath}", file=sys.stderr)
        return EXIT_FAILURE
    rows, quotes, common = read_glossary(gtext)
    try:
        grel = str(gpath.relative_to(root)).replace("\\", "/")
    except ValueError:
        grel = str(gpath)
    text = render(rows, quotes, common, names, grel)
    opath.parent.mkdir(parents=True, exist_ok=True)
    opath.write_bytes(text.encode("utf-8"))  # LF 고정 — 셸판과 같은 바이트
    print(f"이름 {len(names)}개 · 행 {len(rows)}개 · 용어사전 {len(gtext.encode('utf-8')) // 1024}KB"
          f" → {opath} ({len(text.encode('utf-8')) // 1024}KB)")
    return EXIT_OK
