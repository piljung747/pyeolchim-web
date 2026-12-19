# 0054. 테이블과 1:1 이 아닌 매퍼 결과는 `mapper/row` 에 두고, 같은 서비스 안 다른 도메인의 테이블은 SQL 로 읽기만 한다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-10-19 |
| 관련 | 스펙 0028, `architecture.md` `## 패키지 구조 컨벤션`, `conventions/persistence.md` `## 매퍼 결과 행`, `convention-audit` SKILL 교차비교 24·25번, 이슈 #202 |

## 맥락

이슈 #202 는 du-ums-server 에서 콘솔 조회 API 를 구현하던 중 규약이 답하지 않아 요청자 결정과 구현자 판단으로 채운 자리의 실측이다. 그중 되돌리기 비싼 것이 둘이다.

- **매퍼 결과 행의 자리.** 조인 결과(`ProjectMsgChannel`)를 어디에 둘지 정한 규약이 없었다. `persistence.md` 는 Entity 를 "테이블과 1:1" 로 정했고 `architecture.md` 는 dto 를 `XxxRequest`/`XxxResponse` 로만 정했다. 그래서 조인 결과는 둘 중 하나로 섞여 들어갔다. 하네스 자신의 생성기(`new-backend-ums`)도 조인 투영을 `entity/` 의 `XxxView` 로, 매퍼 결과를 `dto/response/` 의 `MsgSendSummary` 로 두어 같은 공백을 보여 준다.
- **같은 서비스 안 다른 도메인의 테이블.** `architecture.md` 는 도메인 간 참조를 "service 를 통해서만" 으로 정했다(이슈 #39). 이 문장은 자바의 `entity`·`mapper` 참조를 막으려던 것인데, SQL 의 JOIN 까지 막는지는 적혀 있지 않았다. 목록 하나를 그리려고 도메인마다 service 를 불러 자바에서 이어 붙이면 페이징·정렬이 SQL 밖으로 밀려나므로, 구현자는 JOIN 을 골랐고 감사는 판정 근거를 찾지 못했다.

두 결정 모두 패키지 구조와 서비스 경계에 걸려 있어, 한 번 퍼진 뒤에는 대상 저장소마다 클래스 이동과 SQL 재작성이 필요하다.

## 결정

1. **테이블과 1:1 이 아닌 매퍼 결과 행은 `{domain}/mapper/row/` 에 `XxxRow` 접미사로 둔다.** 조인 결과, 여러 테이블에서 고른 컬럼의 투영, 집계 열이 붙은 행이 대상이다. `entity/` 는 테이블 1:1, `dto/request`·`dto/response` 는 API 계약이라는 구분을 지킨다. Row 는 API 응답으로 직접 반환하지 않고 Response 의 `from(XxxRow)` 로 바꾼다. SSOT 는 `architecture.md` `## 패키지 구조 컨벤션` 의 트리와 `conventions/persistence.md` `## 매퍼 결과 행` 이고, 접미사는 `glossary.md` 에 등록한다.
2. **같은 서비스 안 다른 도메인의 테이블은 매퍼 SQL 에서 JOIN·서브쿼리로 읽기만 한다.** 결과는 읽는 쪽 도메인의 `mapper/row/` 에 둔다. 다른 도메인의 `entity`·`mapper` 를 자바에서 참조하지 않는다는 종전 규칙(이슈 #39)은 그대로다.
3. **그 테이블에 대한 INSERT·UPDATE·DELETE 는 소유 도메인의 service 를 거친다.** 쓰기 규칙(상태 전이·검증·감사)이 소유 도메인 한 곳에만 있게 하기 위해서다.
4. **다른 앱 서비스의 테이블은 SQL 로도 읽지 않는다.** 같은 DB 에 있어도 그렇다. 서비스 경계를 넘는 읽기는 `internal-client` 의 Feign 으로만 한다.
5. **감사가 이 축을 본다.** `convention-audit` 교차비교에 다른 도메인 테이블 쓰기(24번)와 결과 행 위치(25번)를 둔다.
6. **자기 테이블이 없는 조회 전용 도메인은 `entity/` 없이 `mapper/` 와 `mapper/row/` 를 둘 수 있다.** 조건과 근거는 아래 `## 추기 1` 이 정한다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 조인 결과도 `entity/` 에 둔다 (`XxxView` 등) | entity 의 "테이블 1:1" 이라는 뜻이 깨진다. 다음 사람이 그 클래스를 테이블 모델로 읽고 `schema.sql` 에서 테이블을 찾는다 |
| 매퍼가 `dto/response` 를 직접 반환한다 | SQL 의 컬럼 변경이 곧 응답 계약 변경이 된다. 반대로 응답 필드를 하나 더하려고 SQL 을 고치게 된다. 계약 변경을 감사가 `contracts.md` 로 대조하는 축(교차비교 12번)이 SQL 변경에 섞인다 |
| 도메인 루트에 `dto/row/` 나 `row/` 를 둔다 | Row 는 매퍼의 출력이라 매퍼와 같은 자리에 있어야 어느 SQL 이 만드는지 바로 보인다. `dto/` 아래에 두면 API 계약으로 읽힌다 |
| 다른 도메인의 테이블은 SQL 로도 읽지 않고 service 를 거친다 | 목록·검색 화면에서 페이징·정렬·필터가 SQL 밖으로 밀려나 N+1 이나 메모리 페이징이 된다. 이슈 #39 의 규칙이 막으려던 것은 자바 참조로 생기는 결합이고, 읽기 SQL 은 테이블 변경 때 같은 서비스 안에서 함께 고쳐진다 |
| 다른 도메인 테이블에 쓰기도 허용한다 | 소유 도메인의 쓰기 규칙을 건너뛰는 경로가 생긴다. 그 경로는 테스트로 잘 드러나지 않는다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (문서만 바뀜) | 두 문서의 해당 절·트리 한 줄·용어 한 행·감사 두 행을 걷어내면 된다 |
| 대상 저장소에 `mapper/row` 가 쌓인 뒤 | Row 마다 패키지 이동과 매퍼 XML 의 `resultType` 수정이 필요하다. 이름이 접미사로 고정돼 있어 찾기는 쉽다 |
| 다른 도메인 테이블을 읽는 SQL 이 쌓인 뒤 | 읽기를 다시 금지하면 그 SQL 마다 service 조합으로 다시 짜야 한다. 페이징이 걸린 쿼리는 재작성 비용이 크다 |

## 결과

- 반영할 문서: `architecture.md` `## 패키지 구조 컨벤션`(트리·설명·도메인 간 참조), `conventions/persistence.md` `## 매퍼 결과 행`(신설), `conventions/api.md` `## DTO static factory 패턴`(`from(XxxRow)`), `glossary.md`(결과 행 `row` 접미어), `naming-check` SKILL, `convention-audit` SKILL 교차비교 24·25번·§4
- 이 결정 때문에 **할 수 없게 된 것**: 조인 결과를 `entity/` 나 `dto/` 에 두는 것. 다른 도메인의 테이블에 매퍼가 직접 쓰는 것. 같은 DB 에 있는 다른 서비스의 테이블을 SQL 로 읽는 것
- 이 결정이 **바꾸지 않는 것**: 다른 도메인의 `entity`·`mapper` 를 자바에서 참조하지 않는다는 이슈 #39 의 규칙. 이미 생성된 대상 저장소의 코드(소급하지 않는다)

## 확정하지 않은 것

없음. 처음 결정 때 남긴 생성기 투영 클래스는 추기 2 에서 정리했다.

## 추기 1 (2026-10-20) — 조회 전용 도메인 (이슈 #202, 요청자 결정)

- **문제**: `architecture.md` 는 테이블이 없는 도메인에 `entity/`·`mapper/` 를 만들지 않게 한다(짝 규칙).
  그런데 결정 2 는 같은 서비스 안 다른 도메인의 테이블을 SQL 로 읽게 했다. 자기 테이블 없이 다른
  도메인의 테이블만 읽어 화면을 그리는 도메인(예: 대시보드)은 두 규칙 사이에서 매퍼를 둘 자리가 없었다.
  처음 결정 때는 `## 확정하지 않은 것` 에 남겼다.
- **결정**: 그런 도메인은 `entity/` 없이 `mapper/` 와 `mapper/row/` 를 둘 수 있다. 조건은 셋이다.
  1. 그 매퍼는 **SELECT 만** 가진다. INSERT·UPDATE·DELETE 는 두지 않는다.
  2. 결과는 **`mapper/row/` 의 `XxxRow` 에만** 둔다. **`entity/` 는 만들지 않는다.**
  3. 쓰기는 지금처럼 테이블을 소유한 도메인의 service 를 거친다(결정 3).
- **근거**: 자기 테이블이 없으니 테이블 1:1 모델(entity)이 설 자리가 없다. 이 도메인의 매퍼에 쓰기가
  생기면 그것은 곧 남의 테이블에 쓰는 경로라 결정 3 을 건너뛴다. 읽기만 남기면 결정 2 의 범위 안이다.
- **기각**: 소유 도메인들의 service 를 불러 자바에서 이어 붙이게 하는 것(결정 2 의 기각 사유와 같다 —
  페이징·정렬이 SQL 밖으로 밀려난다), 조회 전용 도메인에도 빈 `entity/` 나 투영용 entity 를 두는 것
  (테이블이 없는 클래스가 테이블 모델로 읽힌다 — 결정 1 의 기각 사유와 같다).
- **반영**: `architecture.md` `## 패키지 구조 컨벤션` 의 짝 규칙 단서, 스펙 0028 A10, `convention-audit`
  SKILL 교차비교 24·25번의 판정
- **되돌리는 비용**: 조회 전용 도메인이 쌓인 뒤 금지하면 그 매퍼마다 SQL 을 소유 도메인으로 옮기거나
  service 조합으로 다시 짜야 한다. 결정 2 를 되돌리는 비용과 같은 종류다.

## 추기 2 (2026-10-20) — 생성기 템플릿 정합

- **문제**: 하네스 생성기가 결정 1 과 어긋난 코드를 냈다. `new-backend-ums` 는 조인·투영 결과를
  `entity/` 의 `SenderProfileView`·`MsgTemplateView`·`VendorConnectionView` 와 `dto/response/` 의
  `MsgSendSummary` 로 두었고, 감사 로그 템플릿의 `AuditLogMapper` 는 `insert`·`selectList`·`countList`·
  `selectByLogId` 처럼 매퍼 네이밍 규칙 밖의 이름을 썼다. 처음 결정 때는 `## 확정하지 않은 것` 에 남겼다.
- **반영**: 세 View 는 `{domain}/mapper/row/` 의 `SenderProfileRow`·`MsgTemplateRow`·`VendorConnectionRow`
  로 옮겼다. 응답 원소였던 `MsgSendSummary` 는 `mapper/row/MsgSendSummaryRow` 와
  `dto/response/MsgSendSummaryResponse.from(MsgSendSummaryRow)` 로 나눴다. 감사 매퍼는 `insertAuditLog`·
  `selectAuditLogListByCondition`·`selectCountAuditLogByCondition`·`selectAuditLogByLogId` 로 바꿨다.
  `selectLatestMsgTemplateVersionId` 는 MAX 집계가 아니라 `ORDER BY … LIMIT 1` 이라 `selectMax…` 로 바꾸지
  않았다. 재현 판정은 Python `test_매퍼_결과_행은_mapper_row_에_둔다` 와 커맨드 ㉜-2b 다.
- **바꾸지 않는 것**: 이미 생성된 대상 저장소의 코드(소급하지 않는다)
