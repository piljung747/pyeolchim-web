"""`harness spec-check` — 스펙이 **판정 가능한 상태인지** 기계로 본다 (셸 `spec-check.sh` 의 로직).

사용법: spec-check [<프로젝트>] [--spec=NNNN] [--pair=<페어 저장소>] [--json=<파일>]
                  [--ready] [--base=<ref>]
       spec-check [<프로젝트>] --next=spec|adr
  --spec=NNNN   해당 번호 하나만 판정 (부분 재실행)
  --ready       구현 진입 판정 (--spec 필수) — 그 스펙이 `확정` 이상(확정·구현됨(미검증)·
                구현됨)이고 미해결 0건이어야 통과다. 오케스트레이터가 구현 단계에 들어가기 전에 돈다 (ADR 0051 · 이슈 #157)
  --base=<ref>  변경분 판정 — <ref> 와의 merge-base 이후 바뀐 파일(미커밋·미추적 포함)에
                코드 변경이 있고, 함께 바뀐 스펙이 `초안` 이거나 미해결이 남았으면 FAIL.
                변경분에 없는 스펙은 이 판정을 받지 않는다 — 이미 머지된 스펙을 소급하지
                않는다 (ADR 0051 · 이슈 #157). CI 는 PR base 를 넘긴다.
                함께 바뀐 스펙이 없는데 계약 파일(contracts.md 제공 표에 매핑되는 도메인의
                controller/·dto/ · schema.sql·마이그레이션 · services/*/constants.ts·types.ts)이
                주석·빈 줄 밖으로 바뀌었으면 주의로 알린다. 종료 코드는 바꾸지 않는다
                (ADR h0148 · 이슈 #444)
  --pair=<경로>  페어 저장소 — 검증 수단 파일이 이 저장소에 없으면 그쪽에서 찾는다
                (풀스택 스펙은 BE 저장소에 두고 e2e 는 FE 에 있다 — ADR 0014·0017).
                생략 시 project.md '페어 백엔드' 절(FE 측)에서 읽는다. 없으면 페어 없음.
  --json=<파일> 판정 결과를 JSON 으로 (외부 오케스트레이터 접점 — 사람 출력은 그대로)
  --next=spec|adr  채번 — 판정하지 않고 다음 번호 하나를 stdout 에 낸다 (스펙 0030 · ADR 0060).
                작업 트리 · 기준 브랜치(origin/develop, 없으면 origin/HEAD — 그 브랜치 하나만
                fetch) · 그 브랜치를 base 로 하는 열린 PR(gh) 의 최대 + 1. adr 은 페어 저장소도
                보고, 하네스 저장소는 하네스 ADR 접두 대역(`h` + 모든 번호의 최대 + 1) · 설치 대상은
                ADR 숫자 대역의 0100 이상에서 고른다(`h` 접두 ADR 은 세지 않는다 — 스펙 0122). 확인하지
                못한 자리는 stderr 에 적고 번호는 낸다(0) — 남는 충돌은 --base 판정이 잡는다.
                단 adr 에서 등록된 페어 경로가 없으면 번호를 내지 않는다(2, 이슈 #418).
                project.md 페어 절의 상대 경로는 대상 기준으로 풀고, 그 자리가 없으면
                주 체크아웃(git 연결 워크트리의 git-common-dir 부모) 기준으로 다시 푼다

종료 코드: 0 전 판정 통과 / 1 스펙 결함 / 2 미실행(스펙 없음·경로 없음·--base 의 merge-base 해석 불가·
           --next 값이 spec·adr 밖·--next=adr 의 페어 경로 없음)
  — 1 과 2 가 겹치면 1 이 앞선다 (check --strict 와 같은 관례)

왜 필요한가:
  이 하네스의 검증층은 전부 "규칙대로 짰나"(감사)와 "돌아가나"(실기동·계약 실측)를 본다.
  **"요청한 것이 다 됐나" 를 판정하는 도구는 하나도 없었다** — 요구가 `_workspace/`(커밋 안 됨)
  에만 남았기 때문이다. 그래서 스펙의 **형식이 아니라 판정 가능성**을 검사한다 (ADR 0010).

무엇을 판정하지 않는가 (판정 못 한 것을 통과로 세지 않는다):
  - 기준이 옳은가 — 요구의 타당성은 요청자의 것이다
  - 분할이 옳은가 — 원본 요청을 아는 사람만 안다. 참조의 실존만 본다 (ADR 0017)
  - 그 테스트가 정말 그 기준을 검증하는가 — 감사(요구 축)의 판정이다
  - 구현이 기준을 만족하는가 — 테스트·실기동의 몫이다

상태별로 판정 강도가 다르다:
  초안           형식 + 수단 표기까지. 미해결이 남아 있는 것이 정상이다. 단 구현은 시작할 수 없다
  확정           + 미해결 0건. 수단 파일 부재는 note (남은 구현 범위다)
  구현됨(미검증) + 검증 수단이 가리키는 파일 실존 + §3 `### 미통과 기준` 의 기록
                 (`- [미통과] A3 — 미실행: 한 줄 설명`). 사유는 미실행·외부 원인 둘뿐이다
                 (ADR 0052 · 이슈 #162)
  구현됨         + 검증 수단이 가리키는 파일 실존. `[미통과]` 기록이 남아 있으면 안 된다

반대 방향도 본다 (이슈 #154): `초안`·`확정` 인데 검증 수단 파일이 **전부** 실존하면 주의
("구현됨 후보")다. 상태 전이 누락의 신호다. 기존 테스트 파일에 기준을 더하는 스펙은 구현
전에도 파일이 있으므로 FAIL 로 두지 않는다.

이관 (ADR 0033 이관 순서 1 · 스펙 0011): 셸 `spec-check.sh` 를 **문자 단위로 같은 출력**으로
옮겼다. 동기는 언어가 아니라 실행 가능성이다 — bash 없는 환경에서 이 판정이 통째로 미실행이었고
(실측 2026-08-30), 같은 환경에 Python 엔진은 돌고 있었다. 셸 `spec-check.sh` 는 이 커맨드를
exec 하는 런처다. 엔진은 이제 **양 스택**에 배포된다 (ADR 0033 이 0006 을 대체).
"""

import copy
import fnmatch
import os
import re
import subprocess
import sys
from pathlib import Path

from core import contracts, gate_ledger
from core.devdocs import schema_history, schema_sql
from core.fsutil import target_root
from core.errors import EXIT_ENVIRONMENT, EXIT_FAILURE, EXIT_OK

NAME = "spec-check"
HELP = "스펙 판정 가능성 검사 — 필수 절·상태·선행 참조·수용 기준·검증 수단 (spec-check.sh 와 같은 출력)"

SPECDIR = "claude_docs/specs"
ADRDIR = "claude_docs/decisions"
_SECTIONS = ["1. 배경", "2. 범위", "3. 수용 기준", "4. 미해결", "5. 영향"]
_UNVERIFIED = "구현됨(미검증)"
_STATES = ("초안", "확정", _UNVERIFIED, "구현됨", "폐기")
# 구현 코드가 들어온 상태 — 수단 파일 실존을 요구한다. 미검증도 코드는 머지됐거나 PR 에 있다.
_IMPLEMENTED = (_UNVERIFIED, "구현됨")
# 수단 자리에 이것이 오면 "수단 없음" 이다 — 셸의 case 목록과 같다.
_NO_MEANS = ("", "-", "—", "미정", "TBD", "tbd", "없음")
_PLACEHOLDERS = ("...", "…", "<", "{")


def register(sub, common):
    # 공통 부모의 --json(store_true, stdout)을 이 커맨드에서만 `--json=<파일>` 로 넓힌다
    # (smoke 와 같은 방식 — 판정기의 --json 은 파일 경로다)
    p = sub.add_parser(NAME, help=HELP, parents=[copy.deepcopy(common)], conflict_handler="resolve")
    p.add_argument("target", nargs="?", default=None, help="대상 프로젝트 (claude_docs/specs 가 있는 루트)")
    p.add_argument("--spec", metavar="NNNN", default="", help="해당 번호 하나만 판정")
    p.add_argument("--pair", metavar="경로", default="", help="페어 저장소 — 수단 파일을 여기서도 찾는다")
    p.add_argument("--json", metavar="파일", default="", dest="json_out", help="판정 결과 JSON 출력 경로")
    p.add_argument("--ready", action="store_true",
                   help="구현 진입 판정 — --spec 의 스펙이 확정 이상·미해결 0건이어야 통과 (ADR 0051)")
    p.add_argument("--base", metavar="ref", default="",
                   help="변경분 판정 — 코드 변경과 함께 바뀐 스펙이 초안·미해결이면 FAIL (ADR 0051)")
    p.add_argument("--next", metavar="spec|adr", default="", dest="next_kind",
                   help="채번 — 다음 스펙·ADR 번호 하나를 stdout 에 낸다 (스펙 0030 · ADR 0060)")
    return p


# ── 값 뽑기 — 셸 awk/grep 과 같은 판정 ──────────────────────────────────

def _read(p):
    try:
        return p.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return ""


def _head_value(text, key):
    """머리표 `| <key> | <값> |` 의 값. 셸 awk 와 같이 **첫 행**만 본다."""
    pat = re.compile(r"^\|[ \t]*" + re.escape(key) + r"[ \t]*\|")
    for line in text.splitlines():
        if pat.match(line):
            cells = line.split("|")
            return cells[2].strip() if len(cells) > 2 else ""
    return ""


def _criteria_rows(text):
    """§3 안의 `| A1 | 기준 | 수단 |` 행만.

    ID 패턴으로 거르는 이유는 §3 안에 설명용 표(수단 종류 표)가 함께 있을 수 있기 때문이다 —
    행 모양만 보면 그 설명 표를 수용 기준으로 세고, 없는 결함을 만든다.
    """
    rows = []
    ins = False
    row_re = re.compile(r"^\|[ \t]*[A-Za-z][0-9]+[ \t]*\|")
    for line in text.splitlines():
        if line.startswith("## "):
            ins = line.startswith("## 3.")
            continue
        if not ins or not row_re.match(line):
            continue
        c = line.split("|")
        rows.append((c[1].strip(),
                     c[2].strip() if len(c) > 2 else "",
                     c[3].strip() if len(c) > 3 else ""))
    return rows


_OPEN_RE = re.compile(r"^-[ \t]*\[미해결\]", re.M)


def _open_count(text):
    """§4 의 `- [미해결]` 행 수. `- [후속 확인]` 은 세지 않는다 — 비차단 목록이다 (ADR 0051)."""
    return len(_OPEN_RE.findall(text))


# ── 미통과 기준 기록 (ADR 0052 · 이슈 #162) ─────────────────────────────
# 자리는 §3 안 `### 미통과 기준` 소절 하나다. 필수 절 다섯은 그대로 두고, 기준 표 바로
# 아래라 번호를 대조하기 쉽다. 행 모양은 §4 의 `[미해결]`·`[후속 확인]` 과 같은 목록이다 —
# 표로 두면 `| A3 |` 행이 수용 기준 표로 읽힌다.
_UNVERIFIED_HEAD = "### 미통과 기준"
_UNV_MARK = re.compile(r"^-[ \t]*\[미통과\]")
_UNV_ROW = re.compile(
    r"^-[ \t]*\[미통과\][ \t]*(?P<cid>[A-Za-z][0-9]+[A-Za-z0-9]*)[ \t]*(?:—|–|-{1,2})[ \t]*"
    r"(?P<why>[^:：]*?)[ \t]*[:：][ \t]*(?P<desc>.*?)[ \t]*$")
_UNV_REASONS = ("미실행", "외부 원인")
_CID_ANY = re.compile(r"^\|[ \t]*([A-Za-z][0-9]+[A-Za-z0-9]*)[ \t]*\|")


def _criteria_ids(text):
    """§3 기준 표의 번호 전부 — `A4b` 처럼 접미가 붙은 번호도 센다 (기록 대조용)."""
    ids = []
    ins = False
    for line in text.splitlines():
        if line.startswith("## "):
            ins = line.startswith("## 3.")
            continue
        m = _CID_ANY.match(line) if ins else None
        if m:
            ids.append(m.group(1))
    return ids


def _unverified_rows(text):
    """(제자리 행, 자리 밖 행 수). 제자리는 §3 의 `### 미통과 기준` 소절 안이다.

    제자리 행은 (원문, 번호, 사유, 설명) — 형식이 깨진 행은 번호가 None 이다.
    """
    rows, astray = [], 0
    sec3 = under = False
    for line in text.splitlines():
        if line.startswith("## "):
            sec3 = line.startswith("## 3.")
            under = False
            continue
        if line.startswith("### "):
            under = sec3 and line.strip() == _UNVERIFIED_HEAD
            continue
        if not _UNV_MARK.match(line):
            continue
        if not under:
            astray += 1
            continue
        m = _UNV_ROW.match(line)
        if m:
            rows.append((line.strip(), m.group("cid"), m.group("why").strip(),
                         m.group("desc").strip()))
        else:
            rows.append((line.strip(), None, "", ""))
    return rows, astray


def _check_unverified(text, state, prob):
    """구현됨(미검증)의 기록과 구현됨의 잔여 기록을 본다. 반환은 남은 미통과 기준 번호다.

    초안·확정에서는 판정하지 않는다 — 구현 중에 미리 적어 둔 기록은 상태를 올릴 때 이 판정을
    받는다. 이 스펙 원인 실패를 적어 두는 것도 확정에서는 정상이다(고치는 중이다).
    """
    if state not in _IMPLEMENTED:
        return []
    rows, astray = _unverified_rows(text)
    if astray:
        gate_ledger.fail_item("미통과 행이 정해진 자리 밖이다")
        prob.append("`[미통과]` 행 %d 개가 정해진 자리 밖이다 (§3 `%s` 소절 안에만 둔다)"
                    % (astray, _UNVERIFIED_HEAD))
    if state == "구현됨":
        if rows:
            gate_ledger.fail_item("구현됨인데 미통과 기준이 남아 있다")
            prob.append("상태가 구현됨인데 `[미통과]` 기준 %d 건이 남아 있다 (구현됨은 전부 통과다 — "
                        "남았으면 %s, 통과했으면 그 행을 지운다)" % (len(rows), _UNVERIFIED))
        return []
    if not rows:
        # 남은 기준이 모두 해소된 표시 — 행을 지운 결과다. 안내가 곧 전이 지시다.
        gate_ledger.fail_item("미통과 기준 기록이 없다")
        prob.append("%s 인데 미통과 기준 기록이 없다 — 남은 기준이 모두 통과했으면 상태를 "
                    "구현됨으로 올린다. 아니면 §3 `%s` 에 `- [미통과] A3 — 미실행: 한 줄 설명` "
                    "을 적는다" % (_UNVERIFIED, _UNVERIFIED_HEAD))
        return []
    known = set(_criteria_ids(text))
    seen, left = set(), []
    for raw, cid, why, desc in rows:
        if cid is None:
            gate_ledger.fail_item("미통과 기록이 형식 밖이다")
            prob.append("미통과 기록 형식 밖: '%s' (`- [미통과] A3 — 미실행: 한 줄 설명`)" % raw)
            continue
        if cid not in known:
            gate_ledger.fail_item("미통과 기록의 기준이 수용 기준 표에 없다")
            prob.append("미통과 기록의 %s 가 §3 기준 표에 없다" % cid)
            continue
        if cid in seen:
            gate_ledger.fail_item("미통과 기록에 같은 기준이 두 번 있다")
            prob.append("미통과 기록에 %s 가 두 번 있다" % cid)
            continue
        seen.add(cid)
        if why not in _UNV_REASONS:
            if "이 스펙" in why or why in ("실패", "결함", "자체 원인"):
                gate_ledger.fail_item("미통과 사유가 이 스펙 원인 실패다")
                prob.append("%s 사유가 이 스펙 원인 실패다 ('%s') — 이 스펙의 결함이 남았으면 %s 이 "
                            "될 수 없다. 고칠 때까지 확정에 둔다" % (cid, why, _UNVERIFIED))
            else:
                gate_ledger.fail_item("미통과 사유가 규약 밖이다")
                prob.append("%s 사유가 규약 밖이다: '%s' (미실행 / 외부 원인)" % (cid, why))
            continue
        if not desc:
            gate_ledger.fail_item("미통과 사유에 설명이 없다")
            prob.append("%s 사유(%s)에 설명이 없다 — 무엇이 없어서·무엇 때문에 통과하지 못했는지 "
                        "한 줄로 적는다" % (cid, why))
            continue
        left.append(cid)
    return left


def _pair_from_project(dst):
    """project.md 의 페어 절에서 경로를 읽는다 (셸 awk 와 같은 판정).

    FE 측은 '## 페어 백엔드'(/link-backend 가 만든다), BE 측은 '## 페어 프론트'(사람이
    같은 표 형식으로 등재한다 — 이슈 #9: BE 스펙이 FE 의 e2e 를 수단으로 적는 풀스택
    분리 저장소에서, 페어 등록 없이는 교차 저장소 수단이 영구 '실존 미확인'으로 남는다).
    """
    pm = Path(dst) / "claude_docs/project.md"
    if not pm.is_file():
        return ""
    found = False
    for line in _read(pm).splitlines():
        if line.startswith("## 페어 백엔드") or line.startswith("## 페어 프론트"):
            found = True
            continue
        if found and re.match(r"^\|[ \t]*경로[ \t]*\|", line):
            cells = line.replace("`", "").split("|")
            return cells[2].strip() if len(cells) > 2 else ""
    return ""


def _is_abs(p):
    """셸의 `case $x in /*|[A-Za-z]:*)` 와 같은 절대경로 판정."""
    return bool(re.match(r"^(/|[A-Za-z]:)", p))


def _resolve_pair(target, raw):
    """project.md 페어 절의 상대 경로를 푼다. 반환은 (경로, 주 체크아웃 기준으로 다시 풀었으면 True).

    먼저 대상 기준으로 풀고, 그 자리가 없으면 주 체크아웃 기준으로 다시 푼다 (이슈 #418).
    `../<페어>` 는 주 체크아웃의 형제 폴더를 가리키는데, git 연결 워크트리는 주 체크아웃의
    형제가 아닌 곳에 있을 수 있다. 주 체크아웃은 `git rev-parse --git-common-dir` 의 부모이고,
    대상이 저장소 하위 폴더면 그 상대 위치(`--show-prefix`)를 주 체크아웃에도 똑같이 붙인다.
    """
    first = Path(target) / raw
    if first.is_dir():
        return str(first), False
    common = _git_at(target, "rev-parse", "--git-common-dir")
    prefix = _git_at(target, "rev-parse", "--show-prefix")
    if common is None or prefix is None:
        return str(first), False
    common_dir = Path(common.strip())
    if not common_dir.is_absolute():
        common_dir = Path(target) / common_dir
    alt = common_dir.resolve().parent / prefix.strip() / raw
    if alt.is_dir() and alt.resolve() != first.resolve():
        return str(alt), True
    return str(first), False


# 판정기 절 이름 표기(`fe-check: 토큰을 localStorage/sessionStorage 에 두지 않는다`)는
# 파일 경로가 아니다 (이슈 #19) — 절 이름 속 슬래시를 파일로 읽으면 fe-check 가 스스로
# 출력하는 이름을 spec-check 가 부재 파일로 보는 자기모순이 되고, 회피하려면 스펙이
# 절 이름을 바꿔 적어야 해서 두 문서가 갈린다. 노드 계약의 판정기 이름 + `check` 만 —
# 임의 접두를 다 빼면 진짜 경로 오타가 이 구멍으로 빠져나간다.
_MEANS_JUDGE = re.compile(
    r"^(smoke|fe-check|contract-check|e2e-check|code-connect-check|design-check|"
    r"spec-check|graph-check|check)(\.sh)?\s*:")


# ── 스택 분류 (이슈 #46) ────────────────────────────────────────────────
# 풀스택 스펙(ADR 0014·0017)은 BE 저장소에 있는데 e2e 수단은 FE 저장소에 실재한다 —
# 페어를 못 보는 실존 판정이 FAIL 을 내면 그 스펙은 어느 트랙에서도 구현됨에 도달할 수
# 없다 (실측: 0005~0009 전부 각 2건 FAIL). 확장자로 스택을 가르고, 자기 스택 밖 수단은
# 페어가 없을 때 FAIL 이 아니라 '실존 미확인' 주의로 남긴다 — 미확인은 통과가 아니다.
_FE_MEANS = re.compile(r"\.(spec\.ts|tsx|ts|css)$")
_BE_MEANS = re.compile(r"\.(java|kt|gradle|sql)$")


def _repo_stack():
    """이 저장소의 스택 — 실물로 판정한다 (생성기·검증 스크립트와 같은 규칙)."""
    if Path("settings.gradle").is_file() or Path("settings.gradle.kts").is_file():
        return "be"
    if Path("package.json").is_file():
        return "fe"
    return ""


def _token_stack(tok):
    if _FE_MEANS.search(tok):
        return "fe"
    if _BE_MEANS.search(tok):
        return "be"
    return ""


def _uncond_skips(path):
    """수단 파일 안의 무조건 스킵(test.skip(true…)·test.fixme(true…)) 수와 test 계열 선언 수.

    조건부 스킵(process.env 게이트)은 환경 문제라 세지 않는다 (이슈 #20 —
    자리표시자 2건이 14슬라이스 동안 미판정인 채 스펙이 구현됨으로 집계됐다).
    """
    text = _read(path)
    uncond = len(re.findall(r"test\.(?:skip|fixme)\(\s*true", text))
    total = len(re.findall(r"(?m)^\s*test(?:\.skip|\.fixme)?\s*\(", text))
    return uncond, total


def _jesc(s):
    out = s.replace("\\", "\\\\").replace('"', '\\"')
    return "".join(ch for ch in out if ch not in "\n\r\t")


# ── 판정 누적 ───────────────────────────────────────────────────────────

class Report:
    """판정 누적 + 사람 출력. 절(section)은 스펙 파일명이고, 파일에 속하지 않는
    판정(번호 충돌)은 `registry` 다 — fe-check 와 같은 JSON 모양이다."""

    def __init__(self, pair=""):
        self.npass = self.nfail = self.nnote = 0
        self.failed = ""
        self.checks = []          # (section, status, name, detail)
        self.section = "registry"
        self.pair = pair
        self.entry_fail = 0       # 구현 진입 조건 미충족 수 (--ready · --base) — 안내 문구를 가른다
        self.base_unrun = ""      # --base 를 받았는데 변경분을 못 구한 사유 — 미실행(2)
        # 판정한 스펙의 상태별 수 — 구현됨(미검증)을 확정·구현됨과 섞지 않고 센다 (이슈 #162)
        self.states = dict((s, 0) for s in _STATES)

    def count_state(self, state):
        if state in self.states:
            self.states[state] += 1

    def states_line(self):
        return " · ".join("%s %d" % (s, n) for s, n in self.states.items())

    def ok(self, msg):
        print("  PASS  %s" % msg)
        self.npass += 1
        self.checks.append((self.section, "pass", msg, ""))

    def bad(self, msg, detail="", item=None):
        gate_ledger.fail_item(msg if item is None else item)   # 장부에 싣는 이름 (ADR h0143)
        print("  FAIL  %s" % msg)
        self.nfail += 1
        self.checks.append((self.section, "fail", msg, detail))
        self.failed += "\n    - %s" % msg

    def note(self, msg, detail=""):
        print("  주의  %s" % msg)
        self.nnote += 1
        self.checks.append((self.section, "note", msg, detail))

    def skip(self, msg):
        """판정하지 않은 것 — 통과로도 주의로도 세지 않는다. JSON 의 skip 은 "무엇을 안 봤는지" 다."""
        print("  SKIP  %s" % msg)
        self.checks.append((self.section, "skip", msg, ""))

    def exists_here_or_pair(self, rel):
        # 셸은 `[ -e "$tok" ]` 로 봤다. POSIX 에서 `//` 는 파일시스템 루트라 **참**이고,
        # Windows 의 Path("//") 는 거짓이다 — 산문 속 인라인 백틱이 만든 토큰에서 실제로
        # 갈렸다(스펙 0007 A2 의 `// 연속행은`). 이관은 판정 규칙의 개정이 아니므로
        # `-e` 의미를 그대로 옮긴다: 슬래시만으로 이뤄진 토큰은 루트이고, 루트는 존재한다.
        if rel and not rel.strip("/"):
            return True
        if Path(rel).exists():
            return True
        return bool(self.pair) and (Path(self.pair) / rel).exists()

    def resolve(self, rel):
        """실존하는 쪽의 경로 — 여기 → 페어 순. 없으면 None (이슈 #20 수단 내용 판정용)."""
        if Path(rel).exists():
            return Path(rel)
        if self.pair and (Path(self.pair) / rel).exists():
            return Path(self.pair) / rel
        return None

    def write_json(self, path, code):
        """판정을 끝낸 실행(0/1)에서만 쓴다 — 미실행(2)에는 쓰지 않는다 (ADR 0011)."""
        gate_ledger.counts(self.npass, self.nfail)
        if not path:
            return
        body = "".join(
            '\n    {"section":"%s","status":"%s","name":"%s","detail":"%s"},'
            % (_jesc(sec), st, _jesc(name), _jesc(detail))
            for sec, st, name, detail in self.checks)
        out = ('{\n  "tool": "spec-check",\n'
               '  "target": "%s",\n' % _jesc(str(Path.cwd())) +
               '  "pass": %d,\n  "fail": %d,\n  "note": %d,\n' % (self.npass, self.nfail, self.nnote) +
               '  "states": {%s},\n' % ", ".join('"%s": %d' % (_jesc(s), n)
                                                 for s, n in self.states.items()) +
               '  "checks": [%s\n  ],\n' % body.rstrip(",") +
               '  "exit": %d\n}\n' % code)
        # 셸이 낸 JSON 과 바이트가 같아야 한다 — 텍스트 모드의 CRLF 변환을 끈다
        Path(path).write_text(out, encoding="utf-8", newline="\n")
        print()
        print("  보고  %s (--json)" % path)


# ── 본체 ────────────────────────────────────────────────────────────────

def gate(args):
    """게이트 장부 선언 (ADR h0140). 판정이면 (노드 id, 대상 경로), 판정하지 않는 호출이면 None."""
    return None if args.next_kind else ("spec-check", target_root(args))


def run(args):
    cwd = Path.cwd()
    target = target_root(args)

    # --pair 도 cd 전에 절대경로로 고정한다. 생략이면 project.md 페어 절을 읽는다 —
    # FE 측 '## 페어 백엔드'(/link-backend) 또는 BE 측 '## 페어 프론트'(사람 등재 — 이슈 #9).
    pair = args.pair or ""
    if pair:
        pair = pair if _is_abs(pair) else str(cwd / pair)
    else:
        raw = _pair_from_project(target)
        if raw in ("", "-"):
            pair = ""
        elif _is_abs(raw):
            pair = raw
        else:
            pair, moved = _resolve_pair(target, raw)
            if moved:
                print("페어: project.md 의 상대 경로 %s 를 주 체크아웃 기준으로 풀었다 — %s" % (raw, pair),
                      file=sys.stderr)

    # --json 경로도 cd 전에 고정한다. 상대경로로 두면 대상 디렉토리 안에 쓰이는데,
    # 호출자는 자기 작업 디렉토리 기준으로 그 파일을 찾는다.
    json_out = args.json_out or ""
    if json_out and not re.match(r"^(/|[A-Za-z]:[/\\])", json_out):
        json_out = str(cwd / json_out)

    try:
        os.chdir(target)
    except OSError:
        print("오류: 대상 디렉토리 없음 — %s" % target, file=sys.stderr)
        return EXIT_ENVIRONMENT

    next_kind = getattr(args, "next_kind", "") or ""
    if next_kind:
        return run_next(next_kind, pair)

    ready = bool(getattr(args, "ready", False))
    base = getattr(args, "base", "") or ""
    if ready and not args.spec:
        print("미실행: --ready 는 --spec=NNNN 과 함께 쓴다 — 구현 진입 판정은 착수할 스펙 하나를 본다",
              file=sys.stderr)
        return EXIT_ENVIRONMENT

    specdir = Path(SPECDIR)
    if not specdir.is_dir():
        print("미실행: %s 가 없다 — 하네스가 설치된 프로젝트가 아니거나 스펙 레이어가 없다" % SPECDIR,
              file=sys.stderr)
        return EXIT_ENVIRONMENT

    # `_TEMPLATE.md`·`README.md` 는 판정 대상이 아니다 — 번호로 시작하는 것만 스펙이다.
    all_specs = sorted((p for p in specdir.glob("[0-9]*.md") if p.is_file()), key=lambda p: str(p))
    specs = all_specs
    if args.spec:
        pat = re.compile(re.escape(args.spec) + r"[^/]*\.md$")
        specs = [p for p in all_specs if pat.match(p.name)]
        if not specs:
            listing = " ".join(sorted(q.name for q in specdir.iterdir())) + " "
            print("미실행: --spec=%s 에 해당하는 스펙이 없다. 있는 것: %s" % (args.spec, listing),
                  file=sys.stderr)
            return EXIT_ENVIRONMENT
    if not all_specs:
        print("미실행: 판정할 스펙이 없다 — %s 에 NNNN-*.md 가 하나도 없다." % SPECDIR)
        print("        판단이 필요한 작업(업무 규칙·공개 계약·되돌리기 비싼 선택)이면 /specify 로 먼저 쓴다.")
        print("        표본 0건은 통과가 아니다 (전 도구 공통 규약).")
        return EXIT_ENVIRONMENT

    rep = Report(pair)
    _PLAN_CACHE.clear()    # 기획 판정은 한 실행 안에서만 재사용한다 — 기획 저장소는 실행 사이에 바뀐다
    print("== 스펙 판정 ==")
    print()

    _check_numbers(all_specs, rep)
    _check_adr_numbers(rep, pair)
    if base:
        _check_base_numbers(base, rep)
    for f in specs:
        judge(f, rep, ready=ready)

    entry_fail = rep.entry_fail
    if base:
        _check_changes(base, rep)
        entry_fail = rep.entry_fail

    print()
    print("== 결과: 통과 %d / 실패 %d / 주의 %d ==" % (rep.npass, rep.nfail, rep.nnote))
    print("상태별: %s" % rep.states_line())
    if rep.nfail > 0:
        print("실패 항목:%s" % rep.failed)
        print()
        if entry_fail:
            print("구현 진입 조건(상태 확정 이상 · 미해결 0건)을 채우지 못한 스펙이 있다. 예외는 없다 —")
            print("'일단 진행' 지시로도 넘어가지 않는다. 미해결은 답으로 바꾸거나 요청자가 그 자리에서")
            print("결정해 §2·§3 으로 옮겨야 풀린다. 제3자 확인이 남는 것은 '후속 확인'(비차단)으로 둔다.")
            print("규칙은 claude_docs/specs/README.md, 근거는 ADR 0051.")
        else:
            print("스펙이 판정 가능한 상태가 아니다 — 이 상태로 구현에 넘기면 '요청한 것이 다 됐나' 를")
            print("확인할 근거가 없다. 규칙은 claude_docs/specs/README.md, 근거는 ADR 0010.")
        if rep.base_unrun:
            print("변경분 판정은 미실행이다 — 실패(1)가 미실행(2)보다 앞선다 (check --strict 와 같은 관례).")
        rep.write_json(json_out, EXIT_FAILURE)
        return EXIT_FAILURE
    # --base 를 받았는데 변경분을 못 구했다 — 나머지 판정은 위에 그대로 출력했지만, 요청된
    # 판정을 하지 못했으므로 통과가 아니라 미실행(2)이다 (요청자 확정 2026-10-14 · ADR 0051).
    # 미실행에는 보고서를 쓰지 않는다 (ADR 0011 — "pass N fail 0" 이 통과로 오독된다).
    if rep.base_unrun:
        print("미실행: --base 변경분 판정을 하지 못했다 — %s" % rep.base_unrun)
        print("        나머지 판정은 위와 같지만 구현 진입 조건을 확인하지 못했으므로 통과가 아니다.")
        return EXIT_ENVIRONMENT
    print("판정한 스펙은 전부 판정 가능한 상태다.")
    print()
    print("주의: 기준이 옳은가·그 테스트가 정말 그 기준을 검증하는가는 판정하지 않았다.")
    print("      그쪽은 감사(요구 축)와 실행 결과의 몫이다.")
    rep.write_json(json_out, EXIT_OK)
    return EXIT_OK


def _check_numbers(all_specs, rep):
    """번호 충돌 — 판정은 --spec 필터와 무관하게 **전체 목록**을 본다.

    파일명이 다르면 git 이 충돌로 잡지 않아 같은 번호가 둘 다 살아남는다. 부분 실행이
    레지스트리 결함을 가리면, 가장 발견하기 쉬운 순간을 놓친다.
    """
    rep.section = "registry"
    seen = {}
    for p in all_specs:
        m = re.match(r"^[0-9]+", p.name)
        if m:
            seen.setdefault(m.group(0), []).append(p.name)
    for num in sorted(n for n, v in seen.items() if len(v) > 1):
        files = " ".join(seen[num]) + " "
        rep.bad("번호 %s 이 둘 이상이다: %s" % (num, files),
                "병렬 작업이 같은 번호를 잡았다 — 한쪽을 다음 번호로 옮긴다", item="스펙 번호가 둘 이상이다")


_NUM_RE = re.compile(r"^([0-9]{4})-[^/]*\.md$")
# 하네스 ADR 접두 대역 (스펙 0122 · ADR 0060 개정 2026-11-27). 0100 이상의 하네스 ADR 은
# `h0107-*.md` 로 쓴다. 숫자 대역(_NUM_RE)과 다른 번호열이다 — `h0107` 과 `0107` 은 겹치지 않는다.
_HNUM_RE = re.compile(r"^(h[0-9]{4})-[^/]*\.md$")
PROJECT_FLOOR = 100     # ADR 숫자 대역에서 프로젝트 결정이 쓰는 하한 (decisions/README `번호 대역`)


def _num_of(name):
    m = _NUM_RE.match(name)
    return m.group(1) if m else None


def _adr_key(name):
    """ADR 파일명의 번호 키 — 숫자 대역은 `0107`, 하네스 ADR 접두 대역은 `h0107`. ADR 이 아니면 None."""
    m = _NUM_RE.match(name) or _HNUM_RE.match(name)
    return m.group(1) if m else None


def _is_harness_repo():
    """하네스 원본 저장소인가 — harness-install 스킬은 원본에만 있다(설치 대상에는 배포하지 않는다)."""
    return Path(".claude/skills/harness-install").is_dir()


def _adr_files(d):
    """decisions/ 의 ADR 파일 — 숫자 대역과 하네스 ADR 접두 대역 둘 다."""
    return [p for p in Path(d).glob("*.md") if _adr_key(p.name)] if Path(d).is_dir() else []


def _check_adr_numbers(rep, pair=""):
    """ADR 번호 충돌 (스펙 0030 A10 · 스펙 0122). `fe-`·`be-` 접두는 번호열을 나누지 않는다 —
    `0001-fe-x.md` 와 `0001-be-y.md` 는 같은 번호다. `h` 접두(하네스 ADR 접두 대역)는 나눈다 —
    `h0107-x.md` 와 `0107-y.md` 는 다른 번호다. 스펙과 같이 전체 목록을 본다.

    더해서 (스펙 0122):
      - 하네스 저장소에 접두 없는 0100 이상 ADR 이 있으면 FAIL — 설치되면 대상의 프로젝트 대역에 놓인다
      - 페어 저장소가 있으면 0100 이상 숫자 대역을 대조해, 같은 번호가 다른 파일이면 FAIL —
        페어 둘은 01NN 을 한 번호열로 나눠 쓴다 (decisions/README `번호 대역`)
    """
    d = Path(ADRDIR)
    if not d.is_dir():
        return
    rep.section = "registry"
    seen = {}
    for p in sorted(_adr_files(d), key=lambda q: q.name):
        seen.setdefault(_adr_key(p.name), []).append(p.name)
    for num in sorted(n for n, v in seen.items() if len(v) > 1):
        rep.bad("ADR 번호 %s 이 둘 이상이다: %s " % (num, " ".join(seen[num])),
                "병렬 작업이 같은 번호를 잡았다 — 한쪽을 spec-check --next=adr 의 번호로 옮긴다", item="ADR 번호가 둘 이상이다")
    if _is_harness_repo():
        for num in sorted(n for n in seen if not n.startswith("h") and int(n) >= PROJECT_FLOOR):
            for name in seen[num]:
                rep.bad("%s/%s — 하네스 ADR 이 숫자 대역 0100 이상에 있다. 설치되면 대상의 프로젝트 ADR 과 번호가 겹친다 "
                        "(하네스 ADR 접두 대역 h%s 로 옮긴다)" % (ADRDIR, name, num),
                        "하네스 ADR 접두 대역으로 옮긴다: h%s-…md, 인용은 ADR h%s (스펙 0122)" % (num, num), item="하네스 ADR 이 숫자 대역 0100 이상에 있다")
    if pair:
        pd = Path(pair) / ADRDIR
        if not pd.is_dir():
            return
        theirs = {}
        for p in _adr_files(pd):
            n = _num_of(p.name)
            if n and int(n) >= PROJECT_FLOOR:
                theirs.setdefault(n, []).append(p.name)
        for num in sorted(n for n in seen if not n.startswith("h") and int(n) >= PROJECT_FLOOR):
            mine = seen[num]
            clash = [n for n in theirs.get(num, []) if n not in mine]
            if clash:
                rep.bad("ADR 번호 %s 이 페어 저장소와 겹친다: 이 저장소 %s / 페어 %s"
                        % (num, " ".join(mine), " ".join(clash)),
                        "페어 둘은 01NN 을 한 번호열로 나눠 쓴다 — 나중에 쓴 쪽을 spec-check --next=adr 의 번호로 옮기고 인용도 함께 고친다", item="ADR 번호가 페어 저장소와 겹친다")


def _check_base_numbers(base, rep):
    """이 브랜치가 더한 스펙·ADR 번호를 **기준 ref 의 트리**와 대조한다 (스펙 0030 A11).

    작업 트리 판정은 체크아웃이 base 의 최신을 담고 있을 때만 충돌을 본다. PR head 만
    체크아웃한 CI 나 오래전에 갈라진 로컬 브랜치에서는 base 쪽 파일이 작업 트리에 없다.
    열린 PR 끼리는 대조하지 않는다 (요청자 확정 — ADR 0060). merge-base 를 못 구하면
    _check_changes 가 미실행을 보고하므로 여기서는 조용히 건너뛴다.
    """
    mb, files = _changed_files(base)
    if mb is None:
        return
    rep.section = "registry"
    for d in (SPECDIR, ADRDIR):
        key = _adr_key if d == ADRDIR else _num_of
        listing = _git("-c", "core.quotepath=off", "ls-tree", "--name-only", base, d + "/")
        if listing is None:
            continue
        theirs = {}
        for path in listing.splitlines():
            name = path.strip().rsplit("/", 1)[-1]
            num = key(name)
            if num:
                theirs.setdefault(num, []).append(name)
        base_names = {n for v in theirs.values() for n in v}
        for f in files:
            if not f.startswith(d + "/") or not Path(f).is_file():
                continue
            name = f.rsplit("/", 1)[-1]
            num = key(name)
            if not num or name in base_names:
                continue
            clash = [n for n in theirs.get(num, []) if n != name]
            if clash:
                rep.bad("%s — 이 브랜치가 더한 번호 %s 가 기준 %s 에 이미 있다: %s"
                        % (f, num, base, " ".join(clash)),
                        "기준 브랜치에 먼저 들어간 번호다 — 이쪽을 spec-check --next 의 번호로 옮기고 인용도 함께 고친다", item="이 브랜치가 더한 번호가 기준 브랜치에 이미 있다")


# ── 채번 (스펙 0030 · ADR 0060) ─────────────────────────────────────────

def _git_at(cwd, *a):
    try:
        r = subprocess.run(["git"] + list(a), cwd=str(cwd), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
    except OSError:
        return None
    return r.stdout if r.returncode == 0 else None


GH_PR_FILES_CAP = 100   # gh pr list 의 files 필드가 PR 하나당 돌려주는 상한. 넘는 PR 은 목록이 조용히 잘린다


def _gh(cwd, args):
    """gh 한 번 실행. 성공이면 (stdout, ""), 실패면 (None, 사유). 테스트가 이 함수를 바꿔 끼워 gh·네트워크 없이 흉내 낸다."""
    import shutil
    if not shutil.which("gh"):
        return None, "gh 가 없다"
    try:
        r = subprocess.run(["gh"] + list(args), cwd=str(cwd), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
    except OSError as e:
        return None, "gh 를 실행하지 못했다 (%s)" % e
    if r.returncode != 0:
        tail = (r.stderr or r.stdout or "").strip().splitlines()
        return None, "gh %s 실패 (%s)" % (" ".join(args[:2]), tail[-1] if tail else "exit %d" % r.returncode)
    return r.stdout or "", ""


def _gh_open_pr_paths(cwd, branch):
    """기준 브랜치를 base 로 하는 열린 PR(초안 포함)이 더하거나 고친 파일 경로.

    반환은 ((PR 수, 경로 목록), 경고) 이고, PR 목록을 읽지 못하면 (None, 사유)다. `gh pr list` 의 files 는
    PR 하나당 100개에서 잘리므로, 100개에 닿은 PR 은 REST 의 PR 파일 목록을 페이지로 다시 읽는다. 다시 읽지 못하면
    잘린 목록을 그대로 쓰고 경고를 낸다. 테스트가 이 함수를 바꿔 끼운다.
    """
    import json
    out, why = _gh(cwd, ["pr", "list", "--base", branch, "--state", "open", "--limit", "200", "--json", "number,files"])
    if out is None:
        return None, why
    try:
        prs = json.loads(out or "[]")
    except ValueError:
        return None, "gh 출력이 JSON 이 아니다"
    paths, cut = [], []
    for pr in prs:
        files = pr.get("files") or []
        if len(files) >= GH_PR_FILES_CAP and pr.get("number"):
            # 잘린 목록 — 삭제 파일은 번호를 차지하지 않으므로 removed 만 뺀다
            full, err = _gh(cwd, ["api", "--paginate", "repos/{owner}/{repo}/pulls/%d/files" % pr["number"],
                                  "--jq", '.[] | select(.status != "removed") | .filename'])
            if full is not None:
                paths.extend(x.strip() for x in full.splitlines() if x.strip())
                continue
            cut.append("#%d (%s)" % (pr["number"], err))
        for f in files:
            if f.get("changeType") != "DELETED" and f.get("path"):
                paths.append(f["path"])
    warn = ("파일 %d개에서 잘린 PR 의 전체 목록을 읽지 못해 잘린 목록으로 계산했다 — %s" % (GH_PR_FILES_CAP, ", ".join(cut))) if cut else ""
    return (len(prs), paths), warn


def _base_branch(cwd, warn):
    """기준 브랜치 — origin/develop 이 있으면 develop, 없으면 origin/HEAD 가 가리키는 브랜치.

    그 브랜치 하나만 fetch 한다. develop 은 fetch 성공으로 원격 존재를 확인하고, fetch 가
    실패해도 로컬 추적 ref 가 있으면 그것으로 계산한다(경고). 반환은 (브랜치, ref) 또는 (None, None).
    """
    if _git_at(cwd, "rev-parse", "--is-inside-work-tree") is None:
        warn("기준 브랜치 미확인 — git 작업 트리가 아니다. 작업 트리만 보고 번호를 낸다")
        return None, None
    if _git_at(cwd, "remote", "get-url", "origin") is None:
        warn("기준 브랜치 미확인 — 원격 origin 이 없다. 작업 트리만 보고 번호를 낸다")
        return None, None

    def has(ref):
        return _git_at(cwd, "rev-parse", "--verify", "--quiet", ref + "^{commit}") is not None

    if _git_at(cwd, "fetch", "--quiet", "origin", "develop") is not None and has("refs/remotes/origin/develop"):
        return "develop", "refs/remotes/origin/develop"
    head = _git_at(cwd, "symbolic-ref", "--quiet", "refs/remotes/origin/HEAD")
    branch = head.strip().rsplit("refs/remotes/origin/", 1)[-1] if head and head.strip() else ""
    if has("refs/remotes/origin/develop"):
        warn("fetch 실패 — origin/develop 을 받지 못해 로컬 ref 로 계산한다")
        return "develop", "refs/remotes/origin/develop"
    if not branch:
        warn("기준 브랜치 미확인 — origin/develop 도 origin/HEAD 도 없다 "
             "(git remote set-head origin --auto 로 origin/HEAD 를 만든다). 작업 트리만 보고 번호를 낸다")
        return None, None
    ref = "refs/remotes/origin/" + branch
    if _git_at(cwd, "fetch", "--quiet", "origin", branch) is None:
        warn("fetch 실패 — origin/%s 를 받지 못해 로컬 ref 로 계산한다" % branch)
    if not has(ref):
        warn("기준 브랜치 미확인 — %s 가 없다. 작업 트리만 보고 번호를 낸다" % ref)
        return None, None
    return branch, ref


def _collect_numbers(cwd, rel, label, info, warn, key=_num_of):
    """한 저장소의 작업 트리 · 기준 브랜치 · 열린 PR 에서 `rel/NNNN-*.md` 번호를 모은다.
    key 는 파일명 → 번호 키다. ADR 은 _adr_key 로 `h` 접두 번호(`h0107`)도 함께 모은다."""
    nums = set()
    d = Path(cwd) / rel
    if d.is_dir():
        nums.update(n for n in (key(p.name) for p in d.glob("*.md")) if n)
    branch, ref = _base_branch(cwd, lambda m: warn("%s: %s" % (label, m)))
    if not branch:
        warn("%s: 열린 PR 미확인 — 기준 브랜치를 모른다" % label)
        return nums
    listing = _git_at(cwd, "-c", "core.quotepath=off", "ls-tree", "--name-only", "--full-name",
                      ref, rel + "/")
    if listing is not None:
        nums.update(n for n in (key(x.strip().rsplit("/", 1)[-1]) for x in listing.splitlines()) if n)
    info("%s: 기준 브랜치 origin/%s" % (label, branch))
    got, why = _gh_open_pr_paths(cwd, branch)
    if got is None:
        warn("%s: 열린 PR 미확인 — %s" % (label, why))
        return nums
    if why:
        warn("%s: %s" % (label, why))
    count, paths = got
    nums.update(n for n in (key(p.rsplit("/", 1)[-1]) for p in paths
                            if p.startswith(rel + "/") and p.count("/") == rel.count("/") + 1) if n)
    info("%s: origin/%s 를 base 로 하는 열린 PR %d 건 확인" % (label, branch, count))
    return nums


def run_next(kind, pair):
    """`--next=spec|adr` — 다음 번호 하나를 stdout 에, 근거와 경고를 stderr 에 낸다.

    확인하지 못한 자리가 있어도 번호는 낸다(0). 채번은 충돌 확률을 줄이는 수단이고, 남는
    충돌은 머지 전 --base 판정이 잡는다 (요청자 확정 2026-10-23 · ADR 0060).
    """
    if kind not in ("spec", "adr"):
        print("미실행: --next 는 spec 또는 adr 이다 — 받은 값: %s" % kind, file=sys.stderr)
        return EXIT_ENVIRONMENT

    def info(m):
        print("채번: %s" % m, file=sys.stderr)

    def warn(m):
        print("주의: %s" % m, file=sys.stderr)

    rel = SPECDIR if kind == "spec" else ADRDIR
    if kind == "adr" and pair and not Path(pair).is_dir():
        # 페어가 등록됐는데 못 찾으면 번호를 내지 않는다 (이슈 #418 · ADR 0060 결정 3 개정).
        # --base 판정은 페어 저장소의 번호를 대조하지 않아서, 여기서 낸 번호가 페어 ADR 과
        # 겹쳐도 머지 전에 잡히지 않는다. stderr 경고는 2>/dev/null 이나 요약에서 사라진다.
        print("미실행: 페어 저장소 경로가 없다 — %s. 페어 ADR 을 세지 못해 번호를 내지 않는다. "
              "project.md 페어 절의 경로를 고치거나 --pair=<페어 저장소 절대경로> 를 준다" % pair,
              file=sys.stderr)
        return EXIT_ENVIRONMENT
    key = _adr_key if kind == "adr" else _num_of
    nums = _collect_numbers(Path.cwd(), rel, "이 저장소", info, warn, key)
    if kind == "adr":
        if pair:
            nums |= _collect_numbers(Path(pair), rel, "페어 %s" % pair, info, warn, key)
        else:
            info("페어 저장소 등록 없음 — 이 저장소만 본다")
    prefix = ""
    if kind == "adr":
        # 대역 (decisions/README `번호 대역` · 스펙 0122). 하네스 원본의 새 ADR 은 하네스 ADR 접두
        # 대역(`h`)에서 고른다. 번호는 숫자 대역·접두 대역을 통틀어 최대 + 1 이다 — 00NN 은 0099 에서
        # 찼고, 접두 뒤 번호를 숫자 대역과 이어 세야 같은 네 자리 번호의 숫자 ADR 과 접두 ADR 이
        # 서로 다른 결정을 가리키지 않는다 (이슈 #418 · #423). 설치 대상은 숫자 대역 0100 이상이고, `h` 접두 ADR 은
        # 하네스가 설치한 것이라 세지 않는다.
        if _is_harness_repo():
            values = [int(n.lstrip("h")) for n in nums]
            floor = 1
            prefix = "h"
            info("대역: 하네스 ADR 접두 대역 (하네스 저장소 — h + 모든 번호의 최대 + 1)")
        else:
            values = [int(n) for n in nums if not n.startswith("h") and int(n) >= PROJECT_FLOOR]
            floor = PROJECT_FLOOR
            info("대역: 0100 이상 (프로젝트 결정)")
    else:
        values = [int(n) for n in nums]
        floor = 1
    nxt = max(values) + 1 if values else floor
    print("%s%04d" % (prefix, nxt))
    return EXIT_OK


def judge(f, rep, ready=False):
    """스펙 하나. CRLF 로 체크아웃된 저장소에서도 같은 판정을 해야 한다."""
    name = f.name
    rep.section = name
    text = _read(f).replace("\r", "")

    miss = [("§" + s.split(".")[0]) for s in _SECTIONS
            if not re.search(r"^## " + re.escape(s), text, re.M)]
    if miss:
        rep.bad("%s — 필수 절 누락: %s (템플릿은 claude_docs/specs/_TEMPLATE.md)"
                % (name, " ".join(miss)), item="필수 절 누락")
        return

    state = _head_value(text, "상태")
    if state == "":
        rep.bad("%s — 상태 행이 없다 (머리 표에 `| 상태 | 초안 |`)" % name, item="상태 행이 없다")
        return
    if state not in _STATES:
        hint = ""
        # 괄호·공백 표기 흔들림 — 같은 뜻이어도 문자열이 다르면 판정·집계가 갈린다
        if re.sub(r"\s+", "", state.replace("（", "(").replace("）", ")")) == _UNVERIFIED:
            hint = " — 표기는 `%s` 그대로다 (공백 없이 반각 괄호)" % _UNVERIFIED
        rep.bad("%s — 상태 값이 규약 밖이다: '%s' (초안/확정/%s/구현됨/폐기)%s"
                % (name, state, _UNVERIFIED, hint), item="상태 값이 규약 밖이다")
        return
    rep.count_state(state)
    if state == "폐기":
        rep.ok("%s — 폐기 (본문 보존 확인, 나머지 판정 생략)" % name)
        if ready:
            rep.entry_fail += 1
            rep.bad("%s [폐기] — 구현 진입 불가: 만들지 않기로 한 스펙이다" % name, item="폐기 스펙은 구현 진입 불가")
        return

    prob = []
    todo = []
    ext = []      # 자기 스택 밖 수단 — 페어 미등록이라 실존 미확인 (이슈 #46)
    phold = []    # 실존하는 수단 파일 안의 무조건 스킵 자리표시자 (이슈 #20)
    seen = []     # 실존이 확인된 수단 파일 — 구현됨 후보 판정용 (이슈 #154)
    local = []    # 이 PC 에 없는 `_workspace/` 수단 — 커밋되지 않는 로컬 증거 (스펙 0153)
    _check_prereq(name, text, prob, rep)
    _check_planning(name, text, state, prob, rep)
    nc = _check_criteria(text, state, prob, todo, ext, phold, rep, seen, local)
    left = _check_unverified(text, state, prob)

    openq = _open_count(text)
    if openq > 0 and state in ("확정",) + _IMPLEMENTED:
        gate_ledger.fail_item("확정 이상인데 미해결이 남아 있다")
        prob.append("상태가 '%s' 인데 미해결 %d 건이 남아 있다 (합의됐는데 모르는 것이 남을 수 없다)"
                    % (state, openq))

    if prob:
        rep.bad("%s [%s] — %s" % (name, state, " · ".join(prob)), item="")
    else:
        rep.ok("%s [%s] — 수용 기준 %d 건, 전부 검증 수단 있음%s"
               % (name, state, nc, (" · 미통과 %s (사유 기록 있음)" % " ".join(left)) if left else ""))
        # 미해결이 남은 초안은 결함이 아니다. 다만 조용히 넘기면 그 스펙으로 구현이 시작된다.
        if openq > 0:
            rep.note("%s — 미해결 %d 건 (초안이므로 정상. 구현은 시작할 수 없다 — 확정 전에 해소한다)"
                     % (name, openq))

    # 구현 진입 판정 (ADR 0051) — 확정 이상 · 미해결 0건. 확정/구현됨 + 미해결은 위에서 이미
    # FAIL 이므로 여기서는 초안만 막는다 (같은 사유를 두 번 세지 않는다).
    if ready:
        if state == "초안":
            rep.entry_fail += 1
            rep.bad("%s [초안] — 구현 진입 불가: 상태가 확정 이상이어야 한다%s"
                    % (name, (" (미해결 %d 건)" % openq) if openq else ""), item="초안 스펙은 구현 진입 불가")
        elif openq:
            rep.entry_fail += 1
        elif any(p.startswith("기획 근거: ") for p in prob):
            # 기획이 승인되지 않았거나 바뀐 스펙으로는 구현을 시작하지 않는다 (ADR 0096). 사유는 위 FAIL 줄에 있다
            rep.entry_fail += 1
        else:
            rep.ok("%s [%s] — 구현 진입 조건 충족 (확정 이상 · 미해결 0건)" % (name, state))

    # 구현됨 후보 (이슈 #154) — 낮은 상태에서 수단 파일이 **전부** 실존한다. 상태 전이 누락의
    # 신호지만, 기존 테스트에 기준을 더하는 스펙은 구현 전에도 파일이 있으므로 주의로만 센다.
    if state in ("초안", "확정") and seen and not todo and not ext:
        rep.note("%s [%s] — 구현됨 후보: 검증 수단 파일 %d 개가 전부 실존한다. 구현이 끝났으면 "
                 "상태를 구현됨으로 올린다(통과 못 한 기준이 미실행·외부 원인뿐이면 %s). "
                 "기존 테스트에 기준을 더하는 스펙이면 정상이다 (이슈 #154)"
                 % (name, state, len(dict.fromkeys(seen)), _UNVERIFIED))

    # 확정인데 수단 파일이 없다 — 통과지만 그 파일은 이 스펙의 구현 범위다.
    # 같은 파일을 기준마다 다시 세지 않는다.
    if todo and state == "확정":
        uniq = []
        for t in todo:
            if t not in uniq:
                uniq.append(t)
        rep.note("%s — 검증 수단 파일 미작성: %s (확정이므로 부재는 정상 — 이 파일은 구현 "
                 "범위다. 만들어야 구현됨에 오른다)" % (name, " ".join(uniq)))

    # 자기 스택 밖 수단 — 미확인은 통과가 아니라 주의다. FAIL 로 두면 풀스택 스펙이
    # 어느 트랙에서도 구현됨에 도달할 수 없다 (이슈 #46 — 0005~0009 실측).
    if ext:
        uniq = list(dict.fromkeys(ext))
        rep.note("%s — 자기 스택 밖 검증 수단 %d건: %s (페어 미등록 — 실존 미확인, 통과로 "
                 "세지 않는다. --pair=<페어 저장소> 를 주면 실측이 성립한다)"
                 % (name, len(uniq), " ".join(uniq)))
    if local:
        uniq = list(dict.fromkeys(local))
        rep.note("%s — 로컬 증거 %d건이 이 PC 에 없다: %s (`_workspace/` 는 커밋되지 않아 작업한 PC 에만 있다. "
                 "실존 미확인이며 통과로 세지 않는다 — 스펙 0153)" % (name, len(uniq), " ".join(uniq)))
    # 실존하는 수단 파일이 무조건 스킵을 품고 있다 — 그 기준은 실행이 판정하지 않는다.
    if phold:
        uniq = list(dict.fromkeys(phold))
        rep.note("%s — 수단 파일에 무조건 스킵 자리표시자: %s (test.skip(true) 는 환경 조건이 "
                 "아니라 미작성이다 — 이슈 #20)" % (name, " ".join(uniq)))


# 기획 근거 (스펙 0093 · ADR 0096) — `FN-001 (지문 <앞 12자>)` 를 쉼표로 잇는다
_PLAN_ITEM = re.compile(r"^(FN-\d{3})\s*\(\s*지문\s+([0-9a-f]{12})\s*\)$")
_PLAN_CACHE = {}


def _planning_engine(plan):
    """기획 판정을 돌릴 엔진의 main.py — 기획 저장소에 설치된 것, 없으면 자기 엔진에 판정기가 있을 때만 자기 것."""
    there = Path(plan) / ".harness" / "main.py"
    if there.is_file():
        return there
    own = Path(__file__).resolve().parents[1]
    return own / "main.py" if (own / "commands" / "plan_docs_check.py").is_file() else None


def _planning_verdict(plan, fid):
    """(인계 검증 종료 코드, FAIL 조건 목록, 지금 지문 또는 "", 미실행 사유 또는 ""). 한 번 실행에 기능마다 한 번."""
    key = (str(plan), fid)
    if key in _PLAN_CACHE:
        return _PLAN_CACHE[key]
    engine = _planning_engine(plan)
    if engine is None:
        out = (2, [], "", "기획 판정기를 찾지 못했다 — %s/.harness/main.py 가 없다" % plan)
    else:
        def g(*a):
            env = dict(os.environ, PYTHONIOENCODING="utf-8")
            return subprocess.run([sys.executable, str(engine), "plan-docs-check", str(plan)] + list(a),
                                  capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
        try:
            h, f = g("--handoff=%s" % fid), g("--fingerprint=%s" % fid)
        except OSError as e:
            out = (2, [], "", "기획 판정기를 실행하지 못했다 — %s" % e)
        else:
            conds = sorted(set(re.findall(r"FAIL\s+([DH]\d)\s", h.stdout)))
            fp = f.stdout.split("\n")[0].strip() if f.returncode == 0 else ""
            why = (h.stdout.strip().splitlines() or ["미실행"])[0] if h.returncode == 2 else ""
            out = (h.returncode, conds, fp, why)
    _PLAN_CACHE[key] = out
    return out


def _check_planning(name, text, state, prob, rep):
    """`기획 근거` 의 기능이 기획 저장소에서 지금 인계 검증을 통과하고 지문이 같은가 (ADR 0096).

    행이 없거나 `없음` 이면 보지 않는다 — 기획 저장소 없이 시작한 저장소와 이전 스펙은 그대로다.
    구현 전(초안·확정)은 FAIL 이라 --ready 가 막고, 구현된 스펙은 주의로 기획이 바뀐 것을 알린다."""
    val = _head_value(text, "기획 근거")
    if val in ("", "-", "—", "없음"):
        return
    parts = [p.strip() for p in val.split(",") if p.strip()]
    bad = [p for p in parts if not _PLAN_ITEM.match(p)]
    if bad or not parts:
        gate_ledger.fail_item("기획 근거 형식이 틀렸다")
        prob.append("기획 근거 형식이 틀렸다: '%s' (`FN-001 (지문 <앞 12자>)` 를 쉼표로 잇거나 \"없음\")"
                    % ", ".join(bad or [val]))
        return
    issues = []
    from commands.link_planning import registered_path
    raw = registered_path(Path.cwd())
    if not raw:
        issues.append("기획 근거가 있는데 `## 기획 저장소` 등록이 없다 — /link-planning 으로 등록한다")
    else:
        plan = Path(raw) if _is_abs(raw) else Path.cwd() / raw
        if not plan.is_dir():
            issues.append("등록된 기획 저장소 경로가 없다 — %s" % raw)
        else:
            for p in parts:
                fid, want = _PLAN_ITEM.match(p).groups()
                rc, conds, fp, why = _planning_verdict(plan.resolve(), fid)
                if rc == 2:
                    issues.append("%s 의 인계 검증을 하지 못했다 — %s" % (fid, why))
                    continue
                if rc != 0:
                    issues.append("%s 가 기획 저장소의 인계 검증을 통과하지 않는다 (%s)" % (fid, "·".join(conds) or "FAIL"))
                if fp and not fp.startswith(want):
                    issues.append("%s 의 지문이 스펙을 쓴 뒤 바뀌었다 (적힌 %s, 지금 %s) — 기획 변경을 스펙에 반영한다"
                                  % (fid, want, fp[:12]))
    if not issues:
        return
    if state in _IMPLEMENTED:
        for m in issues:
            rep.note("%s [%s] — 기획 근거: %s (구현된 스펙이라 주의로 센다)" % (name, state, m))
    else:
        gate_ledger.fail_item("기획 근거가 기획 저장소와 어긋난다")
        prob += ["기획 근거: " + m for m in issues]


def _check_prereq(name, text, prob, rep):
    """선행 스펙 참조의 **실존만** 본다 — 분할이 옳은가는 판정하지 않는다 (ADR 0017).

    행이 **없는 것은 결함이 아니다.** 이 행은 ADR 0017 이후에 생겼고, 슬라이스가 하나뿐인
    스펙에는 선행이 없다 — 필수로 만들면 기존 스펙 전부가 FAIL 이 되고, 그 FAIL 은 요구에
    대해 아무것도 알려주지 않는다 (오탐은 침묵보다 나쁘다).
    """
    prereq = _head_value(text, "선행 스펙")
    if prereq in ("", "-", "—"):
        return
    m = re.match(r"^[0-9]+", name)
    selfn = m.group(0) if m else ""
    nums = re.findall(r"[0-9]{4}", prereq)
    if not nums:
        # "없음" 계열은 정상이다. 그 외에 번호가 없으면 이 행은 순서를 가리키지 못한다.
        if "없음" in prereq or "해당" in prereq:
            return
        gate_ledger.fail_item("선행 스펙 표기에 번호가 없다")
        prob.append("선행 스펙 표기에 번호가 없다: '%s' (NNNN 또는 \"없음\")" % prereq)
        return
    for pn in nums:
        if pn == selfn:
            gate_ledger.fail_item("선행 스펙이 자기 자신이다")
            prob.append("선행 스펙이 자기 자신이다: %s" % pn)
            continue
        here = any(Path(SPECDIR).glob("%s*.md" % pn))
        there = False
        if rep.pair:
            pdir = Path(rep.pair) / SPECDIR
            there = pdir.is_dir() and any(pdir.glob("%s*.md" % pn))
        if not here and not there:
            # 페어 저장소의 스펙도 선행이 될 수 있다 — 풀스택 스펙은 BE 에 두고 FE 단독
            # 슬라이스가 그것을 선행으로 잇는다 (moviepedia2 0015 실측).
            extra = (" — 페어 %s 에도 없음" % rep.pair) if rep.pair else ""
            gate_ledger.fail_item("선행 스펙이 실존하지 않는다")
            prob.append("선행 스펙 %s 이 실존하지 않는다 (번호 오타이거나 아직 안 쓴 스펙이다%s)"
                        % (pn, extra))


def _check_criteria(text, state, prob, todo, ext, phold, rep, seen=None, local=None):
    if seen is None:
        seen = []
    rows = _criteria_rows(text)
    if not rows:
        gate_ledger.fail_item("수용 기준 0건")
        prob.append("수용 기준 0건 — §3 에 `| A1 | 기준 | 검증 수단 |` 행이 없다")
    nc = 0
    for cid, crit, how in rows:
        if not cid:
            continue
        nc += 1
        if not crit:
            gate_ledger.fail_item("수용 기준이 비었다")
            prob.append("%s 기준이 비었다" % cid)
            continue
        if how in _NO_MEANS:
            # 수단 없는 기준은 나중에 아무도 확인하지 않는다. 그건 기준이 아니라 미해결이다.
            gate_ledger.fail_item("검증 수단이 없다")
            prob.append("%s 검증 수단이 없다 (수단을 못 적으면 §4 미해결로 내린다)" % cid)
            continue
        if any(t in how for t in _PLACEHOLDERS):
            # 자리표시자를 수단으로 인정하지 않는다 — 실제 경로가 아직 없다는 뜻이다.
            gate_ledger.fail_item("검증 수단이 자리표시자다")
            prob.append("%s 검증 수단이 자리표시자다: %s" % (cid, how))
            continue
        # 초안도 토큰을 본다. 판정은 바꾸지 않고 '구현됨 후보' 주의(이슈 #154)를 위한 실존만 센다.
        # 백틱 안을 **공백으로 쪼갠다** — 셸이 `$(… | grep -o …)` 를 비인용 확장해
        # 단어 분리하던 것과 같은 판정이다. ``./harness selftest`` 처럼 명령+인자를
        # 한 백틱에 적은 수단이 실재하고(스펙 0004 A4), 통째로 경로로 보면 그 스펙이
        # 구조적으로 구현됨에 도달할 수 없다 (A3 대조에서 적발).
        toks = []
        for grp in re.findall(r"`([^`]*)`", how):
            # 판정기 절 이름 표기는 백틱 통째로 제외한다 (이슈 #19) — 그 안의 슬래시는
            # 판정기가 출력하는 문구지 경로가 아니다. URL·커맨드 표기와 같은 선이다.
            if _MEANS_JUDGE.match(grp.strip()):
                continue
            toks.extend(grp.split())
        for tok in toks:
            # URL(디자인 대조 등)은 파일이 아니다. 커맨드 표기(`/contract-check` — 선행 / 하나뿐)도
            # 파일이 아니다: 스펙의 파일 경로는 저장소 상대라 / 로 시작하지 않는다.
            if tok.startswith("http://") or tok.startswith("https://"):
                continue
            if tok.startswith("/") and tok.count("/") < 2:
                continue
            if "/" not in tok:
                continue
            if rep.exists_here_or_pair(tok):
                seen.append(tok)
                # 실존하는 e2e 수단이 무조건 스킵 자리표시자면 실행이 그 기준을 판정하지
                # 않는다 (이슈 #20) — 전부 자리표시자면 '수단 미작성'과 같은 부류(FAIL)고,
                # 일부면 주의로 남긴다 (섞인 파일의 다른 기준까지 FAIL 로 물면 오탐이다).
                if state in _IMPLEMENTED and tok.endswith(".spec.ts"):
                    p = rep.resolve(tok)
                    u, t = _uncond_skips(p) if p else (0, 0)
                    if u and u >= t:
                        gate_ledger.fail_item("검증 수단이 전부 무조건 스킵이다")
                        prob.append("%s 검증 수단이 전부 무조건 스킵이다: %s "
                                    "(test.skip(true) — 미작성 판정, 이슈 #20)" % (cid, tok))
                    elif u:
                        phold.append("%s(무조건 스킵 %d건)" % (tok, u))
                continue
            # `_workspace/` 는 git 이 보지 않아 작업한 PC 에만 있다. 다른 PC·worktree 에서 없다고 FAIL 하면
            # 두 사람이 나눠 진행하는 스펙이 서로의 PC 에서 늘 실패한다 (스펙 0153 — eventu-app 0014·0016·0017 실측).
            if tok.startswith("_workspace/") and local is not None:
                local.append(tok)
                continue
            if state == "초안":
                # 초안의 부재는 판정 대상이 아니다. 후보 판정에서 '전부 실존' 을 깨뜨리기만 한다.
                todo.append(tok)
                continue
            if state in _IMPLEMENTED:
                # 자기 스택 밖 수단은 페어가 없으면 실존을 판정할 수 없다 — FAIL 이 아니라
                # 주의(ext)로 남긴다 (이슈 #46). 페어가 있으면 양쪽을 봤으므로 FAIL 이 맞다.
                if not rep.pair:
                    ts, rs = _token_stack(tok), _repo_stack()
                    if ts and rs and ts != rs:
                        ext.append(tok)
                        continue
                extra = (" (페어 %s 에도 없음)" % rep.pair) if rep.pair else ""
                gate_ledger.fail_item("검증 수단이 실존하지 않는다")
                prob.append("%s 검증 수단이 실존하지 않는다: %s%s" % (cid, tok, extra))
            else:
                # 확정의 부재는 정상이다(구현 전) — 그러나 조용히 넘기면 그 파일은 아무도
                # 만들지 않는다. 통과/실패는 그대로 두고 note 로 보이게 센다.
                todo.append(tok)
    return nc


# ── 변경분 판정 (ADR 0051 · 이슈 #157) ─────────────────────────────────
# 코드가 아닌 경로 — 하네스 계층과 문서다. 코드를 양성 목록(apps/·src/…)으로 고르지 않고
# 이 제외 목록 밖을 전부 코드로 본다: 모듈 루트는 프로젝트마다 다르고(build-logic·common·
# apps/*, FE 모노레포 apps/front-office…), 양성 목록이 빠뜨린 루트는 게이트를 조용히 연다.
# 하네스 계층은 양 스택이 같으므로 이 목록도 하나다.
_NON_CODE_DIRS = ("claude_docs/", ".claude/", ".cursor/", ".harness/", ".github/", "_workspace/",
                  "harness_docs/", "docs/")
_NON_CODE_FILES = ("harness", "harness.cmd", ".harness-manifest")


def _is_code(path):
    if path.startswith(_NON_CODE_DIRS) or path in _NON_CODE_FILES:
        return False
    if path.lower().endswith(".md"):
        return False
    return True


def _git(*a):
    try:
        r = subprocess.run(["git"] + list(a), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
    except OSError:
        return None
    return r.stdout if r.returncode == 0 else None


def _changed_files(base):
    """(merge-base 축약, 바뀐 파일 목록) — 해석이 안 되면 (None, 사유).

    merge-base 와 **작업 트리**를 비교한다. CI 에서는 작업 트리가 HEAD 와 같고, 로컬에서는
    아직 커밋하지 않은 구현까지 본다 — 오케스트레이터가 같은 판정을 커밋 전에 돌릴 수 있다.
    미추적 파일도 넣는다 (새로 만든 스펙·코드는 커밋 전까지 미추적이다).
    """
    if _git("rev-parse", "--is-inside-work-tree") is None:
        return None, "git 작업 트리가 아니다"
    mb = _git("merge-base", base, "HEAD")
    if not mb or not mb.strip():
        return None, ("기준 '%s' 와 HEAD 의 merge-base 를 구할 수 없다 (ref 오타이거나 얕은 "
                      "체크아웃이다 — CI 는 fetch-depth: 0 이 필요하다)" % base)
    mb = mb.strip()
    diff = _git("-c", "core.quotepath=off", "diff", "--name-only", "--relative", mb)
    untracked = _git("-c", "core.quotepath=off", "ls-files", "--others", "--exclude-standard")
    if diff is None or untracked is None:
        return None, "git diff 를 읽지 못했다"
    files = [x.strip() for x in (diff + "\n" + untracked).splitlines() if x.strip()]
    return mb[:7], list(dict.fromkeys(files))


# ── 계약 파일 판정 (ADR h0148 · 스펙 0176 · 이슈 #444) ─────────────────
# 근거는 셋이고, 기준은 전부 이미 있는 판정기의 것을 그대로 쓴다. 여기서 새로 정하지 않는다.
#   1 contracts.md 제공 표에 매핑되는 도메인 디렉토리의 계약 계층(controller/·dto/) — core/contracts.py
#     의 매핑과 계층 판정(evaluate_contract_layer). check 의 가드는 도메인 디렉토리 전체를 그대로 본다
#   2 DB 스키마 — dev-docs 가 읽는 schema.sql·마이그레이션 위치 (schema_sql·schema_history)
#   3 FE 계약 파일 — fe-check·rn-check 가 읽는 services/{도메인}/constants.ts·types.ts
# 이름 규칙(*Controller·*Response)으로 고르지 않는다. 그 판정은 계약과 무관한 파일까지 넓게 잡는다.
# 주석·빈 줄만 바뀐 파일은 세 근거 모두에서 뺀다. 판정이 애매하면 코드 변경으로 본다 — 놓치는 것보다
# 주의가 하나 더 나는 쪽이 낫다 (요청자 확정 2026-12-16).
_SCHEMA_GLOBS = (schema_sql.SCHEMA_GLOB,) + tuple(schema_history.MIGRATION_GLOBS)
_FE_CONTRACT_RE = re.compile(r"(?:^|/)services/[^/]+/(constants|types)\.ts$")


def _cat_file_batch(specs):
    """`git cat-file --batch` 한 번으로 `<rev>:<경로>` 들의 본문을 읽는다 — {spec: 본문}.

    컨트롤러마다 `git show` 를 띄우면 수백 개에서 Windows 로 수 초가 든다. 프로세스는 하나다.
    `missing` 은 건너뛴다. 실패하면 None (`_git` 관례).
    """
    if not specs:
        return {}
    try:
        r = subprocess.run(["git", "cat-file", "--batch"], input="".join(s + "\n" for s in specs).encode("utf-8"),
                           capture_output=True)
    except OSError:
        return None
    if r.returncode != 0:
        return None
    out, pos, texts = r.stdout, 0, {}
    for spec in specs:
        nl = out.find(b"\n", pos)
        if nl < 0:
            break
        head = out[pos:nl].decode("utf-8", "replace").split()
        pos = nl + 1
        if len(head) < 3 or head[-1] == "missing" or not head[2].isdigit():
            continue                       # `<spec> missing` 은 본문이 없다
        size = int(head[2])
        texts[spec] = out[pos:pos + size].decode("utf-8", "replace")
        pos += size + 1                    # 본문 뒤의 줄바꿈 하나
    return texts


def _base_tree_bases(mb):
    """merge-base 트리의 컨트롤러 매핑. 경로를 바꾼 변경은 작업 트리에서 표의 경로를 잃는다."""
    names = _git("-c", "core.quotepath=off", "ls-tree", "-r", "--name-only", "--full-name", mb)
    prefix = _git("rev-parse", "--show-prefix")
    if names is None or prefix is None:
        return {}
    prefix = prefix.strip()
    rels = {}
    for full in names.splitlines():
        if full.startswith(prefix) and contracts.is_controller(full[len(prefix):]):
            rels["%s:%s" % (mb, full)] = full[len(prefix):]
    texts = _cat_file_batch(list(rels))
    if texts is None:
        return {}
    return contracts.bases_from((rels[k], t) for k, t in texts.items())


_COMMENT_LANG = {".java": "c", ".ts": "c", ".tsx": "c", ".sql": "sql"}


def _comment_line(line, lang):
    """diff 의 한 줄(+/- 를 뗀 본문)이 빈 줄이거나 주석뿐인가. 코드와 주석이 섞이면 False 다."""
    t = line.strip()
    if not t:
        return True
    if t.startswith("--" if lang == "sql" else "//"):
        return True
    if t.startswith("*/"):
        return not t[2:].strip()
    # 블록 주석의 줄. `*/` 뒤에 무엇이 남으면 코드가 섞인 줄이다 (`/* a */ foo();`).
    # SQL 에서 `*` 로 시작하는 줄은 `SELECT *` 의 일부일 수 있어 주석으로 보지 않는다.
    if t.startswith("/*") or (t.startswith("*") and lang == "c"):
        end = t.find("*/", 2 if t.startswith("/*") else 1)
        return end < 0 or not t[end + 2:].strip()
    return False


def _comment_only(mb, path):
    """merge-base 대비 추가·삭제된 줄이 전부 주석이거나 빈 줄인가.

    새로 생기거나 지워진 파일, 주석 규칙이 없는 확장자, diff 를 못 읽거나 바뀐 줄이 없는 경우는
    전부 False(코드 변경)다 — 애매하면 계약 파일로 센다.
    """
    lang = _COMMENT_LANG.get(Path(path).suffix.lower())
    if lang is None or not Path(path).is_file():
        return False
    if _git("cat-file", "-e", "%s:./%s" % (mb, path)) is None:
        return False
    out = _git("-c", "core.quotepath=off", "diff", "-U0", "--no-color", "--no-ext-diff", mb, "--", path)
    if not out:
        return False
    body, in_hunk = [], False
    for l in out.splitlines():
        # 머리(`--- a/…`·`+++ b/…`)는 첫 `@@` 앞에만 있다. 지운 SQL 주석 줄도 `--- ` 로 시작하므로
        # 접두로 가르지 않고 위치로 가른다.
        if l.startswith("@@"):
            in_hunk = True
        elif l.startswith("diff --git"):
            in_hunk = False
        elif in_hunk and l[:1] in ("+", "-"):
            body.append(l[1:])
    return bool(body) and all(_comment_line(l, lang) for l in body)


def _contract_hits(mb, code):
    """([(경로, [근거 문구…])], [주석·빈 줄만 바뀌어 뺀 경로]) — 코드 변경 가운데 계약 파일.
    근거 번호는 ADR h0148 결정 2 의 번호다."""
    why = {}
    res = contracts.evaluate_contract_layer(Path.cwd(), code)
    if res and res["unmapped"]:
        res = contracts.evaluate_contract_layer(Path.cwd(), code, extra_bases=_base_tree_bases(mb))
    for hit in (res or {}).get("impacted", []):
        why.setdefault(hit["path"], []).append(
            "근거 1: contracts.md 제공 표 %s 의 계약 계층 (소비자 %s)" % (hit["endpoint"], hit["consumer"].replace("*", "")))
    for f in code:
        if any(fnmatch.fnmatchcase(f, g) for g in _SCHEMA_GLOBS):
            why.setdefault(f, []).append("근거 2: DB 스키마 (schema.sql·마이그레이션)")
        m = _FE_CONTRACT_RE.search(f)
        if m:
            what = "API 경로" if m.group(1) == "constants" else "응답 타입"
            why.setdefault(f, []).append("근거 3: FE 계약 파일 (%s)" % what)
    hits, quiet = [], []
    for f in code:
        if f in why:
            (quiet.append(f) if _comment_only(mb, f) else hits.append((f, why[f])))
    return hits, quiet


def _check_changes(base, rep):
    rep.section = "changes"
    print()
    print("== 변경분 판정 (기준 %s) ==" % base)
    print()
    mb, files = _changed_files(base)
    if mb is None:
        rep.skip("변경분 판정 미실행 — %s. 통과로 세지 않는다" % files)
        rep.base_unrun = files
        return
    code = [f for f in files if _is_code(f)]
    spec_re = re.compile(r"^" + re.escape(SPECDIR) + r"/[0-9][^/]*\.md$")
    changed_specs = sorted(f for f in files if spec_re.match(f) and Path(f).is_file())
    if not code:
        rep.skip("merge-base %s 이후 코드 변경 없음 (바뀐 파일 %d 개가 전부 문서·스펙·하네스) — "
                 "구현 진입 판정 대상이 아니다" % (mb, len(files)))
        return
    if not changed_specs:
        hits, quiet = _contract_hits(mb, code)
        tail = (" · 주석·빈 줄만 바뀐 계약 파일 %d 개는 세지 않았다" % len(quiet)) if quiet else ""
        if hits:
            # 스펙 없이 계약 파일이 바뀌었다 — SKIP 과 구분해 알린다. 차단하지 않는다: 경로로 고른
            # 판정이라 리팩터링처럼 계약이 그대로인 변경도 걸린다 (ADR h0148 · 이슈 #444).
            lines = ["%s — %s" % (path, " · ".join(why)) for path, why in hits]
            rep.note("merge-base %s 이후 코드 변경 %d 파일 중 계약 파일 %d 개가 바뀌었는데 함께 바뀐 "
                     "스펙이 없다 — 공개 계약·DB 스키마를 바꾼 변경이면 스펙을 쓴다 (비차단, ADR h0148)"
                     % (mb, len(code), len(hits)), "; ".join(lines))
            for line in lines:
                print("        - %s" % line)
            if quiet:
                print("        (주석·빈 줄만 바뀐 계약 파일 %d 개는 세지 않았다: %s)" % (len(quiet), " ".join(quiet)))
            return
        rep.skip("merge-base %s 이후 코드 변경 %d 파일 · 함께 바뀐 스펙 없음 — 스펙 불필요 작업으로 "
                 "보고 판정하지 않는다 (변경분에 없는 스펙은 소급하지 않는다)%s" % (mb, len(code), tail))
        return
    for f in changed_specs:
        name = Path(f).name
        text = _read(Path(f)).replace("\r", "")
        state = _head_value(text, "상태")
        openq = _open_count(text)
        if state == "폐기":
            rep.skip("%s [폐기] — 변경분에 있으나 만들지 않기로 한 스펙이다" % name)
            continue
        why = []
        if state == "초안":
            why.append("상태가 초안이다")
        elif state not in _STATES:
            why.append("상태 값이 규약 밖이다: '%s'" % state)
        if openq:
            why.append("미해결 %d 건" % openq)
        if why:
            rep.entry_fail += 1
            rep.bad("%s [%s] — 코드 변경 %d 파일과 함께 들어왔는데 구현 진입 조건 미충족: %s"
                    % (name, state or "?", len(code), " · ".join(why)),
                    "확정 이상 · 미해결 0건이어야 구현을 시작할 수 있다 (ADR 0051)", item="코드 변경과 함께 들어온 스펙이 구현 진입 조건 미충족")
        else:
            rep.ok("%s [%s] — 코드 변경과 함께 들어왔고 구현 진입 조건 충족 (확정 이상 · 미해결 0건)"
                   % (name, state))
