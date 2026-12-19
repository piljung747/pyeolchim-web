---
name: security-audit
description: "Spring Boot·Next.js 애플리케이션 코드를 Semgrep·Gitleaks·Trivy·하네스 보안 규칙으로 검사하고, 탐지 판정 제안과 사람이 승인한 항목의 수정·재검증까지 잇는 오케스트레이터 스킬. '보안 검사해줘', '보안 점검', '취약점 검사', '시크릿 검사', '의존성 취약점', 'security-check 돌려줘', '변경분 보안 확인', '보안 탐지 판정해줘', '오탐 정리', '취약점 고쳐줘', '수정한 취약점 재검증' 요청 시 사용할 것."
---

# security-audit — Spring Boot·Next.js 보안 검사

판정 기준의 SSOT 는 `claude_docs/conventions/security.md` 이고, 게이트의 판정 원천은 ADR 0082 가 정한다.
이 스킬은 절차만 담는다.

## 누가 무엇을 하나

| 역할 | 맡는 것 | 하지 않는 것 |
|---|---|---|
| `harness security-check` (엔진) | 스택 판정, 도구 실행(scanner), 지문 부여, 판정 대장 대조, 산출물 작성, 재검증(verifier), 제안 파일 형식 검사 | 제안 파일을 판정에 쓰는 것 |
| `spring-security-reviewer` (BE 설치본) · `nextjs-security-reviewer` (FE 설치본) | 탐지마다 호출 흐름과 인증·인가 조건을 따라가 판정 제안, 권장 수정·보안 테스트 제안 | 판정 대장 쓰기, 소스 수정 |
| `security-remediator` | 사람이 승인한 지문의 수정 계획·수정·보안 테스트 | 승인되지 않은 지문의 수정, 커밋 |
| 사람 | 판정 대장(`triage.json`)의 `확인됨`·`오탐` 확정, 수정 승인, 커밋 | |

엔진은 결정적인 작업만 한다. 같은 코드와 같은 대장이면 언제나 같은 판정이 나온다.
리뷰어는 자기 스택의 설치본에만 있다. 대상 스택의 리뷰어가 설치본에 없으면 그 대상의 판정 제안은 미실행으로 보고한다.

## 절차

오케스트레이터(이 스킬을 실행하는 세션)는 아래 순서로 진행한다. 각 단계의 산출물을 확인한 뒤에 다음 단계로 넘어간다.

1. **검사 (scanner).** 사용자가 요청한 모드로 엔진을 돌린다(아래 `## 실행`). 판정이 `NOT_RUN` 이면 미실행 사유를 그대로 보고하고 멈춘다. `PASS` 면 결과를 보고하고 끝낸다.
2. **판정 제안.** `WARN`·`FAIL` 이면 `security-report.json` 의 `by_target` 에서 대상 스택을 보고, Spring 대상은 `spring-security-reviewer` 에게, Next.js 대상은 `nextjs-security-reviewer` 에게 보고서 경로와 대상 디렉토리를 넘긴다. 두 스택이 다 있으면 두 리뷰어를 병렬로 부른다. 리뷰어는 `triage.proposed.json` 을 쓴다(아래 `## 판정 제안`).
3. **사람 확정.** 같은 모드로 엔진을 한 번 더 돌려 제안 파일의 형식 오류를 확인한다(판정은 바뀌지 않는다). 형식 오류가 있으면 그 리뷰어에게 되돌린다. 오류가 없으면 제안을 표(지문·파일:줄·위험도·제안·근거 문서·확인하지 못한 것)로 사용자에게 올린다. 사람이 판정 대장 `triage.json` 에 확정한다. 오케스트레이터와 리뷰어는 대장을 쓰지 않는다.
4. **수정 승인과 수정.** 사용자가 수정을 원하면 대상 지문 목록을 `security-remediator` 에게 넘겨 계획 파일을 쓰게 한다. 계획의 항목마다 대화 중 질문으로 승인·거절을 받고, 그 결과를 계획 파일의 `승인` 칸에 기록한 뒤 `security-remediator` 를 다시 불러 승인된 항목만 고치게 한다(아래 `## 수정 승인`). 승인 없이 수정 단계로 넘어가지 않는다.
5. **재검증 (verifier).** `--mode=verify` 로 엔진을 돌려 직전 지문마다 해소·잔존을 확인하고 보고한다. 잔존이 있으면 사용자에게 올린다. 재작업은 사용자가 다시 승인한 뒤에만 한다.
6. **실행 흐름 기록** (ADR 0024·h0180). 기억으로 적지 않고 세션 기록에서 만든다: `bash .claude/skills/harness-metrics/scripts/flow-trace.sh . --task="<요청 한 줄>" --slug=security-audit`. 리뷰어·수정자와 엔진 실행이 실행 시간·토큰과 함께 실린다. 종료 코드가 2 면 최종 보고에 "실행 흐름 기록 미실행" 과 사유를 적는다.

사용자가 검사만 요청했으면 1에서 끝내고, 2 이후는 제안만 한다. 팀 오케스트레이터(`backend-dev-team`·`front-dev-team`·`fullstack-dev-team`)는 이 스킬을 스스로 부르지 않고 제안만 한다.

## 실행

```bash
bash .claude/skills/security-audit/scripts/security-check.sh . --mode=changed --base=origin/master
```

| 모드 | 무엇을 보나 | 필요한 도구 |
|---|---|---|
| `changed` (기본) | `--base` 이후 바뀐 파일. `--base` 가 없으면 작업 트리 변경분 | semgrep, gitleaks |
| `full` | 지원 스택의 애플리케이션 소스 전체 | semgrep, gitleaks |
| `dependency` | Maven·Gradle·npm·pnpm·yarn 의존성. lockfile 없는 Gradle 은 검사할 때만 SBOM 을 만든다 | trivy (Gradle 은 gradlew) |
| `verify` | 직전 보고의 모드를 다시 돌려 직전 취약점마다 해소·잔존을 기록한다 | 직전 모드와 같다 |

모드는 `--mode=full,dependency` 처럼 쉼표로 함께 줄 수 있다. 탐지 벤치마크 `--bench` 는 하네스 저장소에서만 돈다(픽스처가 배포되지 않는다, 스펙 0072). 도구가 PATH 에 없으면 그 검사는 미실행이고, 판정은 NOT_RUN(exit 2)이다.

## 판정

| 판정 | 종료 코드 | 조건 |
|---|---|---|
| FAIL | 1 | 차단 정책 대상 중 대장에서 `오탐` 으로 확정되지 않은 것이 있거나, 대장에서 `확인됨` 으로 확정된 것이 있다 |
| NOT_RUN | 2 | 필요한 도구가 없거나, 도구가 실패했거나, 지원 스택이 없거나, 대장 형식이 깨졌다 |
| WARN | 0 | FAIL 대상은 없고 검토가 필요한 탐지가 있다 |
| PASS | 0 | 요청한 검사가 모두 수행됐고 FAIL·WARN 대상이 없다 |

FAIL 과 미실행이 함께 있으면 1 이 앞선다. **미실행은 통과로 보고하지 않는다.**

차단 정책은 다음과 같다.

- Trivy 는 심각도 High 이상이면서 수정 버전이 있는 취약점을 차단한다.
- Gitleaks 는 local 프로파일과 테스트 리소스를 뺀 모든 탐지를 차단한다.
- Semgrep 은 규칙 메타데이터가 `blocking: true` 이고 심각도가 `ERROR` 인 규칙의 탐지를 차단한다. 규칙은 `.harness/rules/security/` 에 번들돼 있고, 탐지마다 근거 규약 절(`basis`)이 붙는다. 테스트 코드는 Semgrep 이 보지 않는다.
- 하네스 기존 규칙(매퍼 `${}`·yml 시크릿·XSS 싱크·토큰 저장)도 차단한다. 이 규칙들은 `check`·`fe-check` 에서도 FAIL 이다.

## 판정 대장

오탐이거나 확인된 취약점이면 사람이 `docs/development-docs/security/triage.json` 에 지문(`security-report.json` 의 `id`)으로 확정한다.

```json
{"version": 1, "items": [
  {"id": "3f2a…", "status": "오탐", "basis": "정렬 컬럼은 SortColumn enum 으로 대조한 뒤 넘긴다", "by": "홍길동", "at": "2026-11-12"}
]}
```

`status` 는 `확인됨`·`오탐`·`검토 필요` 중 하나다. `basis`(근거)와 `by`(확정자)가 비어 있으면 확정으로 치지 않는다.
코드에 단 `nosemgrep` 주석은 엔진이 무시한다. 근거와 확정자가 남지 않는 면제이기 때문이다.

## 판정 제안

리뷰어는 `docs/development-docs/security/triage.proposed.json` 에 쓴다. 엔진은 이 파일을 판정에 쓰지 않고 형식만 검사해 보고서의 `proposals` 에 적는다. 형식이 깨져도 판정과 종료 코드는 그대로다.

```json
{"version": 1, "items": [
  {"id": "3f2a…", "proposal": "오탐", "severity": "high",
   "evidence": ["apps/member/src/main/java/…/MemberMapper.java:42"],
   "basis": "claude_docs/conventions/security.md#SQL — 바인딩은 `#{}` 다",
   "reason": "정렬 컬럼은 SortColumn enum 으로 대조한 뒤 넘긴다",
   "unverified": "", "fix": "", "test": "", "reviewer": "spring-security-reviewer"}
]}
```

| 칸 | 필수 | 내용 |
|---|---|---|
| `id` | 예 | 보고서 탐지의 지문. 리뷰어가 스캐너 밖에서 찾은 항목은 `추가:<경로>:<줄>:<CWE>` |
| `proposal` | 예 | `확인됨`·`오탐`·`검토 필요` 중 하나 (확인 상태) |
| `evidence` | 예 | 근거 코드 위치 `경로:줄` 또는 `경로:줄-줄` 목록. 진입점에서 탐지 지점까지의 흐름 |
| `basis` | 예 | 근거 문서 경로. 실제로 있는 파일이어야 하고 `#절` 을 붙일 수 있다 |
| `severity` | | 위험도. 확인 상태와 따로 적는다 |
| `unverified` | `검토 필요` 면 예 | 확인하지 못한 것 |
| `fix` · `test` | | 권장 수정, 실패해야 하는 입력 |

`status`·`by` 칸은 넣지 않는다. 두 칸은 사람이 판정 대장에 쓰는 칸이라 엔진이 형식 오류로 보고한다.

## 수정 승인

`security-remediator` 는 고치기 전에 `_workspace/18_security_fix_plan.md` 에 지문마다 항목을 쓴다.

```markdown
## 3f2a… — apps/member/…/MemberMapper.xml:18
- 바꿀 내용: `${sort}` 를 enum 대조 뒤 `<choose>` 분기로 바꾼다
- 보안 테스트: `sort=name;DROP TABLE member` 로 목록 조회 → 400, 테이블 유지
- 승인: 승인 (2026-11-13, 사용자 대화)
```

`승인` 칸은 오케스트레이터가 사용자 답을 받아 `승인` 또는 `거절` 과 날짜로 채운다. 빈칸과 `거절` 항목은 고치지 않는다.

## 산출물

엔진이 `docs/development-docs/security/` 에 아래 파일을 쓰고, 사람이 커밋한다.

| 파일 | 내용 |
|---|---|
| `security-report.html` | 사람이 읽는 보고서. 판정 요약, 스택별 판정, 미실행 검사, 지원하지 않는 대상, 이전 실행 대비 변화, 취약점 표, 재검증, 실행 이력 순이다. 한 파일로 열리고 외부 자원을 부르지 않는다 |
| `security-report.json` | 대상·단계·탐지 전체와 재검증 결과, 이전 실행 대비 변화(`changes`), 판정 제안 형식 검사(`proposals`) |
| `security-results.sarif` | SARIF 2.1.0 (코드 스캐닝 도구가 읽는다) |
| `security-gate-result.json` | 판정·건수·대상별 판정·미실행 사유 |

산출물과 출력에는 비밀정보 원문을 쓰지 않는다. Gitleaks 탐지는 코드 발췌를 싣지 않는다.

실행마다 `history/runs.jsonl` 에 한 줄(시각·코드 버전·모드·판정·심각도별 건수·새 탐지 수·해소 수)이 쌓인다. 이전 실행과 모드가 다르면 범위가 달라 새 탐지·해소를 비교하지 않고 null 로 적는다.

개발 산출물 포털(`docs/development-docs/index.html`)이 있는 저장소에서는 보고서에 개요로 돌아가는 링크가 붙고, 포털 내비게이션과 개요의 보안 카드가 이 보고서를 가리킨다. 카드는 `dev-docs build` 를 돌릴 때 마지막 결과로 갱신된다. 포털이 없는 저장소(FE 전용)에서는 보고서가 단독으로 열린다.

## 주의

- 검사 범위는 Spring Boot 와 Next.js 뿐이다. 다른 언어·프레임워크는 "지원하지 않는 대상" 으로 표시만 하고 검사하지 않는다.
- 이 노드는 CI 기본 실행 목록에 들지 않는다(`graph.yaml` 의 `live: yes`). 도구를 설치한 CI 에서만 켠다.
- 엔진과 에이전트는 커밋하지 않는다. 산출물·대장·수정의 커밋은 사람이 한다 (ADR 0004).
- 역할 경계: 로그 PII·응답 시크릿·리다이렉트 값 출처·`@Valid` 같은 규약 대조는 `convention-auditor`, 실기동 인증 판정은 `runtime-verifier` 의 몫이다.

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

Spring Boot·Next.js 애플리케이션 코드의 보안을 검사하고 판정하는 오케스트레이터 스킬. harness security-check 엔진이 스택을 자동 판정하고 Semgrep(정적 분석)·Gitleaks(비밀정보)·Trivy(의존성 취약점)와 하네스 기존 보안 규칙을 돌려 PASS·WARN·FAIL·NOT_RUN 으로 판정하고, spring-security-reviewer·nextjs-security-reviewer 가 탐지마다 호출 흐름과 인증·인가 조건을 따라가 판정을 제안하며, 사람이 확정·승인한 항목만 security-remediator 가 고친 뒤 verify 모드로 재검증한다. 보고서는 docs/development-docs/security/ 에 JSON·SARIF·판정 결과로 남긴다. '보안 검사해줘', '보안 점검', '취약점 검사', '시크릿 검사', '의존성 취약점', 'security-check 돌려줘', '변경분 보안 확인', '보안 탐지 판정해줘', '오탐 정리', '취약점 고쳐줘', '수정한 취약점 재검증' 요청 시 사용할 것. 컨테이너·IaC·클라우드·DB 서버 설정·다른 언어·실행 중 서비스 검사(DAST)는 대상이 아니다. 실기동 인증 판정은 runtime-verify, 규약 대조 감사는 convention-audit 다.
