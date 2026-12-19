# 0057. trace 로 나가는 데이터에도 로그 금지 목록을 적용하고, Boot BOM 밖 라이브러리는 선언하는 자리에 고정 버전으로 적는다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-10-23 |
| 관련 | 이슈 #228, `conventions/logging.md` `## trace 로 나가는 데이터`, `conventions/security.md` `## 로그·응답에 담지 않는 것`, `conventions/config.md` `## DB 전용 의존`·`### JDBC 관측 (옵트인)`, `conventions/build.md` `## Boot BOM 밖 라이브러리의 버전`, `convention-audit` SKILL 교차비교 26번·§5 |

## 맥락

이슈 #228 은 mnalist-server 가 JDBC span(`datasource-micrometer`)을 도입하면서 규약이 답하지 않아 프로젝트 ADR 로 메운 자리를 모은 제보다.

1. **span 태그의 민감정보.** 바인딩 값을 span 태그에 싣지 않는다고 판정할 근거가 없었다. `logging.md` 의 금지 목록은 로그만 다루고, `security.md` 에도 span attribute 조항이 없다. span 태그·이벤트·baggage 는 collector 를 거쳐 trace 백엔드에 저장되고, 애플리케이션 로그와 보존 기간·열람 권한이 따로 정해진다.
2. **JDBC 관측을 켜는 방법.** `config.md` 의 Distributed Tracing 절은 OTLP 주소와 샘플링만 다루고, JDBC span 을 켤지와 켤 때 꺼 둘 옵션을 정하지 않는다.
3. **BOM 밖 라이브러리의 버전 고정 위치.** `build.md` 의 버전 고정 규약은 du-nbiz jar 에 한정된다. 생성기 템플릿에서도 `java-jwt` 는 Java convention plugin, `embedded-redis` 는 앱 convention plugin, `mybatis-spring-boot-starter` 는 서비스별 `build.gradle` 에 리터럴로 들어가, 대상에서 고정 위치의 관행이 갈렸다.
4. **DB 전용 라이브러리의 선언 위치.** `config.md` 의 DB 드라이버 절은 드라이버만 다뤄, DB 를 쓰는 서비스에만 필요한 라이브러리를 앱 플러그인에 둘지 서비스별 `build.gradle` 에 둘지 답하지 않았다.

## 결정

1. **`logging.md` 의 금지 목록을 span 태그·span 이벤트·baggage 에도 그대로 적용한다.** SQL 바인딩 값과 요청·응답 body·헤더 전체는 span 에 싣지 않는다. baggage 에는 비즈니스 id 외의 값을 싣지 않는다. span 에 기록한 예외의 메시지에도 예외 메시지·cause 체인 규칙과 `## 비밀값을 입력으로 받는 호출` 이 적용된다. `security.md` 는 별도 조항을 두지 않고 그 절을 가리킨다.
2. **JDBC span 은 옵트인이다.** 생성기는 배선하지 않는다. 켜는 서비스는 `jdbc.datasource-proxy.include-parameter-values` 를 `false`(라이브러리 기본값)로 두고, 같은 라이브러리의 쿼리 로깅은 켜지 않는다. 샘플링 비율은 프로파일 표를 그대로 따른다.
3. **BOM 밖 라이브러리의 버전은 의존을 선언하는 자리에 리터럴로 적는다.** 동적 범위는 금지한다. 같은 좌표를 여러 곳에서 선언하면 모든 선언의 버전이 같아야 하고, 짝 아티팩트(`-test`)도 같은 버전으로 맞춘다. 선언하는 자리는 그 의존이 필요한 범위(모든 모듈·모든 앱·DB 를 쓰는 서비스·특정 모듈)로 고른다. 현재 생성기 템플릿이 이미 이 선을 따르므로 템플릿은 바꾸지 않는다.
4. **DB 를 쓰는 서비스에만 필요한 라이브러리는 그 서비스의 `build.gradle` 에 둔다.** DB 드라이버와 같은 이유다. `config.md` 의 `## DB 드라이버` 절을 `## DB 전용 의존` 으로 넓힌다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| `security.md` 에 trace 전용 절을 새로 둔다 | 금지 목록이 두 문서로 나뉘어 한쪽에 항목을 더할 때 다른 쪽이 낡는다. 로그와 trace 는 같은 데이터가 다른 백엔드로 나가는 것이라 목록 하나로 다룬다 |
| 마스킹한 값은 span 태그에 실어도 된다 | span 태그는 검색 키로 쓰이고 서비스 간에 모여 하나의 trace 로 보인다. 마스킹 형식이 서비스마다 갈리면 다시 규약 공백이 된다. 식별이 필요하면 비즈니스 id 로 충분하다 |
| 생성기가 JDBC 관측을 기본으로 탑재한다 | DB 를 쓰는 모든 서비스에 span 수와 trace 백엔드 저장량이 늘어난다. 필요성은 서비스마다 다르고, 바인딩 값 규칙만 지키면 켜는 시점을 늦춰도 되돌릴 비용이 없다 |
| Gradle version catalog(`gradle/libs.versions.toml`)로 버전을 모은다 | 생성기 템플릿과 `add-service`·`add-ums`·`add-batch-job` 이 모두 바뀌고, 이미 생성된 대상에는 소급되지 않아 두 형식이 섞인다. 같은 좌표의 버전 일치는 감사로 판정할 수 있다 |
| build-logic 의 상수 한 곳에 BOM 밖 버전을 모은다 | version catalog 와 같은 이유로 생성기 변경이 커지고, 서비스 `build.gradle` 만 읽어서는 버전이 보이지 않는다 |
| DB 전용 라이브러리를 앱 convention plugin 에 둔다 | DB 를 쓰지 않는 앱까지 의존을 끌고 가고, 자동설정이 DataSource 를 찾다가 기동이 깨질 수 있다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (규약 문서만 바뀜) | 다섯 문서의 조항과 감사 항목을 되돌리면 된다 |
| 대상이 서비스별 리터럴로 버전을 맞춘 뒤 version catalog 로 옮길 때 | 모든 `build.gradle` 의 좌표를 catalog 참조로 바꾸고 생성기를 함께 고쳐야 한다. 규약이 지금 리터럴을 정했다고 이 비용이 커지지는 않는다 |

## 결과

- 반영한 문서: `conventions/logging.md`(`## trace 로 나가는 데이터` 신설), `conventions/security.md`, `conventions/config.md`(`## DB 전용 의존`·`### JDBC 관측 (옵트인)`), `conventions/build.md`(`## Boot BOM 밖 라이브러리의 버전` 신설), `conventions.md` 인덱스, `convention-audit` SKILL 교차비교 26번·§5
- 이 결정 때문에 **할 수 없게 된 것**: 바인딩 값·PII 원문을 span 태그에 싣는 것, JDBC 관측에서 파라미터 값 기록을 켜는 것, BOM 밖 라이브러리에 동적 범위를 쓰는 것, 같은 좌표를 서비스마다 다른 버전으로 두는 것
- 이 결정이 **바꾸지 않는 것**: 생성기 템플릿(이미 이 선을 따른다), 샘플링 비율과 OTLP 배선, 이미 생성된 대상 저장소의 코드
