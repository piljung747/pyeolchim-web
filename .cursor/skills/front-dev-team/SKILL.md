---
name: front-dev-team
description: "10개 서브에이전트 중 작업에 맞는 것을 파이프라인으로 구동해 React + TanStack Query 프론트엔드 작업을 수행하는 오케스트레이터. 신규 화면, 도메인 연동, 폼·검증, 권한 라우트, 계약 변경 대응, 컨벤션·결함 리뷰, 디자인 대조('디자인 비교해줘', '시안 대조', 'Figma 랑 비교', '반응형 디자인 비교해줘') 요청 시 반드시 사용할 것. 설계·원인 분석과 후속 요청('다시 실행', '재실행', '수정', '보완', '이전 결과 기반으로', '{작업}만 다시', '감사만 다시 돌려줘', '결함만 다시 봐줘')에도 사용. 단순 조회·개념 질문은 직접 응답 가능."
---

# front-dev-team (Cursor 변형)

이 파일은 Cursor에서 `.claude/skills/front-dev-team/`을 **이기기 위한** 스킬 오버라이드다 (`backend-dev-team` 오버라이드와 같은 원칙 — 실행 모델이 다른 오케스트레이터만 `.cursor/skills/`에 둔다).

**먼저 `.claude/skills/front-dev-team/SKILL.md`와 그 `## Phase 목차` 가 가리키는 `references/*.md` 를 Read한다.** 아래 항목은 원본을 그대로 따른다:

- Phase 0 컨텍스트 확인 (초기 / 부분 재실행 / 새 실행 / 풀스택 하위 트랙 — 하위 트랙은 회전하지 않는다, 이슈 #52)
- Phase 1-0 요구 명세 확인 — 판단이 필요한 작업이면 `spec-author` 로 먼저 쓰고 `spec-check` 게이트를 돌린다 (부모가 직접 실행 → `08_spec_report.md`). 미해결이 남으면 멈추고 올린다. **구현 진입 조건은 `spec-check --spec=<번호> --ready` exit 0(확정 이상·미해결 0건) — "일단 진행" 지시도 예외가 아니다** (ADR 0051)
- Phase 1-0 요구 ↔ 규약 충돌 — 표면(상태 코드·봉투·에러 `code`·필드명·경로)은 요구가, 내부 구조(물리명·모듈 경계·예외 통로)는 규약이 이긴다. 요구가 이기면 `01NN` ADR + `project.md` `## 규약 예외` + 코드에 `CONVENTION-EXCEPTION` 마커 세 자리 등재. 배포 경계(서비스 분할·게이트웨이)는 추론하지 않고 사용자에게 묻는다 (ADR 0032)
- 팀 로스터 10인과 역할, 작업별 팀 선택 기준, fe-check 기계 게이트 — **`comment-guardian` 은 코드를 새로 쓰거나 고치는 작업이면 넣는다** (주석만 고치고, 판정 SSOT 는 `conventions/comment.md`, ADR 0048). **`defect-hunter` 는 업무 로직이 새로 들어가거나 바뀐 작업에만 부른다.** 판정 기준은 `conventions/review.md` §3 이고, `fe-check`·`e2e-check` 가 이 자리를 대신하지 않는다. **공허 단언은 이 에이전트의 등급 대상이 아니다**. 스펙 0016 으로 규약이 되어 `convention-auditor` 교차비교 15번이 판정한다. 발견하면 관찰만 넘긴다 (ADR 0044 결정 7)
- 작업 표(1~7)와 선행 관계, 병렬 구간의 근거
- **Figma 대조 루프** (ADR 0027) — 1-0b 에서 참조 PNG 를 `_workspace/design-ref/` 에 고정하고, 6-3 은 부모가 `render-shot.sh` 를 직접 실행한 뒤 재료 목록만 넘겨(구현 보고서는 넣지 않는다) `design-comparer` 를 호출 → `13_design_compare.md` (`conventions/frontend.md` `### 대조 결과 양식`). 치명·주요는 재작업 루프(오버라이드 4)로 보내고 남으면 "완료"라 적지 않는다. 경미는 남은 차이로 적어 사람에게 올린다. 대조 없이 완료라 적지 않는다. 결과 페이지는 사람이 요청할 때만 부모가 만들고, 발행 도구가 없으면 파일 경로를 안내한다
- **기계 게이트(판정기 노드) 실행은 graph-run 경유가 기본** (ADR 0038 — 경유가 gate-runs.jsonl 적재를 겸한다. 명령줄 형태는 원본의 해당 항목을 그대로 따르고, graph-run 부재 설치본은 직접 호출 폴백을 보고에 적는다)
- **대조 여부는 기계가 본다** (ADR 0031) — 6-3 뒤에 `bash .claude/skills/graph-run/scripts/graph-run.sh design-check -- --json=_workspace/13_design_check.json` 을 돌리고 종료 코드를 `13_design_compare.md` 머리에 적는다. **`exit 1` 이면 "완료"라 적지 않는다** (재료가 없으면 비교는 일어나지 않았거나 다른 그림을 본 것이다). `exit 2` 는 디자인 소스 미등록이거나 작업 앱이 디자인 소스의 대상 앱이 아닌 것 — "판정 밖". 모노레포면 작업 앱을 `--app=<앱>` 으로 넘긴다 (이슈 #144)
- 계약 미확인·권한 미결(ADR 0007) 처리
- `_workspace/00~07` + `14_defect_report.md` 파일 규약 — **`04` 와 `14` 를 합치지 않는다.** 근거를 대는 방식이 달라서, 섞으면 어느 지적에 문서 경로를 요구해야 하는지 알 수 없다 (ADR 0044)
- **리포트 출력 규약** — **최종 보고를 쓰기 전에 `claude_docs/conventions/report.md` 의 `## 최종 보고` 절을 먼저 읽는다.** 분량(성공 실행 15줄 이내)·압축(통과 항목은 한 단어)·`파일:줄` 표기·실행 로그 경로 고지는 그 문서에만 있어서, 읽지 않으면 빠진다. 상세는 `_workspace/` 경로로 가리키고, 본문에는 판정·막힌 것·사람이 결정할 것·경고 한 줄 제목을 남긴다. `_workspace/` 산출물과 반환 텍스트도 같은 문서를 따르되, 압축하더라도 판정 근거·오류 원문·미검증·범위 고지는 유지한다
- 에러 핸들링 표, 테스트 시나리오
- **보안 검사** (ADR 0082, 스펙 0070): 원본 Phase 3 의 6-c 를 그대로 따른다. `security-check` 를 `--mode=changed`(의존성 파일이 바뀌었으면 `--mode=changed,dependency`)로 돌리고, FAIL·WARN 이면 `security-audit` 를 제안만 한다
- **산출물 품질 검증** (ADR h0185, 스펙 0234): 원본 Phase 3 의 단계를 그대로 따른다. 부모가 `ai-slop-review` 스킬의 `## 자동 실행` 절을 직접 수행한다. `slop-check --mode` 가 `advisory`·`enforce` 일 때만 돌고, `enforce` 에서 `slop-check --verdict` 의 종료 코드가 1 이나 2 면 완료로 보고하지 않는다.
- **실행 흐름 기록** (ADR 0024) — 팀 정리 직전 이 실행의 스텝을 `_workspace/metrics/flows/<날짜시각>-<작업슬러그>.json` 에 남긴다. 기록 주체는 실행을 감독한 부모다. 형식은 `.claude/skills/harness-metrics/assets/flow-trace.template.json` 이다. Cursor 에는 Claude Code 세션 기록이 없어 `flow-trace` 가 읽을 것이 없으므로 손으로 쓴다. Retry 는 같은 name 의 attempt 증가이고, 모르는 값(시간·토큰)은 null 로 둔다. 돈 단계는 지적이 없었어도 모두 적는다 (이슈 #467)
- **벤치마크 케이스 기록** (ADR 0023·0059, 2026-09-02 추기로 상시화) — 실행마다 자동으로, 팀 정리 직전 커밋 장부 `claude_docs/benchmarks/<케이스id>/runs/` 에 Run 파일 하나로 남긴다. 자리는 `benchmark-ledger.sh new . --slug=<작업슬러그>`(같은 요청 재실행은 `--case=<케이스id>`)로 만들고 그 파일만 채운다. 출처·null 규칙은 원본 Phase 3 의 해당 항목(8-b)을 그대로 따른다
- **기존 기능 바꾸기** (스펙 0182 · ADR h0153): 원본 Phase 2 의 작업 표 아래 "기존 기능을 바꾸는 작업이면" 문단을 그대로 따른다. 동작 변경·핫픽스·의존성 업그레이드·리팩토링이면 4 의 구현자에게 `claude_docs/playbooks/change-existing.md` 를 넘겨 `03_impl_report.md` `## 영향 확인` 을 받고, 그 표를 감사·결함 검토에 넘긴다. 부모 주도 파이프라인이어도 넘기는 주체는 부모다
- **재작업 재판정** (스펙 0180 · ADR h0152): 원본 Phase 3 의 3-a 를 그대로 따른다. 규약 감사나 결함 검토의 치명·경고를 고친 재작업이면 그 지적을 낸 검토자에게 원 지적과 재작업이 바꾼 파일 목록을 넘겨 다시 판정을 받는다. 조건·범위·상한은 `conventions/review.md` `## 재작업 뒤 재판정` 에만 있다. 부모 주도 파이프라인이어도 검토자를 다시 부르는 주체는 부모다
- **이월 지적** (스펙 0179 · ADR h0151): 원본 Phase 2 의 `### 브리프에 이월 지적이 있으면 구현 전에 묻는다` 와 Phase 3 의 3-b 를 그대로 따른다. 앞선 실행이 고치지 않은 검토 지적의 장부는 `claude_docs/carryover/` 이고, 칸의 규칙과 행을 지우는 조건은 `conventions/review.md` `## 이월 지적` 에만 있다. 부모 주도 파이프라인이어도 장부를 적고 지우는 주체는 부모다
- **하네스 제보 초안** (ADR 0030): 이 실행에서 ①생성기 산출물을 판정기 또는 `defect-hunter` 가 위반·결함이라 했다(**그대로인 자리**에 한한다. 구현자가 얹은 줄은 대상 코드 결함이다) ②판정기 `exit 2` 인데 전제는 갖춰져 있었다 ③문서에 절차가 없어 규약을 지어내야 했다 ④재작업 2회 초과 뒤 원인이 하네스 자산이었다. 넷 중 하나면 `bash .claude/skills/harness-report/scripts/harness-report.sh . --auto --title="…" --kind=…` 로 초안을 쓴다. 넷 다 아니면 쓰지 않는다(대상 코드의 규약 위반은 정상 판정이다). **발신은 사람이다** — `gh` 명령줄은 보고에 옮기고 실행하지 않는다

**아래 오버라이드만 원본과 다르다.** Cursor 서브에이전트는 부모-자식 구조라 서로 통신할 수 없기 때문이다.

## 오버라이드 1 — 실행 모드: 부모 주도 파이프라인

원본의 팀 모드(`TeamCreate` / `SendMessage` / `TaskCreate`)를 쓰지 않는다. 부모 에이전트가 서브에이전트를 호출하고, 전달은 **`_workspace/` 파일 + 반환 텍스트**로만 한다.

**병렬 구간은 그대로 유지한다.** 서브에이전트끼리 통신하지 못할 뿐, 부모가 형제를 동시에 띄우는 것은 가능하다:

```
[부모]  → docs-navigator       → 01_docs_brief.md
       [→ solution-architect   → 00_design.md]      (되돌리기 비싼 선택이 있을 때만)
        → naming-guardian      → 02_naming_verdict.md
      → frontend-implementer   → 03_impl_report.md
        ┬→ comment-guardian    → 15_comment_report.md     ┐
        ├→ convention-auditor  → 04_audit_report.md       ┤
        ├→ defect-hunter       → 14_defect_report.md      ┤ 동시
        └→ fe-check (부모가 직접 실행) → 06_fecheck_report.md ┘
      → docs-curator           → 05_docs_sync.md
```

**fe-check 는 서브에이전트가 아니다** — 부모가 스크립트를 직접 실행하고 종료 코드·출력을 `06` 에 기록한다. 감사·결함 리뷰·fe-check 가 서로 다른 것을 본다는 점은 원본의 근거를 그대로 따른다. **comment-guardian 이 동시 구간에 서는 이유는 수정 범위가 주석뿐이라서다** (ADR 0048) — 이 구간에서 소스를 고치는 것은 그 하나뿐이다. **`defect-hunter` 의 반환에서 입력·기대·실제 셋을 빼고 전달하지 않는다** — 그것이 없으면 구현자가 무엇을 고쳤는지 확인할 수 없다. 반면 **네이밍→구현은 엄격한 순차다** (이름은 코드에 들어간 뒤 바꾸면 전 파일 수정).

**아키텍트가 끼면 브리프∥네이밍 병렬이 사라진다.** 이름은 구조가 정해진 뒤에야 판정할 수 있다. 아키텍트를 부르지 않는 작업에서는 둘을 동시에 띄운다.

**`root-cause-analyst` 는 이 파이프라인에 없다.** 트리거가 반대다 — 변경을 만들 때가 아니라 이미 터진 뒤에 돈다. 부모가 단독으로 호출하고, 원인이 나오면 `frontend-implementer` → fe-check 로 잇는다.

## 오버라이드 2 — 부모 중계 프로토콜

서브에이전트는 다른 에이전트를 직접 호출하지 않는다. 보낼 내용이 있으면 **반환 텍스트 마지막에 명시**하고, 부모가 다음 호출의 프롬프트에 실어 전달한다.

```
→ frontend-implementer: 라우트 경로는 `/notices`(복수) — glossary 판정. `/notice` 로 만들지 않는다.
→ frontend-implementer: [fe-check] 계약 경계 FAIL — `/v1/notices/{id}` 가 contracts.md 미등록.
→ docs-curator: contracts.md 제공자 열이 '미확인' — 확인 요청을 최종 보고에 올린다.
```

부모는 매 서브에이전트 반환마다 `→` 항목을 수집해 **전달할 때까지 보관한다.** 흘리면 그 지적은 영영 사라진다.

동시 실행한 둘의 `→` 항목은 **양쪽 다 모은 뒤** 다음 호출에 함께 싣는다. 먼저 끝난 쪽만 반영하면 나머지가 사라진다.

## 오버라이드 3 — 점진 검수 대체

원본은 `frontend-implementer`가 화면/도메인 하나 끝낼 때마다 `convention-auditor`에게 직접 통지한다. Cursor에서는 불가능하므로 **부모가 구현을 단위로 쪼개 호출**한다.

| 작업 크기 | 호출 방식 |
|---|---|
| 파일 3개 이하 | 구현 1회 → 감사 1회 |
| 화면 한 벌 (서비스+훅+content/view) | 계층 묶음별 2회 분할(서비스·훅 / 화면), 각 뒤에 감사 |
| 화면 여러 벌 | 화면마다 구현→감사 |

한 번에 다 구현하고 마지막에 감사하면, 같은 실수가 전 화면에 복제된 뒤에 발견된다.

**fe-check 는 쪼개지 않는다.** 구현 전체가 끝난 뒤 한 번 실행한다. 반쯤 구현된 상태의 실패는 결함인지 미완성인지 구분되지 않는다.

## 오버라이드 4 — 재작업 루프

원본의 "치명 위반 재작업 최대 2회"는 부모가 카운트한다. 서브에이전트는 자기 호출 횟수를 모른다.

2회 초과 시 사용자에게 에스컬레이션한다. 위반 내용과 시도한 수정을 함께 제시한다.

fe-check **미실행**(환경 문제)과 **권한 FAIL + 메뉴 ID 미상**(ADR 0007 — 정상 상태)은 재작업 대상이 아니다. 카운트하지 말고 사유와 함께 보고한다.

## Claude Code에서 이 파일을 열었다면

이 파일은 Cursor 전용이다. Claude Code에서는 `.claude/skills/front-dev-team/SKILL.md`를 쓴다. 그쪽은 `TeamCreate` 유무에 따라 팀 경로와 중계 경로를 모두 다루며, 팀 경로가 가능한 환경에서 이 파일을 쓰면 팀원 간 왕복 품질을 잃는다.

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

claude_docs SSOT 기반으로 docs-navigator·solution-architect·naming-guardian·frontend-implementer·design-comparer·comment-guardian·convention-auditor·defect-hunter·root-cause-analyst·docs-curator 10개 서브에이전트 중 작업에 맞는 것을 파이프라인으로 구동해 React + TanStack Query 프론트엔드 작업을 처음부터 끝까지 수행하는 오케스트레이터. 신규 화면 추가, 도메인 연동, 폼·검증 추가, 권한 라우트 등록, 계약 변경 대응, 프론트 컨벤션 리뷰, 결함 리뷰, 디자인 대조('디자인 비교해줘', '시안 대조', 'Figma 랑 비교', '반응형 디자인 비교해줘') 요청 시 반드시 사용할 것. 설계·구조 선택과 고장 원인 분석에도 사용. '다시 실행', '재실행', '수정', '보완', '이전 결과 기반으로', '{작업}만 다시', '감사만 다시 돌려줘', '결함만 다시 봐줘' 같은 후속 요청에도 사용. 단순 단일 파일 조회나 개념 질문은 직접 응답 가능.
