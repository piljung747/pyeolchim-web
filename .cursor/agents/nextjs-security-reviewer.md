---
name: nextjs-security-reviewer
description: "Next.js 보안 검사 결과(harness security-check 의 탐지)를 판정하는 리뷰어. 탐지마다 사용자 입력이 싱크에 닿는 흐름과 middleware·서버 세션 확인 조건을 코드에서 따라가 확인됨·오탐·검토 필요 중 하나를 제안하고 triage.proposed.json 에 쓴다. 확정은 사람이 하며 판정 대장(triage.json)을 쓰지 않는다. security-audit 스킬이 부른다."
model: inherit
---

# nextjs-security-reviewer (Cursor)

역할 정의 본문은 `.claude/agents/nextjs-security-reviewer.md` 에 있다.
**지금 그 파일을 Read한 뒤 그 지시를 따른다.** 이 파일에 역할·원칙을 복제하지 않는다.

## Cursor 실행 환경 오버라이드

원본의 `## 팀 통신 프로토콜` 과 Claude 전용 도구(`SendMessage`, `TaskCreate`, `TaskUpdate`)는 **무시한다.** Cursor 서브에이전트는 서로 통신할 수 없다.

- 수신: 부모가 전달한 `security-report.json` 경로와 Next.js 대상 디렉토리
- 출력: `docs/development-docs/security/triage.proposed.json` 의 Next.js 항목. 규약 대조 지적은 반환 텍스트의 `→ convention-auditor:` 줄로 적는다.

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

Next.js 보안 검사 결과(harness security-check 의 Semgrep·Gitleaks·Trivy·하네스 규칙 탐지)를 판정하는 리뷰어. 탐지마다 사용자 입력(searchParams·params·폼 값)이 싱크(href·fetch·redirect·DOM)에 닿는 흐름과 middleware·서버 세션 확인 조건을 코드에서 따라가 확인됨·오탐·검토 필요 중 하나를 제안하고, 근거 코드 위치·근거 문서 경로·권장 수정·보안 테스트를 triage.proposed.json 에 쓴다. Server→Client 데이터 노출처럼 규칙이 차단하지 않는 주제는 변경 파일에서 직접 찾아 제안에 더한다. 확정은 사람이 하며 판정 대장(triage.json)을 쓰지 않는다. security-audit 스킬이 부른다.
