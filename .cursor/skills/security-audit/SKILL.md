---
name: security-audit
description: "Spring Boot·Next.js 애플리케이션 코드를 Semgrep·Gitleaks·Trivy·하네스 보안 규칙으로 검사하고, 탐지 판정 제안과 사람이 승인한 항목의 수정·재검증까지 잇는 오케스트레이터 스킬. '보안 검사해줘', '보안 점검', '취약점 검사', '시크릿 검사', '의존성 취약점', 'security-check 돌려줘', '변경분 보안 확인', '보안 탐지 판정해줘', '오탐 정리', '취약점 고쳐줘', '수정한 취약점 재검증' 요청 시 사용할 것."
---

# security-audit (Cursor 변형)

이 파일은 Cursor 에서 `.claude/skills/security-audit/` 을 이기기 위한 오버라이드다.

**먼저 `.claude/skills/security-audit/SKILL.md` 를 Read 한다.** 절차·판정·판정 대장·판정 제안·수정 승인·산출물 규칙은 원본을 그대로 따른다.
아래 오버라이드만 원본과 다르다. Cursor 서브에이전트는 부모-자식 구조라 서로 통신할 수 없기 때문이다.

## 오버라이드 — 부모 주도 실행

- 부모가 엔진(`bash .claude/skills/security-audit/scripts/security-check.sh`, 또는 `./harness security-check`)을 직접 돌린다.
- 리뷰어(`spring-security-reviewer`·`nextjs-security-reviewer`)와 수정자(`security-remediator`)는 부모가 서브에이전트로 부르고, 전달은 `docs/development-docs/security/` 의 파일과 `_workspace/18_security_fix_plan.md`, 반환 텍스트로만 한다.
- 수정 승인은 부모가 사용자에게 묻고, 답을 계획 파일의 `승인` 칸에 적은 뒤 `security-remediator` 를 다시 부른다. 승인 없이 수정 단계로 넘어가지 않는다.
- 서브에이전트 반환 텍스트의 `→ {대상}:` 줄은 부모가 모아 해당 에이전트 호출이나 최종 보고에 옮긴다.

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

Spring Boot·Next.js 애플리케이션 코드의 보안을 검사하고 판정하는 오케스트레이터 스킬. harness security-check 엔진이 스택을 자동 판정하고 Semgrep(정적 분석)·Gitleaks(비밀정보)·Trivy(의존성 취약점)와 하네스 기존 보안 규칙을 돌려 PASS·WARN·FAIL·NOT_RUN 으로 판정하고, spring-security-reviewer·nextjs-security-reviewer 가 탐지마다 호출 흐름과 인증·인가 조건을 따라가 판정을 제안하며, 사람이 확정·승인한 항목만 security-remediator 가 고친 뒤 verify 모드로 재검증한다. 보고서는 docs/development-docs/security/ 에 JSON·SARIF·판정 결과로 남긴다. '보안 검사해줘', '보안 점검', '취약점 검사', '시크릿 검사', '의존성 취약점', 'security-check 돌려줘', '변경분 보안 확인', '보안 탐지 판정해줘', '오탐 정리', '취약점 고쳐줘', '수정한 취약점 재검증' 요청 시 사용할 것. 컨테이너·IaC·클라우드·DB 서버 설정·다른 언어·실행 중 서비스 검사(DAST)는 대상이 아니다. 실기동 인증 판정은 runtime-verify, 규약 대조 감사는 convention-audit 다.
