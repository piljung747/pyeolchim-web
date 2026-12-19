---
name: fullstack-dev-team
description: "자연어 요청 하나를 페어 저장소(백엔드·프론트) 작업으로 잇는 풀스택 오케스트레이터. 스펙 분해, 계약·DB 스키마 확정, BE∥FE 병렬 구현(팀 스킬 위임), 기계 재수렴, 머지 계획까지 잇는다. 'API랑 화면 같이', '백엔드부터 프론트까지', '풀스택으로', '기능 하나를 끝까지', 화면과 서버가 함께 걸리는 기능 요청 시 사용할 것. FE 저장소에서 실행하며 페어 백엔드 등록(/link-backend)이 전제다."
---

# fullstack-dev-team — 풀스택 오케스트레이터

**실행 모드: 상위 오케스트레이터** — 스스로 구현하지 않는다. 스택 오케스트레이터
(`backend-dev-team`·`front-dev-team`)의 절차에 위임하고, 이 스킬은 **두 저장소를 잇는
순서와 재료**만 소유한다: 스펙 분해 → 슬라이스별로 (계약 확정 → 병렬 → 재수렴 → 머지 계획).

근거는 ADR 0014 다. 병렬의 축이 왜 "스택"이 아니라 "계약 확정 이후"인지, git 경계가
어디인지가 거기 적혀 있다 — 여기 복제하지 않는다.

## Phase 목차

절차 본문은 같은 디렉터리의 `references/` 에 절 단위로 나뉘어 있다 (ADR 0084). 각 파일은 아래 `언제 읽나` 시점에 Read 한다. `## 공통 규칙` 은 이 파일에 있고 모든 실행에 적용된다.

| 절 | 파일 | 언제 읽나 |
|---|---|---|
| 전제 (Phase 0 에서 확인) | [`references/phase-0-preconditions.md`](references/phase-0-preconditions.md) | 매 실행의 시작 |
| Phase 1: 스펙 | [`references/phase-1-spec.md`](references/phase-1-spec.md) | 요청을 슬라이스로 쪼개고 스펙을 쓸 때 |
| Phase 2: 계약·DB 스키마 확정 | [`references/phase-2-contract.md`](references/phase-2-contract.md) | 슬라이스마다 병렬 구현 전 |
| Phase 3: 격리 준비 | [`references/phase-3-isolation.md`](references/phase-3-isolation.md) | 슬라이스마다 워크트리가 필요한지 정할 때 |
| Phase 4: 병렬 구현 | [`references/phase-4-parallel.md`](references/phase-4-parallel.md) | 슬라이스마다 BE·FE 트랙을 띄울 때 |
| Phase 5: 재수렴 | [`references/phase-5-reconverge.md`](references/phase-5-reconverge.md) | 두 트랙이 끝난 뒤 기계 판정을 돌릴 때 |
| Phase 6: 종합 | [`references/phase-6-synthesis.md`](references/phase-6-synthesis.md) | 판정 뒤 머지 계획과 최종 보고를 쓸 때 |
| 에러 핸들링 | [`references/error-handling.md`](references/error-handling.md) | 전제 미충족·트랙 실패·게이트 어긋남이 났을 때 |

## 공통 규칙

### 중단 뒤 재개

사용량 한도·사용자 중단·세션 재시작 뒤에 작업을 다시 시작할 때 이 오케스트레이터는 다음을 지킨다 (이슈 #335).

1. 먼저 실행 중이거나 대기 중인 트랙과 서브에이전트가 있는지 확인한다.
2. 그런 트랙이나 서브에이전트가 있으면 `SendMessage` 로 이어 쓰거나, `TaskStop` 으로 멈춘 뒤 새로 띄운다. 둘 중 하나를 하기 전에는 같은 작업을 맡는 트랙을 새로 띄우지 않는다.
3. `git status` 만 보고 트랙이 멈췄다고 판단하지 않는다. 백그라운드 테스트를 기다리는 트랙은 파일을 바꾸지 않아도 살아 있다. 실측에서는 살아 있는 BE 트랙을 멈춘 것으로 보고 새 트랙을 띄워 두 트랙이 34분 동안 함께 돌았다.
4. 트랙이나 서브에이전트가 같은 빌드 디렉터리 충돌(예: "Another Gradle run … holds the build directories")을 보고하면 한쪽을 즉시 멈춘다.

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

자연어 요청 하나를 페어 저장소(백엔드·프론트) 작업으로 잇는 풀스택 오케스트레이터. 요청 분석 → 스펙 분해(수직 슬라이스마다 스펙 하나, BE 저장소) → 슬라이스별로 계약·DB 스키마 확정(직렬) → 저장소 단위 병렬 구현(backend-dev-team ∥ front-dev-team 위임) → 기계 재수렴(check·fe-check·contract-check·smoke·e2e-check) → 머지 계획 제시까지. 'API랑 화면 같이', '백엔드부터 프론트까지', '풀스택으로', '기능 하나를 끝까지', 화면과 서버가 함께 걸리는 기능 요청 시 사용할 것. FE 저장소에서 실행하며 페어 백엔드 등록(/link-backend)이 전제다. 한 스택만 걸리는 작업은 backend-dev-team 이나 front-dev-team 을 직접 쓴다 — 이 스킬은 두 저장소를 묶는 값이 있을 때만.
