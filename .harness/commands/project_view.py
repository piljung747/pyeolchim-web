"""`harness project-view` — 작업 서비스 기준으로 `project.md` 의 **뷰**를 뽑아 한 파일로 낸다 (ADR 0063).

사용법: project-view [<대상>] --service=<이름> [--keyword=<정규식>] [--with=auth,deploy,design] [--out=<파일>] [--project-md=<파일>]
  --service    작업 서비스·앱 이름 (예 listing-service, back-office). 표 행의 첫 칸에 이 이름이 있으면 그 행은 전문이다
  --keyword    작업 도메인 낱말 (예 `메모|memo`) — 다른 서비스 행이라도 걸리면 그 자리 주변을 창으로 싣는다 (선례)
  --with       제목만 싣는 절을 펼친다: auth(인증 상세) · deploy(배포 값) · design(디자인·화면 노드)
  --out        기본 _workspace/01_project_view.md
  --project-md 기본 claude_docs/project.md

종료 코드: 0 산출 / 2 미실행(project.md 없음)

왜 있나:
  설치본의 `project.md` 는 토큰 표 6KB 에 서비스·클라이언트·인증·감사·규약 예외 표가 수백 KB 로 붙어
  Read 가 거부되고(실측 267KB), 줄 범위를 잡아도 행 하나가 수천 자라 토큰 한도에 걸린다. 에이전트 8종이
  "project.md 를 먼저 읽는다" 를 지키려다 Read 를 실패에 쓰고, 책임 열·규약 예외를 못 읽은 채 브리프를 낸다.
  이 커맨드는 그 읽기를 기계가 한 번에 대신한다. **판정하지 않는다** — 산출물은 브리프·설계의 입력이다.

무엇을 싣나:
  ① 작은 절(본문 SMALL_SECTION 이하 — 토큰·공통 자산·기술 스택·데모 스위치)은 원문 그대로
  ② 큰 절(서비스·클라이언트·배포·라우트·감사·규약 예외 표)은 `--service` 가 첫 칸에 있는 행은 전문,
     본문에서 언급만 된 행·키워드가 걸린 행은 그 자리 주변 창, 나머지는 빼고 "N행 뺐다" 를 적는다
  ③ 제목이 인증 상세·배포·디자인인 절은 제목과 원문 줄만 — `--with` 로 펼친다
  ④ 머리에 다음 빈 번호(행 안의 "다음 빈 번호 NNNN")·절 색인(제목 → 원문 L줄)
  긴 줄은 문장 경계에서 `↳` 로 이어 쓴다(Read 의 토큰 한도·Grep 의 긴 줄 생략을 피한다). 행 머리 `L줄` 이 원문 줄 번호다.
"""

import copy
import re
import sys
from pathlib import Path

from core.errors import EXIT_ENVIRONMENT, EXIT_OK

NAME = "project-view"
HELP = "project.md 뷰 — 작업 서비스 기준으로 토큰·인벤토리·규약 예외를 한 파일로 (ADR 0063)"

DEFAULT_OUT = "_workspace/01_project_view.md"
DEFAULT_SRC = "claude_docs/project.md"
WRAP = 900            # 이어 쓰기 기준 — 한 줄이 이보다 길면 문장 경계에서 나눈다
CAP = 200             # 자기 것이 아닌 행(간선·라우트)의 상한 — 값(이름·경로·권한)은 앞에 있고 경위는 뒤에 있다
OWN_CAP = 600         # 자기 행의 상한 — 포트·대역·다음 빈 번호·발행자·고정 대상은 이 안에 있다 (실측)
WINDOW = 250          # 키워드·언급 창의 앞뒤 폭
SMALL_SECTION = 3 * 1024   # 이 아래면 원문 그대로
# 제목만 싣는 절 — 작업 종류에 따라 펼친다
OPT_IN = [
    ("auth", re.compile(r"공유 계약|토큰 수명주기|^에러코드$|common 모듈|인증은 전용|인증 구현 현황|인증 구현")),
    ("deploy", re.compile(r"배포 환경|배포")),
    ("design", re.compile(r"디자인|화면 ↔ 노드|공통 크롬|Figma|드리프트")),
]
NEXT_FREE = re.compile(r"다음 빈 번호[^0-9]{0,8}(\d{4,7})")
HEADING = re.compile(r"^#{2,3} ")
HEADER_ROW = re.compile(r"^\|\s*(항목|서비스|호출|대상|구분|경로|행위|자원|이름|무엇|축|라우트|테이블|서비스명|화면|앱|패키지|토큰|클래스|노드)")


def register(sub, common):
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=".", help="대상 프로젝트 (claude_docs/project.md 가 있는 루트)")
    p.add_argument("--service", metavar="이름", default="", help="작업 서비스·앱 이름 — 첫 칸에 이 이름이 있는 행은 전문")
    p.add_argument("--keyword", metavar="정규식", default="", help="작업 도메인 낱말 — 걸린 행은 창으로 (선례)")
    p.add_argument("--with", dest="withs", metavar="태그", default="", help="펼칠 절: auth,deploy,design")
    p.add_argument("--out", metavar="파일", default="", help=f"산출 파일 (기본 {DEFAULT_OUT})")
    p.add_argument("--project-md", metavar="파일", default="", help=f"원문 (기본 {DEFAULT_SRC})")
    return p


# ── 재료 ────────────────────────────────────────────────────────────────

def wrap(l):
    """긴 줄은 문장 경계에서 이어 줄(`↳`)로 나눈다 — 내용은 원문 그대로다."""
    if len(l) <= WRAP:
        return [l]
    parts = re.split(r"(?<=[.다요)])\s+(?=[^|])|(?<=\. )", l)
    out, cur = [], ""
    for p in parts:
        if cur and len(cur) + len(p) > WRAP:
            out.append(cur)
            cur = "  ↳ " + p
        else:
            cur = (cur + " " + p) if cur else p
    if cur:
        out.append(cur)
    return out


def is_row(l):
    return l.startswith("| ") and not re.match(r"^\|\s*-+\s*\|", l)


def header_row(l):
    return is_row(l) and HEADER_ROW.match(l) is not None


def first_cell(l):
    return [c.strip() for c in l.split("|")][1] if l.startswith("| ") else ""


def sections(lines):
    """(제목, 시작 줄 index, 본문 줄들) — `##`·`###` 단위."""
    heads = [(i, l) for i, l in enumerate(lines) if HEADING.match(l)]
    out = []
    for n, (i, h) in enumerate(heads):
        end = heads[n + 1][0] if n + 1 < len(heads) else len(lines)
        out.append((h, i, lines[i + 1:end]))
    return out


def window(l, pat, span=WINDOW, limit=2):
    """패턴이 걸린 자리 주변만 — 전문은 L줄로 연다."""
    segs, last = [], -1
    for m in pat.finditer(l):
        s, e = max(0, m.start() - span), min(len(l), m.end() + span)
        if s <= last:
            segs[-1] = (segs[-1][0], e)
        else:
            segs.append((s, e))
        last = e
    return " … ".join(("…" if s > 0 else "") + l[s:e] + ("…" if e < len(l) else "") for s, e in segs[:limit])


class View:
    def __init__(self, service, keyword, withs):
        self.service = service
        short = re.sub(r"-(service|server|app|web)$", "", service)
        self.svc = re.compile(re.escape(service) + (("|`" + re.escape(short) + "`|\\b" + re.escape(short) + "\\b") if short else ""), re.I) if service else None
        self.kw = re.compile(keyword, re.I) if keyword else None
        self.withs = {w.strip() for w in withs.split(",") if w.strip()}
        self.next_free = {}

    def own(self, l):
        return self.svc is not None and self.svc.search(first_cell(l)) is not None

    def hit(self, l):
        return self.own(l) or (self.kw is not None and self.kw.search(l) is not None) or (self.svc is not None and self.svc.search(l) is not None)

    def row(self, l, ln, own_full=True):
        m = NEXT_FREE.search(l)
        if m and self.own(l):
            self.next_free[first_cell(l).strip("`")] = m.group(1)
        if self.own(l):                       # 자기 행 — 앞 OWN_CAP 자 (실측: 전문을 실으면 뷰가 커져 토큰이 늘고, 에이전트는 전문을 거의 열지 않았다)
            cap = OWN_CAP if own_full else CAP
            return [f"L{ln} {l[:cap]}" + (f"…(L{ln} 전문 {len(l)}자)" if len(l) > cap else "")]
        if self.kw is not None and self.kw.search(l):
            return [f"L{ln} [키워드] " + window(l, self.kw, WINDOW, 3)]
        return [f"L{ln} [언급] " + window(l, self.svc, 150, 1)]

    def verbatim(self, body, start):
        out = []
        for k, l in enumerate(body):
            if not l.strip():
                continue
            if is_row(l) and not header_row(l) and len(l) > CAP * 3 and not self.own(l):
                out.append(f"L{start+k+1} {l[:CAP*3]}…(L{start+k+1} 전문 {len(l)}자)")
            else:
                out += [f"L{start+k+1} {w}" if (j == 0 and is_row(l) and not header_row(l)) else w for j, w in enumerate(wrap(l))]
        return out

    def filtered(self, body, start, label, own_full=True):
        out, dropped = [], 0
        for k, l in enumerate(body):
            if not l.strip():
                continue
            if is_row(l) and not header_row(l):
                if self.hit(l):
                    out += self.row(l, start + k + 1, own_full)
                else:
                    dropped += 1
            else:
                out += wrap(l)
        if dropped:
            out.append(f"  ({label} 행 {dropped}개는 `{self.service or '-'}`·키워드에 걸리지 않아 뺐다 — 필요하면 그 절을 L줄로 Read 한다)")
        return out


def render(text, src_rel, service, keyword, withs):
    lines = text.split("\n")
    v = View(service, keyword, withs)
    secs = sections(lines)
    body_out = []
    index = []
    for h, start, body in secs:
        title = h.lstrip("#").strip()
        size = len("\n".join(body).encode("utf-8"))
        index.append(f"- L{start+1} {title[:60]} ({size // 1024}KB)")
        tag = next((t for t, pat in OPT_IN if pat.search(title)), None)
        if tag and tag not in v.withs:
            body_out += [h, f"  (이 절은 `--with={tag}` 로 싣는다 — 원문 L{start+1}~L{start+len(body)+1}, {size // 1024}KB)", ""]
        elif size <= SMALL_SECTION or v.svc is None and v.kw is None:
            body_out += [h] + v.verbatim(body, start + 1) + [""]
        else:
            own_full = not re.search(r"클라이언트|라우트|경로", title)   # 간선·라우트 행은 자기 것도 상한 — 값은 앞에 있다
            body_out += [h] + v.filtered(body, start + 1, title.split(" ")[0], own_full) + [""]
    head = [f"# project.md 뷰 — `{service or '(서비스 미지정)'}` 기준 (기계 추출 — 판정 입력, `harness project-view`)", "",
            f"> 출처 `{src_rel}` {len(lines)}줄·{len(text.encode('utf-8')) // 1024}KB. 작은 절은 원문 그대로, 큰 표는 "
            f"`{service or '-'}` 가 첫 칸인 행은 전문·본문 언급과 키워드" + (f"(`{keyword}`)" if keyword else "") +
            " 는 그 자리 주변 창·나머지는 뺐다(수를 적었다). 긴 줄은 `↳` 로 이어 썼다(내용은 원문). 행 머리 `L줄` 이 원문 줄 번호다. "
            "뺀 행·잘린 행이 판정에 필요하면 그 L줄만 `Read` offset·limit 로 연다. 이 뷰 밖의 행은 읽지 않은 것으로 적는다 (ADR 0063).", ""]
    if v.next_free:
        head += ["다음 빈 번호: " + " · ".join(f"{k} {n}" for k, n in v.next_free.items()), ""]
    head += ["## 절 색인 (원문 줄)", ""] + index + [""]
    return "\n".join(head + body_out) + "\n"


def run(args):
    root = Path(args.project or args.target).resolve()
    src = Path(args.project_md) if args.project_md else root / DEFAULT_SRC
    opath = Path(args.out) if args.out else root / DEFAULT_OUT
    if not src.is_file():
        print(f"미실행: project.md 가 없다 — {src}", file=sys.stderr)
        return EXIT_ENVIRONMENT
    text = src.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
    try:
        rel = str(src.relative_to(root)).replace("\\", "/")
    except ValueError:
        rel = str(src)
    out = render(text, rel, args.service, args.keyword, args.withs)
    opath.parent.mkdir(parents=True, exist_ok=True)
    opath.write_bytes(out.encode("utf-8"))  # LF 고정
    longest = max(len(l) for l in out.split("\n"))
    print(f"{rel} {len(text.encode('utf-8')) // 1024}KB → {opath} ({len(out.encode('utf-8')) // 1024}KB · {out.count(chr(10))}줄 · 최장 줄 {longest}자)")
    return EXIT_OK
