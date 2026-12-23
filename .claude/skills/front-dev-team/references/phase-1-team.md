<!-- `front-dev-team` 절차의 한 절이다. 목차와 공통 규칙은 `../SKILL.md` 에 있다 (ADR 0084). -->

## Phase 1: 팀 구성

### 1-0. 요구 명세 확인 (판단이 필요한 작업만)

**판정 기준은 `solution-architect` 와 같다** — 업무 규칙(상태 전이·권한 범위·표시 조건)·
공개 계약 변경·되돌리기 비싼 선택이 걸리면 스펙이 필요하고, 도메인 한 벌 생성
(`/new-fe-domain`)·라벨 수정은 필요 없다. 상세 판정표는 `claude_docs/specs/README.md`.

| 상황 | 행동 |
|---|---|
| 스펙 불필요한 작업 | 생략한다. **생략했다는 사실을 최종 보고에 적는다** |
| 필요한데 없음 | `spec-author` 를 먼저 부른다. 모호한 것은 `[미해결]` 로 남긴다 |
| 있음 | `spec-check` 를 돌려 판정 가능한 상태인지 확인한다 |

```bash
bash .claude/skills/graph-run/scripts/graph-run.sh spec-check -- --spec=<번호>   # -> _workspace/08_spec_report.md · graph-run 경유가 적재를 겸한다 (ADR 0038)
# 스펙이 페어 백엔드에 있을 때
bash .claude/skills/graph-run/scripts/graph-run.sh spec-check --project=<페어 백엔드 경로> -- --spec=<번호> --pair=<이 FE 저장소 절대 경로>
```

`--project` 는 `graph-run` 의 인자라 `--` 앞에 둔다. `graph-run` 이 그 저장소로 이동해 실행하므로 `--pair` 는 절대 경로로 적는다.

**fe-check 와 같은 취급이다** — 에이전트가 아니라 오케스트레이터가 직접 실행하는 기계
게이트고, 종료 코드와 출력을 `08_spec_report.md` 에 기록한다.

**제품 요구가 하네스 규약과 부딪히면 축으로 가른다** (ADR 0032) — **외부 관측 표면**(HTTP
상태 코드·응답 봉투·에러 `code` 값 체계·공개 DTO 필드명·URL 경로·자격 전달 위치)은 요구가,
**저장소 내부 구조**(모듈 경계·물리명·감사 컬럼·Mapper 명명·예외 통로·로깅·용어)는 규약이
이긴다. 판별 질문 한 줄: **"이 값이 규약대로면 소비자가 깨지는가, 다음 개발자가 헷갈리는가."**
요구가 이겨 규약을 벗어나면 세 자리에 등재한다 — `01NN` ADR · `project.md` `## 규약 예외` ·
그 코드 자리의 `CONVENTION-EXCEPTION: ADR 01NN — <사유>`.

**서비스 분할·게이트웨이 유무·DB 분리는 이 축 밖이다 — 사람에게 묻는다.**
(BFF 는 묻는 자리가 아니다 — ADR 0043 전면 금지.)
스캐폴딩 옵션(`--gateway`·`/new-service`)에 대응하는 것은 되돌리기 가장 비싸고, 요구도 규약도
단독으로 못 정한다. 추론해서 넘어가지 않는다.

프론트의 표면 규약은 `conventions/frontend.md` 의 봉투(`code`/`message`/`data`/`errors`)·
계약 등록·라우트 권한 절이다. **Figma ↔ 스펙 충돌(ADR 0026)과 다른 축이다** — 그쪽은 요구
안에서 시각과 동작을 가르고, 이쪽은 요구와 규약을 가른다. 둘을 섞지 않는다.

**미해결이 남은 채로 구현에 넘기지 않는다.** 프론트에서 이 부류는 특히 조용히 틀린다 —
계약·단위·표시 조건의 추측은 tsc·빌드·fe-check 를 전부 통과한 채로 화면에 잘못된 값을
그린다 (크로스 스택 E2E 실측). 그 자리에서 사용자에게 올린다.

**구현 단계 진입 조건 — 대상 스펙의 `spec-check --ready` exit 0 (상태 `확정` 이상 · 미해결
0건). 예외는 없다** (ADR 0051 · 이슈 #157). 스펙이 있는 작업이면 Phase 2 를 열기 전에 돌린다:

```bash
bash .claude/skills/graph-run/scripts/graph-run.sh spec-check -- --spec=<번호> --ready   # -> 08_spec_report.md 에 함께 기록
# 스펙이 페어 백엔드에 있을 때
bash .claude/skills/graph-run/scripts/graph-run.sh spec-check --project=<페어 백엔드 경로> -- --spec=<번호> --ready --pair=<이 FE 저장소 절대 경로>
```

사용자가 "일단 진행" 을 지시해도 **구현하지 않는다.** 그 지시는 남은 `[미해결]` 을 하나씩
**그 자리에서 결정해 달라는 질문**으로 바꿔 올린다. 결정이 오면 `spec-author` 로 §2·§3 에
옮기고 상태를 `확정` 으로 올린 뒤 `--ready` 를 다시 돌린다. 요청자가 이미 결정했고 제3자 확인만
남은 것은 §4 `### 후속 확인`(비차단)이다 (`specs/README.md` `## 미해결과 후속 확인`).

### 1-0b. 디자인 규격 확정 (화면이 걸린 작업만) — ADR 0021

**화면을 새로 만들거나 모양을 바꾸는 작업이면 규격을 여기서 확정한다.** 도메인 한 벌
생성(`/new-fe-domain`)·훅 수정처럼 화면이 안 걸리면 생략하고, **생략했다는 사실을 보고에 적는다**.

| 상황 | 행동 |
|---|---|
| `project.md` 에 `## 디자인 소스` 절이 있다 | 그 파일·노드에서 규격을 추출한다 |
| 절이 없다 | 사용자에게 소스를 묻고 `/link-design <URL>` 로 등록한 뒤 진행한다 |
| 소스 자체가 없다 (디자인 미제공) | **디자인 토큰 안에서 정하고 "디자인 없음 — 임의 결정(토큰 안에서)"을 명시하고 진행한다.** 추측한 간격·색을 확정처럼 말하지 않는다 |

**추출은 이 단계에서 끝낸다.** 로스터 서브에이전트(`frontend-implementer` 등)는 도구 목록이
고정이라 피그마 MCP 를 못 부른다 — "피그마 보고 만들어라"는 구조적으로 이행 불가한 지시다.
MCP 가 붙어 있으면 `get_design_context`·`get_variable_defs` 로 뽑고, 없으면 사용자가 붙여넣은
규격을 받는다. 어느 쪽이든 결과는 **확정 텍스트**이고, `_workspace/12_design_spec.md` 에
적어 팀에 내려보낸다 (토큰·간격·타이포·상태 변형·컴포넌트 사용).

에셋(SVG·이미지)은 이 단계에서 `public/design/` 에 **받아서 고정한다** — 피그마 에셋 URL 은
만료된다(실측 7일). 구현자에게 원격 URL 을 넘기지 않는다.

**스펙과 Figma 를 나란히 놓고 충돌을 여기서 가른다 (ADR 0026).** 동작(요소 유무·검증·표시
조건·전이)은 스펙 > Figma 프로토타입 > 기존 코드, 시각(레이아웃·색·간격·타이포·변형)은
Figma > Design Token > 기존 코드 > 스펙이다. 프로토타입에만 있는 요소는 스펙 범위 밖이라
만들지 않고, 스펙에만 있는 요소는 토큰 안에서 규격을 정해 "디자인 없음 — 임의 결정(토큰
안에서)"으로 표시한다. `12_design_spec.md` 에는 규격 외에 **토큰 대응**(`get_variable_defs`
로 뽑은 Figma 변수 ↔ 프로젝트 `globals.css`·Tailwind 테마 토큰 — 구현자가 Figma 값을 토큰으로
옮겨 적는 근거. 값이 어긋나면 Figma 가 이기고 드리프트로 표시)·**프로토타입 동작 힌트**(스펙이
침묵하는 전이·동선)·**컴포넌트 매핑**(Figma 컴포넌트 ↔ `packages/ui`·`components/ui/`·
`components/common/` 의 기존 컴포넌트 — **출처는 저장소의 `**/*.figma.ts` 헤더**(Code Connect,
ADR 0028) + MCP `get_code_connect_map`. 없으면 "신규" 와 사유, 그리고 신규 공통 컴포넌트 후보가
대응하는 Figma 컴포넌트가 있으면 **"Figma 컴포넌트 속성" 표**(`get_context_for_code_connect` —
속성 이름·타입·VARIANT 값 전부)를 적어 구현자가 `.figma.ts` 본문을 채울 수 있게 한다)·**충돌 표**
(항목·Figma·스펙·적용 축·결과)를 함께 적는다. 축이 모호한 충돌(표시 순서·빈 목록 문구)은 가르지 말고 사용자에게
올린다 — 서브에이전트는 Figma 를 못 보므로 여기서 안 가른 충돌은 구현자가 추측한다.

**참조 이미지를 이 단계에서 고정한다 (ADR 0027).** 화면 노드마다 Figma 프레임을 PNG 로 받아
`_workspace/design-ref/{라우트 슬러그}.png` 에 두고, `12_design_spec.md` 에 **화면 ↔ 노드 ↔ 프레임
크기(W×H — 대조 viewport) ↔ 참조 파일** 표를 적는다. 피그마 MCP 의 노드 내보내기로 받고, 그
통로가 없으면 사람이 Figma 에서 Export 해 그 경로에 둔다. 참조 없이 넘기면 구현자는 대조할
상대가 없다 — 그때는 "대조 미실행 + 사유"가 정직한 보고다.

**디자인 일치의 최종 판정은 사람 몫이다** (ADR 0016) — 그러나 사람에게 올리기 전에 **구현자의
대조 루프(구현→실행→스크린샷→비교→수정)와 `design-comparer` 의 최종 대조(6-3)** 가 의무다
(ADR 0027). "육안 대조 미실행"은 참조·배선이 없어 못 했을 때의 사유 보고지, 기본값이 아니다.

1-1(실행 경로 판정)은 SKILL.md 본체 `## 공통 규칙` 의 `### 1-1. 실행 경로 판정` 에 있다. 모든 실행에 적용되기 때문이다.

### 1-2. 팀 로스터

모델은 역할 성격으로 가른다 — **판단 중심**(architect·auditor·defect-hunter·naming·comment·implementer·design-comparer·root-cause)은 `opus`, **절차 중심**(navigator·curator)은 `sonnet`. 각 에이전트 정의의 frontmatter 가 SSOT 다.

| 팀원 | subagent_type | 역할 |
|---|---|---|
| docs-navigator | `docs-navigator` | claude_docs 선택 로드 + 토큰 해석 |
| solution-architect | `solution-architect` | 설계·구조 결정 + ADR (상태 위치·캐시 전략·계층) |
| naming-guardian | `naming-guardian` | glossary 판정 — 도메인·필드·라우트 경로 단복수까지 |
| frontend-implementer | `frontend-implementer` | 서비스 계층·훅·화면 작성 |
| design-comparer | `design-comparer` | Figma 참조↔렌더 최종 대조 (이미지만 읽고 코드를 고치지 않는다 — 스펙 0035) |
| comment-guardian | `comment-guardian` | 주석 검수·제거 (주석만 고친다 — ADR 0048) |
| convention-auditor | `convention-auditor` | 문서↔코드 대조 (정적 — `conventions/frontend.md` 기준) |
| defect-hunter | `defect-hunter` | 답이 틀리는 것 (결함 축 — ADR 0044) |
| root-cause-analyst | `root-cause-analyst` | 고장 원인 좁히기 (반응형) |
| docs-curator | `docs-curator` | 문서 SSOT 갱신 (`contracts.md` 제공자·`project.md`) |

**실기동 검증자는 로스터에 없다**. `runtime-verify` 는 Spring 전용이라 프론트에 설치되지 않는다 (ADR 0003·0008). 그 자리는 **기계 게이트**다: 판단 작업이 아니므로 에이전트를 띄우지 않고 **오케스트레이터가 직접 실행**해 종료 코드·출력을 기록한다. `fe-check`(정적)는 `06` 슬롯이고, 화면 실기동 `e2e-check`(ADR 0016, **Playwright 배선이 있는 프로젝트만**)는 `09` 슬롯이다. **판정기 실행은 graph-run 경유가 기본이다** (ADR 0038. 경유가 gate-runs.jsonl 적재를 겸한다. 인자는 `--` 뒤로 그대로. graph-run 이 없는 설치본이면 판정기 직접 호출로 폴백하고 그 사실을 보고에 적는다).

```bash
bash .claude/skills/graph-run/scripts/graph-run.sh fe-check --project=<프로젝트>   # 인자 있으면: -- --app=<앱>
bash .claude/skills/graph-run/scripts/graph-run.sh code-connect-check --project=<프로젝트>   # 매핑 파일 없으면 미실행(2) — 그대로 보고 (ADR 0028)
bash .claude/skills/graph-run/scripts/graph-run.sh e2e-check --project=<프로젝트> -- --keep   # 배선 없으면 미실행(2) — 그대로 보고
bash .claude/skills/e2e-check/scripts/render-shot.sh <프로젝트> --base=http://localhost:3311 --route=<경로>@<WxH>   # 6-3 Figma 대조 재료 (ADR 0027) — 노드가 아니라 직접 부른다
```

**열이 다 나오는 일은 없다.** 작업에 맞춰 고른다. 팀원이 많을수록 조율 오버헤드가 크고, 3명의 집중된 팀원이 5명의 산만한 팀원보다 낫기 때문이다.

| 작업 | 팀 |
|---|---|
| 문서 정리만 | docs-curator 단독 |
| **"안 되는데 왜?"** | root-cause-analyst 단독 → 원인 나오면 frontend-implementer 합류 |
| 코드 리뷰만 | docs-navigator + convention-auditor + **defect-hunter** (3인) + fe-check |
| **L3 목록에 걸리지 않는 소품 수정** (라벨·주석·문서 오타, 이미 있는 규칙대로의 수정 — 판정은 파일 수가 아니라 되돌리기 비용이다, `conventions/compliance.md` `## 경로 등급과 래칫`) | **팀을 짜지 않는다** — frontend-implementer 단독 호출 (이중 모드가 이 경우다). **UI 가 바뀌면 Figma 대조(6-3)는 생략되지 않고 호출자가 `design-comparer` 를 부른다** — 참조 고정·`render-shot.sh`·`.compare.png` 읽기를 호출자가 직접 한다 (ADR 0027) |
| 화면 한 벌 추가 / 도메인 연동 | navigator·naming·implementer·**comment-guardian**·auditor·**defect-hunter** (6인) + fe-check + UI 면 **design-comparer** |
| **계약 소비가 새로 생기거나 바뀜** (새 엔드포인트 소비·읽는 필드 변경) | 위 행 + **docs-curator** (조건부 — 구현자가 남긴 구조화 요청을 받아 `contracts.md` 소비 표를 고친다. 구현자는 이 문서를 직접 고치지 않는다. 소비 변경이 없으면 부르지 않는다) |
| **되돌리기 비싼 선택이 걸림** | 위 6인 + **solution-architect** |

`comment-guardian` 은 **코드를 새로 쓰거나 고치는 작업이면 부른다** (ADR 0048) — 구현자가 로스터에 있으면 함께 넣는 것이 기본이다. 예외는 코드가 안 바뀌는 실행(문서 정리·조회·원인 분석)과 생성기 산출물 그대로인 골격 추가(`/new-fe-domain` 단독 등 — 템플릿에는 주석 위반이 구조적으로 없다)다. 판정 기준의 SSOT 는 `claude_docs/conventions/comment.md` 이고, **주석을 늘리는 자리가 아니다** — 기본 행동은 제거다. 주석 처리된 권한 규칙은 fe-check 의 판정 입력이라 지우지 않는다 (보존 목록).

`defect-hunter` 는 **업무 로직이 새로 들어가거나 바뀐 작업에 부른다** — 계산·집계·상태 전이·캐시 무효화·조건 분기·낙관적 갱신이 걸린 자리다. 정적 규약만 바뀐 작업(경로 리터럴 정리, 토큰 치환, 문서 수정)에는 부르지 않는다. 판정 기준은 `claude_docs/conventions/review.md` §3 의 표이고, 그 표의 어느 행에도 해당하지 않으면 부를 이유가 없다. **`fe-check`·`e2e-check` 가 이 자리를 대신하지 않는다**. 게이트 6종이 전부 통과했는데 실결함 4종이 그 밖에 있던 실측이 이 자리를 만든 근거다 (ADR 0044, 제보 #57). **공허 단언(아무것도 단언하지 않는 `e2e/*.spec.ts`)은 이 에이전트의 등급 대상이 아니다** — 스펙 0016 으로 규약이 되어 `frontend.md` 공허 단언 방지 행이 규칙을 정했고, 판정은 `convention-auditor` 의 교차비교 15번이 한다. 발견하면 관찰만 넘긴다.

**등급을 밝히고, 내려가지 않는다** (`conventions/compliance.md` `## 경로 등급과 래칫`) — 이 표로 고른 구성과 그 근거를 첫 응답에 한 줄로 적는다(사용자가 작업 **전에** 반박할 기회다). 작업 도중 L3 목록(DB 스키마·공개 계약·이름·서비스 경계)에 걸리는 것이 드러나면 멈추고 알린 뒤 등급을 올린다. **반대 방향은 없다** — 팀으로 시작한 뒤 단독 호출로 내려가지 않는다. 낮춘 등급에서는 아키텍트 포함 판정·스펙 필요 판정·실기동 포함 판정이 아예 열리지 않는다.

`solution-architect` 는 **되돌리기 비싼 선택이 있을 때만** 부른다 — 상태를 어디 둘지(서버 캐시/로컬/URL), 계층 신설, 공유 컴포넌트 승격(`packages/*`), 계약 모양 협의. 판정 기준은 `claude_docs/decisions/README.md` 의 "언제 쓰나" 표다. 기존 규칙으로 다 풀리는 화면 추가에 부르면 느려지기만 한다.

`root-cause-analyst` 는 **다른 일곱과 트리거가 반대다.** 나머지는 변경을 만들 때 돌고, 이쪽은 이미 터진 뒤에 돈다. 프론트의 "조용한 고장"(목록이 비는데 통과, 폼이 제출되지 않는데 오류 없음)이 주 대상이다.

**이 오케스트레이터는 프론트 전용이다.** `--stack=backend` 설치에는 가지 않는다 — 백엔드는 `backend-dev-team` 이다.

**위 표는 초기 실행에서 팀을 짤 때만 쓴다.** 부분 재실행이면 Phase 0 의 매핑이 이긴다. 그쪽이 더 구체적이고, 이미 있는 산출물을 다시 만들 이유가 없기 때문이다. `01_docs_brief.md` 가 이미 있으면 `docs-navigator` 를 다시 부르지 않는다.
