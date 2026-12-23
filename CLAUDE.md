# Claude Code 진입점

프로젝트 AI 지시문은 `AGENTS.md`를 SSOT로 둔다.
작업 시작 시 `AGENTS.md`를 읽고 그 지시를 따른다.

상세 규칙·예제 코드는 `claude_docs/`에만 둔다. 이 파일에 복제하지 않는다.

**전제:** 어떤 작업이든 `claude_docs/project.md`를 먼저 읽어 `{TOKEN}`을 실제 값으로 해석한다.

**도구 호출 인자 인코딩:** Always write Korean (and other non-ASCII) strings in tool-call parameters as literal UTF-8; never as `\uXXXX` unicode escapes.


## 하네스: 프론트엔드 (React + TanStack Query)

**목표:** `claude_docs/` SSOT를 런타임 참조해 컨벤션·네이밍·플레이북을 강제하는 10인 로스터(문서·설계·네이밍·구현·대조·주석·감사·결함·원인분석·문서반영)에서 작업에 맞는 팀을 구성해 프론트 작업을 수행한다. 실기동 자리는 `fe-check`·`e2e-check`(화면 실기동 — Playwright 배선 프로젝트, ADR 0016) 기계 게이트가 맡는다 (ADR 0008).

**트리거:** 신규 화면 추가, 도메인 연동, 폼·검증 추가, 권한 라우트 등록, 계약 변경 대응, 프론트 컨벤션 리뷰, 결함 리뷰, 디자인 대조('디자인 비교해줘', '시안 대조', 'Figma 랑 비교', '반응형 디자인 비교해줘') 요청 시 `front-dev-team` 스킬을 사용하라. 단순 조회·개념 질문은 직접 응답, 이미 있는 규칙대로의 소품 수정은 `frontend-implementer` 단독 호출로 충분하다. 다만 **DB 스키마·공개 계약·이름·서비스 경계가 걸리면 파일 하나여도 팀 경로다** (`conventions/compliance.md` `## 경로 등급과 래칫`) — 판정은 파일 수가 아니라 되돌리기 비용이고, 애매하면 L2 단독 호출로 시작하고, 작업 중 L3 목록에 걸리는 것이 드러나면 멈추고 알린 뒤 L3 로 올린다.
**프론트 구현·e2e spec 작성을 마치기 전, 그리고 '타입 검사·빌드 확인' 요청 시 `fe-build-check` 스킬을 쓴다** — 빌드 환경변수, 막히지 않는 Bash 형태, `fe-check` 선행, `git diff` 재독, 미실행 보고 절차가 거기 있다.
**페어 백엔드(`../be`)가 걸린 작업에서는 백엔드로 `cd` 하지 않는다** — 세션의 작업 디렉터리가 be 에 남아 뒤의 프론트 검사가 깨진다. BE 시험은 `bash .claude/skills/fe-build-check/scripts/build-check.sh . --be ../be --module <모듈>` 한 번으로 프론트 검사와 함께 돈다.

**UI 작업의 끝은 Figma↔스크린샷 대조다** (ADR 0027) — 팀·단독 호출·직접 수정 어느 경로든 UI 가 바뀌었으면 `render-shot.sh` 로 프레임 viewport 스크린샷을 만들어 Figma 참조와 비교(`design-comparer` 가 `.compare.png` 와 `.hints/` 크롭을 읽는다)하고 남은 차이를 적은 뒤에야 완료다. 비교 없이 "완료"라 적지 않는다. 최종 판정은 사람이다.

## 하네스: 풀스택 (페어 백엔드 등록 시)

**목표:** 자연어 기능 요청 하나를 스펙(BE 저장소) → 계약·스키마 확정(직렬) → BE∥FE 저장소 병렬(스택 팀 위임) → 기계 재수렴 → 머지 계획으로 잇는다. 커밋·머지·푸시는 사람이다 (ADR 0014).

**트리거:** 서버 API·DB 와 화면이 **함께** 걸리는 기능 요청('API랑 화면 같이', '백엔드부터 프론트까지', '기능 하나를 끝까지') 시 `fullstack-dev-team` 스킬을 사용하라. `project.md` 의 `페어 백엔드` 절(`/link-backend`)이 전제다. 한 스택만 걸리면 해당 팀 스킬을 직접 쓴다.
**새 테이블 DDL 을 손으로 쓰면 감사 컬럼 둘을 반드시 넣는다** — `register_dtm`·`update_dtm`(`ON UPDATE CURRENT_TIMESTAMP` 는 `update_dtm` 에만), 수정하지 않는 테이블도 넣는다(`conventions/persistence.md` `### 감사 컬럼`). 생성기(`add-api`)는 자동으로 넣지만 손으로 쓴 DDL 은 판정기가 잡지 않는다.
**`@Transactional` 은 쓰기 메서드에만 둔다** — 조회 메서드와 클래스에는 두지 않는다(`readOnly = true` 도 쓰지 않는다). 새로 짤 때뿐 아니라 기존 코드를 검토·수정할 때도 이 자리를 확인한다(`conventions/persistence.md`). 판정기가 잡지 않는다.

## 하네스: 개발 산출물

**목표:** 코드에서 ERD(HTML 캔버스)·테이블명세서·API명세서·시퀀스다이어그램·용어사전·비즈니스 에러 코드 정의서·배치 작업 명세서·로그 및 모니터링 명세서·외부시스템 연동 명세서·형상관리 및 배포 명세서·환경설정 명세서·소프트웨어 구성도를 만들고, 구현과 문서의 어긋남을 매번 판정한다 (ADR 0081). 생성은 엔진 `harness dev-docs` 가 하고, 업무 흐름 확정·판정 분류만 `dev-docs-analyst` 가 맡는다.

**트리거:** '개발 산출물 생성', '테이블명세서·API명세서·시퀀스다이어그램 만들어줘', '용어사전·에러 코드 정의서 만들어줘', '배치·모니터링·외부연동·배포·환경설정 명세서 만들어줘', '소프트웨어 구성도', 'ERD 갱신', '변경분만 문서 갱신', '산출물과 구현 비교' 요청 시 `dev-docs` 스킬을 사용하라. ERD 의 관계 안내 문구는 생성 전에 사람에게 묻는다.

## 하네스: 보안 검사

**목표:** Spring Boot·Next.js 애플리케이션 코드를 Semgrep·Gitleaks·Trivy 와 하네스 보안 규칙으로 검사해 PASS·WARN·FAIL·NOT_RUN 으로 판정한다 (ADR 0082). 탐지의 판정은 리뷰어가 제안하고 사람이 판정 대장에 확정하며, 수정은 사람이 승인한 항목만 한다.

**트리거:** '보안 검사해줘', '취약점 검사', '시크릿 검사', '의존성 취약점', '보안 탐지 판정해줘', '오탐 정리', '취약점 고쳐줘', '수정한 취약점 재검증' 요청 시 `security-audit` 스킬을 사용하라. 팀 오케스트레이터는 Phase 3 에서 `security-check` 만 돌리고, FAIL·WARN 이면 이 스킬을 제안만 한다.

**변경 이력:**

| 날짜 | 변경 요약 |
|------|----------|
| 2026-12-19 | 하네스 설치 — develop 기준 | `claude_docs/`, `.claude/`, `.cursor/`, `AGENTS.md`, `libs/du-nbiz-java-common-*.jar` | 공통 하네스 이관 |
| 2026-12-23 | 하네스 갱신 — v1.49.0 → v1.51.0 (`fd2baa75`). 산출물 품질 검증 스킬 `ai-slop-review` 추가, `fe-check`·계약 대조 오탐 수정, 로그인 복귀 경로·매퍼 SQL 로그 규약 추가 |
