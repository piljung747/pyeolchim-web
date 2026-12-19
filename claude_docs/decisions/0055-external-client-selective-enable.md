# 0055. 외부 벤더 클라이언트는 패키지를 스캔하지 않고, 호출 서비스가 `@EnableXxxExternalClients` 에 나열한 것만 등록한다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-10-20 |
| 관련 | 이슈 #214, `architecture.md` `## 외부 API 통신`, `conventions/clients.md` `## 외부 벤더 통신`, `playbooks/add-external-client.md`, `new-external-client` SKILL |

## 맥락

이슈 #214 는 서비스가 둘 이상인 프로젝트에서 드러났다. `add-external-client payhub --service=order-service` 를 실행하면, payhub 를 쓰지 않는 example-service 의 테스트 4건이 `PayhubProperties` 의 base-url 미설정으로 컨텍스트 로드에 실패했다.

원인은 생성기가 아니라 템플릿의 설계였다. `@EnableXxxExternalClients` 은 `@ComponentScan(basePackageClasses = …)` 로 `externalclient` 패키지 전체를 스캔했다. 그래서 이 어노테이션을 단 앱은 모든 벤더 클라이언트와, `ExternalClientConfiguration` 의 `@EnableConfigurationProperties` 에 등록된 모든 벤더 Properties 를 로드했다. 벤더 Properties 는 base-url 이 없으면 생성자에서 실패하므로(fail-fast), 벤더가 하나 늘 때마다 `@EnableXxxExternalClients` 을 단 모든 앱이 그 벤더의 설정을 갖춰야 기동할 수 있었다. `architecture.md` 가 적은 "**호출하는** 서비스의 Application 클래스에 `@EnableXxxExternalClients` 을 설정한다" 는 의도는 어노테이션을 붙이는 단위에서만 지켜졌고, 로드되는 벤더의 단위에서는 지켜지지 않았다.

## 결정

1. **`@EnableXxxExternalClients` 은 `Class<?>[] value()` 로 그 앱이 쓰는 클라이언트를 나열받는다.** `@Import(ExternalClientImportSelector.class)` 가 나열된 클래스만 등록한다. 패키지 스캔은 하지 않는다.
   ```java
   @EnableXxxExternalClients({PayhubClient.class})
   public class OrderServiceApplication { }
   ```
2. **벤더 Properties 는 그 벤더의 클라이언트 클래스가 `@EnableConfigurationProperties(XxxProperties.class)` 로 직접 등록한다.** 클라이언트가 등록될 때만 Properties 도 바인딩되므로, 클라이언트를 나열하지 않은 앱은 그 벤더 설정이 없어도 기동한다. 벤더 Properties 를 모아 등록하던 `ExternalClientConfiguration` 은 템플릿에서 없앤다.
3. **생성기 `add-external-client --service=` 는 호출 서비스 Application 의 나열에 클라이언트를 더한다.** 어노테이션이 없으면 `@EnableXxxExternalClients({XxxClient.class})` 로 만들고, 있으면 목록 끝에 더한다. 같은 클라이언트는 두 번 넣지 않는다.
4. **이미 생성된 프로젝트에는 소급하지 않는다.** 생성기는 대상의 `@EnableXxxExternalClients` 정의가 옛 형식(패키지 스캔)이면 종전처럼 어노테이션만 붙이고, 쓰지 않는 앱의 기동이 깨질 수 있다고 경고하며 옮기는 절차(`playbooks/add-external-client.md` `## 옛 형식에서 옮기기`)를 가리킨다. 새 클라이언트 템플릿은 `@Component` 와 `@EnableConfigurationProperties` 를 함께 달아 옛 형식의 스캔으로도 등록된다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 벤더별 `@Configuration` 에 `@ConditionalOnProperty(base-url)` 를 단다 | 사용법은 바뀌지 않지만, 호출 서비스에서 설정을 빠뜨리면 "base-url 미설정" 대신 "클라이언트 빈 없음" 으로 실패해 원인이 흐려진다. 해석되지 않은 `${…}` 는 속성이 있는 것으로 보여 조건을 통과한다 |
| 생성기가 `@EnableXxxExternalClients` 을 단 모든 앱에 벤더 설정을 넣는다 | 쓰지 않는 벤더의 시크릿을 모든 앱이 요구하게 된다. 원인을 그대로 두고 증상만 덮는다 |
| Application 에 벤더별 `@Import(XxxConfiguration.class)` 를 직접 단다 | `@EnableXxxExternalClients` 토큰의 역할이 사라지고, 벤더마다 Configuration 파일이 하나씩 는다 |
| 벤더별 `XxxConfiguration` 을 두고 어노테이션에는 클라이언트를 나열한다 | 클라이언트에서 Configuration 을 이름 규칙으로 찾아야 해 한 단계가 더 생긴다. 클라이언트가 Properties 를 직접 등록하면 그 단계가 필요 없다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (템플릿·생성기만 바뀜) | 어노테이션·선택기 두 파일과 생성기의 나열 처리를 되돌리면 된다 |
| 대상 저장소에 나열형이 퍼진 뒤 | 패키지 스캔으로 되돌리면 앱마다 어노테이션 인자를 지우고, 쓰지 않는 벤더의 설정을 모든 앱에 다시 넣어야 한다 |

## 결과

- 반영할 문서: `architecture.md` `## 외부 API 통신`, `conventions/clients.md` `## 외부 벤더 통신`, `playbooks/add-external-client.md`(체크리스트 2·3·5 와 `## 옛 형식에서 옮기기` 신설), `new-external-client` SKILL, `new-backend-project` SKILL
- 이 결정 때문에 **할 수 없게 된 것**: 인자 없이 `@EnableXxxExternalClients` 만 붙여 모든 벤더를 한 번에 켜는 것(컴파일 오류가 된다)
- 이 결정이 **바꾸지 않는 것**: 벤더 Properties 의 fail-fast, `externalRestTemplate` 사용, 이미 생성된 대상 저장소의 코드
