# 0050. UMS(알림/메시지 발송) 옵트인 생성기 — ums-service + ums-send-worker 한 벌을 검증된 mnalist-demo 템플릿(spec 0039 상태)에서 파생시키고, 워커는 batch.md 의 @Scheduled 금지에 대한 명시적 예외로 상시 폴링 데몬으로 둔다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-09-26 |
| 관련 | ADR 0029(엔진이 실행 SSOT), `new-backend-service`(add_service.py — ums-service 의 본), `new-backend-batch-job`(add_batch_job.py — 헤드리스 뼈대의 본), `conventions/batch.md`(@Scheduled 금지 — 이 ADR 이 UMS 워커에 한해 예외), mnalist-demo Phase B(ADR 0180~0200 — 참조 구현), **ADR 0071**(접수 상한·`Idempotency-Key` 멱등 접수 — 이 생성기의 접수 API 를 확장) |

## 맥락

메시지 발송 플랫폼(접수 → 공유 DB 큐 → 폴링 워커 → 벤더 어댑터 → 웹훅)은 여러 백엔드 프로젝트가 반복해 필요로 한다. mnalist-demo 가 이를 9개 슬라이스로 구현했고(스펙 0035~0043), 그 **spec 0039 상태**(단일 채널·평평한 벤더 카탈로그·자격증명, 다채널·정규화·관리자 이전)가 "동작하는 최소 발송 파이프라인"으로 완결적이다. 이를 옵트인 생성기로 만들어 신규 프로젝트가 재사용하게 한다.

## 결정

1. **검증된 코드에서 파생한다.** 템플릿은 LLM 생성이 아니라 mnalist-demo 커밋 `0be3fde`(spec 0039)의 실제 코드를 `@@TOKEN@@` 치환으로 뜬 것이다. 그 상태는 테스트가 통과한 코드다 — 생성기 산출물이 fresh 프로젝트에서 컴파일·테스트 통과함을 scaffold→add-ums→gradle test 로 실측 검증했다.

2. **두 모듈을 한 커맨드로.** `ums-service`(HTTP 앱, `add_service.py` 계열)와 `ums-send-worker`(헤드리스, `add_batch_job.py` 계열)는 공유 DB 로만 협력하는 한 벌이라 함께 만든다. 등록 4곳(settings·에러코드 대역+상수·project.md §5 두 행·게이트웨이 라우트)은 `add_service.py` 헬퍼를 재사용한다.

3. **워커는 상시 폴링 `@Scheduled` 데몬 — batch.md 금지의 예외다.** `conventions/batch.md` 는 인프로세스 스케줄링(`@Scheduled`)을 금지하고 외부 스케줄러(k8s CronJob)를 전제한다. 그러나 발송 워커는 "1회 실행 후 종료"가 아니라 큐를 주기적으로 훑어 즉시 발송하는 상시 데몬이다 — 외부 스케줄러 모델과 실행 형태가 다르다. 따라서 UMS 워커에 한해 `web-application-type: none` 헤드리스 뼈대는 batch 에서 빌리되 `@EnableScheduling` + `@Scheduled` 폴링을 쓴다. 이 예외는 UMS 워커에만 국한한다.

4. **공유 DB 는 H2 TCP(로컬).** 인메모리 H2 는 프로세스별이라 두 앱이 공유하지 못한다. 접수 앱(ums-service)이 main 에서 H2 TCP 서버(기본 9092)를 호스트하고 워커가 접속한다. `scripts/run-ums-local.sh` 가 순서(ums-service 먼저)를 강제한다. dev+ 는 공유 MySQL 이라 이 제약이 없다(MySQL SKIP LOCKED 로 다중 워커 전환하는 지점을 주석으로 남긴다).

5. **common 공유 심볼을 함께 넣는다.** 두 앱이 쓰는 `common/crypto/EncryptField`(저장 암호화 경계 마커, 데모 no-op)와 `common/ums/{MsgRequestStat,MsgSendStat,WebhookStat}`(상태 enum)은 프로젝트 common 에 없으면 컴파일이 깨진다. 생성기가 대상 common 에 렌더하되 이미 있으면 덮지 않는다.

6. **스켈레톤은 시작점이다 — 데모 전체가 아니다.** 다채널 라우팅·마스터 정규화·시스템 관리자 CRUD·건별 브로드캐스트(데모 슬라이스 0040~0043)는 넣지 않는다. 이들은 "확장 방법" 참고 구현으로 남기고, 스켈레톤은 단일 채널·평평한 카탈로그의 검증된 출발점만 제공한다.

7. **옵트인 두 경로.** (a) 프로젝트 생성 시 `scaffold --ums`(new-backend-project) — 완성된 프로젝트에 `add_ums.run()` 을 그대로 불러 배선을 재사용한다. (b) 나중에 `/new-ums`(add-ums) — 기존 프로젝트에 얹는다. 게이트웨이는 요구하지 않는다: 있으면 `/v1/ums/**` 라우트, 없으면 ums-service 직접 노출(client-cred, 게이트웨이 밖 — mnalist-demo ADR 0183 정합).

## 고려한 대안

- **워커를 batch-service 골격 그대로(외부 스케줄러) 두기** — 발송 워커의 실행 형태(상시 폴링)와 어긋난다. 1회 실행 후 종료 모델은 큐 드레인에 맞지 않아 기각(결정 3).
- **데모 9슬라이스 전체를 템플릿화** — 60+ 파일, 시작점이 아닌 완성품을 박고 유지보수 부담이 크다. 스켈레톤의 목적(동작하는 최소 출발점)과 어긋나 기각(결정 6).
- **`@@SERVICE@@` 등으로 모듈명까지 매개변수화** — UMS 는 고정 이름 두 모듈이라 서비스명 매개변수가 불필요하다. 프로젝트 종속 토큰(패키지·에러코드·플러그인·포트)만 매개변수화한다.
