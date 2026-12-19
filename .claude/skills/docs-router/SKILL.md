---
name: docs-router
description: "claude_docs SSOT에서 현재 작업에 필요한 문서만 골라 읽고 {TOKEN}을 project.md 실제 값으로 해석하는 라우터. 이 저장소에서 코드 규칙·아키텍처·네이밍·에러코드·클라이언트·설정·인증/인가·테스트·DB 스키마·플레이북과 관련된 작업을 시작할 때, 또는 문서에 {PROJECT}/{BASE_PACKAGE}/{ERROR_CODES} 같은 토큰이 보일 때 반드시 사용할 것. '어떤 문서를 봐야 하나', '컨벤션이 뭐냐', 'aia/aic/aiac/aie' 예약어, 문서 재로드·컨텍스트 갱신 요청에도 사용."
---

# docs-router — claude_docs 선택 로드

`claude_docs/`는 통째로 읽으면 안 되는 크기다. 이 스킬은 **작업 유형 → 읽을 파일**을 확정해 컨텍스트 낭비와 규칙 누락을 동시에 막는다.

## 절차

### 1. 토큰 바인딩부터 로드 (항상)

`claude_docs/project.md`를 **먼저 읽는다.** 예외 없다.

다른 문서의 `{ERROR_CODES}`, `{BASE_PACKAGE}`, `{EXTERNAL_ENABLE}` 같은 표기는 그 자체로 코드에 쓸 수 없는 자리표시자다. `project.md`가 없으면 문서 전체가 해석 불가 상태다.

**큰 설치본은 뷰를 먼저 뽑는다 (ADR 0063).** 설치본의 `project.md` 는 토큰 표 6KB 에 서비스·클라이언트·인증·감사·규약 예외 표가 수백 KB 로 붙는다(실측 267KB — 통째 `Read` 거부, 줄 범위도 행 하나가 수천 자라 토큰 한도 초과, `Grep` 은 긴 줄을 생략). 파일이 약 50KB 를 넘으면:

```bash
bash .claude/skills/docs-router/scripts/project-view.sh --service=<작업 서비스·앱> [--keyword=<도메인 낱말 정규식>] [--with=auth,deploy,design]   # → _workspace/01_project_view.md
```

뷰를 **통째로** 읽는다. 토큰 절·공통 자산·기술 스택 같은 작은 절은 원문 그대로, 큰 표는 작업 서비스가 첫 칸인 행(앞 600자)·키워드가 걸린 행(그 자리 주변 창 — 다른 서비스의 선례가 여기 보인다)·서비스를 언급한 행(창)만이고 나머지는 "N행 뺐다" 로 적힌다. 머리에 다음 빈 번호와 절 색인(제목 → 원문 L줄)이 있다. 인증 상세·배포·디자인 절은 제목만이고 그 작업일 때 `--with` 로 펼친다. 원문은 **뷰가 "뺐다"·"전문" 으로 적은 행이 판정에 꼭 필요할 때만** 그 L줄을 `Read` offset·limit 로 연다 — 잘렸다는 사실은 여는 사유가 아니다. 브리프 머리에 읽은 범위(뷰 + 더 연 L줄)를 적고 뷰 밖의 행은 읽지 않은 것으로 적는다. 실측(설치본 하나 267KB, 브리프·설계 각 2~1회 — ADR 0063 `## 실측`): 토큰은 같고 시간 19~35%·호출 22~75% 적었으며, 종전 절차가 못 읽던 책임 열·규약 예외·다음 빈 번호가 채워졌다.

**엔진이 없으면(런처가 2) 절 단위로 읽는다.** `Grep ^##+ ` 로 절 제목과 줄 번호를 얻고, 토큰 절(§1~§3)은 `Read` 로, 서비스 표는 작업 서비스 행만 `Grep -o` 로 앞 300자(긴 줄은 돌아오지 않는다 — 패턴을 좁힌다), 그 밖의 절은 서비스명으로 `Grep` 한다. 못 읽은 절은 브리프에 "미독" 으로 적는다.

### 2. 작업 유형 판정 → 로드 맵 적용

| 작업 유형 | 반드시 읽을 것 | 조건부 |
|---|---|---|
| 네이밍 판정 | `glossary.md`(후보 행 파일 `naming-candidates.sh` → 공통 표·규칙 절 + 해당 도메인 절 + 용어 grep — `naming-check` §1, ADR 0061·0062), `project.md` | 서버 응답 필드면 `contracts.md` — **제공 측 이름을 미러링한다** |
| 코드 리뷰/감사/결함 | `project.md`, `conventions/review.md`(결함 축은 §3), `conventions.md`(인덱스) + 변경 파일 주제만 | 되돌리기 비싼 변경이면 `decisions/`, 인증·입력·시크릿이 걸리면 `conventions/security.md`, 주석·Javadoc·TODO 가 걸리면 `conventions/comment.md` |
| 주석 검수·정리 | `conventions/comment.md`(전문 — 보존 마커·자동 수정 정책 포함), `project.md` | 형태 축 판정은 `/comment-check` (ADR 0048) |
| 보안 점검 (시크릿·XSS·토큰 저장·자격증명) | `conventions/security.md`, `project.md` | 화면 규약은 `conventions/frontend.md` |
| 프론트 화면·데이터 페칭 | `project.md`, `playbooks/fe-add-screen.md`, `conventions/frontend.md` | 계약이 걸리면 `contracts.md`, 권한 화면이면 `decisions/0001`·`0002`, 사용자 입력을 렌더하면 `conventions/security.md` |
| 공개 API 변경 (경로·필드·에러코드) | `project.md`, `contracts.md` | 소비자가 있으면 `decisions/` |
| 기존 기능 변경·핫픽스·의존성 업그레이드·리팩토링 | `playbooks/change-existing.md`, `contracts.md`, `project.md` | 바뀌는 기능의 스펙·ADR, 이름이 바뀌면 `glossary.md` |
| 설계·기술선택 결정 | `project.md`, `decisions/README.md` | 계약이 걸리면 `contracts.md`, 기존 결정 뒤집으면 해당 ADR, ADR 을 쓰면 `conventions/prose.md` |
| 요구 명세 작성·갱신 | `specs/README.md`, `specs/_TEMPLATE.md`, `project.md`, `conventions/prose.md` | 계약이 걸리면 `contracts.md`, 결정이 걸리면 `decisions/README.md` |
| **업무 규칙이 있는 구현** (상태 전이·권한 범위·만료·정산) | 위 로드 맵 + **해당 `specs/NNNN-*.md`** | 스펙이 없으면 `specs/README.md` 의 "언제 쓰나" 로 필요 여부를 판정한다 |
| 문서 갱신 | `README.md`, `project.md` | 대상 문서 |

**절차를 줄이는 판단이 들면 `conventions/compliance.md` 를 읽는다.** 작업 유형과 무관하게 걸리는 축이라 위 맵에 행으로 두지 않았다. 짧으므로 통째로 읽고, 해당 행 하나를 근거로 적는다. **로드 중에 Q1~Q3 이 걸리면**(요청에 없는 값·두 가지로 읽히는 요구·규약이 답하지 않는 선택) 그 문서의 `## 질문 강제 트리거` 대로 묻는다 — 문서를 못 찾은 것과 문서가 답하지 않는 것은 다르고, 후자는 지어낼 자리가 아니다.

**맵에 없는 작업이면** `conventions.md` 인덱스를 읽고 주제를 고른다. `conventions/` 문서 전체를 한꺼번에 읽지 않는다 — 필요한 주제만.

### 3. 예약어 처리

메시지가 아래 예약어로 시작하면 위 로드 맵에 **더해서** 읽는다:

| 예약어 | 추가 로드 |
|---|---|
| `aic` | `claude_docs/context.md` |
| `aie[레벨]` | `claude_docs/conventions/explain.md` |

예약어 뒤 `:` 또는 공백 이후가 실제 요청이다. 읽었다고 따로 보고하지 않고 바로 작업한다.

`aie` 만 예외로 **메시지 어디에 있어도 발동한다.** 로드 대상이 아니라 출력 방식을 바꾸는
예약어이므로 다른 예약어와 겹칠 수 있고, 그때 로드는 앞의 예약어가 정하고 서술 방식은
`aie` 가 정한다. 눈높이는 구분자 없는 접미사로 지정하며(`aie15`·`aie대학원`), 생략하면
기본값 L1(5~10세)이다. 레벨 5단과 별칭, 표에 없는 지정의 처리, 적용 범위, 다른
규약(`conventions/report.md`·`conventions/prose.md`)과의 우선순위는
`conventions/explain.md` 가 정한다.

### 4. 토큰 해석

로드한 내용을 팀·후속 작업에 넘기기 전에 `{TOKEN}`을 **전부 실제 값으로 치환**한다.

```
문서 원문 : "에러코드는 common 모듈의 {ERROR_CODES}에 추가한다"
해석 결과 : "에러코드는 common 모듈의 AcmeErrorCodes({ERROR_CODES})에 추가한다"
```

위 `AcmeErrorCodes`는 **어느 프로젝트에도 해당하지 않는 가짜 값**이다 — 형태만 보여주려고 지어낸 이름이다.
값은 항상 `project.md`에서 읽는다. 이 문서를 포함해 **어떤 문서의 예시도 네 프로젝트의 바인딩이 아니다.**

원 토큰을 괄호로 병기하는 이유: 나중에 이 문장이 어느 바인딩에서 왔는지 추적할 수 있어야 프로젝트 이관 시 누락을 잡는다.

**치환하지 않는 것** — `project.md` §3의 조직 공통 자산은 토큰이 아니다. `@EnableDatauFeignClients`, `@DatauApiResponse`, `BizException`, `SessionContext`, `externalRestTemplate` 등은 원문 그대로다.

### 5. 인벤토리는 인용한다

포트·에러코드 대역·벤더·모듈 경로는 기억이나 추론이 아니라 `project.md` 표에서 **그대로 옮긴다.** 이 값들은 틀리면 런타임에야 드러난다.

## 산출물

`_workspace/01_docs_brief.md`:

```markdown
# 컨텍스트 브리프
## 작업 유형
## 토큰 바인딩 (해석 완료)
| 토큰 | 값 |
## 적용 규칙
- (규칙 요약) — 출처: `claude_docs/conventions/{주제}.md`
## 적용 플레이북
## 인벤토리 발췌
## 미정의 / 확인 필요
```

브리프에 `{` 로 시작하는 미해석 토큰이 남아 있으면 완료가 아니다.

## 문서 구조가 바뀌면

`claude_docs/`에서 파일을 옮기거나 이름을 바꾸면 **이 파일의 로드 맵을 같은 PR에서 갱신한다.** 라우터가 낡으면 전체 하네스가 잘못된 문서를 읽는다.
