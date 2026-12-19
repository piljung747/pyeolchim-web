# 0053. 내부 API 의 경로·질의에 개인정보를 싣지 않고, 이미 실린 호출은 예외를 원인 없이 재포장한다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-10-16 |
| 관련 | `conventions/api.md` `## 경로·질의의 개인정보`, `conventions/clients.md` `## 에러 처리 지침`, `conventions/logging.md` `## 금지`, `convention-audit` SKILL §5, 이슈 #140 |

## 맥락

이슈 #140 은 두 규약이 같은 코드에 반대 행동을 요구한 실측이다. `conventions/clients.md` 는 Feign·RestTemplate 예외를 변환하지 말라고 하면서 그 근거로 "변환은 스택트레이스만 잃고 얻는 것이 없다"를 들었다. `conventions/logging.md` 는 PII 원문 로그를 금지했다. 그런데 클라이언트 예외의 메시지에는 요청 URL 이 들어간다.

- Feign 의 HTTP 오류 예외 메시지는 `[status] [reason] during [METHOD] to [URL] [Client#method]` 형식이고, 응답 본문 일부가 뒤에 붙는다.
- 연결 실패·타임아웃(`RetryableException`)의 메시지도 `... executing METHOD URL` 형식이라 URL 을 담는다.
- RestTemplate 의 I/O 오류(`ResourceAccessException`)도 `I/O error on GET request for "URL"` 형식이다.

그래서 `by-login-id/{loginId}`, `by-phone/{phoneNum}`, `?loginId=` 처럼 경로나 질의에 PII 가 실린 호출이 404 이외의 오류로 실패하면, 변환하지 않고 전파하라는 규약을 그대로 지킨 결과로 `GlobalExceptionHandler` 의 `ERROR Unhandled exception` 로그와 `Caused by:` 줄에 PII 원문이 남는다. 대상 저장소(mnalist-demo-server, 스펙 0028)의 감사는 이것을 "위반 아님·규칙 충돌"로 판정했고, 어댑터 한 곳만 원인 없는 `IllegalStateException` 으로 재포장해 임시로 막았다. 같은 부류의 호출이 두 곳 더 남아 있었다.

선택지를 좁힌 제약은 셋이다.

1. **Feign 공통 설정은 이 저장소에 없다.** `@EnableDatauFeignClients` 는 공통 jar(`du-nbiz-java-common-spring`)가 제공하며, 그 jar 에는 `ErrorDecoder` 가 없다. URL 을 지우는 공통 처리는 라이브러리 변경이다.
2. **`ErrorDecoder` 하나로는 닫히지 않는다.** 디코더는 HTTP 오류 응답만 받는다. 연결 실패·타임아웃 예외는 디코더를 거치지 않고 URL 을 담은 채 올라온다.
3. **이미 배포된 내부 API 가 있다.** 경로를 바꾸면 호출자와 함께 바꿔야 하는 계약 변경이므로, 규약이 바뀐 날 한 번에 고칠 수 없다.

## 결정

1. **새 내부 API 는 경로·질의에 PII 를 싣지 않는다.** PII 를 조회 조건으로 받아야 하면 요청 본문으로 받는다(`POST`). 본문은 클라이언트 예외 메시지에 들어가지 않는다. 대상이 이미 id 로 식별되면 id 를 쓴다. SSOT 는 `conventions/api.md` 다.
2. **경로·질의에 PII 가 이미 실린 호출은 예외를 원인 없이 재포장한다.** 1 이전에 만든 내부 API, 그리고 계약을 바꿀 수 없는 외부 벤더 API 가 대상이다. 업무상 구분해야 하는 상태(예: 404)를 먼저 판별한 뒤, 나머지는 cause 를 붙이지 않은 예외로 바꿔 던진다. 메시지에는 URL 과 PII 를 넣지 않고, 호출 이름과 HTTP status 처럼 추적에 필요한 값만 넣는다. 재포장하기 전에 원래 예외를 로그로 남기지 않는다. 응답은 종전과 같은 500 `900000` 이므로 새 에러코드는 생기지 않는다. SSOT 는 `conventions/clients.md` `## 에러 처리 지침` 이다.
3. **예외 메시지와 cause 체인도 로그다.** `log.error("...", e)` 와 전역 핸들러가 남기는 스택트레이스는 예외 메시지를 그대로 기록하므로, PII 원문 금지는 예외 메시지에도 적용된다. SSOT 는 `conventions/logging.md` 다.
4. **감사가 이 축을 본다.** `convention-audit` §5 에 PII 를 경로·질의에 싣는 내부 API 의 신설과, PII 가 실린 호출의 원인 보존 전파를 점검 항목으로 둔다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 재포장 예외 조항만 둔다 (0028 방식의 승격) | 원인을 그대로 두고 증상만 막는다. PII 를 URL 에 싣는 API 가 계속 생기고, 호출마다 재포장을 기억해야 한다. 새로 만드는 자리는 설계로 막는 편이 싸다 |
| 경로·질의의 PII 를 전면 금지하고 재포장 예외를 두지 않는다 | 이미 배포된 내부 API 를 호출자와 함께 고치기 전까지 규약이 답하지 않는 기간이 생긴다. 계약을 바꿀 수 없는 외부 벤더 API 는 영원히 규약 밖에 남는다 |
| 생성기 템플릿에 URL 을 지우는 공통 처리를 넣는다 | 제약 1·2 때문에 디코더만으로는 닫히지 않고, `RetryableException` 까지 덮으려면 Feign `Capability` 수준의 구현이 필요하다. 이미 생성된 프로젝트에는 소급되지 않는다. 다시 검토한다면 공통 jar 에 넣는 것이 맞는 자리다 |
| 변환을 금지한 규칙은 그대로 두고 로그 마스킹으로 막는다 | 로그 패턴 수준의 마스킹은 PII 의 모양(로그인 id 등)을 일반적으로 알 수 없어 판정할 수 없다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (문서만 바뀜) | 세 문서의 해당 절과 감사 항목을 걷어내면 된다 |
| 대상 프로젝트가 본문 조회 API 를 만든 뒤 | API 를 다시 경로 방식으로 돌릴 이유는 없다. 되돌리는 것은 규약 문구뿐이다 |
| 재포장 어댑터가 쌓인 뒤 | 공통 jar 가 URL 제거를 맡게 되면 어댑터의 재포장을 걷어낼 수 있다. 어댑터마다 한 줄 수준이다 |

## 결과

- 반영할 문서: `conventions/api.md`(신설 절), `conventions/clients.md` `## 에러 처리 지침`(예외 조항), `conventions/logging.md` `## 금지`(예외 메시지 행), `convention-audit` SKILL §5
- 이 결정 때문에 **할 수 없게 된 것**: 새 내부 API 를 `GET /internal/v1/{도메인}/by-phone/{phoneNum}` 처럼 PII 경로로 만드는 것. PII 가 실린 호출의 예외를 원인째 전파하는 것
- 이 결정이 **미루는 것**: 이미 배포된 PII 경로 내부 API 를 본문 조회로 옮기는 일정. 대상 저장소가 계약 변경 절차(`contracts.md`)로 정한다

## 확정하지 않은 것

- **게이트웨이를 거치는 공개 API 의 경로·질의 PII** — 접근 로그와 게이트웨이 로그에도 URL 이 남지만 이슈 #140 의 범위 밖이다. 공개 API 의 조회 방식(예: 아이디 중복 확인)은 화면 계약과 함께 정해야 하므로 실측 사례가 나오면 다시 본다.
- **공통 jar 의 URL 제거 처리** — 라이브러리 저장소의 결정이다. 들어오면 결정 2 의 재포장은 선택이 된다.
- **제공 측 오류 응답 본문의 PII** — Feign 오류 메시지에는 응답 본문 일부가 붙으므로, 제공 측이 `BizException` 메시지에 PII 를 넣으면 호출 측 로그에 그대로 남는다. 지금은 `error-codes.md` 에 이를 막는 규칙이 없다. 결정 3 이 호출 측 로그에는 적용되지만, 제공 측 메시지 작성 규칙은 실측 사례가 나오면 정한다.
