# 하네스 구성 안내

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. -->

`AGENTS.md` 에서 옮긴 하네스 구성의 목록과 참조다 (스펙 0174). 세션을 시작할 때 읽지 않는다. 하네스를 고치거나 도구를 찾을 때, 스킬의 스크립트 번들 여부를 확인할 때 읽는다. 에이전트가 따라야 하는 행동 규칙(판정기를 못 돌렸으면 미실행, `TeamCreate` 가 없는 환경, `.claude/` 만 고친다)은 `AGENTS.md` 에 있다.

## 배치 정책 (C안)

| 대상 | `.claude/` | `.cursor/` | 이유 |
|---|---|---|---|
| 절차 스킬 (`docs-router`, `naming-check`, `convention-audit`, `docs-sync` + 스택 전용분) | **원본만** | **두지 않음** | Cursor도 `.claude/skills/`를 호환 로드. 동일 이름 이중 배치 금지 |
| 오케스트레이터 `front-dev-team` | 팀 모드 원본 | **부모 주도 파이프라인 오버라이드** | 실행 모델이 달라 `.cursor`가 이겨야 함 |
| 에이전트 | 팀 통신 원본 | **부모 중계 오버라이드** | Cursor는 서브에이전트 상호 통신 불가. 공식 문서상 이름 충돌 시 `.cursor/` 우선 |

| 도구 | 스킬 | 에이전트 | 실행 모드 |
|---|---|---|---|
| Claude Code | `.claude/skills/` | `.claude/agents/` | 에이전트 팀 (`TeamCreate` 있으면 팀원 간 직접 통신, 없으면 `Agent` + 오케스트레이터 중계) |
| Cursor | `.claude/skills/` (+ 스택별 오케스트레이터 오버라이드 `.cursor/skills/{backend,front}-dev-team/`) | `.cursor/agents/` (우선) → 없으면 `.claude/agents/` | 부모 주도 파이프라인 (부모 중계) |
| **그 외 도구** (Codex 등) | `.claude/skills/` — 스킬 **호출** 기능이 없어도 `SKILL.md` 본문과 그 `references/` 가 곧 절차다. 읽고 그대로 따른다 | `.claude/agents/` 를 역할 정의로 읽는다. 서브에이전트로 띄울 수 있으면 띄우고, 못 띄우면 그 단계에서 본문을 지시 삼아 부모가 직접 수행한다 | 부모 주도 파이프라인 — `.cursor/skills/{backend,front}-dev-team/SKILL.md` 의 오버라이드 1~4 를 그대로 따른다 (`.cursor/` 를 자동 로드하지 못해도 **읽을 수는 있다**) |

## 에이전트 (`.claude/agents/` 원본 / `.cursor/agents/` 오버라이드)

| 에이전트 | 역할 | 주 참조 문서 |
|---|---|---|
| `docs-navigator` | claude_docs 선택 로드 + 토큰 해석 | `project.md`, `conventions.md` |
| `solution-architect` | 설계·기술선택 결정 + ADR | `decisions/`, `project.md` |
| `naming-guardian` | 용어사전 기반 네이밍 판정 | `glossary.md` |
| `frontend-implementer` | React·TanStack Query 화면·데이터 페칭 구현 | `conventions/frontend.md`, `contracts.md` |
| `design-comparer` | Figma 참조↔렌더 최종 대조 (이미지만 읽고 코드를 고치지 않는다) | `conventions/frontend.md` `### 대조 결과 양식` |
| `comment-guardian` | 주석 검수·제거 (주석만 고친다 — 기본 행동은 제거, ADR 0048) | `conventions/comment.md` |
| `convention-auditor` | 문서↔코드 대조 (정적 검수) | `conventions/`, `decisions/` |
| `defect-hunter` | 답이 틀리는 것 (결함 축 — 근거는 실패하는 입력) | `conventions/review.md` §3, 스펙 §3 |
| `root-cause-analyst` | 고장 원인 좁히기 (문제가 생긴 뒤 투입) | `project.md`, 로그·`git log` |
| `docs-curator` | 문서 SSOT 갱신·정합성 | `README.md`, `project.md` |
| `dev-docs-analyst` | 개발 산출물의 판단 자리 — 업무 흐름 확정 받기·판정 분류·ERD 관계 안내와 근거 (본문은 엔진이 생성) | ADR 0081, `dev-docs` 스킬 |
| `nextjs-security-reviewer` | Next.js 탐지 판정 제안 | `security-audit` |
| `security-remediator` | 승인 지문만 수정 | `security-audit` |

`convention-auditor`·`defect-hunter`·`runtime-verifier` 셋은 **겹치지 않는다.** 첫째는 문서와 코드를, 둘째는 결과가 맞는지를, 셋째는 코드와 실제 동작을 대조한다. 감사를 통과한 코드가 기동에 실패할 수 있고 그 반대도 가능하므로, 어느 하나로 다른 하나를 대신하지 않는다.

`defect-hunter` 를 따로 둔 이유는 **근거를 대는 방식**이다 (ADR 0044). 규약 감사는 위반한 문서의 경로를 근거로 대고 그것을 못 대면 지적하지 않는데, 규약을 다 지킨 채 답이 틀린 코드는 문서 경로를 댈 수 없다. 그 축의 근거는 결과를 틀어지게 만드는 입력이고, 판정 기준의 SSOT 는 `conventions/review.md` §3 이다. 실측 근거는 제보 #57 로, 채점 100 점이 열 번 연속 나오는 동안 실결함 4종이 전부 게이트 밖에 있었다.

`solution-architect`와 `root-cause-analyst`는 **나머지 에이전트들과 시점이 다르다.** 아키텍트는 규칙이 없는 자리를 정하고(구현 앞), 분석자는 이미 터진 것을 좁힌다(구현 뒤, 문제가 생긴 뒤 투입). 전원이 한 실행에 다 나오는 일은 없다 — 작업에 맞춰 고른다.

## 스킬 (`.claude/skills/`)

| 부류 | 스킬 | 언제 붙나 |
|---|---|---|
| 오케스트레이터 | `front-dev-team` | 팀 경로(L3)로 판정된 프론트 작업 (실기동 자리는 `fe-check`·`e2e-check` 기계 게이트, ADR 0008·0016) |
| 오케스트레이터 | `fullstack-dev-team` | 두 저장소가 함께 걸리는 요청. FE 저장소에서 진입하고 페어 등록이 전제다 (ADR 0014) |
| 요구·문서 | `spec-author` · `spec-check` · `docs-router` · `docs-sync` · `playbook-runner` · `onboarding` | 명세를 쓰거나, 읽을 문서를 고르거나, 문서를 갱신·점검할 때 |
| 규약 판정 | `naming-check` · `convention-audit` · `comment-check` | 이름·규약·주석을 판정할 때 |
| 산출물 품질 | `ai-slop-review` | 산출물의 저품질 표현·내용 누락·SSOT 충돌을 검출할 때. 기본은 사용자가 요청할 때만 돌고, `slop_review.mode` 가 `advisory`·`enforce` 면 팀 오케스트레이터가 최종 보고 전에 부른다 (ADR h0185) |
| 정적·계약·화면 판정 | `frontend-verify` · `contract-check` · `e2e-check` · `story-check` | 타입·계층·계약·화면·스토리를 판정할 때 |
| 생성기·등록기 | `new-frontend-domain` · `link-backend` · `link-design` · `link-component` | 도메인 한 벌을 만들거나 페어 백엔드·디자인 소스·Figma 컴포넌트를 등록할 때 |
| 그래프·CI·무결성 | `graph-check` · `graph-run` · `ci-setup` · `integrity-check` | 노드 정의를 대조하거나, 체인을 돌리거나, CI 를 배선하거나, 설치본을 원본과 대조할 때 |
| 지표·제보 | `harness-metrics` · `harness-report` | 실행을 기록·채점하거나 하네스 결함을 제보할 때 |
| 보안 검사 | `security-audit` | 보안 검사·제안·승인 수정 (ADR 0082) |
| 개발 산출물 | `dev-docs` | 12종(ERD·테이블·API·시퀀스·용어사전·에러 코드·배치·모니터링·외부연동·배포·환경설정·구성도)을 코드에서 만들고 구현과 대조할 때 (ADR 0081) |

**`.cursor/` 오버라이드가 붙는 스킬은 오케스트레이터뿐이다** — 위 `## 배치 정책` 이 정한 규칙이므로 스킬마다 다시 적지 않는다.

스킬은 절차만 담고 규칙 본문은 담지 않는다. 규칙은 항상 `claude_docs/`에서 읽는다.

**아래 40종만 예외적으로 리소스를 번들한다.** 결정적 작업이라 LLM이 매번 다시 작성하면 토큰만 쓰고 결과가 매번 달라지기 때문이다.

| 스킬 | 번들 | 대상 배포 | 이유 |
|---|---|---|---|
| `graph-run` | `scripts/graph-run.sh` | **된다** | 실행은 대상에서 일어난다. 파서는 `graph-check` 의 `lib/` 하나를 공유한다 — 복사하면 형식을 바꿀 때 한쪽이 낡는다 |
| `graph-check` | `graph.yaml` + `lib/graph-parse.sh`·`lib/gate-ledger.sh` + `scripts/graph-check.sh` | **된다** | 정의는 대상에서 읽힌다 — 외부 오케스트레이터가 그 프로젝트의 노드를 알아야 한다. 정의와 검사기가 같이 가야 한쪽만 낡지 않는다 |
| `convention-audit` | `scripts/pr-review.sh` + `policy/` (프롬프트·판정 스키마) | **된다** | PR 리뷰는 대상의 매 PR 에서 돈다. 판정 기준은 번들이 아니라 대상의 `claude_docs/conventions/` 이고, 번들은 그것을 **읽게 하는** 프롬프트와 출력 서식(스키마)뿐이다 — 기준을 복제하면 규약을 고칠 때 한쪽이 낡는다. 조언 노드라 종료 코드로 판정하지 않는다 — 미실행만 사유로 갈린다(2 설정 / 3 모델 호출 실패)이고 1 은 쓰지 않는다 (ADR 0047 · 이슈 #106) |
| `spec-check` | `scripts/spec-check.sh` | **된다** | 스펙 판정 항목은 고정이다(절·상태·수단·모순). `--base` 는 함께 바뀐 스펙 없이 계약 파일이 바뀌면 주의로 알리고 종료 코드는 바꾸지 않는다 (ADR h0148). 스펙은 대상 프로젝트에서 계속 쓰이므로 판정기도 함께 간다 — 스택 무관이라 양쪽에 배포된다 |
| `comment-check` | `scripts/comment-check.sh` | **된다** | 주석 형태 판정(추적 없는 TODO·죽은 코드 주석)은 대상에서 코드를 고칠 때마다 반복된다. 규칙은 대상의 `conventions/comment.md` 가 소유하고 판정기는 형태만 본다 — 스택 무관이라 양쪽에 배포된다 (ADR 0048) |
| `naming-check` | `scripts/naming-candidates.sh` · `scripts/glossary-check.sh` | **된다** | 네이밍 판정의 전처리 — 제안 이름마다 용어사전 후보 행을 뽑아 `_workspace/02_naming_candidates.md` 로. 판정 로직은 없고(판정은 naming-guardian), 추출은 엔진(`naming_candidates.py`)이 하며 이 런처가 접점이다. 용어사전은 양 스택에 있어 양쪽에 배포된다 (ADR 0062). `scripts/glossary-check.sh` 는 판정기다 — 이번 변경이 더하거나 고친 행의 비고 형태(600자·경위·빈 칸)를 보는 graph.yaml 노드 (ADR 0073) |
| `docs-sync` | `scripts/prose-check.sh` · `scripts/doc-size-check.sh` | **된다** | 판정기다 — 이번 변경이 고친 Markdown 문단에서 한 문장의 엠대시 둘 이상(FAIL)과 `prose.md` 피하는 표현(경고)을 보고, `--preserve` 는 가독성만 고친 편집에서 보존 대상이 그대로인지 대조한다. 판정 로직은 엔진(`prose_check.py`)에 있고 이 런처가 접점이다. 문맥 검토는 작성자·리뷰어 몫이다 (ADR 0077). `doc-size-check` 는 실행 문서 48KB·등록형 SSOT 256KB·행 2KB 초과를 경고만 하고 막지 않는다(`doc_size_check.py`, ADR 0084). 양 스택 배포 |
| `ai-slop-review` | `scripts/slop-check.sh` | **된다** | 판정기다. 산출물 문서에서 관용 표현·같은 문장의 반복·숨은 문자를 세어 경고만 낸다(종료 코드 0). 판정 로직은 엔진(`slop_check.py`)이고 어휘 항목은 `.harness/rules/slop-lexicon.json` 이다. 내용·근거·SSOT 정합성은 스킬을 부른 세션이 `conventions/slop.md` 로 판정한다. `--mode` 는 실행 방식을 출력하고, `--verdict` 는 스킬이 쓴 판정 파일을 확인해 CRITICAL 발견이면 1, 미판정이면 2 를 낸다. 팀 오케스트레이터가 `slop_review.mode` 가 `advisory`·`enforce` 일 때 최종 보고 전에 부른다(스펙 0234). 네 스택 배포 (ADR h0185) |
| `docs-router` | `scripts/project-view.sh` | **된다** | 컨텍스트 브리프의 전처리 — 작업 서비스 기준으로 `project.md` 의 뷰(토큰 절 원문·큰 표는 작업 서비스 행·키워드 행만·다음 빈 번호·절 색인)를 `_workspace/01_project_view.md` 로. 설치본 `project.md` 는 수백 KB 라 통째로 읽히지 않는다. 판정 로직은 없고(브리프는 docs-navigator), 추출은 엔진(`project_view.py`)이 하며 이 런처가 접점이다. 양 스택 배포 (ADR 0063) |
| `backend-dev-team` | `scripts/verify-scope.sh` | **된다** | 팀 실행의 검증 양 — 변경 표면으로 등급(0 none·1 compile·2 module·3 all·4 smoke)과 돌릴 명령을 매기고, 트리 지문으로 "같은 트리에서 이미 돈 검증" 을 장부(`_workspace/16_verify_scope.md`·`.json`)에 둔다. 오케스트레이터가 구현 뒤 4-c 로 돌리고 에이전트는 `--ran` 으로 적는다. 판정 로직은 엔진(`scope.py` + `rules/verify-scope.yaml`)이고 이 런처가 접점이다. 백엔드 배포 (ADR 0064) |
| `integrity-check` | `scripts/integrity-check.sh` | **된다** | 설치본 무결성 대조는 대상의 CI 에서 돈다 (스펙 0014 · ADR 0041). 판정 로직은 엔진(`integrity_check.py`)이고 이 런처가 노드 접점이다 — 스택 무관이라 양쪽에 배포된다 |
| `ci-setup` | `scripts/ci-setup.sh`·`scripts/ci-gate.sh` + `templates/` (게이트 BE·FE + 릴리스) | **된다** | CI 진입점 `ci-gate.sh` 는 판정기 목록을 graph.yaml 에서 읽어 대상의 매 PR 에서 돈다 — 워크플로 채택은 옵트인이지만 채택한 대상은 하네스 갱신이 이 스크립트만 갱신하면 게이트 구성이 따라온다 (ADR 0019·0020). 판정 0건과 `--live` 로 켠 실기동 판정기의 판정 0건은 미실행(exit 2)이다 (ADR h0147) |
| `new-frontend-domain` | `scripts/add-fe-domain.sh` | **된다** | 도메인 추가는 대상 프로젝트에서 반복해서 일어난다. 교차 등록 2곳(쿼리키 팩토리·`contracts.md`)은 빠뜨리면 한참 뒤에 드러나므로 스크립트가 함께 처리한다 |
| `frontend-verify` | `scripts/fe-check.sh` | **된다** | 계층·계약·권한 판정 항목은 고정이다. 프론트에서 `smoke.sh` 의 자리를 맡는다 — 구현 후 계속 써야 하므로 대상에 함께 간다 |
| `fe-build-check` | `scripts/build-check.sh` | **된다** | 프론트 구현 마감의 (페어 백엔드 시험·)타입 검사·빌드를 한 번의 Bash 호출로 묶는다. 명령을 매번 새로 조합하면 승인 차단으로 검증을 건너뛴다(Harness² 비교 실측: 차단 37→18, ADR h0107) |
| `link-backend` | `scripts/link-backend.sh` | **된다** | 페어 등록은 대상 프론트 저장소에서 일어난다. 백엔드 인벤토리(§5)를 읽어 절을 결정적으로 upsert 한다 — 경로·포트가 바뀌면 재실행이 갱신 통로다 |
| `link-design` | `scripts/link-design.sh` · `scripts/design-check.sh` | **된다** | 디자인 소스 등록은 대상 프론트 저장소에서 일어난다. URL 파싱·노드 형식 검증·절 upsert 가 결정적이고, 파일이 바뀌거나 화면이 늘면 재실행이 갱신 통로다 (ADR 0021). 판정기는 등록된 화면의 참조·렌더·비교 이미지가 실재하고 크기가 맞는지 본다 — **구현된 화면만**, 디자인 소스 절이 없으면 미실행 (ADR 0031) |
| `link-component` | `scripts/link-component.sh` · `scripts/code-connect-check.sh` | **된다** | Code Connect 연결은 대상 프론트 저장소의 컴포넌트 옆에 파일로 생긴다. URL·소스·export 검증·골격·tsconfig·표 upsert 가 결정적이고, 판정기는 헤더·실물 대조다 (ADR 0028) |
| `contract-check` | `scripts/contract-check.sh` | **된다** | 계약 실측은 대상에서 백엔드가 뜰 때마다 반복된다. 판정 항목은 고정이고(필드·타입·봉투), 실호출 대상은 페어 등록에서 온다 — 등록·검증이 같은 저장소에 있어야 한 흐름이 된다 |
| `harness-metrics` | `scripts/` (metrics-log.sh · metrics-report.sh · benchmark-ledger.sh · benchmark-report.sh · benchmark-score.sh · flow-report.sh) + `assets/` (케이스·Run·trace 템플릿 3종) | **된다** | 적재는 대상에서 게이트가 돌 때마다 일어난다 — 판정기가 스스로 적재하고(ADR h0140) 생성기는 `graph-run` 이 `metrics-log` 로 적재하며, 오케스트레이터가 trace 를 남기므로 같은 저장소에 있어야 배선이 끊기지 않는다. 지표·벤치마크·흐름 형식은 이 한 곳(스크립트·템플릿)이 소유한다 (ADR 0022·0023·0024·0059). 벤치마크 장부 자체는 대상의 커밋 디렉토리 `claude_docs/benchmarks/` 에 쌓이고 갱신이 건드리지 않는다 |
| `harness-report` | `scripts/harness-report.sh` | **된다** | 제보는 대상에서 일어난다 — 증거(하네스 rev·대상 커밋·발생 노드·로그)가 거기 있고, 오케스트레이터가 Phase 3 에서 부르므로 같은 저장소에 있어야 배선이 끊기지 않는다. 초안 형식은 이 한 곳이 소유한다. 엔진 커맨드가 아닌 이유는 결정 시점에 엔진이 백엔드에만 갔기 때문이고(ADR 0030), 그 전제는 ADR 0033 이 해소했다 — 이관은 ADR 0029 4단계의 대상으로 남아 있다 |
| `security-audit` | `scripts/security-check.sh` | **된다** | 판정기 노드 접점 (ADR 0082) |
| `dev-docs` | `scripts/dev-docs.sh`·`scripts/dev-docs-check.sh`·`scripts/mermaid-check.cjs` + `assets/` (공통 CSS·JS, 버전 고정 `mermaid.min.js` 11.17.2) + `references/` (시퀀스 생성 표준·골든 예시 `.mmd`) | **된다** | 산출물 생성·판정은 대상에서 기능이 바뀔 때마다 반복된다. 로직은 엔진(`dev_docs.py`·`core/devdocs/`)이고 런처가 접점이다. `dev-docs-check.sh` 는 graph.yaml 판정기 노드다(첫 인자가 대상 경로). Mermaid 를 번들하는 이유는 산출물을 서버·인터넷 없이 열고 구문을 실제 파서로 판정하기 위해서다 (ADR 0081) |
| `e2e-check` | `scripts/e2e-check.sh` · `scripts/render-shot.sh` | **된다** | 화면 실기동은 대상에서 화면을 만들 때마다 반복된다. 판정 항목은 고정이고(라우트 스모크·시나리오 집계), 라우트는 그 프로젝트의 `app/` 실물에서 도출한다. `render-shot.sh` 는 Figma 대조의 렌더 재료(프레임 viewport 스크린샷 — 게이트 아님, ADR 0027) |
| `story-check` | `scripts/story-check.sh` | **된다** | 스토리 실기동은 대상에서 컴포넌트를 만들 때마다 반복된다. 판정 항목은 고정이고(렌더 거부·JS 오류·빈 렌더), 스토리 목록은 그 프로젝트의 빌드 산출물 `index.json` 에서 도출한다 — 파일을 파싱하지 않는다 |




## 커맨드 (`.claude/commands/`)

스킬은 모델이 상황을 보고 자동으로 고르지만, **커맨드는 사용자가 직접 치는 수동 진입점**이다.
인자를 그대로 받아 확정적으로 실행해야 할 때 쓴다.

| 스택 | 커맨드 |
|---|---|
| 양 스택 공통 | `/audit` · `/specify` · `/spec-check` · `/comment-check` · `/onboarding` · `/graph-check` · `/graph-run` · `/integrity-check` · `/ci-setup` · `/metrics-report` · `/benchmark-report` · `/flow-report` · `/harness-report` · `/harness-update` · `/dev-docs` · `/ai-slop-review` |
| 프론트 전용 | `/new-fe-domain` · `/fe-check` · `/link-backend` · `/link-design` · `/link-component` · `/code-connect-check` · `/design-check` · `/contract-check` · `/e2e-check` · `/story-check` · `/fullstack` |

판정기 커맨드의 종료 코드와 기계 판독 출력은 아래 `## 노드 계약` 이 정한다. 생성기 커맨드는 계획이 기본이고 삭제·적용은 옵트인이다 (`/remove-service` 의 `--apply` — ADR 0009).


- 커맨드에 **절차 본문을 쓰지 않는다.** 해당 스킬(스킬이 없으면 엔진 커맨드·스크립트)을 가리키기만 한다 — `.cursor` 스텁과 같은 원칙이다.
- `disable-model-invocation: true`를 둔다. 자동 실행은 스킬이 맡고, 커맨드는 수동 전용으로 역할을 가른다.
- Cursor에는 `.claude/commands/` 개념이 없다. Cursor에서는 스킬을 직접 호출한다.

## 노드 계약 (외부 오케스트레이터 접점)

커맨드를 **노드**로 부르는 도구(CI·그래프 실행기·Orca)를 위한 계약이다. 근거는 ADR 0011.

| 종류 | 도구 | 종료 코드 | 기계 판독 출력 |
|---|---|---|---|
| **LLM 노드** | `/audit` · `/specify` · `/ai-slop-review` · `{backend,front}-dev-team` · `fullstack-dev-team` | 없음 (대화) | 없음 — 산출물은 `_workspace/NN_*.md` |

- **판정하지 않은 실행에는 보고서를 쓰지 않는다** — 미실행(2)·`--plan` 은 JSON 을 남기지 않는다. `"pass": 0, "fail": 0` 을 통과로 읽는 사고를 막는다.
- `--json` 은 **사람 출력을 바꾸지 않는다.** 보고서 안내 한 줄만 는다.
- **노드와 그 연결의 정의는 `.claude/skills/graph-check/graph.yaml`** 이다 (ADR 0012). 외부 도구는 그 파일을 읽어 노드 목록·종류·스택·`gate`(생성기 뒤에 서는 판정기)를 안다. `graph-check` 가 정의와 실물의 어긋남을 판정한다.
- **체인 실행은 `/graph-run` 이 한다** (ADR 0013) — 노드 하나와 그 뒤 게이트를 순차로 돌고, 첫 실패에서 멈추며, **git 에는 쓰지 않는다**(커밋·머지는 사람). LLM 노드는 거부한다. 재시도·병렬·체크포인트는 없다.
- 보고서 모양: `{tool, target, pass, fail, checks[{section, status, name, detail}], exit}`. `status` 는 `pass`/`fail`/`skip`/`note` 이고 **`skip` 은 "무엇을 안 봤는지"** 다.

## Python 엔진 (`.harness/`)

AI 없이도 도는 검증·컨텍스트 도구다. 루트 런처로 실행한다 (`./harness` — Windows 는 `harness.cmd`).
**엔진은 양 스택에 배포된다** (ADR 0033 이 ADR 0006 을 대체했다). 다만 **등재되는 커맨드는 스택마다 다르다**.

```bash
./harness                                          # 이 설치본에 등재된 커맨드 목록 — 스택별 차이는 여기서 확인한다
./harness info / doctor                            # 프로젝트 인벤토리 / 환경·충돌 점검 (읽기 전용)
```

```bash
./harness fe-check [--app=<앱>] [--no-build] [--json=<파일>]   # 프론트 정적 판정 — 백엔드 `check` 자리의 외부 오케스트레이터 접점
```

- **`check`·`context` 는 프론트 설치본에 등재되지 않는다** — Gradle/Java 트리를 전제하기 때문이다. 그 자리를 맡는 판정기가 `fe-check` 이고, 구조화 보고는 `--json=<파일>` 로 받는다.
- 설정은 `.harness/harness.yaml` — **이 프로젝트 것**이다 (하네스 업데이트가 덮지 않는다). `rules/`·`prompts/` 를 같은 상대 경로에 두면 엔진 기본값보다 우선한다.
- 상세는 `.harness/README.md`. 양 스택 배포를 확정한 근거는 `claude_docs/decisions/0033-engine-on-frontend.md` 다.

## 하네스 갱신 (`./harness update`)

설치본을 최신 하네스로 올린다 (ADR 0045 · 스펙 0017). `.harness/harness.yaml` 의 `source` 절에
로컬 클론 경로(`path`)나 git URL(`url`)을 등록해 두면, 대상 저장소에서 바로 돈다.

```bash
./harness update              # 갱신 + verify + integrity-check  (Windows: harness.cmd update)
./harness update --dry-run    # 무엇이 바뀌는지만 본다
```

- 기본 시점은 **최신 릴리스 태그**다 (`--rev` 로 지정한다 — url 소스에서만).
- **경로로 등록한 클론의 git 상태는 건드리지 않는다.** `fetch`·`checkout` 은 url 모드의 캐시에서만.
- 대상 작업 트리가 더러우면 거부한다. 커밋·푸시는 사람이다 (ADR 0004).
- `project.md`·`glossary.md`·`context.md`·`contracts.md`·`CLAUDE.md`·`harness.yaml` 은 덮지 않는다.

## 유지

- `claude_docs/` 파일을 옮기거나 이름을 바꾸면 `.claude/skills/docs-router/SKILL.md`의 로드 맵을 같은 PR에서 갱신한다.
- `.cursor/`에 둘 수 있는 것: (1) 스택별 오케스트레이터 스킬 오버라이드(`backend-dev-team` 은 백엔드 설치에만, `front-dev-team` 은 프론트 설치에만, `mobile-dev-team` 은 모바일 설치에만 간다), (2) 에이전트의 실행 오버라이드. **그 외 스킬을 `.cursor/skills/`에 두지 않는다.**
- 이중 배치된 항목의 `description`을 바꿀 때 양쪽을 함께 고친다. 단 **의도된 예외**:
  - `docs-navigator` — "팀에 배포"(Claude) vs "배포"(Cursor)
- Cursor 에이전트 오버라이드는 Claude 전용 도구(`SendMessage`, `TaskCreate`, `TaskUpdate`)를 쓰지 않는다. 부모 중계(`→ {대상}: …`)와 `_workspace/` 파일만 사용한다.
- 에이전트·스킬 변경은 `CLAUDE.md`의 변경 이력에 기록한다.
- `_workspace/`는 하네스 중간 산출물이며 커밋하지 않는다. 벤치마크 장부는 여기에 두지 않고 커밋되는 `claude_docs/benchmarks/` 에 둔다 (ADR 0059).
