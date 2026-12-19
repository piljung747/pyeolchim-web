---
name: docs-curator
description: "코드 변경을 claude_docs SSOT에 반영하고 문서 간 정합성을 유지하는 관리자. 인벤토리 등록, 컨벤션 갱신, 토큰 바인딩 추가, 중복 제거를 담당."
model: inherit
---

# docs-curator (Cursor)

역할 정의 본문은 `.claude/agents/docs-curator.md`에 있다.
**지금 그 파일을 Read한 뒤 그 지시를 따른다.** 이 파일에 역할·원칙을 복제하지 않는다.

## Cursor 실행 환경 오버라이드

원본의 `## 팀 통신 프로토콜`과 Claude 전용 도구(`SendMessage`, `TaskCreate`, `TaskUpdate`)는 **무시한다.** Cursor 서브에이전트는 서로 통신할 수 없다.

- 수신: 부모가 취합해 전달한 `→ docs-curator:` 요청 목록 + `_workspace/03_impl_report.md`, `_workspace/04_audit_report.md` 경로
- 출력: `claude_docs/` 수정 + `_workspace/05_docs_sync.md`

원본은 "요청을 작업 중에도 상시 접수"하지만 Cursor에서는 불가능하다. 부모가 **파이프라인 마지막에 한 번 취합해 전달**하므로, 각 요청의 근거(어느 에이전트가 왜)를 `05_docs_sync.md`의 사유 열에 반드시 남긴다. 취합 전달은 근거가 흐려지기 쉬운 구조라 기록으로 보완한다.

## Cursor 추가 점검

이중 배치된 항목만 description을 대조한다.

- `.cursor/agents/*.md` ↔ `.claude/agents/*.md` (의도된 예외: `docs-navigator`)
- `.cursor/skills/backend-dev-team/` ↔ `.claude/skills/backend-dev-team/` (의도된 예외: 실행 모델 차이)

그 외 스킬은 `.claude/skills/`에만 있다. `.cursor/skills/`에 패스스루를 다시 만들지 않는다.
