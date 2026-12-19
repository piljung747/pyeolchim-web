# 0086. 세 번째 스택 `planning` 은 허용 목록으로 배포하고, 기획 문서는 `docs/planning/` 에 두며, 승인은 Markdown 승인 대장의 지문으로 계산한다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. 엠대시로 인과·부연·대조를
     뭉뚱그리지 말고 접속사나 콜론으로 풀어 쓴다. 표 셀과 절 제목은 대상이 아니다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-11-20 |
| 관련 | 스펙 0088, ADR 0004, ADR 0011, ADR 0012, ADR 0029, ADR 0033, ADR 0041, ADR 0059, ADR 0082, `.harness/core/deploy.py`, `.harness/commands/install.py`, `conventions/prose.md` |

## 맥락

스펙 0088 은 기획 저장소에 설치하는 세 번째 스택 `planning` 과, 기능 정의서·정책서를 쓰는 에이전트 `service-planner`, 그리고 기획 문서 판정기를 요구한다. 스펙 §5 가 이 ADR 에 넘긴 결정은 일곱 가지다. 배포 목록, 스택 판정, 진입 문서의 스택 표시, 기획 문서 디렉토리, 작성 규칙 문서의 위치, 승인 대장 형식과 지문, 판정기의 이름과 그래프 등재다.

선택지를 좁힌 제약은 다음과 같다.

- 요청자는 새 시스템이나 복잡한 승인 프레임워크를 더하지 말고 기존 구조를 재사용하라고 했다. 그래서 대상 소유 디렉토리는 `TARGET_OWNED_DIRS`(ADR 0059)를, 사람만 쓰는 대장은 보안 판정 대장(ADR 0082)의 규칙을, 판정기는 엔진 명령과 셸 런처(ADR 0029)를 그대로 쓴다.
- 지금 배포 구조는 두 스택을 전제한다. `deploy.py` 의 스택 목록은 "공용이 기본이고 반대 스택 전용만 뺀다" 는 거부 목록 방식이며, `other_stack_only` 는 반대 스택을 하나로 계산한다. `prune_stack_markers` 는 `BE`·`FE` 행 마커 중 하나를 지우고, `graph.yaml` 의 `stack` 값은 `backend`·`frontend`·`both` 셋뿐이다.
- 기획 저장소에는 `settings.gradle` 도 `package.json` 도 없다. 그래서 `core/project.py` 의 `detect_stack` 은 `unknown` 을 돌려주고, `resolve_stack` 은 근거가 없으면 `backend` 로 떨어진다.
- `install` 은 `claude_docs/project.md` 가 있는지로 설치와 갱신을 가른다. 갱신일 때만 직전 manifest 의 스택을 읽기 때문에, 기획 설치본에 `project.md` 가 없으면 매번 신규 설치로 돌고 스펙 A2(직전 manifest 근거)가 성립하지 않는다.
- 하네스 저장소 자신은 빌드 파일이 없어 `detect_stack` 이 `unknown` 이다. 이 판정을 바꾸는 단서를 더하면 하네스 저장소의 스택 판정이 함께 바뀐다.
- AI 는 커밋하지 않는다(ADR 0004). 스펙 §2.4 는 이 사실 위에 "HEAD 커밋의 승인 대장만 센다" 는 규칙을 세웠다.
- 사용자 환경에는 별도 기획 하네스의 스킬 `plan-init`·`plan-check`·`plan-move` 가 있다. 요청자는 그것을 흡수하지도 참고하지도 않는다고 확정했으므로, 같은 이름을 쓰면 두 스킬이 같은 요청에 함께 붙는다.

## 결정

### 1. 배포 목록: `planning` 은 허용 목록이다

백엔드·프론트는 지금처럼 거부 목록으로 배포한다. `planning` 은 **허용 목록**에 오른 자산만 받는다. 거부 목록 방식을 `planning` 에 쓰면, 앞으로 하네스에 더해지는 공용 코드 자산(새 감사 스킬, 새 `conventions/*.md`)이 아무 표시 없이 기획 저장소로 샌다. 기획 저장소가 받는 공용 자산은 소수이므로 허용 목록이 더 짧고, 누락은 "안 간다" 쪽으로 드러난다.

`deploy.py` 에 다음 목록을 더한다.

| 목록 | 내용 | 쓰임 |
|---|---|---|
| `PLANNING_AGENT` | `service-planner` | 기획 전용. 백엔드·프론트 설치본은 뺀다 |
| `PLANNING_ONLY_SKILL` | `plan-docs-check` | 기획 전용. 백엔드·프론트 설치본은 뺀다 |
| `PLANNING_SKILL` | `plan-docs-check`, `integrity-check`, `graph-check`, `harness-report` | 기획 설치본의 허용 목록 |
| `PLANNING_CMD` | `integrity-check`, `graph-check`, `harness-report`, `harness-update` | 기획 설치본의 허용 목록 |
| `PLANNING_RULE` | `markdown` | `.claude/rules/` 의 허용 목록 |
| `PLANNING_ONLY_DOC` | `conventions/planning-docs.md` | 기획 전용. `conventions/` 분할(verify ⑪)의 네 번째 목록이다 |
| `PLANNING_DOC` | `PLANNING_ONLY_DOC` 와 `project.md`, `context.md`, `conventions/prose.md`, `conventions/report.md`, `conventions/explain.md`, `conventions/compliance.md` | 기획 설치본의 `claude_docs/` 허용 목록 |
| `PLANNING_ONLY_ENGINE_CMD` | `plan_docs_check` | 기획 전용. 백엔드·프론트 설치본은 뺀다 |
| `PLANNING_ENGINE_CMD` | `plan_docs_check`, `doc_size_check`, `info`, `install`, `integrity_check`, `prose_check`, `update` | 기획 설치본의 엔진 허용 목록. `FRONTEND_ENGINE_CMD` 처럼 선언이고 테스트가 배포 결과와 대조한다 |

`ENGINE_STACKS` 는 `("backend", "frontend", "planning")` 이 된다. 판정기가 엔진 명령이므로(ADR 0029) 엔진과 루트 런처(`harness`·`harness.cmd`)가 기획 설치본에도 가야 한다. `.cursor/` 는 기획 설치본에 하나도 가지 않는다. `service-planner` 에는 Cursor 오버라이드가 없기 때문이다. `libs/` 의 jar 는 지금처럼 백엔드 전용이다.

후보 자산의 판정은 다음과 같다.

| 자산 | 판정 | 근거 |
|---|---|---|
| `docs-navigator` | 빠진다 | 팀 오케스트레이터에게 규약 브리프를 주는 역할이고, 읽는 문서가 `project.md` 인벤토리와 코드 규약이다. 이번 슬라이스는 `service-planner` 단독 호출이라 브리프를 받을 팀이 없다. 기획 오케스트레이터 슬라이스에서 다시 판정한다 |
| `docs-curator` | 빠진다 | 결정을 `project.md` 인벤토리·`conventions/`·`glossary.md` 에 반영하는 역할인데, 기획 설치본에는 그 등록형 문서가 없다 |
| `solution-architect`·`naming-guardian`·`convention-auditor`·`comment-guardian`·`defect-hunter`·`root-cause-analyst`·`dev-docs-analyst`·`security-remediator` | 빠진다 | 코드나 코드 이름, 개발 산출물을 대상으로 한다. 스펙 §2.3 이 스키마·계약·서비스 경계를 기획 문서에서 배제했다 |
| `integrity-check` | 간다 | 스펙 A8·A9 가 기획 설치본의 무결성 대조를 요구한다(ADR 0041) |
| `graph-check` | 간다 | 스펙 A11 이 `planning` 노드의 정의를 판정하라고 요구한다. 기획 설치본 안에서 돌아야 `plan-docs-check` 런처의 실물을 대조한다 |
| `harness-report` | 간다 | 하네스 결함 제보는 스택과 무관하고, 새 스택은 결함이 드러날 가능성이 가장 높다 |
| `docs-sync` | 빠진다 | 프로젝트 SSOT 의 등록과 정합을 맡는 스킬이라 기획 설치본에 대상 문서가 없다. 이 스킬 안에 있는 `prose-check.sh`·`doc-size-check.sh` 런처는 기획 설치본에서 쓰지 않고, 엔진 명령 `./harness prose-check`·`./harness doc-size-check` 를 직접 부른다. `.claude/rules/markdown.md` 가 이미 엔진 명령으로 지시한다 |
| `prose_check`·`doc_size_check` (엔진) | 간다 | 스펙 §2.7 이 기획 문서에 `prose.md` 를 적용하라고 요구한다. 문서 크기 검사는 `AGENTS.md`·`conventions/` 를 대상으로 그대로 성립한다 |
| `onboarding` | 빠진다 | 모듈·서비스 지도, 실행법, 계약 경계를 브리핑하는 스킬이라 기획 저장소의 구조와 맞지 않는다 |
| `docs-router` | 빠진다 | `{TOKEN}` 해석과 코드 규약 라우팅이 본체다. 기획 설치본의 진입 문서가 읽을 문서를 직접 나열한다 |
| `harness-metrics` | 빠진다 | 기획 벤치마크 과제는 스펙 §2 `### 제안` 에서 범위 밖이다 |
| `spec-author`·`spec-check` | 빠진다 | 개발 스펙은 개발 저장소에서 쓴다. 스펙과 기능 ID 의 대조는 인계 계약 슬라이스다 |
| `ci-setup` | 빠진다 | CI 배선은 이번 범위에 없다. `## 확정하지 않은 것` 에 남긴다 |
| `graph-run` | 빠진다 | 기획 설치본에는 생성기(mutator) 노드가 없어 돌릴 체인이 없다 |
| `convention-audit`·`comment-check`·`naming-check`·`dev-docs`·`security-audit`·`playbook-runner` | 빠진다 | 코드 대상이다 |
| `conventions/prose.md`·`report.md` | 간다 | 기획 문서의 문장 규칙과 에이전트 보고 형식이다 |
| `conventions/explain.md` | 간다 | `prose.md` 의 `### 예약어 aie 가 붙은 자리` 가 이 문서를 가리킨다. 빼면 없는 파일을 가리키는 문서가 된다 |
| `conventions/compliance.md` | 간다 | 에이전트 정의가 인용하는 `## 탐색 규율` 과 `## 문서 크기와 행 길이` 가 여기 있다. 코드 경로 등급 절도 함께 가는 것은 감수한다 |
| `conventions/comment.md`·`review.md`·`security.md`·`lean.md` | 빠진다 | 코드 주석, 코드 리뷰, 코드 보안, 구현 최소화 규약이다 |
| `glossary.md`·`contracts.md`·`architecture.md`·`conventions.md`·`claude_docs/README.md` | 빠진다 | 코드 이름, API 소비자, 모듈 구조, 코드 규약 색인이다. 기획 용어는 작성 규칙 문서가 정의한다(스펙 §2.7) |
| `decisions/`·`specs/`·`playbooks/` | 빠진다 | 하네스 ADR 은 개발 자산의 근거이고, 기획 설치본에는 ADR 을 쓰는 역할이 없다. 스펙과 플레이북은 개발 절차다 |
| `project.md`·`context.md` | 간다(초기본) | `install` 이 `project.md` 로 설치와 갱신을 가르므로 반드시 있어야 한다. 하네스 원본의 `project.md` 는 바인딩된 개발 인벤토리라서, 신규 설치는 `harness-install/templates/project-planning.md`(식별자 토큰만 있는 초기본)를 깐다. `context.md` 는 지금의 `context-{stack}.md` 규칙대로 `context-planning.md` 를 깐다 |
| `/plan-docs-check` 커맨드 | 만들지 않는다 | 스킬과 엔진 명령으로 충분하다. 요청 밖의 진입점을 더하지 않는다(`conventions/lean.md`) |

백엔드·프론트 설치본은 `PLANNING_AGENT`·`PLANNING_ONLY_SKILL`·`PLANNING_ONLY_DOC`·`PLANNING_ONLY_ENGINE_CMD` 를 거부 목록에 더한다. 스펙 A6 이 이것을 판정한다. `other_stack_only` 는 "이 스택은 안 보내고 다른 두 스택 중 하나라도 보내는가" 로 일반화한다.

### 2. 스택 판정: 코드베이스 판정은 그대로 두고, 기획 스택은 명시와 기록으로만 정한다

- `install` 의 `STACKS` 와 `--stack` 은 `planning` 을 받는다. `resolve_stack` 의 순서(명시, 직전 manifest, `harness.yaml` 의 `project.stack`, 코드베이스 판정, 기본값 `backend`)는 바꾸지 않는다. `--switch-stack` 거부(exit 2)도 같은 코드로 `planning` 에 적용된다.
- `core/project.py` 의 `detect_stack` 에는 기획 단서를 더하지 않는다. 기획 저장소에는 코드 단서가 없고, 설치된 자산을 단서로 쓰면 그 자산을 원본으로 가진 하네스 저장소가 `planning` 으로 판정되기 때문이다.
- 신규 `planning` 설치는 대상 `.harness/harness.yaml` 에 `project.stack: planning` 을 적는다(`bind_harness_yaml`). 이 파일은 PRESERVE 라 갱신이 덮지 않는다. 그래서 manifest 가 지워진 기획 저장소도 `--stack` 없이 갱신하면 `harness.yaml` 근거로 `planning` 이 된다. 백엔드·프론트 신규 설치는 지금처럼 `auto` 로 둔다.
- 설치된 자산으로 스택을 판정하는 셸·엔진 판정기(`graph-check.sh`·`ci-gate.sh`·`integrity_check.detect_stack`)는 백엔드·프론트 단서를 먼저 보고, 둘 다 없을 때 `.claude/skills/plan-docs-check/` 가 있으면 `planning` 이다. 하네스 저장소에는 `new-backend-api` 가 있으므로 판정이 지금과 같다.
- `update.py` 와 `core/workspace.py` 가 허용하는 스택 값에 `planning` 을 더한다.

### 3. 진입 문서와 스택 표시: 진입 문서는 스택별 원본을 쓰고, 공유 문서의 마커는 기존 뜻을 유지한 채 기획 마커를 더한다

- **기획 설치본의 `AGENTS.md`·`CLAUDE.md` 는 별도 원본에서 온다.** 원본은 `.claude/skills/harness-install/templates/AGENTS-planning.md`·`CLAUDE-planning.md` 다. `install` 은 `planning` 스택일 때 이 두 파일을 대상의 `AGENTS.md`·`CLAUDE.md` 로 복사한다. `AGENTS.md` 는 매 설치마다, `CLAUDE.md` 는 PRESERVE 규칙대로 처음 설치할 때와 참고 사본(`CLAUDE.harness.md`)을 만들 때 쓴다. 이 두 원본에 기획 스택의 목표, 트리거, 로스터, 승인 규칙(스펙 §2.4)을 적는다. 하네스 저장소의 `AGENTS.md`·`CLAUDE.md` 는 바뀌지 않으므로 스펙 A7 의 "백엔드·프론트 설치본에는 그 절이 없다" 가 구조로 성립한다.
- **공유 문서의 마커 뜻은 그대로다.** `BE` 행 마커와 `BACKEND_ONLY` 블록은 백엔드에만, `FE` 행 마커와 `FRONTEND_ONLY` 블록은 프론트에만 남는다. `planning` 스택의 `prune_stack_markers` 는 두 표시를 모두 반대 스택으로 보고 지운다.
- **기획 전용 표시를 더한다.** 행 마커 `PL` 과 블록 마커 `PLANNING_ONLY` 다(HTML 주석 형식은 기존 마커와 같다). 이 ADR 처럼 마커를 설명하는 문서는 HTML 주석 형식을 그대로 적지 않는다. 적으면 설치기가 설명 줄을 실제 마커로 읽는다. `planning` 은 내용을 남기고 마커만 지우며, 백엔드·프론트는 그 행과 블록을 지운다. `_MARKER_RX`·`_BLK_MARK_RX` 가 이 표시를 함께 읽는다.
- 표시가 없는 내용은 "그 파일을 받는 모든 스택" 에 남는다. 이 뜻도 지금과 같다. 기획 설치본은 허용 목록에 오른 파일만 받으므로, 표시 없는 개발 내용이 기획 설치본으로 새는 범위는 그 몇 개 파일로 한정된다.

### 4. 기획 문서 디렉토리: `docs/planning/` 이고 대상 소유로 등록한다

- 기획 문서는 `docs/planning/` 아래에 둔다. 기능 정의서는 `docs/planning/features/FN-001-<이름>.md`, 정책서는 `docs/planning/policies/POL-001-<이름>.md`, 승인 대장은 `docs/planning/approvals.md` 다. 다음 슬라이스의 요구사항 정의서는 같은 규칙으로 `docs/planning/requirements/` 에 둔다.
- `deploy.py` 의 `TARGET_OWNED_DIRS` 에 `docs/planning/` 을 더한다. 하네스는 `docs/` 를 원래 배포하지 않지만, 등록하면 대상 소유라는 선언이 한 자리에 모이고 `excluded`·고아 정리·무결성 대조가 같은 목록을 읽는다.
- `install` 은 `planning` 스택일 때 `docs/planning/features/`·`docs/planning/policies/` 가 없으면 디렉토리만 만든다. 그 안에 README·`.gitkeep` 을 포함한 어떤 파일도 쓰지 않고, 이미 있는 디렉토리 안은 읽지 않는다. 빈 디렉토리는 git 이 추적하지 않으므로 첫 기획 문서가 생길 때 저장소에 나타난다.
- **양식 원본**은 `.claude/skills/plan-docs-check/templates/feature.md`·`policy.md` 다. 하네스 설치 파일이라 매 갱신에 원본으로 맞춰지고 무결성 대조 대상이다. 기획자는 이것을 `docs/planning/` 아래로 복사해 쓴다. 승인 대장은 양식 원본을 두지 않고, 형식을 작성 규칙 문서에 적는다. 대장이 없는 것은 "승인된 문서가 없다" 는 뜻이고 결함이 아니다.

### 5. 작성 규칙 문서: `conventions/planning-docs.md`

- 기획 문서 작성 규칙(스펙 §2.7)과 내부 용어 정의(가설, 미결정, 승인 지문, 승인 대장, 문서 검증, 인계 검증), 승인 대장 형식, 계산 상태를 이 문서에 둔다. 양식 원본은 절의 모양을, 이 문서는 절을 채우는 규칙을 가진다.
- `prose.md` 의 `## 적용 대상` 표에 `docs/planning/` 행을 `PL` 행 마커와 함께 더한다. 그래서 기획 설치본의 `prose.md` 에만 이 행이 남는다.
- `prose_check.py` 는 표를 읽지 않고 경로 접두(`SCOPE_DIRS`)로 대상을 고른다. 지금 `docs/` 는 접두에 없으므로 `SCOPE_DIRS` 에 `docs/planning/` 을 더한다. 백엔드·프론트 저장소에는 이 디렉토리가 없어 판정이 바뀌지 않는다. 승인 대장의 표 셀은 `prose.md` 의 `## 적용 단위` 에 따라 판정 대상이 아니다.

### 6. 승인 대장과 승인 지문

**형식은 Markdown 표다.** 파일은 `docs/planning/approvals.md` 하나이고, 그 안의 첫 표가 대장이다.

```markdown
| ID | 승인 지문 | 승인자 | 승인일 |
|---|---|---|---|
| POL-001 | 3b1f…(64자) | 홍길동 | 2026-11-21 |
```

- 칸은 네 개이고 순서가 고정이다. ID 는 `FN-`·`POL-`·`REQ-` 와 세 자리 숫자, 승인 지문은 소문자 16진수 64자, 승인일은 `YYYY-MM-DD` 다. 승인자는 비어 있지 않은 글자다. 한 ID 에 행은 하나다. 이 중 하나라도 어기거나 행이 없는 ID 를 가리키면 D5 다.
- 표 밖의 문단은 자유롭게 쓸 수 있고 판정하지 않는다.
- **사람만 쓴다는 규칙은 보안 판정 대장(ADR 0082)과 같다.** 에이전트 정의와 기획 설치본의 진입 문서에 금지를 적는다.
- 판정기는 승인을 `git show HEAD:docs/planning/approvals.md` 의 행으로만 센다. 작업 트리의 대장이 HEAD 와 다르면 "커밋되지 않은 승인 대장 변경" 을 주의로 보고한다. D5 형식 판정은 작업 트리의 대장으로 하고, HEAD 의 대장에서 형식이 틀린 행은 승인으로 세지 않고 주의로 보고한다. git 이 없거나 HEAD 가 없으면 문서 검증은 승인 계산 없이 진행하고, 인계 검증은 미실행(exit 2)이다. 판정할 수 없는 것을 FAIL 로 세지 않는다(ADR 0011).

**승인 지문은 SHA-256 이다.** 판정기는 다음 순서로 계산한다.

1. 파일을 UTF-8 로 읽고 유니코드 NFC 로 정규화한다. 줄끝(CRLF·CR)은 LF 로 바꾼다.
2. 스펙 §2.4 가 정한 규범 절을 그 순서대로 꺼낸다. 절은 `## <절 이름>` 줄 다음부터 다음 `## ` 줄 앞까지다. 머리표, 제목, 기능명·정책명, 상태 절, `## 메모` 는 꺼내지 않는다.
3. 절 본문의 각 줄에서 앞뒤 공백을 지우고, 줄 안의 연속 공백·탭을 공백 한 칸으로 줄인다. 빈 줄은 지운다.
4. 표 구분 행(`|`, `-`, `:`, 공백만으로 된 행)은 지운다. 표 행은 셀마다 앞뒤 공백을 지운 뒤 `|` 로 다시 잇는다. 그래서 열 너비를 맞추는 정렬 공백은 지문에 들어가지 않는다.
5. 절마다 `## <절 이름>` 한 줄과 정규화한 줄들을 LF 로 잇고, 절들을 LF 로 이어 UTF-8 바이트의 SHA-256 을 구한다.

- 지문에는 파일 경로와 파일 이름이 들어가지 않는다. 그래서 파일을 옮기거나 이름을 바꿔도 승인이 유지된다.
- 문단 안의 줄 나눔 위치는 지문에 들어간다. 스펙의 "줄바꿈 차이" 는 줄끝 문자와 빈 줄로 해석한다. 문단을 다시 감싸는 것까지 같은 지문으로 보려면 줄을 합쳐야 하는데, 그러면 목록 항목 두 개와 한 줄짜리 문장이 같은 지문이 된다. 지문이 틀리게 같으면 검토 안 된 변경이 승인으로 남고, 틀리게 다르면 재승인 한 번이 든다. 그래서 다르게 보는 쪽을 고른다.
- `[가설]`·`[미결정]` 은 규범 절 안에서만 찾는다. 지문과 같은 범위를 보므로, 표시를 지우면 승인된 문서는 반드시 `재검토 필요` 가 된다.
- 정규화 규칙을 바꾸면 모든 승인 지문이 달라진다. 그래서 규칙을 바꾸는 것은 이 ADR 을 대체하는 새 ADR 로만 하고, 바꾼 뒤에는 사람이 모든 행을 다시 승인한다. 지문에 버전 접두를 붙이지 않는 이유도 같다. 요청자가 재승인 없이 지문만 갱신하는 경로를 두지 않기로 확정했으므로, 옛 형식을 구분해 살릴 일이 없다.

### 7. 판정기 이름, 런처, 그래프 노드, 에이전트 위치

| 항목 | 값 |
|---|---|
| 엔진 모듈 | `.harness/commands/plan_docs_check.py` |
| 엔진 명령 | `plan-docs-check` (`./harness plan-docs-check`, Windows `harness.cmd plan-docs-check`) |
| 모드 | 인자 없음은 문서 검증, `--handoff[=FN-001,FN-002]` 는 인계 검증, `--fingerprint=<ID>` 는 지문 출력, `--impact=<ID>` 는 영향 조회. 공통으로 `--json=<파일>` 을 받는다 |
| 종료 코드 | `0` 통과 / `1` FAIL / `2` 미실행 (`docs/planning/` 없음, 엔진 없음, 인계 검증에서 HEAD 를 못 읽음) |
| 스킬 | `.claude/skills/plan-docs-check/` (`SKILL.md`, `scripts/plan-docs-check.sh`, `templates/feature.md`·`policy.md`) |
| 런처 | `plan-docs-check` 스킬의 `scripts/plan-docs-check.sh`. 기획 설치본에만 있으므로 백엔드·프론트에도 가는 이 ADR 에는 전체 경로를 적지 않는다. `spec-check.sh` 와 같은 모양으로 `exec bash "$ROOT/harness" plan-docs-check "$@"` 만 한다 |
| 에이전트 | `.claude/agents/service-planner.md` |
| 회귀 | `.harness/tests/test_plan_docs_check_cmd.py` (스펙 A12~A21) |

- 절 목록과 순서, 규범 절 목록은 엔진 안에 상수로 둔다. 회귀 테스트가 양식 원본의 `##` 제목과 이 상수가 같은지 대조한다. 엔진이 실행 중에 양식 원본을 읽게 하면, 판정이 스킬 디렉토리의 파일에 의존하게 되고 양식 원본이 없을 때의 판정이 하나 더 생긴다.
- `graph.yaml` 의 `stack` 값에 `planning` 과 `all` 을 더한다. `all` 은 세 스택 모두이고, `both` 는 지금처럼 백엔드와 프론트다. 노드는 다음과 같이 바꾼다.

| 노드 | `stack` |
|---|---|
| `plan-docs-check` (새 노드, `kind: verifier`, `json: yes`, `script` 는 위 런처) | `planning` |
| `graph-check` | `both` → `all` |
| `integrity-check` | `both` → `all` |
| `prose-check`·`doc-size-check` | `both` 그대로. 런처가 `docs-sync` 안에 있어 기획 설치본에 없고, 기획 설치본은 엔진 명령으로 직접 부른다 |

- `graph-check.sh` 와 `ci-gate.sh` 는 `all` 을 모든 스택에 적용되는 값으로 읽는다. `plan-docs-check` 노드는 `base` 를 갖지 않는다. 승인 관계가 파일을 건너가므로 바뀐 파일만 보는 판정이 성립하지 않는다.

### 8. 머리표와 절의 불일치는 문서 검증 FAIL 이다

요청자가 2026-11-20 에 FAIL 로 정했다. 판정은 지금처럼 절을 정본으로 읽고, 머리표는 절과 대조만 한다. 머리표의 칸이 대응하는 값과 다르면 스펙 0088 의 D6 으로 FAIL 이다.

| 머리표 칸 | 대조하는 값 |
|---|---|
| ID | 제목 줄의 ID 와 파일 이름 앞부분 |
| 상태 | `## 상태` 절 |
| 근거 요구 (기능 정의서) | `## 근거 요구` 절 |
| 참조 정책 ID (기능 정의서) | `## 참조 정책 ID` 절. ID 집합으로 비교하고 순서는 보지 않는다 |
| 정책명 (정책서) | 제목 줄의 이름 |

- 대조는 공백 정규화(지문의 정규화와 같은 규칙) 뒤에 한다.
- 머리표는 규범 절이 아니므로 지문에 넣지 않는다. 머리표를 고쳐 절과 어긋나게 하면 지문은 그대로이지만 D6 이 FAIL 이고, 인계 검증도 문서 검증 FAIL 을 이어받아 FAIL 이다. 그래서 머리표만 고쳐 읽는 사람을 속이는 우회가 남지 않는다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| `planning` 도 거부 목록으로 배포한다 | 공용이 기본이라 앞으로 더해지는 코드 자산이 기획 설치본으로 조용히 샌다. `conventions/batch.md` 가 목록 누락으로 프론트에 샌 실사례(2026-08-27)가 같은 구조였다 |
| 백엔드·프론트까지 허용 목록으로 바꾼다 | 두 스택의 자산은 대부분 공용이라 목록이 길어지고, 이번 요구와 무관한 회귀 위험이 생긴다 |
| `docs-navigator`·`docs-curator`·`onboarding` 을 기획 설치본에 보낸다 | 셋 다 `project.md` 인벤토리와 코드 규약을 전제로 쓰였다. 그대로 보내면 없는 문서를 읽으라는 지시가 되고, 고쳐 보내려면 기획 판을 따로 써야 한다. 그 작업은 기획 오케스트레이터 슬라이스의 범위다 |
| `docs-sync` 를 기획 설치본에 보내 `prose-check.sh` 런처를 쓴다 | 스킬 본문이 개발 SSOT 의 등록을 지시해 기획 저장소에서 잘못 붙는다. 엔진 명령을 직접 부르면 같은 판정을 런처 없이 얻는다 |
| `detect_stack` 이 설치된 기획 스킬 디렉토리로 `planning` 을 판정한다 | 하네스 저장소가 그 디렉토리를 원본으로 가지고 있어 `planning` 으로 판정된다. 지금 `unknown` 인 하네스 저장소의 판정이 바뀌면 `update`·`info` 의 동작이 함께 바뀐다 |
| 범용 마커(`STACK:backend,frontend` 형식의 HTML 주석)로 바꾼다 | 이미 26개 문서의 244행에 있는 `BE`·`FE` 행 마커를 다시 써야 하고, `prose-check --preserve` 와 selftest 가 읽는 문자열이 함께 바뀐다 |
| 하네스 `AGENTS.md`·`CLAUDE.md` 에 `PLANNING_ONLY` 블록을 넣고, 기획 설치본은 그 블록만 남긴다 | 하네스 저장소와 백엔드·프론트 설치본의 진입 문서가 기획 절을 실어 날라야 하고, 기획 설치본에는 "표시 없는 행은 지운다" 는 다른 규칙이 진입 문서에만 생긴다. 별도 원본은 공통 규칙 몇 줄이 두 곳에 있는 대신 기존 설치본에 아무 변화를 주지 않는다 |
| 기획 문서를 `claude_docs/planning/` 에 둔다 | `prose_check` 를 고치지 않아도 되는 장점이 있다. 하지만 `claude_docs/` 는 하네스가 설치한 규약 문서가 섞인 자리라서, 스펙 §2.2 가 요구한 "하네스 설치 파일과 기획 문서의 분리" 가 디렉토리에서 보이지 않는다. 사람이 읽는 산출물은 `docs/development-docs/`(ADR 0081·0082)처럼 `docs/` 아래에 두는 선례도 있다 |
| 기능과 정책을 한 디렉토리에 둔다 | ID 접두로 구분은 되지만, 다음 슬라이스의 요구사항 정의서까지 섞이면 목록을 사람이 읽기 어렵다 |
| 승인 대장을 JSON(`triage.json` 형식)으로 둔다 | 보안 판정 대장은 개발자가 쓰고 엔진이 같은 형식의 제안 파일을 내기 때문에 JSON 이 맞았다. 기획 대장은 기획자가 손으로 쓰며, 기획 문서 중 혼자 JSON 이면 쉼표 하나로 파일 전체가 깨지고 다음 슬라이스의 HTML 렌더에서도 따로 다뤄야 한다. 판정기는 어차피 기획 문서의 Markdown 표를 읽으므로 같은 파서를 쓴다 |
| 승인을 문서 안의 확정자·확정일 절로 둔다 | 스펙 §2.3 이 이전 초안의 이 절을 뺐다. 문서를 고치는 사람과 승인하는 사람이 같은 파일을 고치면 승인을 문서 수정과 구분할 수 없다 |
| 문서 전체(또는 머리표 포함)로 지문을 계산한다 | 스펙 §2.4 가 기능명·정책명·상태 절의 변경은 재검토가 필요 없다고 정했다 |
| 문단 줄 나눔까지 정규화한다 | 목록 항목의 경계가 사라져 뜻이 다른 두 문서가 같은 지문을 가질 수 있다. 위 결정 6 의 근거와 같다 |
| 지문을 짧게(16자) 자른다 | 사람이 손으로 옮기지 않고 판정기 출력을 복사하므로 길이가 비용이 아니다. 줄여서 얻는 것이 없다 |
| 판정기 이름을 `plan-check` 로 한다 | 사용자 환경에 있는 별도 기획 하네스의 스킬과 이름이 같아, 같은 요청에 두 스킬이 함께 붙는다. 요청자는 그 하네스를 참고하지 않는다고 확정했다 |
| 문서 검증과 인계 검증을 두 노드로 나눈다 | 같은 파서와 같은 승인 계산을 쓰는 한 판정기의 두 모드다. 그래프의 노드는 실행 파일 단위이므로 하나로 둔다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (미구현) | 이 ADR 만 고친다 |
| 구현 후 · 기획 문서 적재 전 | 배포 목록과 마커는 `deploy.py`·`install.py`·테스트를 고치고 기획 설치본을 갱신하면 끝난다. 디렉토리 이름은 상수와 `prose_check` 접두를 고친다 |
| 기획 문서·승인 대장 적재 후 | 디렉토리 이름을 바꾸면 기획자가 문서를 옮겨야 한다. 지문에 경로가 없으므로 승인은 유지된다. 승인 대장을 JSON 으로 바꾸면 사람이 행을 옮겨 커밋해야 한다(에이전트는 대장을 쓰지 못한다). **정규화 규칙이나 규범 절 목록을 바꾸면 모든 승인이 `재검토 필요` 가 되어 사람이 전부 다시 승인한다.** 이것이 이 ADR 에서 가장 비싼 선택이다 |

## 결과

- 반영할 문서:
  - `harness_docs/07-GLOSSARY.md` 에 `planning` 스택, 가설, 미결정, 승인 지문, 승인 대장, 문서 검증, 인계 검증을 더한다(스펙 §5). 같은 정의를 `conventions/planning-docs.md` 에도 둔다. 기획 설치본에는 하네스 용어집이 가지 않기 때문이다.
  - `prose.md` `## 적용 대상` 에 `docs/planning/` 행(`PL` 행 마커)을 더한다.
  - 하네스 `AGENTS.md` 의 `## 배치 정책` 과 Python 엔진 절에 "엔진은 세 스택에 간다" 와 기획 스택의 허용 목록 방식을 적는다. 이 행들은 백엔드·프론트 설치본에도 남아도 된다.
  - `graph.yaml` 머리 주석의 `stack` 설명에 `planning`·`all` 을 더한다.
- 이 결정 때문에 **할 수 없게 된 것**:
  - 기획 설치본은 허용 목록에 없는 공용 자산을 받지 못한다. 새 공용 자산을 기획에도 보내려면 목록에 명시해야 한다.
  - 승인 지문의 정규화 규칙은 새 ADR 없이 바꿀 수 없다.
  - 에이전트가 승인 대장을 고쳐도 커밋되기 전에는 승인이 되지 않는다.
- 이 결정이 **미루는 것**:
  - 기획 저장소의 CI 배선. `ci-setup` 과 `ci-gate.sh` 가 `planning` 노드를 돌리는 일이다.
  - 기획 저장소 자체의 결정 기록(`01NN` ADR)을 둘지 여부. 지금은 `decisions/` 가 가지 않는다.
  - `docs-navigator`·`docs-curator`·`onboarding` 의 기획판. 기획 오케스트레이터 슬라이스에서 판정한다.

## 확정하지 않은 것

- `conventions/compliance.md` 의 코드 경로 등급 절이 기획 설치본에서 오해를 낳는지. `service-planner` 를 처음 실측(스펙 A24)할 때 보고에 그 절을 따른 흔적이 있으면 `BE`·`FE` 행 마커를 더하거나 기획 전용 절을 나눈다.
- `install`·`info` 엔진 명령이 기획 설치본에 꼭 필요한지. 프론트 설치본과 같은 선으로 보냈다. 기획 설치본에서 쓰임이 확인되지 않으면 `PLANNING_ENGINE_CMD` 에서 뺀다.

## 추기 (2026-11-20)

구현과 결함 리뷰·규약 감사를 거치면서 이 ADR 의 문구와 다르게 정한 것이다. 결정의 방향은 바뀌지 않았다.

- **`PLANNING_ENGINE_CMD` 는 선언이 아니라 배포 규칙이다.** 결정 1 은 이 목록을 프론트처럼 선언으로 두고 테스트가 배포 결과와 대조한다고 적었다. 구현은 `deploy.prune_engine` 이 이 목록 밖의 엔진 명령을 기획 설치본에서 뺀다. 허용 목록 원칙에 더 맞기 때문이다.
- **D6 은 결정 8 의 표보다 두 가지를 더 대조한다.** `## 기능 ID`·`## 정책 ID` 절의 값과 제목의 ID, 그리고 파일 이름과 ID 다. 파일 하나에 ID 하나라는 작성 규칙(스펙 0088 §2.7)을 판정할 자리가 D6 이기 때문이다.
- **기획 설치본의 verify 는 개발 문서 참조를 MISSING 대신 참고로 보인다.** 허용 목록으로 받은 공용 규약이 기획 설치본에 없는 개발 문서를 가리키는 것은 결정 1 이 감수한 결과라서, `harness_verify` 가 그 참조를 결함으로 세지 않는다.
- **ID 처럼 보이는 토큰은 넓게 잡는다.** 참조 정책 칸, 근거 요구, 머리표에서 대소문자와 하이픈 변형(U+2010~2015, U+2212, 전각)을 가리지 않고 앞에 글자가 붙어도 토큰으로 읽는다. 정확한 형식이 아니면 D2 다. 좁게 잡으면 `pol-001` 처럼 적은 참조가 참조로 읽히지 않아 인계 검증을 빠져나갔다. 영향 조회도 같은 규칙으로 읽는다.
- **인계 검증의 H3·H6 은 두 표시를 모두 본다.** 기능에 남은 `[가설]` 과 정책에 남은 `[미결정]` 도 인계를 막는다. 스펙 0088 의 요청자 확정("미확정이 남으면 인계 차단")에 맞춘 것이다.
- **승인 대장 읽기는 BOM 과 줄바꿈 차이를 지운다.** 작업 트리와 HEAD 를 정규화한 뒤 비교하고, 코드 블록 안의 표는 대장으로 읽지 않는다. HEAD 트리에 대소문자만 다른 대장 파일(`Approvals.md` 등)이 있으면 D5 다. 그대로 두면 승인이 조용히 0건이 된다.
- **`--handoff`·`--fingerprint`·`--impact` 는 하나만 받는다.** 둘 이상이면 미실행(exit 2)이다. 미실행에도 `--json` 이 주어지면 사유를 담은 보고를 쓴다.
- **`--switch-stack` 전환은 `harness.yaml` 의 `project.stack` 도 새 스택으로 고친다.** 결정 2 는 신규 설치만 이 값을 적었다. 전환 뒤에 옛 값이 남으면 manifest 가 사라진 갱신이 옛 스택으로 되돌아간다.
- **설치본 스택 판정 규칙은 `core/project.py` 의 `INSTALLED_STACK_PROBES` 가 소유한다.** `integrity_check`·`harness_verify` 가 이 함수를 쓰고, 셸 판정(`graph-check.sh`·`ci-gate.sh`)은 회귀가 같은 단서와 순서인지 대조한다.
- **`AGENTS.md` 에는 기획 스택을 행 세 개로만 적는다.** 결과 절은 배치 정책과 엔진 절에 서술을 더한다고 적었지만, 실행 문서 크기 상한(48KB) 때문에 허용 목록 사실은 `deploy.py` 를 SSOT 로 가리키는 기존 행에 합쳤다.
- **ADR·스펙 본문에는 스택 마커를 HTML 주석 형식 그대로 적지 않는다.** 설치기가 설명 줄을 실제 마커로 읽어, 닫히지 않은 블록 마커 뒤의 본문을 백엔드·프론트 설치본에서 잘랐다. 이 ADR 의 마커 언급은 이름(`PL`, `PLANNING_ONLY`)으로 고쳤다.
