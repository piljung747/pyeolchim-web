# 0084. 매 실행 읽히는 문서에 크기·행 길이 상한을 두고 경고하며, SKILL.md 는 절 단위 파일로 나눈다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-11-13 |
| 관련 | 스펙 0065, `conventions/compliance.md` `## 문서 크기와 행 길이`, `harness doc-size-check`, `docs-sync`, `docs-curator`, ADR 0011(판정기 계약)·0065(탐색 규율)·0073(용어사전 비고 상한)·0077(prose-check), 이슈 #337·#221 |

## 맥락

에이전트는 등록형 SSOT(`glossary.md`·`contracts.md`·`project.md`·`context.md`)와 오케스트레이터 SKILL.md 를 매 실행 읽는다. 그런데 이 문서들에는 크기 상한도, 넘었을 때 나누거나 보관하는 규칙도 없었다. 그래서 문서가 커지는 만큼 모든 실행의 읽기·편집 비용이 함께 커졌다(이슈 #337).

2026-11-13 실측은 다음과 같다.

- mnalist-server 의 `glossary.md` 는 1,342,076 B(최장 행 3,589 B, 2KB 초과 14행), `contracts.md` 는 1,050,059 B(최장 행 16,422 B, 2KB 초과 103행), `project.md` 는 298,999 B(최장 행 14,980 B), `context.md` 는 138,813 B 다. mnalist-web 의 `glossary.md` 는 899,729 B(최장 행 10,178 B), `contracts.md` 는 459,800 B(최장 행 7,564 B)다.
- mnalist-server 의 `contracts.md` 는 10월 1일 145KB 에서 지금 1,050KB 로, `glossary.md` 는 469KB 에서 1,342KB 로 커졌다(10월 28일 정점 1,628KB).
- 하네스 원본에서는 `front-dev-team` SKILL.md 54,801 B, `AGENTS.md` 48,486 B, `backend-dev-team` SKILL.md 40,214 B, `convention-audit` SKILL.md 35,730 B(최장 행 2,275 B), `conventions/frontend.md` 81,093 B, `fullstack-dev-team` SKILL.md 26,012 B 이고 나머지는 26KB 이하다.
- `fullstack-dev-team/SKILL.md` 133~134행의 트랙 표가 하위 SKILL.md 전체를 따르게 해서, 하위 트랙이 SKILL.md 를 통째로 읽는다. 설치본 세션 기록에서는 30KB 를 넘는 도구 출력이 persisted-output 으로 전환돼 다시 읽은 일이 100건 관측됐다.

선택지를 좁힌 제약은 다음과 같다.

- **도구의 한계가 행 길이를 정한다.** Read 도구는 2,000자를 넘는 행을 자르고, Bash 출력은 30KB 를 넘으면 저장본으로 전환된다. 용어사전 비고에는 이미 600자 상한이 있다(ADR 0073, `.claude/agents/naming-guardian.md:37`). 한글 600자는 약 1.8KB 다.
- **같은 SKILL.md 를 다른 작업이 지금 고치고 있다.** 분리를 지금 하면 그 작업과 충돌한다.
- **샤딩은 #221 이 따로 다룬다.** #221 은 머지 충돌 축이고, 이 결정은 읽기 비용 축이다. 샤딩 뒤에도 판정이 유효하려면 논리 문서가 아니라 물리 파일 단위로 재야 한다.
- **설치본은 이미 상한을 크게 넘는다.** 처음부터 막으면 모든 설치본의 CI 가 빨갛게 되고, 상시 실패하는 게이트는 무시된다(ADR 0019).

## 결정

1. **상한은 문서 유형별로 둔다.** 실행 문서(`.claude/skills/*/SKILL.md`·`.claude/skills/*/references/*.md`·`.claude/agents/*.md`·`claude_docs/conventions/*.md`·`AGENTS.md`)는 파일 48KB(49,152 B)·행 2KB(2,048 B)다. 등록형 SSOT 4종은 파일 256KB(262,144 B)·행 2KB 다. 크기는 UTF-8 바이트로 재고 행 길이에 줄끝 문자는 넣지 않는다. 판정은 물리 파일 단위로 하므로 #221 이 파일을 나눈 뒤에도 그대로 쓴다.
2. **판정기 `doc-size-check` 는 경고만 내고 종료 코드 0 으로 끝난다.** 미실행(대상 없음·판정할 문서 없음)은 2 이고 JSON 을 쓰지 않는다. `--json` 에는 파일과 넘는 행의 위치(`파일:줄`)를 싣는다. 노드 계약(`AGENTS.md` `## 노드 계약`)은 지키고, 종료 코드 1 은 쓰지 않는다. 설치본이 상한 아래로 내려오면 래칫으로 올릴 수 있다. 그때는 이번 변경이 늘린 행·파일만 1 로 막는 방식(ADR 0073 과 같은 선)을 쓴다. 엔진 커맨드(`.harness/commands/doc_size_check.py`)와 `docs-sync` 런처로 만들고, `graph.yaml` verifier 노드로 등록해 대상의 CI 게이트와 하네스 PR 게이트에 넣는다.
3. **등록형 SSOT 의 한 행에는 요약과 스펙·ADR 링크만 둔다.** 경위·근거·상세는 스펙·ADR 로 옮긴다. 넘었을 때의 처리(행 줄이기, 쓰이지 않는 행을 `claude_docs/archive/<파일명>` 으로 보관, 실행 문서의 절 단위 분할)는 `conventions/compliance.md` `## 문서 크기와 행 길이` 에 둔다. `docs-sync` 8단계와 `docs-curator` 작업 원칙이 그 절을 가리킨다.
4. **SKILL.md 는 절 단위 파일로 나눈다 (구현은 2단계).** SKILL.md 에는 머리 진입·Phase 목차·공통 규칙만 남기고, Phase 0~3 본문·에러 핸들링·테스트 시나리오를 그 스킬의 `references/` 파일로 옮긴다. `fullstack-dev-team` 의 트랙은 하위 SKILL.md 전체가 아니라 필요한 Phase 파일만 읽는다. 선례는 `dev-docs/references/` 다. 설치는 스킬 디렉터리를 통째로 복사하므로(`install.py:392-399`, `deploy.py:146-174`) `references/` 는 별도 배포 목록 없이 함께 간다. 이 결정의 구현은 같은 SKILL.md 를 고치는 작업이 끝난 뒤 2단계에서 한다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 모든 문서에 한 상한 (예: 48KB) | 등록형 SSOT 는 인벤토리라 행 수가 프로젝트 크기에 비례한다. 실행 문서 상한을 걸면 처음부터 모든 설치본이 상한을 넘어, 경고가 정보를 주지 못한다 |
| 처음부터 FAIL(종료 코드 1)로 막기 | 설치본 SSOT 가 이미 상한의 4~5배다. 모든 설치본의 CI 가 상시 실패하고, 상시 실패하는 게이트는 무시된다(ADR 0019). 줄이는 방법(결정 3)을 먼저 퍼뜨린 뒤 래칫으로 올린다 |
| 변경분(`--base`)만 판정 | 파일 크기는 누적의 결과라 한 번의 변경으로 넘지 않는다. 변경분만 보면 조금씩 커지는 문서를 영영 경고하지 않는다. 경고 전용이라 전체를 봐도 막는 일이 없다 |
| 행 상한을 글자 수(2,000자)로 | Read 도구의 절단은 글자 기준이지만, 컨텍스트 비용과 Bash 출력 한도는 바이트에 가깝다. 한글은 글자당 3바이트라 2,000자는 6KB 이고 비용을 막지 못한다. 바이트 2KB 는 용어사전 비고 600자 상한(약 1.8KB)과도 맞는다 |
| SKILL.md 분리를 이번에 함께 구현 | 같은 SKILL.md 를 다른 작업이 고치고 있어 충돌한다. selftest 의 SKILL.md grep 단언도 함께 바꿔야 해서 범위가 커진다 |
| SKILL.md 를 줄이는 대신 하위 트랙이 일부 행만 읽게 지시 | 줄 범위로 읽으라는 지시는 SKILL.md 가 고쳐질 때마다 낡는다. 파일 경계가 절 경계가 되면 읽을 단위가 고정된다 |
| 샤딩(#221)으로 함께 해결 | 샤딩은 머지 충돌을 줄이지만 한 행의 길이와 SKILL.md 본문 크기는 그대로 둔다. 축이 달라 따로 다룬다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (판정기·규약만 구현) | 판정기 커맨드·테스트·런처·graph 노드·selftest 케이스와 참조 문구 몇 줄을 지우면 된다. 경고 전용이라 막힌 작업이 없다 |
| SKILL.md 분리 후 | `references/` 파일을 SKILL.md 로 다시 합치고, 디렉터리 단위로 바꾼 selftest 단언과 fullstack 트랙 표를 되돌려야 한다 |
| 래칫으로 FAIL 을 켠 후 | 설치본 CI 가 이 판정기에 기대어 문서를 줄여 왔으므로, 끄면 다시 커져도 알리는 것이 없다 |

## 결과

- 반영한 문서: `conventions/compliance.md` `## 문서 크기와 행 길이`, `docs-sync` SKILL.md 8단계, `.claude/agents/docs-curator.md`, `.claude/rules/markdown.md`, `AGENTS.md` 스킬 번들 표, `.harness/README.md`, `harness_docs/04-COMMANDS.md`, `harness_docs/02-ARCHITECTURE.md`.
- 2단계(SKILL.md 분리, 2026-11-13) 결과: 본체는 `backend-dev-team` 41,627 B → 6,478 B, `front-dev-team` 56,165 B → 7,230 B, `fullstack-dev-team` 27,227 B → 4,004 B 다. BE·FE 는 `references/` 에 `phase-0-context`·`phase-1-team`·`phase-2-workflow`·`phase-3-synthesis`·`data-handoff`·`error-handling`·`test-scenarios` 일곱 파일(가장 큰 것은 FE `phase-1-team.md` 15,735 B)을, fullstack 은 `phase-0-preconditions`~`phase-6-synthesis` 와 `error-handling` 여덟 파일을 둔다. 문장은 옮기기만 했고, 분리 전(커밋 4dc68c2)과 분리 후의 비공백 줄 집합을 비교해 빠지거나 바뀐 줄이 없음을 확인했다. 더한 줄은 목차·링크·위치 안내뿐이다. 모든 실행에 적용되는 `### 1-1. 실행 경로 판정`(BE·FE)과 `### 중단 뒤 재개`(세 스킬)는 본체 `## 공통 규칙` 에 남겼다. BE·FE 목차의 `하위 트랙` 열이 풀스택 하위 트랙이 읽을 파일을 정하고(테스트 시나리오만 읽지 않는다), fullstack Phase 4 트랙 표가 그 열을 가리킨다. selftest 의 문구 단언은 `skill_body` 헬퍼로 스킬 디렉터리 단위로 판정하고, ⑮-2b-2b 가 설치본의 `references/` 실존·목차 링크 일치·본체 상한을 본다. `.cursor/skills/{backend,front}-dev-team`·`AGENTS.md` 도구 표·`harness_docs/` 의 참조도 새 경로로 고쳤다. `integrity-check` 는 재설치 재현의 manifest 로 대조하므로 새 파일을 따로 등록하지 않는다.
- 2단계(SKILL.md 분리)에서 바꿔야 했던 것: selftest 가 SKILL.md 본문을 grep 하는 단언(예: 이번 변경 전 기준 `selftest-harness.sh` 1529, 3072-3078, 3236-3239, 3520-3524, 3646-3652, 3910-3914, 6419, 6657, 7278-7284, 7523행. 이번 변경이 1468행 뒤에 30행을 더해 그 뒤 줄 번호는 30씩 밀렸다)은 파일이 아니라 스킬 디렉터리 단위로 판정하게 바꾼다(`grep -rq … "$d/.claude/skills/<스킬>/"`). 그러지 않으면 문구를 `references/` 로 옮기는 순간 단언이 거짓 실패한다. `fullstack-dev-team/SKILL.md` 133~134행 트랙 표도 Phase 파일을 가리키게 고친다.
- 이 결정 때문에 **할 수 없게 된 것**: 경고 없이 등록형 SSOT 행에 상세 경위를 쌓는 것. 경고는 막지 않지만 `docs-sync`·`docs-curator` 가 같은 작업에서 줄이도록 지시받는다.
- 이 결정이 **미루는 것**: FAIL 래칫으로 올리는 시점, 샤딩(#221). `references/` 파일은 `doc-size-check` 부류 밖이라 크기를 재지 않는다.

## 확정하지 않은 것

- 래칫 시점: 설치본 실측에서 등록형 SSOT 의 2KB 초과 행이 얼마나 줄어드는지 보고 정한다 / 2단계 이후 FLEET 실측 때 재검토한다.
