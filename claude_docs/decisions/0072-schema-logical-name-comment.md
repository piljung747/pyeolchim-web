# 0072. schema.sql 의 모든 테이블·컬럼은 COMMENT 에 논리명을 가지고, 설명은 값의 의미가 필요한 컬럼에만 덧붙인다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-11-05 |
| 관련 | 스펙 0039 · `conventions/persistence.md` `### DDL 주석` · `playbooks/manage-db-schema.md` · `convention-audit` 교차비교 27번 · `spring-implementer` `## 작업 원칙` · `core/domainspec.py` · `add-api`·`add-batch-job`·`new-api` · selftest ⑧-2·⑮-2b-13 |

## 맥락

하네스가 만드는 `schema.sql` 에는 물리명만 있었다. 생성기(`add-api`)는 `-- {도메인}` 머리 한 줄과
snake_case 컬럼만 쓰고, 템플릿(example·audit·UMS 10테이블)도 같았다. 설치본 M&ALIST 의 83개 테이블은
WHY 주석은 풍부하지만 컬럼의 뜻은 한 줄도 없다 — `stat VARCHAR(20)` 에 어떤 값이 들어가는지는 Entity 와
서비스 코드를 열어야 알고, 논리명은 `glossary.md` 를 역조회해야 나온다. ERD 를 만들 때(설치본 ERD
아티팩트 v33) 83테이블의 논리명을 손으로 다시 붙인 것이 그 비용이다.

요청자 확정 둘: ①논리명을 모든 테이블·컬럼에 ②설명은 **필요한 부분만** — 타입에 어떤 데이터가 들어가고
그것이 무엇을 뜻하는지 설명이 꼭 필요한 컬럼에만. 모든 컬럼에 설명을 달면 설명이 필요한 컬럼이 묻힌다는
뜻이다.

첫 구현은 논리명을 `--` 주석(테이블 머리·컬럼 줄 끝)으로, `COMMENT` 는 설명이 있는 컬럼에만 두었다.
같은 날 바꿨다 — **`--` 주석은 DDL 을 적용하면 사라진다.** DBeaver·DataGrip·ERD 추출기가 읽는 것은
`INFORMATION_SCHEMA` 의 REMARKS, 곧 `COMMENT` 뿐이다. 논리명이 가장 필요한 순간은 DB 를 직접 들여다볼
때이고, 그때 `--` 는 이미 없다. 국내 관례(전 컬럼 `COMMENT '논리명'`, 필요한 컬럼은 `COMMENT '논리명 (설명)'`)가
두 요구를 다 만족한다는 것을 요청자에게 올렸고, 요청자가 이쪽을 택했다.

H2 `MODE=MySQL` 2.2.224 가 컬럼 `COMMENT '…'` 과 테이블 `COMMENT='…'` 를 받고 `INFORMATION_SCHEMA` 의
`REMARKS` 로 돌려주는 것을 실측했다(한글 포함 — `EXAMPLE 예시`·`REGISTER_DTM 등록 일시`). 기본 모드는
테이블 COMMENT 를 거부한다 — 하네스 local 프로파일은 전부 `MODE=MySQL` 이라 걸리지 않는다.

## 결정

1. **모든 테이블과 컬럼은 `COMMENT` 에 논리명을 가진다.** 컬럼은 정의 끝 `COMMENT '논리명'`, 테이블은
   `) COMMENT='논리명';`. 논리명은 `glossary.md` 등록어다. `id` 는 `{테이블 논리명} ID`, 감사 컬럼은
   `등록 일시`·`수정 일시`. 테이블 위의 `-- 논리명` 한 줄(WHY 를 이어 쓰면 `-- 논리명 — …`)은 파일을 훑는
   사람용으로 그대로 둔다 — 컬럼 줄 끝의 `--` 주석은 두지 않는다(COMMENT 와 중복).
2. **설명은 값의 의미가 이름만으로 안 읽히는 컬럼에만 `COMMENT '논리명 (설명)'` 으로 덧붙인다.** 상태·유형·
   코드·플래그(어떤 값이 들어가고 무엇을 뜻하는지), 단위가 있는 수치, 특수 형식(해시·암호화·JSON). 이름이
   곧 뜻인 컬럼(`register_dtm`·`company_name`)은 논리명만. 테이블 설명도 같은 기준.
3. **생성기는 논리명 없는 컬럼을 만들지 않는다.** `--fields` 문법을 `이름:타입[!][:크기][=논리명[#설명]]` 로 넓히고
   (`core/domainspec.py` 한 곳), `=논리명` 이 없으면 `glossary.md` 의 물리명·약어·snake 로 찾고, 그래도 없으면
   거부한다(시각 접미어 거부와 같은 자리). `#설명` 을 준 컬럼에만 괄호 설명. 테이블 논리명은 `--comment=` 또는
   glossary 의 도메인 논리명, 없으면 거부. `add-batch-job` 의 chunk 는 `--comment` 가 필수다(Job 이름은 glossary
   에 없다). `new-api`(AI 파이프라인)는 같은 해석을 하고 요청문에 논리명·설명 열을 싣는다.
4. **템플릿 넷을 같은 모양으로 고친다** — example·audit_log·UMS service·UMS worker 테스트 스키마. UMS 의
   `request_stat`·`send_stat`·`bulk_yn`·`credential` 처럼 값의 의미가 있는 컬럼에만 괄호 설명이 있다.
5. **감사 교차비교 27번**이 손으로 쓴 DDL 을 본다 — COMMENT 논리명 유무·glossary 일치·괄호 설명의 위치(있어야 할
   곳에 있고 없어야 할 곳에 없는가). 기계 판정기는 두지 않는다 — 설치본의 기존 83테이블을 먼저 소급해야 래칫이
   성립한다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 논리명은 `--` 주석, `COMMENT` 는 설명 있는 컬럼에만 (첫 구현) | `--` 는 DDL 적용 뒤 사라진다. DB 도구·ERD 는 REMARKS 만 읽어 논리명이 DB 안에서는 보이지 않는다 |
| 논리명을 COMMENT 로 하고 줄 끝 `--` 주석도 함께 | 같은 글이 한 줄에 두 번이다. 파일 가독성은 COMMENT 열 맞춤으로 충분하다 |
| 설명도 `--` 주석으로 | 값의 의미는 파일을 안 여는 사람(운영·DBA)에게 가장 필요하다 — REMARKS 에 있어야 한다 |
| 설명을 모든 컬럼에 | 요청자가 필요한 컬럼에만이라 했다. 전 컬럼에 달면 설명이 있는 컬럼이 안 보인다 |
| 논리명을 선택으로 두고 없으면 물리명을 COMMENT 에 | 물리명을 되풀이하는 COMMENT 다. 거부가 glossary 등록을 강제하는 유일한 자리다(시각 접미어 선례) |
| 필드 문법에 네 번째 `:` 자리 | `:크기` 와 겹쳐 `name:String:100` 이 크기인지 논리명인지 모호하다. `=` 는 명세 어디에도 안 쓰였다 |
| `harness check` 에 schema.sql 판정 추가 | 설치본의 기존 테이블이 전부 빨간불이 된다. 소급(ERD 아티팩트의 논리명을 재료로) 뒤에 둔다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 | domainspec 의 `split_logical`·`resolve_logical`·`comment_text`·`ddl_rows` 와 세 생성기의 호출, 템플릿 넷, 규약 절, selftest 두 케이스를 지운다 |
| 설치본에 배포된 뒤 | 규약·플레이북·에이전트는 갱신으로 덮인다. 생성된 schema.sql 의 COMMENT 는 남아도 해롭지 않다 |

## 결과

- 반영: `core/domainspec.py`, `commands/add_api.py`·`add_batch_job.py`·`new_api.py`, 템플릿 4종, `conventions/persistence.md`
  `### DDL 주석`, `playbooks/manage-db-schema.md`, `convention-audit` 27번, `spring-implementer` 원칙, `04-COMMANDS.md`·
  SKILL·커맨드 문서, 테스트 4파일, selftest ⑧-2·⑮-2b-13, 스펙 0039
- 이 결정 때문에 **할 수 없게 된 것**: 논리명 없이 `add-api`·`add-batch-job` 을 돌리는 것. 설명을 전 컬럼에 다는 것
- **미루는 것**: 설치본(M&ALIST 83테이블) 소급 — ERD 아티팩트의 `logical` 이 재료다. 소급 뒤 기계 판정기(변경분의
  CREATE TABLE 만 보는 `check` 단계)

## 확정하지 않은 것

- "설명이 꼭 필요한 컬럼" 의 경계는 감사자 판단이다. 상태·유형·코드·단위·특수 형식 다섯 부류를 적었고, 실사용에서
  갈리는 사례가 나오면 `persistence.md` 에 행을 더한다.
- 정의부의 표시 폭(한글 2칸)으로 `COMMENT` 열을 맞춘다. 편집기마다 글꼴이 달라 어긋날 수 있다 — 가독성 문제지 판정 대상이 아니다.
- PostgreSQL 은 `COMMENT ON COLUMN` 구문이라 이 모양이 안 맞는다. 하네스는 MySQL·H2(`MODE=MySQL`) 만 쓰므로 지금은 다루지 않는다.
