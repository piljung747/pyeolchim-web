# ADR 0025 — 쿠버네티스 배포 기준선: graceful shutdown 배선 · 프로브 매핑 명문화 · Dockerfile 통로

- 상태: 수용
- 날짜: 2026-08-28
- 요청: "하네스로 개발한 서비스들이 올라가는 환경이 쿠버네티스라는 걸 감안해서 개발을 해야 한다"
  (요청자 지시). 베이스 이미지 계열·통로 범위는 요청자가 확정했다.

## 배경

하네스 생성물의 실제 배포 환경이 쿠버네티스라는 사실이 확인됐다. 점검 결과 이미 맞는 자리가
많았다 — 배치는 처음부터 k8s CronJob 모델(`conventions/batch.md`), 세션은 Redis 라 무상태,
설정·시크릿은 `${ENV}` 주입, Feign url·게이트웨이 uri·CORS·OTLP 전부 env override 가능,
`/monitoring`(살아있음)·`/actuator/health`(준비됨) 역할 분리도 실재(`architecture.md`).

공백은 셋이었다:

1. **graceful shutdown 미배선** — Boot 3.2 의 기본값은 `immediate` 다 (graceful 이 기본이 된
   것은 3.4부터). k8s 롤링 업데이트마다 SIGTERM 시점의 in-flight 요청이 그냥 끊긴다.
2. **프로브 매핑 미문서화** — 두 엔드포인트의 역할 분리는 있는데 "k8s 매니페스트에 어느 쪽을
   어느 프로브에 배선하나"가 어디에도 없다. 규칙이 없는 자리는 실행마다 갈린다.
3. **컨테이너화 통로 부재** — Dockerfile·이미지 빌드가 하네스 어디에도 없다. 생성물은 이미지
   없이는 k8s 에 못 올라가는데 그 방법이 전부 하네스 밖(조직 CI)에만 있다.

## 결정

### 1. graceful shutdown 은 공통 yml 이 소유한다

`application-common.yml`(스캐폴딩 템플릿)에 `server.shutdown: graceful` +
`spring.lifecycle.timeout-per-shutdown-phase: 30s` 를 넣는다. 서비스별 yml 이 아니라 공통이다 —
전 서비스가 같은 종료 규약을 가져야 하고, 서비스마다 두면 새 서비스가 빠뜨린다.
배치(`web-application-type: none`)에는 `server.*` 가 무시되고 lifecycle 유예만 적용된다 — 무해하다.
k8s 의 `terminationGracePeriodSeconds`(기본 30s)는 이 유예보다 **길거나 같아야** 한다 —
짧으면 유예가 끝나기 전에 SIGKILL 이 온다 (`conventions/config.md` 에 명문화).

### 2. 프로브 매핑은 기존 두 엔드포인트를 그대로 쓴다

- `livenessProbe` → `GET /monitoring` — 의존성을 보지 않고 항상 200. DB 가 죽었다고 재시작해봐야
  DB 는 살아나지 않는다 — liveness 가 의존성을 보면 장애가 재시작 폭풍으로 증폭된다.
- `readinessProbe` → `GET /actuator/health` — 구성요소 상태 판정. 의존성이 죽으면 트래픽만 뺀다.

Boot 의 프로브 그룹(`/actuator/health/liveness`·`/readiness`)으로 갈아타지 않는다(기각 참조).
매핑과 매니페스트 예시는 `conventions/config.md` 쿠버네티스 절이 담는다.

### 3. Dockerfile 통로 — 렌더러 하나, 옵트인 + 실물 감지

- **형식의 SSOT 는 템플릿 하나다**: `new-backend-service/templates/Dockerfile.tmpl` +
  `scripts/render-dockerfile.sh`. 다른 생성기는 렌더러를 그대로 부른다 — 스캐폴딩 `--ci` 가
  ci-setup 생성기를 부르는 것과 같은 규율(로직 사본 금지).
- **스캐폴딩은 `--docker` 옵트인** — 컨테이너 배포는 프로젝트의 사실이지 하네스가 추측할
  기본값이 아니다 (`--ci`·`--release` 와 같은 선).
- **기존 프로젝트 생성기(add-service·add-gateway·add-batch-job)는 실물 감지** — 다른 앱에
  `apps/*/Dockerfile*` 이 있으면 이 프로젝트의 배포가 컨테이너라는 사실이므로 새 모듈에도
  함께 만든다 (포트·로그인 모양 감지와 같은 규율 — 기억이 아니라 실물에서 읽는다).
  add-service 는 `--docker`/`--no-docker` 로 감지를 뒤집을 수 있다.
- **기존 Dockerfile 은 절대 덮지 않는다** (파일 단위) — 남의 빌드 방법을 조용히 바꾸지 않는다
  (ci-setup 이 기존 워크플로를 거부하는 것과 같은 선).
- **이미지 빌드·푸시·태그는 범위 밖** — 조직 CI 가 이미 한다. Dockerfile 은 "어떻게
  빌드하나"의 SSOT 만 담는다.

### 4. 형식은 실물형 — 사전 빌드 jar COPY · 환경별 3종 · gradle:8-jdk21-alpine (실물 대조로 확정)

**같은 날 실물 대조**(요청자 지시 — eventu-auth 의 운영 중 `Dockerfile-{dev,stage,live}` 3종
+ 인리포 `deploy/{env}-dep.yaml·{env}-service.yaml`)가 초판(멀티스테이지 자체 빌드·JRE
런타임·non-root·layertools·EXPOSE)을 교체했다. 확정 형식:

- **jar 는 밖에서(CI) 빌드하고 Dockerfile 은 `COPY build/libs/*.jar` 만** — 조직 CI 가
  소비하는 실물 흐름이고, Docker 안 빌드(`COPY . .` + gradle)는 소스 한 줄에 레이어 캐시가
  전부 깨진다. 빌드 컨텍스트는 `apps/{서비스}` 다.
- **환경별 Dockerfile 3종** — `-dev`/`-stage`/`-live` 가 `--spring.profiles.active=dev|stage|prod`
  를 ENTRYPOINT 에 베이크한다. 배포 매니페스트가 프로파일 env 를 넣지 않는 조직 흐름이라,
  단일 이미지 + env 방식으로 가면 **local 프로파일로 뜨는 사고**가 난다.
- **경로 `/serverapp/app.jar` 고정** — 매니페스트가 `/serverapp/log`·`/serverapp/key` 를
  NFS 마운트한다. root 로 돈다 — non-root 로 바꾸면 그 볼륨 쓰기가 깨질 수 있어 실물을 따른다.
- **베이스 `gradle:8-jdk21-alpine`** — 조직 관행 계열(실물은 jdk17). jdk 만 21 로 교정 —
  실물(eventu)은 Java 17 프로젝트라 jdk17 이 맞지만, 하네스 스택은 Java 21 이라
  (BE convention plugin 이 강제, `project.md` §7) jdk17 위에선
  `UnsupportedClassVersionError` 로 기동이 안 된다 (요청자 보고 후 확정).
- 초판의 개선 요소들은 **철회** — 멀티스테이지 자체 빌드는 CI 흐름과 어긋나고, non-root 는
  root 전제 NFS 로그 볼륨을 깨뜨릴 수 있고, EXPOSE 는 매니페스트(containerPort)가 소유하는
  값이다. 조직 표준과 이중 모양을 만드는 비용이 개선 폭보다 크다.

### 5. 배포 환경은 project.md 가 기록한다

`project.md` 말미에 `## 배포 환경` 절(무번호 — `## 페어 백엔드` 와 같은 모양)을 둔다.
플랫폼·프로브·이미지 통로가 기록될 자리다. 이 절이 없으면 "이 프로젝트가 어디에 뜨나"를
세션마다 구두로 다시 받는다 — 이번 요청 자체가 그 실례다.

## 기각한 대안

- **Boot 프로브 그룹(`/actuator/health/liveness`·`/readiness`) 전환** — 기존 규약
  (`/monitoring` 상시 생성, `architecture.md`)이 이미 실재하고 감시 도구·문서가 그 경로를
  본다. 전환은 전 서비스·문서·감시 배선이 걸린 소급 작업인데 얻는 것은 경로 이름뿐이다.
- **`bootBuildImage`(CNB)** — Docker 데몬이 빌드 머신에 필요하고 베이스 이미지 선택이
  빌드팩에 묶인다. 요청자가 베이스 계열을 직접 지정했다 — Dockerfile 이 그 지정을 그대로 담는다.
- **jib** — Gradle 플러그인 의존이 전 서비스 build.gradle 에 들어간다. 배포 방식이 빌드
  스크립트를 오염시키지 않는 쪽(파일 하나)을 택했다.
- **k8s 매니페스트(Deployment·Service) 렌더** — 매니페스트는 조직 배포 저장소(네임스페이스·
  리소스 정책·시크릿 운영)의 사실이라 하네스가 추측할 수 없다. 문서의 예시로만 남긴다.
- **ci-setup 에 이미지 빌드 워크플로** — 레지스트리 주소·인증 시크릿이 미정이고 조직 CI 가
  이미 이미지를 만든다. 기존 통로를 덮는 두 번째 통로가 된다 (요청자도 Dockerfile 만 확정).

## 미확정

- 이미지 태그 SemVer 전환 시점 (ADR 0020 미결 그대로 — 실물은 태그 없는 latest +
  `imagePullPolicy: Always`. Dockerfile 이 생겨 소비 준비는 됐다)
- ~~레지스트리 주소·인증~~ **해소 (같은 날 실물 대조)** — `ghcr.io/datauniverse-lab` +
  `imagePullSecrets: ghcrsecret`, 매니페스트는 인리포 `deploy/` (조직 관행으로 기록)
- FE(Next) Dockerfile — `output: standalone` 설정이 걸리는 별도 작업 (실수요 시)
- 구조화(JSON) 로깅 — 조직 로그 파이프라인에 달린 선택
- DB 마이그레이션 도구 (기존 미결 — 롤링 배포에서 더 절실해졌다. `context.md`)

## 추기 (2026-11-13) — Next 앱 프로브 (이슈 #346)

결정 2 는 BE 프로브만 정했다. FE(Next) 앱은 ADR 0043 이 `app/api/**` 를 예외 없이 금지해
헬스체크 경로를 둘 자리가 없었고, 문서에 절차가 없어 대상(mnalist-web)이 `/favicon.ico` 로
우회했다. favicon 은 앱 라우터 메타데이터 라우트라 기동 직후 첫 요청이 느려 live 배포마다
readiness 가 `timeoutSeconds: 5` 를 넘겼다.

**결정 (요청자 확정 — 2안):** Route Handler 금지는 그대로 두고, Next 앱의 프로브 형태를 규약에 적는다.

1. 기본형은 `tcpSocket`(Next 리슨 포트)이다. middleware 를 거치지 않아 `matcher` 와 무관하다.
2. HTTP 응답까지 확인해야 하면 `public/` 정적 파일에 `httpGet` 을 건다. 이때 middleware
   `matcher` 에서 그 경로를 반드시 제외한다 (kubelet 요청에는 쿠키·`x-forwarded-for` 가 없다).
3. 메타데이터 라우트(`app/favicon.ico`·`app/icon.*`), 화면 경로, `app/api/**` 는 프로브 경로로 쓰지 않는다.
4. 규약 본문은 `conventions/frontend.md` `쿠버네티스 프로브` 절이다 (`config.md` 는 BE 설치본에만 가서
   FE 설치본이 읽지 못한다).

**기각한 대안:**

- **헬스체크용 `app/api/health/route.ts` 한 파일만 ADR 0043 의 예외로** — FE 에는 DB 같은 의존성이 없어
  HTTP 헬스체크가 알려 주는 것이 "프로세스가 응답한다" 뿐이고, 그것은 포트 확인으로 충분하다. 예외 하나가
  금지 규칙에 갈래를 만들고 `fe-check` 판정·문서를 함께 흔든다 (ADR 0043 이 세션 종료 예외를 기각한 논리와 같다).
- **`fe-check` 가 대상 `deploy/` 매니페스트의 프로브 경로를 판정** — 매니페스트는 조직 배포의 사실이라
  하네스가 소유하지 않는다 (위 기각 대안 'k8s 매니페스트 렌더' 와 같은 이유). 문서와 selftest 로 둔다.

### 개정 (2026-11-16) — 기본형을 정적 파일 `httpGet` 으로 (이슈 #346 후속)

위 1·2항의 기본형과 대안을 맞바꾼다 (요청자 확정). **기본형은 `public/` 정적 파일 + `httpGet`**
(예: `public/healthz.txt`, middleware `matcher` 에서 그 경로 제외 필수)이고, `tcpSocket` 은
middleware 를 고칠 수 없을 때의 대안이다. 3·4항과 기각한 대안 두 건의 결론은 그대로다.

- **바꾼 이유:** `tcpSocket` 은 포트가 열렸는지만 본다. 요청 처리가 고장 난 프로세스도 Ready 로
  판정해, "트래픽을 보내도 되는가" 라는 readiness 의 목적에 못 미친다. 정적 파일 `httpGet` 은
  Next 의 요청 처리 경로(middleware 포함)를 실제로 지나 응답하는지까지 보면서 화면 렌더링에는
  묶이지 않는다. 실무에서 흔한 형태도 `httpGet` 이다.
- **정정:** 위 기각 대안의 근거 중 "포트 확인으로 충분하다" 는 틀렸다. 의존성 확인은 없어도 요청
  처리 여부는 HTTP 로만 확인된다. Route Handler 예외를 기각한 결론은 유지한다 — 정적 파일
  `httpGet` 이 같은 수준의 확인을 예외 없이 준다.
- **치르는 비용:** `matcher` 제외를 빠뜨리면 kubelet 요청이 허용 IP 검사·인증 리다이렉트에 막혀
  파드가 Ready 가 되지 않는다. 배포가 멈춰 바로 드러나는 실패라 조용히 잘못되지는 않는다. 하네스는
  대상 middleware 를 판정하지 않으므로(위 기각 대안과 같은 이유) 규약 본문의 예시로 막는다.
  같은 부류로, `basePath` 를 경로에 붙이지 않거나 standalone 이미지에 `public/` 을 복사하지 않으면
  프로브가 404 를 받는다. 두 함정도 규약 본문에 적는다.
- **남는 한계:** 화면 렌더링 고장은 이 방식도 잡지 못한다. 확인 범위는 "Next 가 요청을 받아 응답한다" 까지다.
