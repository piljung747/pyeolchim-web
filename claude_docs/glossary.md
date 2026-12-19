# 용어사전

새 클래스명, 메서드명, 필드명, 패키지명, 테이블명, 컬럼명, API 경로를 만들거나 변경할 때 이 용어사전을 먼저 확인한다.

> 첫 도메인을 만들기 전에 팀 용어를 여기에 등록한다 — 코드에 이름이 박힌 뒤 바꾸면 전 파일을 고쳐야 한다.
> 도메인 용어는 `## 업무 도메인 용어` 아래 `### <도메인>` 절로 나눠 둔다 — `naming-guardian` 은 공통 표와 작업 도메인 절만 골라 읽는다 (ADR 0061). 비고에는 현재 규칙과 근거 ADR 만 적고, 결정 경위는 스펙·ADR·git 에 둔다.

## 공통 용어

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 등록 | 생성 | `register` | - | - |
| 수정 | 변경 | `update` | - | 서버 자원을 고치는 동작. 입력값이 바뀌는 React 이벤트(`onChange`)를 잇는 prop `on{칸}Change`·처리기 `handle{칸}Change`, 응답 전에 입력값이 바뀌었는지 보는 `is{칸}ChangedSince` 는 이 행의 대상이 아니다 |
| 삭제 | - | `delete` | - | - |
| 조회 | - | `select` | - | Mapper 전용. Controller/Service는 `get` |
| 목록 | 리스트 | `list` | - | 접미어 |
| 상세 | - | `detail` | - | 접두어 |
| 식별자 | 아이디, ID | `identifier` | `id` | 접미어 |
| 정보 | - | `information` | `info` | 접미어 |
| 유형 | 종류 | `type` | - | 접미어 |
| 현황 | 상태 | `state` | `stat` | 접미어 |
| 기록 | 이력, 내역 | `history` | `hist` | 접미어 |
| 일 | 일자, 날짜 | `date` | `dt` | 접미어. `LocalDate` — `openDt` / `open_dt` |
| 일시 | 시각, 시점 | `datetime` | `dtm` | 접미어. `LocalDateTime` — `expireDtm` / `expire_dtm` |
| 요청 | - | `request` | `req` | - |
| 응답 | - | `response` | `res` | - |
| 관리자 | - | `admin` | - | 접두어 |
| 발급 | 발행 | `issue` | - | 번호·토큰을 새로 만들어 내주는 동작. 서버 DTO `VerificationCodeIssueRequest` 를 그대로 쓴다 |
| 확인 | 대조 | `confirm` | - | 받은 값을 서버가 대조해 확정하는 동작. `/confirm`, `VerificationCodeConfirmRequest`. `check`·`validate` 를 이 뜻으로 쓰지 않는다 |
| 만료 | - | `expire` | - | 유효 기간이 끝남. 남은 초는 `expiresInSeconds`. `expiredAt`·`expiryDate` 금지 |
| 남은 초 | 초 단위 기간 | `inSeconds` | - | 접미어. 서버가 주는 초 단위 정수 기간(`expiresInSeconds`, `resendAvailableInSeconds`). 화면 카운트다운도 이 이름을 따른다. `Sec`·`Ttl` 접미 금지 |
| 시도 | 오입력 | `attempt` | - | 시도 횟수. 서버 상수 `VERIFICATION_CODE_ATTEMPTS_EXCEEDED`. `try`·`retry` 를 이 뜻으로 쓰지 않는다 |
| 비우기 | 초기화 | `clear` | - | 메모리에 보관한 값을 지우는 동작. 보관 모듈의 짝은 `get`·`set`·`clear`(`clearAccessToken`). 서버 자원 삭제는 `delete` 다. `reset`·`remove` 를 이 뜻으로 쓰지 않는다 |
| 공통 | 앱 전역 | `common` | - | 접두어. 도메인에 속하지 않는 앱 전역 상수·컴포넌트(`COMMON_MESSAGE`, `COMMON_ERROR_CODE`, `components/common`). `GLOBAL_`·`APP_` 을 상수 접두로 쓰지 않는다 |
| 에러 코드 | 오류 코드 | `errorCode` | - | 응답 봉투 `code` 의 실패 값(6자리 문자열). 상수 객체 `{도메인}_ERROR_CODE`(`AUTH_ERROR_CODE`), 키는 서버 상수명, 값은 `'100001'` 같은 문자열. `ERR_CODE`·`ERROR_CODES` 금지. 화면이 같은 처리로 묶는 코드 배열은 라우트 로컬 `{묶음}_FAILURE_CODES`(`LOGIN_FAILURE_CODES`) |
| 안내 문구 | 메시지, 오류 문구 | `message` | - | 접미어. 사용자에게 알리는 오류·안내 문장. 앱 전역은 `constants/messages.ts` 의 `COMMON_MESSAGE`, 도메인 것은 `{도메인}_ERROR_MESSAGE`. 한 화면의 제목·라벨은 `text` 다 |
| 화면 문구 | 화면 글 | `text` | - | 접미어. 한 화면만 쓰는 제목·라벨·버튼·도움말 글. 라우트 로컬 `constants.ts` 의 `{화면}_TEXT`(`LOGIN_TEXT`). 공통 컴포넌트 안의 글은 `{컴포넌트}_TEXT`(`APP_HEADER_TEXT`). 버튼 글은 여러 곳이 써도 `message` 에 두지 않는다. `_COPY`·`_LABEL` 객체 금지 |
| 가드 | 게이트 | `guard` | - | 접미어. 자식을 감싸 조건이 맞을 때만 그리는 컴포넌트(`PermissionGuard`, `SessionGuard`). `Gate`·`Protector` 접미 금지 |
| 단계 | 스텝 | `step` | - | 여러 단계로 나뉜 화면의 한 단계. 단계 표시 컴포넌트는 `{화면}StepIndicator`(`SignupStepIndicator`). `phase`·`stage` 금지 |
| 값 만들기 | 시험 데이터 생성 | `build` | - | 서버에 보내지 않고 메모리에서 값·객체를 만드는 동작(e2e `buildTestAccount`). 서버 자원을 만드는 동작은 `register` 다. `create`·`make`·`generate` 를 이 뜻으로 쓰지 않는다. React `createContext` 같은 외부 API 는 대상 밖 |
| 미판정 | 판정 못 함 | `unjudged` | - | e2e 한 테스트의 일부 구간을 표본·환경이 없어 판정하지 못한 상태. 헬퍼 `markPartUnjudged`, annotation type `part-unjudged`. 테스트 전체를 실행하지 않은 것만 `skip` 이다. `partial-skip` 금지 |
| 틀린 값 | 오답 | `wrong` | - | 접두어. e2e 가 서버 거절을 일으키려고 넣는 입력값(`wrongPassword`, `wrongVerificationCode`). 서버 에러 상수의 `MISMATCH`·`INVALID` 는 서버 이름이라 그대로 둔다. `incorrect`·`bad` 를 이 뜻으로 쓰지 않는다 |

## 업무 도메인 용어

### 인증

> 로그인·가입·이메일 인증 화면과 `services/auth`·`services/session` 의 용어다. 백엔드(`pyeolchim-server`) 용어사전에 같은 물리명으로 등록돼 있다. `types.ts` 의 타입명은 서버 DTO 이름을 그대로 쓴다. 근거는 스펙 0001 이다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 인증 | 로그인 인증 | `auth` | - | 접근 인증(로그인·토큰·세션). 서비스 디렉터리 `services/auth`, 상수 `AUTH_API`, 서버 경로 `/v1/auth`. 이메일 소유 확인은 `verification` 이고 `auth` 로 쓰지 않는다 |
| 계정 | 회원, 사용자 계정 | `account` | - | 이메일로 가입한 사용자 한 명. 세션 응답의 식별자는 서버 계약명 `userId` 를 그대로 쓴다. `member` 를 계정 뜻으로 쓰지 않는다 |
| 이메일 | 이메일 주소 | `email` | - | 필드 `email`. `emailAddress`·`mailAddr` 금지 |
| 비밀번호 | - | `password` | - | 요청 필드 `password`. `pwd`·`passwd` 금지 |
| 닉네임 | 별명 | `nickname` | - | 화면에 보이는 사용자 이름. 필드 `nickname`. `nickName`·`displayName` 금지 |
| 세션 | - | `session` | - | 서버가 로그인 상태를 기억하는 단위. 서비스 디렉터리 `services/session`, 상수 `SESSION_API`, 서버 경로 `/v1/session`, 타입 `SessionResponse` |
| 가입 | 회원가입 | `signup` | - | 이메일 인증·동의를 거쳐 계정을 만드는 업무. 화면 라우트 `/signup`(`ROUTES.SIGNUP`), 서버 경로 `/v1/auth/signup`, 타입 `SignupRequest`. `signUp`·`join`·`register` 를 이 뜻으로 쓰지 않는다 |
| 로그인 | - | `login` | - | 화면 라우트 `/login`(`ROUTES.LOGIN`), 서버 경로 `/v1/auth/login`, 타입 `LoginRequest`·`LoginResponse`. `signIn`·`logIn` 금지 |
| 로그아웃 | - | `logout` | - | 서버 경로 `/v1/auth/logout`. `signOut`·`logOut` 금지 |
| 이메일 인증 | - | `emailVerification` | - | 이메일 소유를 인증번호로 확인하는 절차. 서버 경로 `/v1/auth/email-verifications`. 확인을 마친 상태는 `verified`. `certification`·`auth` 를 이 뜻으로 쓰지 않는다 |
| 인증번호 | 이메일 인증번호 | `verificationCode` | - | 메일로 받는 6자리 숫자 문자열(숫자 타입 금지). 필드 `verificationCode`, 타입 접두 `VerificationCode`. `authCode`·`otp`·`code` 단독 금지 |
| 다시 받기 | 재발송, 재요청 | `resend` | - | 인증번호를 새로 받는 동작. `resendAvailableInSeconds`, 타입 `VerificationCodeResendWaitResponse`. `reissue`·`retry` 금지 |
| 동의 | 동의 항목 | `agreed` | - | 접미어. 동의 항목의 boolean 필드 `{항목}Agreed`. 항목을 묶은 객체는 `agreements`(타입 `SignupAgreements`, 키 `SignupAgreementKey`), 화면 문구 키는 `{항목}_AGREED_LABEL`. `agree`·`agreeYn`·`consent` 금지 |
| 만 14세 이상 | - | `ageOver14` | - | 필수 동의 항목. `ageOver14Agreed` |
| 이용약관 | 약관 | `terms` | - | 필수 동의 항목. `termsAgreed`. `tos` 금지 |
| 개인정보 수집·이용 | 개인정보 | `privacy` | - | 필수 동의 항목. `privacyAgreed`. `personalInfo` 금지 |
| 이메일 알림 수신 | 이메일 알림 | `emailNotification` | - | 선택 동의 항목. `emailNotificationAgreed`. `marketing`·`emailNoti` 금지 |
| 세션 마커 | - | `sessionMarker` | - | middleware 가 유무만 보는 값 없는 쿠키. 쿠키 `session_marker`. FE 는 읽기만 하고 굽거나 지우지 않는다. `loginFlag`·`auth_marker` 금지 |
| 갱신 | 토큰 갱신, 리프레시 | `refresh` | - | 리프레시 쿠키로 액세스 토큰을 새로 받는 동작. 서버 경로 `/v1/auth/refresh`, 상수 키 `AUTH_API.REFRESH`, 함수 `refreshAccessToken`. `renew`·`reissue` 금지 |
| 액세스 토큰 | - | `accessToken` | - | API 요청에 Bearer 로 싣는 짧은 수명 토큰. 서버 필드 `accessToken` 을 그대로 쓴다. FE 는 메모리에만 두고 `getAccessToken`·`setAccessToken`·`clearAccessToken` 으로 다룬다. `token`·`jwt` 단독 금지 |
| 돌아갈 화면 | 복귀 경로 | `returnTo` | - | 로그인 뒤 이동할 앱 내부 경로를 담는 쿼리 파라미터(`/login?returnTo=%2Fdashboard`). 이름 상수는 `RETURN_TO_PARAM`. `next`(다음 단계와 겹침)·`redirect`(Next API 와 겹침)·`callbackUrl` 금지 |
| 세션 종료 | 강제 로그아웃 | `sessionEnd` | - | 갱신 401·로그아웃 뒤 세션 캐시를 비우고 로그인 화면으로 보내는 FE 정리 절차. `terminate`·`signOut`·`SessionExpired` 금지(유효 기간 끝인 `expire` 와 다르다). 함수 `endSession`(`useEndSession`), 이벤트 `onSessionEnd`, 등록 `registerSessionEndHandler`. 전송 계층은 종료 횟수 `sessionEndCount` 를 `markSessionEnded` 로 올리고 `getSessionEndCount` 로 읽는다(`shared/api/access-token.ts`). 요청을 보낼 때 기억한 `sentSessionEndCount` 와 달라졌으면(`hasSessionEndedSinceSent`) 401 에 리프레시하지 않는다 |
| 비로그인 화면 | 손님 화면 | `guest` | - | 접두어. 세션 마커가 있으면 홈으로 보내는 라우트 묶음 `GUEST_ROUTES`(로그인·가입). `constants/routes.ts` 한 곳에 둔다. `public`(Next `public/` 과 겹침)·`anonymous` 금지 |
| 보호 화면 | 로그인 필요 화면 | `protected` | - | 접두어. 세션 마커가 없으면 로그인으로 보내는 라우트 묶음 `PROTECTED_ROUTES`. `private`·`secured` 금지 |

## 등록 규칙

- 물리명은 영문 소문자 camelCase. 테이블/컬럼은 snake_case로 변환해 쓴다.
- 표준 약어가 있으면 풀네임 대신 약어를 쓴다.
- 동의어가 여러 개면 **물리명은 하나로 고정**한다. 같은 개념에 두 이름이 생기는 것을 막는 게 이 문서의 목적이다.
- 외부 API·프레임워크가 강제하는 계약 명칭은 이 표의 대상이 아니다 (변경하지 않는다).
