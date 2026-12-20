# 기본 로드

**`claude_docs/project.md`를 항상 먼저 읽는다.** 다른 문서의 `{TOKEN}`(예: `{BASE_PACKAGE}`, `{ERROR_CODES}`)은 여기서만 실제 값으로 해석된다. 해석하지 않은 토큰을 코드에 쓰지 않는다. 설치본의 `project.md` 가 약 50KB 를 넘으면 한 번에 다 읽히지 않는다. 그래서 이때는 `docs-router` §1 의 절차대로 `project-view.sh` 로 작업 서비스에 필요한 부분만 뽑은 뷰(`_workspace/01_project_view.md`)를 만들어 읽고, 원문은 뷰에 적힌 줄 번호(L줄) 범위만 연다 (ADR 0063).



**절차를 줄이려는 판단이 들면 `claude_docs/conventions/compliance.md`를 읽는다.** 스킬을 부르지 않기로, 문서를 다시 읽지 않기로, 판정기를 건너뛰기로, 묻지 않고 기본값으로 정하기로 판단한 자리가 그 문서의 대상이다. 애매하거나 모호한 자리는 스스로 정하지 않고 사용자에게 묻는다 (그 문서 §D). **무엇을 애매한 자리로 볼지는 그 문서의 `## 질문 강제 트리거` 가 조건으로 정한다** — 요청에 없는 값(Q1)·두 가지로 읽히는 요구(Q2)·규약이 답하지 않는 선택(Q3)·스펙과 실물의 어긋남(Q4)·작업 도중 커진 범위(Q5) 다섯 중 하나에 해당하면 스스로 판단하지 않고 사용자에게 묻는다. 반대로 다섯 중 어디에도 해당하지 않는 질문, 특히 답이 이미 대화·`project.md`·스펙·규약에 있는 질문도 결함이다.

네이밍(클래스/메서드/필드/패키지/테이블/컬럼/API 경로) 변경 시 `claude_docs/glossary.md`를 먼저 확인한다.

해당 작업 유형의 playbook이 있으면 `claude_docs/playbooks/`에서 먼저 읽는다. 스택별로 설치되는 것이 다르니 **있는 것만** 쓴다.

Markdown 문서를 만들거나 고칠 때는 쓰기 전에 `claude_docs/conventions/prose.md` 를 읽고, 끝나면 그 문서의 `## 작성 절차와 검사` 대로 검토한 뒤 `prose-check` 를 돌린다 (ADR 0077). Claude Code 에서는 `.claude/rules/markdown.md` 가 Markdown 파일을 다룰 때 같은 내용을 알린다.

**판단이 필요한 작업**(업무 규칙·공개 계약 변경·되돌리기 비싼 선택)은 `claude_docs/specs/`에 요구 명세가 있는지 먼저 확인한다. 없으면 `/specify`로 먼저 쓴다 — 추측을 구현에 넘기지 않기 위해서다 (ADR 0010). CRUD 골격 생성·소품 수정은 스펙 없이 진행한다. **스펙이 있으면 `[미해결]` 0건·상태 `확정` 이상이어야 구현을 시작한다 — "일단 진행" 지시도 예외가 아니다** (`claude_docs/specs/README.md` · ADR 0051).

되돌리기 비싼 선택(DB 스키마·공개 API 계약·서비스 경계·기술 선택)을 하거나 뒤집을 때는 `claude_docs/decisions/`를 확인한다. 이미 검토하고 기각한 대안을 다시 검토하지 않기 위해서다. 새로 정했으면 같은 PR에서 ADR을 남긴다.

**제품 요구(스펙·기획서)와 `conventions/` 규약이 같은 값을 서로 다르게 정하고 있으면**, 어느 쪽을 따를지는 그 값이 소비자에게 보이는 값인지 저장소 안의 구조인지로 가른다 (ADR 0032). 판정 기준과 `CONVENTION-EXCEPTION` 마커의 등재 규칙은 `claude_docs/conventions/review.md` §1 이 SSOT 다. **서비스 분할·게이트웨이 유무·DB 분리는 이 축 밖이고 사람이 고른다** — 추론해서 넘어가지 않는다.

상세 규칙·예제 코드는 진입점에 복제하지 않는다. **SSOT는 `claude_docs/`다.**

---

# 문서 인덱스

| 문서 | 용도 |
|---|---|
| `claude_docs/project.md` | **토큰 바인딩 + 모듈/서비스/포트/대역/벤더 인벤토리** |
| `claude_docs/conventions/frontend.md` | 프론트 규약 — 계층·계약·상태·권한 경계 |
| `claude_docs/glossary.md` | 도메인 용어 네이밍 SSOT |
| `claude_docs/context.md` | 현재 작업 포커스 (휘발) |
| `claude_docs/playbooks/` | 반복 작업 체크리스트 (프론트 전용은 `fe-*.md`) |
| `claude_docs/decisions/` | **설계·기술선택 ADR** — 왜 그렇게 정했는가 |
| `claude_docs/specs/` | **요구 명세** — 무엇을 만드는가 + 수용 기준·검증 수단 (판단이 필요한 작업만, ADR 0010). 표를 읽는 기계: `/spec-check` |
| `claude_docs/contracts.md` | **공개 계약 소비자 인벤토리** — 바꾸면 남이 깨지는 것. 표를 읽는 기계 둘: `/contract-check`(소비 측 실측) · `harness check` 의 `contract` 단계(제공 측 통지 대상 표시) |
| `claude_docs/carryover/` | **이월 지적 장부**: 팀 실행의 검토가 냈지만 고치지 않은 지적. 규칙은 `conventions/review.md` `## 이월 지적` |
| `claude_docs/README.md` | 문서 유지 규칙 |
| `claude_docs/harness-guide.md` | 하네스 구성 목록·판정기 계약·엔진·갱신 절차. 하네스를 고치거나 도구를 찾을 때만 읽는다 |

---

# Harness Engineering 예약어

메시지가 아래 예약어로 시작하면, 작업 전에 지정된 파일을 반드시 먼저 읽어라.
파일을 읽은 후 바로 작업을 시작한다. 읽었다고 별도로 보고하지 않는다.

| 예약어 | 추가로 읽을 파일 | 용도 |
|---------|---|---|
| `aic` | `claude_docs/context.md` | 현재 상태 기반 작업 |
| `aie[레벨]` | `claude_docs/conventions/explain.md` | 대화 응답을 지정한 눈높이로 풀어 서술한다 |

예약어 이후 `:` 또는 공백 뒤의 텍스트가 실제 요청입니다.

**`aie` 는 위치가 자유롭다.** 다른 예약어가 문장 앞 전용인 것과 달리, `aie` 는 메시지 어디에
있어도 발동하며 그 메시지 하나에만 적용된다. 로드 대상을 바꾸는 예약어가 아니라 **출력
방식을 바꾸는 예약어**이므로 `aic aie` 처럼 함께 붙일 수 있고, 이때 문서 로드는 `aic` 가
정하고 서술 방식은 `aie` 가 정한다.

**눈높이는 `aie` 바로 뒤에 구분자 없이 붙인다.** 나이 숫자나 별칭 키워드를 쓰며(`aie15`,
`aie대학원`), 아무것도 붙이지 않으면 기본값 L1(5~10세)로 푼다. 콜론은 위의 요청 구분 규칙에
걸리므로 쓸 수 없다. 레벨 5단과 별칭, 표에 없는 지정의 처리는 `conventions/explain.md` 가
정한다. `aie` 는 대화 응답에만 적용되며 `claude_docs/` 본문, `_workspace/` 산출물, 코드,
커밋 메시지, 이슈 본문에는 적용하지 않는다.

---

# 하네스

`claude_docs/`를 런타임 참조하는 에이전트와 스킬이 있다.

**구성 목록은 `claude_docs/harness-guide.md` 에 있다.** 에이전트·스킬·커맨드 목록, 스킬이 스크립트를 번들하는지 보여 주는 표, 판정기·생성기·LLM 노드 계약, Python 엔진, 하네스 갱신 절차, `.cursor/` 배치 정책이다. 하네스를 고치거나 도구(판정기·생성기)를 찾을 때, 스킬의 번들 여부를 확인할 때 읽는다. 판정기의 종료 코드는 `0` 통과, `1` 실패, `2` 미실행이다.

**규칙·역할 본문은 `.claude/`만 고친다.** `.cursor/`에는 실행 오버라이드와 frontmatter(`name`, `description`, `model`)만 둔다. 절차 본문을 복제하지 않는다.

**목록에 없는 도구도 1급이다 — 마지막 행이 기본값이다.** 하네스는 특정 도구의 스킬 호출 기능에 기대지 않는다. SSOT 는 `claude_docs/` 이고 `.claude/skills/*/SKILL.md` 는 사람이 읽어도 실행되는 절차문이므로, 도구가 스킬을 '부르지' 못해도 절차는 그대로 성립한다. **실측 근거**: 같은 기획서·같은 하네스 rev 로 두 도구가 만든 산출이 갈렸을 때, 원인은 스킬 파일 부재가 아니었다(양쪽 다 설치돼 있었다) — ①오케스트레이터 절차를 따르지 않았고 ②셸 판정기를 못 돌린 것이었다 (ADR 0032 맥락).

**판정기를 못 돌렸으면 "미실행" 이다 — 통과가 아니다.** 셸 판정기(`spec-check`·`fe-check`·`e2e-check`·`story-check`·`contract-check`)가 실행 환경에 없으면 대체 수단(`typecheck`·`build`·지정 테스트)을 쓰되, **대체했다는 사실과 무엇을 못 봤는지를 보고에 적는다** (`conventions/review.md` — "실행 못 했으면 미실행으로 적는다"). 미실행을 초록불로 세는 순간 그 도구의 산출은 비교도 신뢰도 불가능해진다.

**`TeamCreate` 가 없는 환경은 오류가 아니라 처음부터 지원하는 실행 방식이다.** 두 방식(팀원 간 직접 통신, 오케스트레이터 중계)을 똑같이 지원하며, 어느 쪽이든 병렬 구간(감사∥실기동, 그리고 아키텍트가 없을 때의 브리프∥네이밍)은 유지한다. 중계 방식에서 잃는 것은 팀원 간 직접 대화뿐이다. 그래서 오케스트레이터가 각 에이전트가 반환 텍스트에 적은 `→ {대상}:` 줄(다른 에이전트에게 보낼 내용)을 모아 대상 에이전트에게 전달한다.

**각 스킬이 언제 발동하는지의 SSOT 는 그 스킬 `SKILL.md` 의 frontmatter `description` 이다.** 위 표는 부류만 가르며 용도 문장을 복제하지 않는다 (`claude_docs/README.md` `## 유지하는 사본과 제거하는 사본`). 이 설치본에 실제로 무엇이 있는지는 `.claude/skills/` 를 열어 확인한다.

**승인 경계는 줄이지 않는다.** 커밋·브랜치·머지·푸시는 사람이 한다 (ADR 0004). 하네스 결함 제보의 **발신은 사람이다** — `harness-report` 는 초안과 `gh` 명령줄까지만 낸다 (ADR 0030). 릴리스 PR 의 머지도 사람이다 (ADR 0020). 삭제하는 생성기는 계획이 기본이고 적용이 옵트인이다 (ADR 0009).

**인자·옵션·용도의 SSOT 는 `.claude/commands/<이름>.md` 이고, 스택별 배포 목록의 SSOT 는 `.harness/core/deploy.py` 다.** 위 표는 어느 스택에서 무엇을 칠 수 있는지만 가르며 시그니처를 복제하지 않는다. 엔진 커맨드는 `./harness` 를 인자 없이 실행해 이 설치본에 등재된 것을 확인한다.

## 유지

- **이 파일에 한 줄을 늘리기 전에 `claude_docs/README.md` 의 `## 진입점에 남기는 것과 SSOT 로 보내는 것` 과 `## 유지하는 사본과 제거하는 사본` 을 본다.** 진입점에 남기는 것은 로드 순서·작업 분류·참조 경로 셋이고, 상세 규칙·결정 이유·목록·역사는 각각의 SSOT 가 받는다 (이슈 #103 · 스펙 0022).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
