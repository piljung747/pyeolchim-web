---
name: fe-build-check
description: "프론트 화면·e2e 작업을 끝내기 전의 마감 절차 — 타입 검사·빌드를 한 번에 돌리는 스크립트(NEXT_PUBLIC_API_BASE_URL 임시 주입·정리 포함), fe-check 를 빌드 전에 먼저 돌리는 순서, Bash 호출이 승인 대기로 막히지 않는 형태, 새 e2e spec 이 파싱되는지 확인, git diff 재독, 못 돌린 판정의 보고. '타입 검사와 빌드까지 확인해줘', '백엔드 테스트까지 확인해줘'(페어 백엔드 ../be), 화면 추가·링크 변경·e2e spec 작성 직후, 완료 보고 직전에 사용할 것."
---

# fe-build-check — 프론트 작업 마감

완료는 "파일을 썼다"가 아니라 아래를 **실행해서 본 것**이다. 순서대로, 각 단계는 한 번만 돌고 실패하면 원인을 읽고 고친 뒤 그 단계만 다시 돈다.

## 0. Bash 호출 형태 (이 환경에서 실측)

복합 명령은 승인 대기로 막혀 호출만 낭비된다 — 한 호출에 명령 하나만 쓴다.
- 막힌 형태: `cd X; cmd`, `cmd1; cmd2`, `VAR=값 npm run build`, `env VAR=값 cmd`, `sed -i` 여러 개, 중괄호+따옴표가 든 heredoc(`cat > f <<EOF`).
- 대신: 작업 디렉터리는 이미 저장소 루트라 `cd` 하지 않는다. 파일은 Write/Edit 로 쓴다. 환경변수가 필요한 빌드는 아래 3번 스크립트가 처리한다.
- 막히면 같은 명령을 되풀이하지 말고 위 형태로 쪼갠다.
- **페어 백엔드(`../be`)로 `cd` 하지 않는다.** `cd ../be && ./gradlew …` 는 통과해도 세션의 작업 디렉터리를 be 에 남긴다. 그 뒤의 `fe-check`·빌드·`git diff` 가 상대 경로라 전부 깨지거나 막혀, 요청된 프론트 검증이 미실행으로 끝났다(실측). 절대 경로 `gradlew` 도 승인 대기로 막혔다. BE 시험은 아래 2번 스크립트의 `--be` 로 돈다.

## 1. 구현 직후, 빌드 전에 `fe-check` 를 먼저

```bash
bash .claude/skills/frontend-verify/scripts/fe-check.sh .
```

이 workspace 에서 실측한 사실 (다른 도메인에도 같은 규약): 화면(`app/**`)이 `@/shared/api` 의 `httpClient`·`HttpError` 를 import 하면 "httpClient 이 계층을 건너뛰어 쓰인다" FAIL 이다. 404 같은 오류 판정은 `services/{도메인}/index.ts` 에 함수로 두고(`isExampleNotFoundError`), 상태코드 상수는 `services/{도메인}/constants.ts` 에 둔다. 화면은 그 함수만 import 한다. `constants/routes.ts` 변경은 병렬 머지 HIGH 알림이 뜨는데 차단이 아니다.

## 2. (페어 백엔드 시험 +) 타입 검사 + 빌드

```bash
bash .claude/skills/fe-build-check/scripts/build-check.sh .
```

백엔드를 함께 바꾼 작업이면 BE 시험을 같은 호출로 먼저 돈다. 모듈은 바꾼 서비스다. 인터넷이 없는 환경이면 `--offline` 을 붙인다(의존성은 Gradle 캐시에서 쓴다).

```bash
bash .claude/skills/fe-build-check/scripts/build-check.sh . --be ../be --module :apps:example-service --offline
```

BE 시험을 고치는 중이면 스크립트 대신 `../be/gradlew -p ../be :apps:example-service:test --offline -q` 를 단독으로 돌려도 된다 — 상대 경로, 한 호출에 명령 하나, `cd` 없음.

이 workspace 의 `next.config.ts` 는 `NEXT_PUBLIC_API_BASE_URL` 이 비면 빌드를 거부한다. 스크립트가 임시 `.env.production.local` 을 만들고 끝나면 지운다(이미 env 파일이 있으면 건드리지 않는다). 종료 코드 `0` 통과 / `1` BE 시험·tsc·빌드 중 실패(결과 줄의 `be=·tsc=·build=` 로 어느 쪽인지 보고 고친다) / `2` 미실행(사유를 보고에 적는다).

## 3. e2e spec 을 새로 썼거나 고쳤다면

```bash
bash .claude/skills/e2e-check/scripts/e2e-check.sh .
```

페어 백엔드가 떠 있으면 시나리오까지 실행된다. 종료 `2`·백엔드 없음·`E2E_BACKEND` 게이트로 skip 이면 한 번만 시도하고 멈춘다 — 백엔드를 직접 기동하려 하지 않는다. 이때 spec 이 최소한 파싱·수집되는지는 `npx playwright test e2e/<파일>.spec.ts --list` 로 확인한다. 실행하지 못한 시나리오는 보고에 **"미실행 + 사유"** 로 적고, 코드에서 확인한 근거(예: 백엔드 컨트롤러·에러코드의 404)를 따로 적는다 — 통과로 쓰지 않는다.

## 4. 마지막: 변경분을 다시 읽는다

```bash
git status --short
```
```bash
git diff
```

- 새 파일은 Write 결과를 믿지 말고 목록에 모두 있는지, `.env*` 같은 임시 파일이 남지 않았는지 본다.
- **수정한 기존 파일은 diff 로 직접 읽는다.** Edit 의 부분 치환은 공백·줄바꿈을 깨뜨리고도 성공을 반환한다 — 이 workspace 에서 `export const createExample = async` 가 `createExample =async` 로 붙은 채 남았다. 다시 읽지 않으면 tsc·빌드는 통과해 못 잡는다. 있으면 Edit 으로 고친다.
- 요청이 지정한 문구·경로·파일명을 diff 와 한 번 대조한다.

## 5. 보고

검증한 것(명령·결과)과 못 돌린 것(미실행 + 사유)을 나눠 적는다. 커밋은 요청이 없으면 하지 않는다.
