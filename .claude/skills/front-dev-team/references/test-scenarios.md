<!-- `front-dev-team` 절차의 한 절이다. 목차와 공통 규칙은 `../SKILL.md` 에 있다 (ADR 0084). -->

## 테스트 시나리오

아래 구체명(도메인·필드)은 **어느 프로젝트에도 해당하지 않는 가짜 값**이다. 흐름을 보여주려고 지어냈다. 작업 중인 프로젝트의 실태는 `project.md`에서 읽는다.

**정상 흐름 — notice 도메인 화면 한 벌 (4인 + fe-check)**
1. docs-navigator + naming-guardian **동시 시작**
   - docs-navigator: `project.md` + `conventions/frontend.md` + `playbooks/fe-add-screen.md` + `contracts.md` 로드 → 브리프에 레이아웃(단일 앱/모노레포)·패키지 매니저 기록
   - naming-guardian: `notice`(공지, 등록됨) OK, API 경로 단복수(`/v1/notices`) 판정
2. frontend-implementer: 서비스 계층은 생성기(`/new-fe-domain`)로, 화면은 playbook 3 대로 content/view 분리, 라우트·권한 등록 (메뉴 ID 미상이면 미등록 + 보고)
3. convention-auditor: 계층 의미·상태 위치·라벨 위치 검수 ∥ 오케스트레이터: fe-check 실행 → `06` 기록
4. docs-curator: `contracts.md` 제공자 열 확인 — `미확인`이면 확인 요청을 최종 보고에 올림

**에러 흐름 A — 계약 미확인인 채 폼 전선 포맷이 걸림**
1. frontend-implementer: `expireDtm` 전선 포맷(datetime-local 원형 vs ISO)을 확인할 수단이 없음을 보고
2. 오케스트레이터: **추측으로 채우지 않고** 사용자에게 올림. 진행 지시가 오면 "원형 전달 + 추측 명시"로 구현하고 최종 보고의 가정 항목에 기재

**에러 흐름 B — 감사는 통과했는데 fe-check 가 실패**
1. frontend-implementer: 새 화면 + 라우트 등록 (메뉴 ID 는 서버 권한 맵에 있어 정상 등록)
2. convention-auditor: 위반 0
3. fe-check: 계약 경계 FAIL — 새 단건 경로가 `contracts.md` 에 미등록
4. 오케스트레이터: 결함이다 → `docs-curator` 등록(계약 표) + 재실행으로 통과 확인. 감사가 왜 못 잡았는지는 묻지 않는다 — 그 항목은 기계 담당이 맞다
