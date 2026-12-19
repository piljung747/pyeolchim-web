---
name: docs-sync
description: "코드 변경을 claude_docs SSOT에 반영하고 문서 간 정합성(중복 인벤토리, 깨진 참조, 미바인딩 토큰)을 점검·수정하는 스킬. 새 서비스/포트/에러코드 대역/클라이언트/벤더 등록, 컨벤션 갱신, 용어사전 추가, 진입점(AGENTS.md/CLAUDE.md) 정리, '문서 업데이트', '문서 정합성 확인', '문서 동기화' 요청 시 반드시 사용할 것. 문서 재점검·부분 갱신 요청에도 사용."
---

# docs-sync — claude_docs 동기화

문서가 낡으면 팀 전체가 틀린 규칙을 따른다. 그래서 **같은 작업 안에서** 갱신한다. "나중에"는 오지 않는다.

## 헌법

`claude_docs/README.md`의 유지 규칙이 최상위다. 작업 전에 읽는다. 이 스킬은 그 규칙을 **어떻게 집행할지**를 다룬다.

## 절차

### 1. 변경 유형 → 갱신 대상

| 코드 변경 | 갱신 문서 |
|---|---|
| 새 서비스 / 포트 변경 | `project.md` §5 |
| 새 에러코드 **대역** (`*_UPPER_CODE`) | `project.md` §5 |
| 새 internal/external 클라이언트 | `project.md` §6 |
| 새 벤더 연동 | `project.md` §6 |
| 새 프로젝트 소유 클래스·어노테이션·플러그인 | `project.md` §2 (토큰 신설) |
| 코딩 규칙 변경 | 해당 `conventions/*.md` |
| 새 도메인 용어·물리명 | `glossary.md` |
| 되돌리기 비싼 결정(스키마·공개 계약·서비스 경계·라이브러리) | `decisions/` ADR — 뒤집힌 결정은 지우지 않고 `대체됨 → NNNN` 표시 |
| 공개 응답 필드·엔드포인트의 소비자 등록/변경 | `contracts.md` 소비자 표 |
| 문서 이동·개명 | `.claude/skills/docs-router/SKILL.md` 로드 맵 |

개별 에러코드 **상수** 추가는 문서 갱신 대상이 아니다. 대역이 새로 생길 때만 `project.md`를 고친다.

### 2. 중복 금지 집행

인벤토리(포트표·에러코드 대역표·벤더표·모듈 트리)는 **`project.md`에만** 둔다. 다른 문서는 `project.md §N`으로 참조만 한다.

표가 두 곳에 있으면 반드시 한쪽이 낡는다. 그때 어느 쪽이 진실인지 알 방법이 없다.

갱신 중 다른 문서에서 인벤토리 복제본을 발견하면 **삭제하고 참조로 바꾼다.**

### 3. 토큰 규약 집행

- 프로젝트 종속 명칭 → `{TOKEN}`으로 쓰고 `project.md`에 바인딩
- 조직 공통 자산(`project.md` §3: `@EnableDatauFeignClients`, `@DatauApiResponse`, `BizException`, `SessionContext`, `externalRestTemplate` 등) → literal 유지
- 판단 기준: **다른 프로젝트로 옮겼을 때 이름이 바뀌는가?** 바뀌면 토큰, 유지되면 literal

새 토큰은 문서 본문보다 **먼저** `project.md`에 추가한다. 순서가 뒤집히면 미해석 토큰이 남는다.

### 4. 진입점 규율

`AGENTS.md` / `CLAUDE.md`에는 **포인터만** 둔다. 규칙 본문·예제 코드를 복제하지 않는다.

진입점이 비대해지면 SSOT가 두 개가 되고, 둘이 갈라지는 순간 어느 쪽을 믿을지 알 수 없다.

### 5. 참조 정합성 점검

```
grep -rn "claude_docs/" --include=*.md .
```

로 문서 간 링크를 수집하고, 가리키는 파일이 실제로 존재하는지 확인한다. 문서를 지우거나 옮기기 전에 **역참조를 먼저 찾는다.**

미해석 토큰도 함께 점검한다:
```
grep -rnoE "\{[A-Z_]+\}|\{Project\}" claude_docs/
```
`project.md`에 바인딩이 없는 토큰이 나오면 바인딩을 추가하거나 표기를 고친다. 바인딩은 토큰 표에서 첫 칸이 그 토큰인 행이고, 본문에서 백틱으로 언급한 것은 바인딩이 아니다.
설치본의 verify ① 은 하네스 토큰과 `project.md` 표 첫 칸의 토큰만 판정하므로, 코드 조각이나 이름 규칙 자리 표시(`{EDIT}`·`{X}Response`)는 고치지 않아도 된다.
토큰처럼 보이지만 토큰이 아닌 표기를 판정에서 빼야 하면 `project.md` 에 `## 토큰이 아닌 중괄호 표기` 절을 만들고 그 표기를 백틱으로 적는다 (ADR 0085).

하네스 이중 배치(에이전트 5 + `backend-dev-team`만)의 `description`이 의도된 예외 외에는 일치하는지 확인한다. 절차 스킬을 `.cursor/skills/`에 패스스루로 다시 만들지 않는다 (`AGENTS.md` 배치 정책).

### 6. 합의가 필요한 것은 확정하지 않는다

`(초안)` 표기가 붙은 문서, 팀 합의가 필요한 규칙은 임의로 확정하지 않는다. `context.md`의 Open questions에 올린다.

`context.md`의 `Do not touch` 목록에 걸린 대상은 수정하지 않는다.

### 7. 고친 문서의 문장을 검사한다

고친 Markdown 은 `claude_docs/conventions/prose.md` `## 작성 절차와 검사` 대로 마친다 (ADR 0077).
다시 읽고 검토한 뒤 자동 검사를 돌린다.

```bash
bash .claude/skills/docs-sync/scripts/prose-check.sh .              # 미커밋 변경의 바뀐 문단
bash .claude/skills/docs-sync/scripts/prose-check.sh . --preserve   # 가독성만 고친 편집 — 보존 대상도 대조
```

종료 코드는 0 통과, 1 결함, 2 미실행이다. 결과는 산출물의 `## 참조 정합성 점검` 옆에 함께 적는다.

### 8. 문서 크기와 행 길이를 확인한다

등록형 SSOT(`glossary.md`·`contracts.md`·`project.md`·`context.md`)나 실행 문서(SKILL.md·에이전트 정의·
`conventions/`·`AGENTS.md`)를 고쳤으면 크기 판정기를 돌린다 (ADR 0084).

```bash
bash .claude/skills/docs-sync/scripts/doc-size-check.sh .   # 실행 문서 48KB · 등록형 SSOT 256KB · 행 2KB
```

판정기는 경고만 내고 종료 코드 0 으로 끝난다(2 는 미실행). 경고가 나오면 `claude_docs/conventions/compliance.md`
`## 문서 크기와 행 길이` 대로 처리한다. 등록형 SSOT 의 한 행에는 요약과 스펙·ADR 링크만 남기고, 상세는 그 스펙·ADR 로
옮긴다. 이번 변경이 늘린 행이 2KB 를 넘으면 같은 작업에서 줄이고, 원래 넘던 행과 파일 상한 초과는 산출물의
`## 미반영 (사유)` 에 적어 사람이 분할·보관을 정하게 한다.

## 산출물

`_workspace/05_docs_sync.md`:

```markdown
# 문서 동기화
| 문서 | 변경 | 사유(코드 근거) |
|---|---|---|
| `project.md` §5 | listing-service 대역 600 등록 | `{ERROR_CODES}.java:88` LISTING_UPPER_CODE 추가 |

## 미반영 (사유)
## 참조 정합성 점검
- 깨진 링크: N건
- 미바인딩 토큰: N건
- 인벤토리 중복: N건 (제거/참조 전환)
```

## context.md 관리

Active focus는 **짧게** 유지한다. 장문 일지·개인 메모를 넣지 않는다. 작업이 끝나면 focus를 비우거나 다음 작업으로 교체한다.
