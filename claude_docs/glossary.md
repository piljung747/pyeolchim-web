# 용어사전

새 클래스명, 메서드명, 필드명, 패키지명, 테이블명, 컬럼명, API 경로를 만들거나 변경할 때 이 용어사전을 먼저 확인한다.

> 새 도메인을 만들기 전에 팀 용어를 여기에 등록한다 — 코드에 이름이 박힌 뒤 바꾸면 전 파일을 고쳐야 한다.
> 도메인 용어는 `## 업무 도메인 용어` 아래 `### <도메인>` 절로 나눠 둔다 — `naming-guardian` 은 공통 표와 작업 도메인 절만 골라 읽는다 (ADR 0061). 비고에는 현재 규칙과 근거 ADR 만 적고, 결정 경위는 스펙·ADR·git 에 둔다.

## 공통 용어

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 등록 | 생성 | `register` | - | - |
| 수정 | 변경 | `update` | - | - |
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
| 일시 | 시각, 시점 | `datetime` | `dtm` | 접미어. `LocalDateTime` — `expireDtm` / `expire_dtm`. FE 가 epoch 밀리초 숫자로 드는 시각도 `Dtm` 이다(`expireDtm`, `receivedDtm`). `expiresAt`·`receivedAt` 같은 `At` 접미 금지. 라이브러리 필드(`errorUpdatedAt`)는 대상 밖이다 |
| 요청 | - | `request` | `req` | - |
| 응답 | - | `response` | `res` | - |
| 관리자 | - | `admin` | - | 접두어 |
| 발급 | 발행 | `issue` | - | 번호·토큰을 새로 만들어 내주는 동작. 서버 DTO `VerificationCodeIssueRequest` 를 그대로 쓴다 |
| 확인 | 대조 | `confirm` | - | 받은 값을 서버가 대조해 확정하는 동작. `/confirm`, `VerificationCodeConfirmRequest`. `check`·`validate` 를 이 뜻으로 쓰지 않는다 |
| 만료 | - | `expire` | - | 유효 기간이 끝남. 남은 초는 `expiresInSeconds`. `expiredAt`·`expiryDate` 금지 |
| 남은 초 | 초 단위 기간 | `inSeconds` | - | 접미어. 서버가 주는 초 단위 정수 기간(`expiresInSeconds`, `resendAvailableInSeconds`). 화면 카운트다운도 이 이름을 따른다. `Sec`·`Ttl` 접미 금지 |
| 시도 | 오입력 | `attempt` | - | 시도 횟수. 서버 상수 `VERIFICATION_CODE_ATTEMPTS_EXCEEDED`. `try`·`retry` 를 이 뜻으로 쓰지 않는다 |
| 횟수 | 건수 | `count` | - | 접미어. 센 정수 값(`sessionEndCount`, `attemptCount`). `cnt`·`num`·`times` 금지 |
| 공통 | 앱 전역 | `common` | - | 접두어. 도메인에 속하지 않는 앱 전역 상수·컴포넌트(`COMMON_MESSAGE`, `COMMON_ERROR_CODE`, `components/common`). `GLOBAL_` 접두 금지. `APP_HEADER_TEXT` 의 `APP_` 은 컴포넌트 이름 `AppHeader` 에서 온 것이다. `shared/` 는 계층 이름이라 이 뜻으로 쓰지 않는다 |
| 에러 코드 | 오류 코드 | `errorCode` | - | 응답 봉투 `code` 의 실패 값(6자리 문자열). 상수 객체 `{범위}_ERROR_CODE`(`AUTH_ERROR_CODE`, `COMMON_ERROR_CODE`), 키는 서버 상수명, 값은 `'100001'` 같은 문자열. `ERR_CODE`·`ERROR_CODES` 금지. 실패에서 code 를 읽는 함수는 범위 접두 없이 `getErrorCode` 다(모든 범위의 값을 돌려준다). 에러 코드 여러 개를 담는 배열은 `{자리}_ERROR_CODE_LIST`(`EMAIL_ERROR_CODE_LIST`). 실패가 그 코드일 때 `data` 를 꺼내는 함수는 `get{서버 상수 camelCase}`(`getSocialSignupRequired`)이고 아니면 `null` 이다 |
| 안내 문구 | 메시지, 오류 문구 | `message` | - | 접미어. 사용자에게 알리는 오류·안내 문장. 앱 전역은 `COMMON_MESSAGE`, 도메인 것은 `{도메인}_ERROR_MESSAGE`(`AUTH_ERROR_MESSAGE`). `MSG` 약어 금지. `notice`·`guide`·`hint` 를 이 뜻으로 쓰지 않는다(`emailNotice` 대신 `verificationCodeIssuedMessage`). 한 화면·한 컴포넌트의 제목·라벨은 `text` 다 |
| 화면 문구 | 화면 글 | `text` | - | 접미어. `{화면}_COPY`·`{화면}_LABEL` 객체 이름 금지. 한 화면만 쓰는 제목·라벨·버튼·도움말 글은 라우트 로컬 `{화면}_TEXT`(`LOGIN_TEXT`), 공통 컴포넌트 안의 글은 `{컴포넌트}_TEXT`(`APP_HEADER_TEXT`). 버튼 글은 여러 곳이 써도 `message` 에 두지 않는다 |
| 가드 | 게이트 | `guard` | - | 접미어. 자식을 감싸 조건이 맞을 때만 그리는 컴포넌트(`SessionGuard`, `PermissionGuard`). `Gate`·`Protector` 접미 금지 |
| 단계 | 스텝 | `step` | - | 여러 단계로 나뉜 화면의 한 단계. 단계 표시 컴포넌트는 `{화면}StepIndicator`(`SignupStepIndicator`). `phase`·`stage`·`Stepper` 금지. 가입 단계 값은 `'email'`·`'profile'`(타입 `SignupStep`) |
| 처리기 | 핸들러 | `handler` | - | 접미어. 아래 계층에 주입하는 콜백 묶음(`SessionHandlers`, 등록 함수 `registerSessionHandlers`). `Callbacks`·`Listener` 접미 금지. 묶음 안의 사건 콜백은 `on{사건}`(`onSessionEnd`) |
| 해석 | 판정해 확정 | `resolve` | - | 접두어(동사). 바깥에서 온 값을 규칙으로 걸러 쓸 수 있는 값 하나로 확정하는 함수(`resolveReturnTo`, `resolveRouteMenuId`). `sanitize`·`parse` 를 이 뜻으로 쓰지 않는다. 규칙에 맞지 않으면 기본값을 돌려준다 |
| 재시도 | 다시 확인(버튼 글) | `retry` | - | 결과를 모르는 같은 요청을 같은 값으로 다시 보내는 동작. 토스트 옵션 `onRetry`. 시도 횟수는 `attempt`, 인증번호를 새로 받는 동작은 `resend` 이고 이 둘을 `retry` 로 쓰지 않는다 |
| 표시 | 띄우기 | `show` | - | 잠시 보였다 사라지는 안내를 띄우는 동작. 짝은 `hide`(`showToast`·`hideToast`). `notify`·`display`·`pop` 금지. 열고 닫는 메뉴·대화상자는 radix 의 `open` 을 따른다 |
| 지속 시간 | 표시 시간 | `duration` | - | 접미어. 밀리초 정수는 `Ms` 를 붙인다(`TOAST_DURATION_MS`). `TIMEOUT`·`DELAY`·`_MILLIS` 금지. 서버가 주는 초 단위 기간은 `inSeconds` 다 |
| 비활성 | 사용 불가 | `disabled` | - | 접두어. 아직 열지 않은 기능을 누를 수 없게 보이는 표시(`DisabledLink`). 속성은 HTML 과 같은 `disabled`. `inactive`·`locked`·`ComingSoon` 금지. 입력 칸·버튼을 잠시 막는 boolean 도 `is{대상}Disabled`(`isEmailDisabled`)이고 `is{대상}Locked` 로 쓰지 않는다 |
| 아이콘 | - | `icon` | - | 접미어. 컴포넌트 `{모양}Icon`, 파일 `{모양}-icon.tsx`. 쓰임새가 아니라 모양으로 짓는다(`BellIcon`. `NotificationIcon` 금지). 에셋 `icon-bell.svg` 의 접두 `icon-` 은 접미로 옮긴다 |
| 본인 | 나, 현재 사용자 | `my` | - | 접두어. 세션의 주인을 가리킨다. `current`·`self`·`own` 금지. 경로 세그먼트와 쿼리 키 세그먼트는 `me`(`/v1/session/me`, `queryKeys.session.me`). FE `services/session` 은 조회 대상이 본인 세션 하나라 `getSession` 으로 쓴다 |
| 실패 | 오류 | `failed` | - | 접미어. 동작이 끝내 이루어지지 않은 상태. 문구·상수 키는 `{동작}_FAILED`(`REQ_FAILED`, 서버 상수 `VERIFICATION_MAIL_SEND_FAILED`). `FAIL`·`ERROR` 단독을 이 뜻의 키로 쓰지 않는다. 여러 값을 묶는 명사 자리는 `failure` 다(`GATEWAY_FAILURE_STATUSES`) |
| 처리 중 | 진행 중 | `pending` | - | `isPending` 으로 쓰는 boolean. 요청을 보내고 응답을 기다리는 동안이다. TanStack Query 의 `isPending` 과 같은 뜻이고 `Button` 속성도 `isPending` 이다. `isLoading`·`loading`·`busy` 금지. 화면 속성은 동작 이름을 써도 된다(`isLoggingOut`, `isSubmitting`). 응답을 받지 못해 처리 여부를 모르는 상태는 `unknownResult` 다 |
| 폼 값 | 입력값 | `formValues` | - | 접미어. zod 스키마 `{폼}Schema`(`loginSchema`, `emailSchema`)에서 `z.infer` 로 얻은 타입 `{폼}FormValues`(`LoginFormValues`). 폼 이름은 화면 이름이나 대표 입력 칸 이름이다. `{폼}FormData`(웹 API `FormData` 와 겹침)·`{폼}Input` 금지 |
| 입력 칸 | 필드 | `field` | - | 폼의 입력 칸 하나. 키는 요청 필드명이자 서버 `errors[].field` 값(`email`, `password`)을 그대로 쓴다. 칸별 오류 문구 `{도메인}_FIELD_ERROR_MESSAGE`, 키 타입 `{도메인}FieldErrorKey`, 읽기 함수 `get{도메인}FieldErrorMessages`. `input`·`item` 을 이 뜻으로 쓰지 않는다 |
| 미인증 | 401 | `unauthorized` | - | 서버가 401 과 `COMMON_ERROR_CODE.UNAUTHORIZED` 를 돌려준 상태. 판정 함수 `isUnauthorizedError`. `unauthenticated`·`notLoggedIn`·`isAuthError` 금지. 권한이 없는 403 은 `forbidden` 이다 |
| 거부 | 업무 거부 | `rejected` | - | 접미어. 서버가 요청을 판정해 받아들이지 않은 실패(봉투 `code` 가 업무·검증 코드). 판정 함수 `is{업무}RejectedError`(`isSignupRejectedError`), 코드 배열 `{업무}_REJECTED_ERROR_CODE_LIST`. `denied`·`refused`·`declined` 금지. 5xx 와 결과 모름(`unknownResult`)은 거부가 아니다 |
| 응답 봉투 | 봉투 | `apiResponse` | - | 서버의 `code`·`message`·`data`·`errors` 모양. 타입 `ApiResponse<T>` 는 서버 공통 jar 의 `ApiResponse` 를 미러한 이름이라 `응답` 의 약어 `res` 를 적용하지 않는다. `Envelope`·`ApiEnvelope`·`ResponseWrapper` 금지. 검증 전 모양은 `RawApiResponse`(`toRawApiResponse`). 근거는 `frontend.md` `## 응답 봉투` 다 |
| 초기화 | 되돌리기 | `reset` | - | 접두어(동사). 여러 상태를 처음 값으로 함께 되돌리는 동작(`resetVerification`). 처음 값 상수는 `INITIAL_` 접두(`INITIAL_SIGNUP_AGREEMENTS`)이고 `DEFAULT_`·`EMPTY_` 를 이 뜻으로 쓰지 않는다. 값 하나를 비우는 동작은 `clear` 다(`clearFieldError`, `clearAccessToken`) |
| 주기 | 간격 | `interval` | - | 접미어. 반복 작업 사이의 밀리초는 `{작업}_INTERVAL_MS`(`POLL_INTERVAL_MS`, `COUNTDOWN_INTERVAL_MS`). `TICK`·`PERIOD` 금지. 한 번 기다리는 길이는 `duration` 이다 |
| 갈래 | 변형, 모양 | `variant` | - | 한 컴포넌트가 고르는 모양·동작 갈래(`Button` 의 `variant`, 토스트 `variant: 'unknownResult'`, 칸 아래 문구 `variant: 'danger'`). `tone`·`kind`·`mode` 금지. 갈래마다 모양(아이콘·글·클래스)을 담는 상수는 `{컴포넌트}_VARIANT`(`SOCIAL_LOGIN_BUTTON_VARIANT`)이고 `_CONTENT` 는 화면 계층 이름이라 쓰지 않는다 |
| 시드 계정 | 미리 만든 계정 | `seedAccount` | - | e2e 가 로그인에 쓰는 미리 가입된 계정(`readSeedAccount`, `loginAsSeed`). `fixtureUser`·`testUser` 금지. e2e 가 새로 가입시키는 계정은 `buildTestAccount` 가 만든다 |
| 구간 | 뒷부분 | `part` | - | e2e 한 테스트 안에서 따로 판정하는 부분(`markPartUnjudged`). 그 부분을 건너뛸 사유를 돌려주는 함수는 `get{구간}PartSkipReason`(`getVerifiedPartSkipReason`). `section`·`phase` 금지 |
| 주소 | URL, URI | `uri` | - | 접미어. 서버가 준 외부 주소(`authorizationUri`). `url`·`Url` 금지. 서버 설정·OAuth 의 `redirect_uri` 와 같은 낱말이다. 앱 안 이동 경로는 `returnTo`·`ROUTES` 다 |
| 알럿 | 경고 대화상자 | `alert` | - | 접미어. 바깥 클릭·ESC 로 닫히지 않고 버튼으로만 닫는 대화상자(radix `AlertDialog`). 컴포넌트 `{내용}Alert`(`OtherSignupMethodAlert`). `Modal`·`Popup`·`ConfirmDialog` 접미 금지. 잠시 보였다 사라지는 안내는 `toast` 다 |
| 저장 키 | 스토리지 키 | `storageKey` | - | 접미어. `sessionStorage`·`localStorage` 키 상수 객체는 `{범위}_STORAGE_KEY`(`SOCIAL_LOGIN_STORAGE_KEY`), 그 키는 SCREAMING_SNAKE(`RETURN_TO`). `STORAGE_KEYS`·`SS_KEY` 금지. 키 값은 `'{범위}.{키}'` camelCase(`'socialLogin.returnTo'`). 키 하나를 다루는 함수는 `save{키}`·`read{키}`·`clear{키}`(`saveSocialSignup`)이고 `get`·`set`·`take` 금지(`get` 은 서버 조회, `set` 은 React 상태다). 담는 값의 타입은 `{키}StorageValue`(`SocialSignupStorageValue`)이고, 서버 DTO 와 모양이 같으면 그 DTO 를 쓴다 |
| 대역 | 가짜 제공자 | `fake` | - | 접두어. 로컬·e2e 에서 외부 제공자를 흉내 내는 서버 화면과 그것을 조작하는 e2e 함수(`submitFakeSocialProvider`, 버튼 값 타입 `FakeSocialProviderAction`, 폼 값 타입 `FakeSocialProviderFormValues`). `mock`·`stub`·`dummy` 금지. 대역의 폼 id 와 버튼 값은 서버 계약 이름 그대로 쓴다 |
| 이동 주소 | 링크 주소 | `href` | - | 접미어. 앱 안 경로에 쿼리를 붙인 이동 값(`Link` 의 `href`, `router.replace` 인자). 변수 `{대상}Href`(`signupHref`), 상수 `{대상}_HREF`(`SOCIAL_SIGNUP_HREF`). `url`·`link`·`path` 를 이 뜻으로 쓰지 않는다. 쿼리 없는 경로는 `ROUTES`, 서버가 준 외부 주소는 `uri` 다 |
| 성공 | 완료 | `succeeded` | - | 접미어. 동작이 이루어진 상태. 문구 키는 `{동작}_SUCCEEDED`(`SIGNUP_SUCCEEDED`, `PASSWORD_RESET_SUCCEEDED`). `SUCCESS`·`DONE`·`COMPLETE` 금지. 짝은 `failed` 다 |
| 요소 id 접두 | id 앞부분 | `idPrefix` | - | 여러 화면이 쓰는 공통 컴포넌트가 요소 id 앞에 붙이도록 받는 화면 이름(`'signup'`, `'password-reset'`). `idBase`·`namespace`·`keyPrefix` 금지. 요소 id 는 `${idPrefix}-{칸 kebab}`(`signup-email`), 화면 상수는 `ID_PREFIX`. 이 `id` 는 HTML 속성이라 공통 `식별자` 의 접미 규칙을 받지 않는다 |
| 화면 경유 | UI 조작 | `throughScreen` | - | 접미어. e2e 에서 API 를 직접 부르지 않고 화면을 조작해 한 동작을 마치는 함수(`loginThroughScreen`, `logoutThroughScreen`). 앞의 동작 이름은 등록된 낱말을 쓴다(소셜 가입은 `socialSignup…ThroughScreen`, `signupWithKakao…` 금지). `ViaUi`·`ByUi`·`OnScreen` 금지 |

## 업무 도메인 용어

### 인증

> 로그인·가입·이메일 인증·소셜 로그인 화면과 `services/auth`·`services/session` 의 용어다. 백엔드(`pyeolchim-server`) 용어사전에 같은 물리명으로 등록돼 있다. `types.ts` 의 타입명과 필드명은 서버 DTO 이름을 그대로 쓴다. 근거는 스펙 0006·0007 이다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 인증 | 로그인 인증 | `auth` | - | 접근 인증(로그인·토큰·세션). 서비스 디렉터리 `services/auth`, 상수 `AUTH_API`, 서버 경로 `/v1/auth`. 이메일 소유 확인은 `verification` 이고 `auth` 로 쓰지 않는다 |
| 계정 | 회원, 사용자 계정 | `account` | - | 이메일 또는 소셜 로그인으로 가입한 사용자 한 명. 세션 응답의 식별자는 서버 계약명 `userId` 를 그대로 쓴다. `member` 를 계정 뜻으로 쓰지 않는다 |
| 이메일 | 이메일 주소 | `email` | - | 필드 `email`. `emailAddress`·`mailAddr` 금지 |
| 비밀번호 | - | `password` | - | 요청 필드 `password`. `pwd`·`passwd` 금지 |
| 닉네임 | 별명 | `nickname` | - | 화면에 보이는 사용자 이름. 필드 `nickname`. `nickName`·`displayName` 금지 |
| 세션 | - | `session` | - | 서버가 로그인 상태를 기억하는 단위. 서비스 디렉터리 `services/session`, 상수 `SESSION_API`, 서버 경로 `/v1/session`, 타입 `SessionResponse` |
| 가입 | 회원가입 | `signup` | - | 이메일 인증·동의를 거쳐 계정을 만드는 업무. 화면 라우트 `/signup`(`ROUTES.SIGNUP`), 서버 경로 `/v1/auth/signup`, 타입 `SignupRequest`. `signUp`·`join`·`register` 를 이 뜻으로 쓰지 않는다 |
| 가입 요청 번호 | 요청 번호 | `signupReqId` | - | 공통 `요청` 의 약어 `req` 를 쓴다. `requestId`·`signupRequestId`·`idempotencyKey` 를 이 뜻으로 쓰지 않는다. 가입 한 건을 한 번만 처리하려고 가입 화면에 들어올 때 `crypto.randomUUID()` 로 만드는 값. 필드 `SignupRequest.signupReqId`. [가입하기] 재클릭과 [다시 확인] 에 같은 값을 쓴다 (서버 ADR 0104) |
| 결과 모름 | - | `unknownResult` | - | 가입 응답을 받지 못해(네트워크 오류·제한 시간 중단·502·504) 처리 여부를 모르는 상태. 토스트 변형 `variant: 'unknownResult'`. `code` 가 있는 봉투를 받았으면 결과 모름이 아니다. `pending`·`timeout`·`unknown` 단독을 이 뜻으로 쓰지 않는다 |
| 로그인 | - | `login` | - | 화면 라우트 `/login`(`ROUTES.LOGIN`), 서버 경로 `/v1/auth/login`, 타입 `LoginRequest`·`LoginResponse`. `signIn`·`logIn` 금지 |
| 로그아웃 | - | `logout` | - | 서버 경로 `/v1/auth/logout`. `signOut`·`logOut` 금지 |
| 이메일 인증 | - | `emailVerification` | - | 이메일 소유를 인증번호로 확인하는 절차. 서버 경로 `/v1/auth/email-verifications`. 확인을 마친 상태는 `verified`. `certification`·`auth` 를 이 뜻으로 쓰지 않는다 |
| 인증번호 | 이메일 인증번호 | `verificationCode` | - | 메일로 받는 6자리 숫자 문자열(숫자 타입 금지). 필드 `verificationCode`, 타입 접두 `VerificationCode`. `authCode`·`otp`·`code` 단독 금지. 합성어에서도 `code` 만 쓰지 않는다(`codeMessage` 대신 `verificationCodeMessage`, `CODE_LABEL` 대신 `VERIFICATION_CODE_LABEL`). 응답 봉투의 `code` 는 에러 코드다 |
| 다시 받기 | 재발송, 재요청 | `resend` | - | 인증번호를 새로 받는 동작. `resendAvailableInSeconds`, 타입 `VerificationCodeResendWaitResponse`. `reissue`·`retry` 금지 |
| 동의 | 동의 항목 | `agreed` | - | 접미어. 동의 항목의 boolean 필드 `{항목}Agreed`. 항목을 묶은 객체는 `agreements`(타입 `SignupAgreements`, 키 `SignupAgreementKey`), 화면 문구 키는 `{항목}_AGREED_LABEL`. `agree`·`agreeYn`·`consent` 금지. 전체 동의 라벨은 `ALL_AGREED_LABEL` 이다. 화면에 그릴 항목 배열은 `SIGNUP_AGREEMENT_ITEMS` 이고 그 `label` 은 `SIGNUP_TEXT` 의 키를 가리킨다. 이 배열을 그리는 컴포넌트는 타입 `SignupAgreements` 와 이름을 나눠 `SignupAgreementList` 다 |
| 만 14세 이상 | - | `ageOver14` | - | 필수 동의 항목. `ageOver14Agreed` |
| 이용약관 | 약관 | `terms` | - | 필수 동의 항목. `termsAgreed`. `tos` 금지 |
| 개인정보 수집·이용 | 개인정보 | `privacy` | - | 필수 동의 항목. `privacyAgreed`. `personalInfo` 금지 |
| 이메일 알림 수신 | 이메일 알림 | `emailNotification` | - | 선택 동의 항목. `emailNotificationAgreed`. `marketing`·`emailNoti` 금지 |
| 세션 마커 | - | `sessionMarker` | - | middleware 가 유무만 보는 값 없는 쿠키. 쿠키 `session_marker`. FE 는 읽기만 하고 굽거나 지우지 않는다. `loginFlag`·`auth_marker` 금지 |
| 갱신 | 토큰 갱신, 리프레시 | `refresh` | - | 리프레시 쿠키로 액세스 토큰을 새로 받는 동작. 서버 경로 `/v1/auth/refresh`, 상수 키 `AUTH_API.REFRESH`, 함수 `refreshAccessToken`. `renew`·`reissue` 금지 |
| 액세스 토큰 | - | `accessToken` | - | API 요청에 Bearer 로 싣는 짧은 수명 토큰. 서버 필드 `accessToken` 을 그대로 쓴다. FE 는 메모리에만 두고 `getAccessToken`·`setAccessToken`·`clearAccessToken` 으로 다룬다. `token`·`jwt` 단독 금지 |
| 돌아갈 화면 | 복귀 경로 | `returnTo` | - | 로그인 뒤 이동할 앱 내부 경로를 담는 쿼리 파라미터(`/login?returnTo=%2F`). `next`·`redirect`·`callbackUrl`·`from` 금지. 이름 상수 `RETURN_TO_PARAM`, 판정 함수 `resolveReturnTo`. 경로에 이 쿼리를 붙이는 함수는 `withReturnTo(route, returnTo)`(홈이면 붙이지 않는다)이고 쿼리를 손으로 조립하지 않는다 |
| 세션 종료 | 강제 로그아웃 | `sessionEnd` | - | 갱신 401·로그아웃 뒤 토큰과 세션 캐시를 비우고 보호 화면이면 로그인으로 보내는 FE 정리 절차. `terminate`·`signOut`·`SessionExpired` 금지(유효 기간 끝인 `expire` 와 다르다). 함수 `endSession`(`useEndSession`), 처리기 `onSessionEnd`. 전송 계층은 `markSessionEnded` 로 종료 횟수를 올리고 `getSessionEndCount` 로 읽는다. React 쪽 횟수 훅은 `useSessionEndCount` |
| 비로그인 화면 | 손님 화면 | `guest` | - | 접두어. 세션 마커가 있으면 홈으로 보내는 라우트 묶음 `GUEST_ROUTES`(로그인·가입·비밀번호 재설정). `public`(Next `public/` 과 겹침)·`anonymous` 금지 |
| 보호 화면 | 로그인 필요 화면 | `protected` | - | 접두어. 세션 마커가 없으면 로그인으로 보내는 라우트 묶음 `PROTECTED_ROUTES`, 판정 함수 `isProtectedRoute`. `private`·`secured`·`authRequired` 금지 |
| 소셜 로그인 | 간편 로그인 | `socialLogin` | - | 카카오·네이버·Google 계정으로 로그인하는 방식. `SnsLogin`·`OAuthButton`·`easyLogin` 금지. 서버 경로 `/v1/auth/social/{provider}/login`, 서비스 `socialLogin`(`useSocialLogin`), `AUTH_API.SOCIAL_LOGIN`. 버튼 컴포넌트 `SocialLoginButton`, 브랜드 심볼 아이콘 `{브랜드}SymbolIcon`(`KakaoSymbolIcon`, `NaverSymbolIcon`, `GoogleSymbolIcon`). CSS 색 변수는 Figma 변수 이름을 따라 `--social-{브랜드}-{부위}`(`--social-kakao-symbol`)이고 색이 여럿이면 색 이름을 뒤에 붙인다(`--social-google-symbol-red`) |
| 로그인 제공자 | 제공자, 소셜 제공자 | `socialProvider` | - | 카카오·네이버·Google. `LoginProvider`·`OAuthProvider`·`sns` 금지. 타입 `SocialProvider`(`'KAKAO'`·`'NAVER'`·`'GOOGLE'`, 서버 enum 이름). 경로·라우트 세그먼트 값은 소문자(`[provider]` = `kakao`)이고 그 타입은 `SocialProviderSegment`, 변환 상수는 `SOCIAL_PROVIDER_SEGMENT`(`Record<SocialProvider, SocialProviderSegment>`), 세그먼트를 타입으로 확정하는 함수는 `resolveSocialProvider` 다. `slug`·`SocialProviderPath` 금지. 소셜 문맥 안의 필드는 `provider` 단독 |
| 소셜 인가 | 인가 상태 | `socialAuthorization` | - | 소셜 로그인을 시작해 제공자 인가 주소를 받는 단계. `startSocialLogin`·`getAuthorizeUrl` 금지. 서버 경로 `/v1/auth/social/{provider}/authorization`, 서비스 `issueSocialAuthorization`(`useIssueSocialAuthorization`, 공통 `발급`), 타입 `SocialAuthorizationResponse`(`authorizationUri`), `AUTH_API.SOCIAL_AUTHORIZATION` |
| 인가 코드 | - | `authorizationCode` | - | 제공자가 콜백 쿼리 `code` 로 돌려준 일회용 코드. 요청 필드 `authorizationCode` 에 옮겨 담는다. `code` 단독 변수 금지(응답 봉투의 `code` 와 겹친다). 로그·화면·URL 상태에 남기지 않는다 |
| 소셜 로그인 콜백 | 콜백 화면 | `socialLoginCallback` | - | 제공자가 인가 결과를 돌려보내는 화면 `/login/social/[provider]/callback`(함수 항목 `ROUTES.SOCIAL_LOGIN_CALLBACK(provider)`), 화면 `SocialLoginCallbackContent`. `OAuthRedirect`·`AuthCallback` 금지. 에러 코드 문구가 없는 실패·결과 모름의 문구는 `SOCIAL_LOGIN_FAILED_MESSAGE` 다. 로그인 화면에 넘기는 실패 코드는 저장 키 `SOCIAL_LOGIN_STORAGE_KEY.ERROR_CODE`(`saveErrorCode(errorCode)`·`readErrorCode`·`clearErrorCode`, 코드가 없으면 빈 문자열)다. 서버 설정의 이 주소 이름은 `redirectUri` 이고, 로그인 뒤 갈 화면 `returnTo` 와 다르다 |
| 소셜 가입 | - | `socialSignup` | - | 제공자 로그인 뒤 닉네임·동의만 받아 계정을 만드는 업무. `SocialJoin` 금지. 서버 경로 `/v1/auth/social/signup`, 타입 `SocialSignupRequest`, 서비스 `socialSignup`(`useSocialSignup`), 서버 상수 `SOCIAL_SIGNUP_REQUIRED`·`SOCIAL_SIGNUP_EXPIRED`. 가입 화면의 갈래는 `variant: SignupVariant`(`'email'`·`'social'`, 공통 `갈래`)이고 쿼리 `/signup?variant=social`(이름 상수 `SIGNUP_VARIANT_PARAM`, 판정 `resolveSignupVariant`)로 들어온다. `isSocialSignup`·`mode`·`/signup/social` 금지 |
| 가입 방법 | 계정의 로그인 방법 | `signupMethod` | - | 계정을 만든 방법. `method` 단독·`loginType` 금지. 서버 필드 `signupMethod`, 타입 `SignupMethod`(`'EMAIL'`·`'KAKAO'`·`'NAVER'`·`'GOOGLE'`). 화면 이름표 상수는 `SIGNUP_METHOD_TEXT` 다 |
| 다른 방법으로 가입됨 | - | `otherSignupMethod` | - | 소셜 로그인으로 받은 이메일이 다른 가입 방법의 계정에 있는 상태. `AlreadyRegistered`·`DuplicateEmail` 금지(이메일 가입의 100001 과 다르다). 서버 상수 `EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD`, 타입 `EmailRegisteredWithOtherSignupMethodResponse`, 알럿 `OtherSignupMethodAlert`(글은 `LOGIN_TEXT.OTHER_SIGNUP_METHOD_TITLE`·`_DESCRIPTION`·`_CLOSE`), 저장 키 `OTHER_SIGNUP_METHOD` |
| 비밀번호 재설정 | 비밀번호 찾기 | `passwordReset` | - | 이메일 인증번호로 본인을 확인한 뒤 새 비밀번호를 정하는 업무. `forgotPassword`·`passwordFind` 금지. 화면 라우트 `/password-reset`(`ROUTES.PASSWORD_RESET`, `GUEST_ROUTES`), 화면 `PasswordResetContent`·`PasswordResetView`, 문구 `PASSWORD_RESET_TEXT`, 서버 경로 `/v1/auth/password-resets`(`AUTH_API.PASSWORD_RESETS`), 타입 `PasswordResetRequest`(새 비밀번호도 `password`, `newPassword` 금지), 서비스 `resetPassword`(`useResetPassword`). 이 `reset` 은 재설정이고 공통 `초기화` 와 다르다. 서버 상수 `PASSWORD_SAME_AS_CURRENT` |
| 재설정 인증 | 재설정 인증번호 | `passwordResetVerification` | - | 비밀번호 재설정에 쓰는 이메일 인증. 가입 인증과 서로 쓸 수 없다. `resetCode`·`resetToken` 금지. 서버 경로 `/v1/auth/password-resets/email-verifications`(`/confirm`), 상수 키 `AUTH_API.PASSWORD_RESETS_EMAIL_VERIFICATIONS`·`PASSWORD_RESETS_EMAIL_VERIFICATIONS_CONFIRM`(`AUTH_API` 키는 `/v1/auth` 뒤 경로 세그먼트를 그대로 옮긴다), 서비스 `issuePasswordResetVerificationCode`·`confirmPasswordResetVerificationCode`(훅은 `use` 접두). 요청·응답 타입은 가입과 같은 `VerificationCode*` 를 쓴다 |
| 이메일 인증 칸 | 인증 입력 묶음 | `emailVerificationFields` | - | 가입과 비밀번호 재설정이 함께 쓰는 이메일 줄·인증번호 줄 묶음. 컴포넌트 `EmailVerificationFields`, 상태 훅 `useEmailVerification`. `VerificationForm`·`EmailAuthSection`·`useVerificationTimer` 금지. props `EmailVerificationFieldsProps`, 글 `EMAIL_VERIFICATION_FIELDS_TEXT`, 위치 `components/common/email-verification-fields`·`hooks/use-email-verification.ts`. 훅은 발급·확인·카운트다운·`resetVerification` 을 담고 발급·확인 변경 요청을 인자로 받는다. 쿼리 훅(`use{서비스 함수}`)이 아니다 |
| 비밀번호 확인 | 비밀번호 재입력 | `passwordConfirm` | - | 새 비밀번호를 한 번 더 적는 FE 전용 칸. 서버에 보내지 않는다. 상태 `passwordConfirm`, 문구 키 `PASSWORD_CONFIRM_LABEL`. `confirmPassword`·`passwordCheck`·`rePassword` 금지. 공통 `확인`(서버 대조)과 달리 화면이 두 값을 비교한다. 새 비밀번호 칸은 `password` 이고 문구 키도 `PASSWORD_LABEL` 이다(`NEW_PASSWORD_*` 금지) |

### 공통 틀

> 모든 화면이 함께 쓰는 헤더·푸터·토스트·연결 끊김 띠의 용어다. 서버 계약이 없는 FE 전용 용어라 백엔드 용어사전에는 없다. 근거는 스펙 0006 이다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 헤더 | 상단 바 | `header` | - | 모든 화면 위의 공통 틀. 컴포넌트 `AppHeader`(비로그인·로그인 두 모양), 글 상수 `APP_HEADER_TEXT`. `SiteHeader`·`GlobalHeader`·`Gnb`·`TopBar` 를 쓰지 않는다 |
| 푸터 | 하단 정보 | `footer` | - | 모든 화면 아래의 공통 틀. 컴포넌트 `AppFooter`. `SiteFooter`·`GlobalFooter` 를 쓰지 않는다 |
| 프로필 메뉴 | - | `profileMenu` | - | 헤더의 닉네임 원을 누르면 열리는 메뉴. 컴포넌트 `ProfileMenu`. `UserMenu`·`AccountMenu`·`MyMenu` 를 쓰지 않는다 |
| 첫 글자 아바타 | 닉네임 첫 글자 원, 프로필 원 | `initialAvatar` | - | 닉네임 첫 글자를 원 안에 보이는 표시. 컴포넌트 `InitialAvatar`. 프로필 사진은 이 이름으로 다루지 않는다. `NicknameCircle`·`UserIcon` 을 쓰지 않는다 |
| 토스트 | - | `toast` | - | 화면 아래 가운데에 잠시 보이는 한 줄 안내. 컴포넌트 `Toast`, 훅 `useToast`, 갈래는 `variant`(결과 모름은 `'unknownResult'`). `Snackbar`·`notify` 를 쓰지 않는다. 헤더의 알림 종(`notification`)과 다르다 |
| 연결 끊김 띠 | 오프라인 띠 | `offlineBanner` | - | 네트워크 연결이 끊기면 화면 위에 보이는 띠. 컴포넌트 `OfflineBanner`. `NetworkBanner`·`DisconnectedBar` 를 쓰지 않는다 |
| 로고 | 워드마크 | `logo` | - | 서비스 이름을 글자로 그린 로고. 아이콘 컴포넌트 `LogoWordmarkIcon`. `BrandLogo`·`SiteLogo` 금지. 소셜 브랜드 표시는 `symbol` 이다(`소셜 로그인` 행) |
| 홈 | 첫 화면 | `home` | - | 로그인 뒤 첫 화면 `/`(`ROUTES.HOME`). 화면 파일 `HomeContent`·`HomeView`, 문구 `HOME_TEXT`. `Landing`·`Index` 를 화면 이름으로 쓰지 않는다 |
| 없는 페이지 | 404 화면 | `notFound` | - | Next 규약 파일 `not-found.tsx` 를 따른 이름. 뷰 `NotFoundView`, 문구 `NOT_FOUND_TEXT`. `Error404`·`PageNotFound` 금지 |
| 가운데 카드 틀 | 카드 레이아웃 | `centeredCardLayout` | - | 화면 가운데 카드 하나에 본문을 담는 공통 틀. 컴포넌트 `CenteredCardLayout`(`components/common/centered-card-layout`). `AuthLayout`(인증 화면만 쓰지 않는다)·`CardPage`·`FormCard` 금지. Next 의 `layout.tsx` 와 달리 뷰가 직접 감싼다 |
| 칸 문구 | 도움말, 칸 아래 안내 | `fieldMessage` | - | 입력 칸 아래 한 줄 도움말·오류 문구 컴포넌트 `FieldMessage`. `HelperText`·`FieldHint`·`{화면}FieldMessage` 금지. 위치 `components/common/field-message`, 값 타입 `FieldMessageValue`(`text`·`variant`: `'help'`·`'brand'`·`'danger'`), props `FieldMessageProps`. 칸별 문구 변수는 `{칸}Message`(`emailMessage`). shadcn `FieldDescription`·`FieldError` 를 고르는 래퍼라 `components/ui` 에 두지 않는다 |

## 등록 규칙

- 물리명은 영문 소문자 camelCase. 테이블/컬럼은 snake_case로 변환해 쓴다.
- 표준 약어가 있으면 풀네임 대신 약어를 쓴다.
- 동의어가 여러 개면 **물리명은 하나로 고정**한다. 같은 개념에 두 이름이 생기는 것을 막는 게 이 문서의 목적이다.
- 외부 API·프레임워크가 강제하는 계약 명칭은 이 표의 대상이 아니다 (변경하지 않는다).
