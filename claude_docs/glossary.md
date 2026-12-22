# 용어사전

새 클래스명, 메서드명, 필드명, 패키지명, 테이블명, 컬럼명, API 경로를 만들거나 변경할 때 이 용어사전을 먼저 확인한다.

> 새 도메인을 만들기 전에 팀 용어를 여기에 등록한다 — 코드에 이름이 박힌 뒤 바꾸면 전 파일을 고쳐야 한다.
> 도메인 용어는 `## 업무 도메인 용어` 아래 `### <도메인>` 절로 나눠 둔다 — `naming-guardian` 은 공통 표와 작업 도메인 절만 골라 읽는다 (ADR 0061). 비고에는 현재 규칙과 근거 ADR 만 적고, 결정 경위는 스펙·ADR·git 에 둔다.

## 공통 용어

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 등록 | 생성 | `register` | - | 새 값을 만들어 서버에 두는 동작(`registerInviteCode`). `create`·`add` 를 이 뜻으로 쓰지 않는다(문구 키 `INVITE_CODE_ADD` 대신 `INVITE_CODE_REGISTER_MORE`) |
| 수정 | 변경 | `update` | - | - |
| 삭제 | - | `delete` | - | - |
| 조회 | - | `select` | - | Mapper 전용. Controller/Service는 `get` |
| 목록 | 리스트 | `list` | - | 접미어. 서버 DTO 를 미러한 `types.ts` 의 배열 필드는 `{대상}List`(`sigunguNameList`, `nextDtList`)이고 복수형 `-s` 필드를 쓰지 않는다. 경로의 리소스 복수형(`/v1/clubs`)과 서비스 목록 함수(`getRegions`)는 대상 밖이다 |
| 상세 | - | `detail` | - | 접두어 |
| 식별자 | 아이디, ID | `identifier` | `id` | 접미어. 업무 번호(요청 번호, 기본 이미지 번호)도 `id` 다(`signupReqId`, `defaultImageId`). `no`·`num`·`number` 를 이 뜻으로 쓰지 않는다. 화면에 보이는 순서 번호는 `순번`(`no`), 보이지 않는 순서 값은 `순서 값`(`seq`)이다 |
| 정보 | - | `information` | `info` | 접미어 |
| 유형 | 종류 | `type` | - | 접미어 |
| 현황 | 상태 | `state` | `stat` | 접미어 |
| 기록 | 이력, 내역 | `history` | `hist` | 접미어 |
| 일 | 일자, 날짜 | `date` | `dt` | 접미어. `LocalDate` — `openDt` / `open_dt` |
| 일시 | 시각, 시점 | `datetime` | `dtm` | 접미어. `LocalDateTime` — `expireDtm` / `expire_dtm`. FE 가 epoch 밀리초 숫자로 드는 시각도 `Dtm` 이다(`expireDtm`, `receivedDtm`). `expiresAt`·`receivedAt` 같은 `At` 접미 금지. 라이브러리 필드(`errorUpdatedAt`)는 대상 밖이다 |
| 요청 | - | `request` | `req` | - |
| 응답 | - | `response` | `res` | - |
| 관리자 | - | `admin` | - | 접두어. 서비스 운영자만 가리킨다. 모임의 관리 역할(모임장·부모임장)은 `모임 관리자`(`manager`)이고 `admin` 을 그 뜻으로 쓰지 않는다 |
| 발급 | 발행 | `issue` | - | 번호·토큰을 새로 만들어 내주는 동작. 서버 DTO `VerificationCodeIssueRequest` 를 그대로 쓴다 |
| 확인 | 대조 | `confirm` | - | 받은 값을 서버가 대조해 확정하는 동작. `/confirm`, `VerificationCodeConfirmRequest`. `check`·`validate` 를 이 뜻으로 쓰지 않는다 |
| 만료 | - | `expire` | - | 유효 기간이 끝남. 남은 초는 `expiresInSeconds`. `expiredAt`·`expiryDate` 금지 |
| 남은 초 | 초 단위 기간 | `inSeconds` | - | 접미어. 서버가 주는 초 단위 정수 기간(`expiresInSeconds`, `resendAvailableInSeconds`). 화면 카운트다운도 이 이름을 따른다. `Sec`·`Ttl` 접미 금지 |
| 시도 | 오입력 | `attempt` | - | 시도 횟수. 서버 상수 `VERIFICATION_CODE_ATTEMPTS_EXCEEDED`. `try`·`retry` 를 이 뜻으로 쓰지 않는다 |
| 횟수 | 건수 | `count` | - | 접미어. 센 정수 값(`sessionEndCount`, `attemptCount`). `cnt`·`num`·`times` 금지 |
| 공통 | 앱 전역 | `common` | - | 접두어. 도메인에 속하지 않는 앱 전역 상수·컴포넌트(`COMMON_MESSAGE`, `COMMON_ERROR_CODE`, `components/common`). `GLOBAL_` 접두 금지. `APP_HEADER_TEXT` 의 `APP_` 은 컴포넌트 이름 `AppHeader` 에서 온 것이다. `shared/` 는 계층 이름이라 이 뜻으로 쓰지 않는다 |
| 에러 코드 | 오류 코드 | `errorCode` | - | 응답 봉투 `code` 의 실패 값(6자리 문자열). 상수 객체 `{범위}_ERROR_CODE`(`AUTH_ERROR_CODE`, `COMMON_ERROR_CODE`), 키는 서버 상수명, 값은 `'100001'` 같은 문자열. `ERR_CODE`·`ERROR_CODES` 금지. 실패에서 code 를 읽는 함수는 범위 접두 없이 `getErrorCode` 다(모든 범위의 값을 돌려준다). 에러 코드 여러 개를 담는 배열은 `{자리}_ERROR_CODE_LIST`(`EMAIL_ERROR_CODE_LIST`). 실패가 그 코드일 때 `data` 를 꺼내는 함수는 `get{서버 상수 camelCase}`(`getSocialSignupRequired`)이고 아니면 `null` 이다 |
| 안내 문구 | 메시지, 오류 문구 | `message` | - | 접미어. 사용자에게 알리는 오류·안내 문장. 앱 전역은 `COMMON_MESSAGE`, 도메인 것은 `{도메인}_ERROR_MESSAGE`(`AUTH_ERROR_MESSAGE`). `MSG` 약어 금지. `notice`·`guide`·`hint` 를 이 뜻으로 쓰지 않는다(`emailNotice` 대신 `verificationCodeIssuedMessage`). 한 화면·한 컴포넌트의 제목·라벨은 `text` 다 |
| 화면 문구 | 화면 글 | `text` | - | 접미어. `{화면}_COPY`·`{화면}_LABEL` 객체 이름 금지. 한 화면만 쓰는 제목·라벨·버튼·도움말 글은 라우트 로컬 `{화면}_TEXT`(`LOGIN_TEXT`), 공통 컴포넌트 안의 글은 `{컴포넌트}_TEXT`(`APP_HEADER_TEXT`). 여러 화면이 같이 쓰는 서버 값별 표시 이름은 `services/{도메인}/constants.ts` 의 `{값 타입}_TEXT`(`Record<값 타입, string>`, `CLUB_VISIBILITY_TEXT`)다. 버튼 글은 여러 곳이 써도 `message` 에 두지 않는다 |
| 가드 | 게이트 | `guard` | - | 접미어. 자식을 감싸 조건이 맞을 때만 그리는 컴포넌트(`SessionGuard`, `PermissionGuard`). `Gate`·`Protector` 접미 금지 |
| 단계 | 스텝 | `step` | - | 여러 단계로 나뉜 화면의 한 단계. 단계 표시 컴포넌트는 `{화면}StepIndicator`(`SignupStepIndicator`). `phase`·`stage`·`Stepper` 금지. 가입 단계 값은 `'email'`·`'profile'`(타입 `SignupStep`) |
| 처리기 | 핸들러 | `handler` | - | 접미어. 아래 계층에 주입하는 콜백 묶음(`SessionHandlers`, 등록 함수 `registerSessionHandlers`). `Callbacks`·`Listener` 접미 금지. 묶음 안의 사건 콜백은 `on{사건}`(`onSessionEnd`). 컴포넌트 안에서 사건을 받는 지역 함수는 `handle{사건}`(`handleSubmit`, `handleJoinError`). 콜백 하나의 함수 타입은 단수 `{사건}Handler`(`MemberRsvpUpdateHandler`)이고 그것을 받는 props 는 `on{사건}` 이다 |
| 해석 | 판정해 확정 | `resolve` | - | 접두어(동사). 바깥에서 온 값을 규칙으로 걸러 쓸 수 있는 값 하나로 확정하는 함수(`resolveReturnTo`, `resolveRouteMenuId`). `sanitize`·`parse` 를 이 뜻으로 쓰지 않는다. 규칙에 맞지 않으면 기본값을 돌려준다 |
| 재시도 | 다시 확인(버튼 글) | `retry` | - | 결과를 모르는 같은 요청을 같은 값으로 다시 보내는 동작. `recheck`·`reconfirm` 금지(`확인` 은 서버 대조 요청이다). 토스트 옵션 `onRetry`, 사용된 코드 응답 뒤 같은 코드로 참여를 다시 보내는 함수 `retryJoinOnUsedCode`. 시도 횟수는 `attempt`, 인증번호를 새로 받는 동작은 `resend` 이고 이 둘을 `retry` 로 쓰지 않는다 |
| 표시 | 띄우기 | `show` | - | 잠시 보였다 사라지는 안내를 띄우는 동작. 짝은 `hide`(`showToast`·`hideToast`). `notify`·`display`·`pop` 금지. 열고 닫는 메뉴·대화상자는 radix 의 `open` 을 따른다 |
| 지속 시간 | 표시 시간 | `duration` | - | 접미어. 밀리초 정수는 `Ms` 를 붙인다(`TOAST_DURATION_MS`). `TIMEOUT`·`DELAY`·`_MILLIS` 금지. 서버가 주는 초 단위 기간은 `inSeconds` 다 |
| 비활성 | 사용 불가 | `disabled` | - | 접두어. 아직 열지 않은 기능을 누를 수 없게 보이는 표시(`DisabledLink`). 속성은 HTML 과 같은 `disabled`. `inactive`·`locked`·`ComingSoon` 금지. 입력 칸·버튼을 잠시 막는 boolean 도 `is{대상}Disabled`(`isEmailDisabled`)이고 `is{대상}Locked` 로 쓰지 않는다 |
| 아이콘 | - | `icon` | - | 접미어. 컴포넌트 `{모양}Icon`, 파일 `{모양}-icon.tsx`. 쓰임새가 아니라 모양으로 짓는다(`BellIcon`. `NotificationIcon` 금지). 에셋 `icon-bell.svg` 의 접두 `icon-` 은 접미로 옮긴다. 동작 이름도 쓰지 않는다(닫기 X 는 `XMarkIcon`, `CloseIcon` 금지). 같은 모양을 선 굵기·크기만 달리 그린 에셋은 새 이름 없이 그 아이콘의 `variant` 로 고른다(`CheckIcon` `variant: 'chip'`). `ChipCheckIcon`·`SelectChevronIcon`·`CloseShareIcon` 금지(공유 팝업 X 는 `XMarkIcon` `variant: 'inviteShareDialog'`) |
| 본인 | 나, 현재 사용자 | `my` | - | 접두어. 세션의 주인을 가리킨다. `current`·`self`·`own` 금지. 경로 세그먼트와 쿼리 키 세그먼트는 `me`(`/v1/session/me`, `queryKeys.session.me`). FE `services/session` 은 조회 대상이 본인 세션 하나라 `getSession` 으로 쓴다 |
| 실패 | 오류 | `failed` | - | 접미어. 동작이 끝내 이루어지지 않은 상태. 문구·상수 키는 `{동작}_FAILED`(`REQ_FAILED`, 서버 상수 `VERIFICATION_MAIL_SEND_FAILED`). `FAIL`·`ERROR` 단독을 이 뜻의 키로 쓰지 않는다. 여러 값을 묶는 명사 자리는 `failure` 다(`GATEWAY_FAILURE_STATUSES`) |
| 처리 중 | 진행 중 | `pending` | - | `isPending` 으로 쓰는 boolean. 요청을 보내고 응답을 기다리는 동안이다. TanStack Query 의 `isPending` 과 같은 뜻이고 `Button` 속성도 `isPending` 이다. `isLoading`·`loading`·`busy` 금지. 화면 속성은 동작 이름을 써도 된다(`isLoggingOut`, `isSubmitting`). 응답을 받지 못해 처리 여부를 모르는 상태는 `unknownResult` 다 |
| 폼 값 | 입력값 | `formValues` | - | 접미어. zod 스키마 `{폼}Schema`(`loginSchema`, `emailSchema`)에서 `z.infer` 로 얻은 타입 `{폼}FormValues`(`LoginFormValues`). 폼 이름은 화면 이름이나 대표 입력 칸 이름이다. `{폼}FormData`(웹 API `FormData` 와 겹침)·`{폼}Input` 금지 |
| 입력 칸 | 필드 | `field` | - | 폼의 입력 칸 하나. `input`·`item`·`slot` 을 이 뜻으로 쓰지 않는다. 키는 요청 필드명이자 서버 `errors[].field` 값(`email`, `password`)을 그대로 쓴다. 칸별 오류 문구 `{도메인}_FIELD_ERROR_MESSAGE`, 키 타입 `{도메인}FieldErrorKey`, 읽기 함수 `get{도메인}FieldErrorMessages`. 칸 여러 개를 그리는 묶음 컴포넌트는 `{대상}Fields`(`EmailVerificationFields`, `RegularScheduleFields`), 칸 하나의 화면 상태 타입은 `{칸}FieldValue`(`ClubImageFieldValue`)다 |
| 미인증 | 401 | `unauthorized` | - | 서버가 401 과 `COMMON_ERROR_CODE.UNAUTHORIZED` 를 돌려준 상태. 판정 함수 `isUnauthorizedError`. `unauthenticated`·`notLoggedIn`·`isAuthError` 금지. 권한이 없는 403 은 `forbidden` 이다 |
| 거부 | 업무 거부 | `rejected` | - | 접미어. 서버가 요청을 판정해 받아들이지 않은 실패(봉투 `code` 가 업무·검증 코드). 판정 함수 `is{업무}RejectedError`(`isSignupRejectedError`), 코드 배열 `{업무}_REJECTED_ERROR_CODE_LIST`. `denied`·`refused`·`declined` 금지. 5xx 와 결과 모름(`unknownResult`)은 거부가 아니다 |
| 응답 봉투 | 봉투 | `apiResponse` | - | 서버의 `code`·`message`·`data`·`errors` 모양. 타입 `ApiResponse<T>` 는 서버 공통 jar 의 `ApiResponse` 를 미러한 이름이라 `응답` 의 약어 `res` 를 적용하지 않는다. `Envelope`·`ApiEnvelope`·`ResponseWrapper` 금지. 검증 전 모양은 `RawApiResponse`(`toRawApiResponse`). 근거는 `frontend.md` `## 응답 봉투` 다 |
| 초기화 | 되돌리기 | `reset` | - | 접두어(동사). 여러 상태를 처음 값으로 함께 되돌리는 동작(`resetVerification`). 처음 값 상수는 `INITIAL_` 접두(`INITIAL_SIGNUP_AGREEMENTS`)이고 `DEFAULT_`·`EMPTY_` 를 이 뜻으로 쓰지 않는다. 값 하나를 비우는 동작은 `clear` 다(`clearFieldError`, `clearAccessToken`) |
| 주기 | 간격 | `interval` | - | 접미어. 반복 작업 사이의 밀리초는 `{작업}_INTERVAL_MS`(`POLL_INTERVAL_MS`, `COUNTDOWN_INTERVAL_MS`). `TICK`·`PERIOD` 금지. 한 번 기다리는 길이는 `duration` 이다 |
| 갈래 | 변형, 모양 | `variant` | - | 한 컴포넌트가 고르는 모양·동작 갈래(`Button` 의 `variant`, 토스트 `variant: 'unknownResult'`, 칸 아래 문구 `variant: 'danger'`). `tone`·`kind`·`mode` 금지. 갈래마다 모양(아이콘·글·클래스)을 담는 상수는 `{컴포넌트}_VARIANT`(`SOCIAL_LOGIN_BUTTON_VARIANT`)이고 `_CONTENT` 는 화면 계층 이름이라 쓰지 않는다 |
| 시드 계정 | 미리 만든 계정 | `seedAccount` | - | e2e 가 로그인에 쓰는 미리 가입된 계정(`readSeedAccount`, `loginAsSeed`). `fixtureUser`·`testUser` 금지. e2e 가 새로 가입시키는 계정은 `buildTestAccount` 가 만든다 |
| 구간 | 뒷부분 | `part` | - | e2e 한 테스트 안에서 따로 판정하는 부분(`markPartUnjudged`). 그 부분을 건너뛸 사유를 돌려주는 함수는 `get{구간}PartSkipReason`(`getVerifiedPartSkipReason`). `section`·`phase` 금지 |
| 주소 | URL, URI | `uri` | - | 접미어. 서버가 준 외부 주소(`authorizationUri`). `url`·`Url` 금지. 서버 설정·OAuth 의 `redirect_uri` 와 같은 낱말이다. 앱 안 이동 경로는 `returnTo`·`ROUTES` 다. API 기준 주소 상수는 `API_BASE_URI`(`API_BASE_URL`·`BASE_URL` 금지)이고, 환경변수 `NEXT_PUBLIC_API_BASE_URL` 은 하네스가 정한 이름이라 대상 밖이다. 미리보기 blob 주소도 `previewUri` 다 |
| 알럿 | 경고 대화상자 | `alert` | - | 접미어. 바깥 클릭·ESC 로 닫히지 않고 버튼으로만 닫는 대화상자(radix `AlertDialog`). 컴포넌트 `{내용}Alert`(`OtherSignupMethodAlert`). `Modal`·`Popup`·`ConfirmDialog` 접미 금지. 잠시 보였다 사라지는 안내는 `toast` 다 |
| 저장 키 | 스토리지 키 | `storageKey` | - | 접미어. `sessionStorage`·`localStorage` 키 상수 객체는 `{범위}_STORAGE_KEY`(`SOCIAL_LOGIN_STORAGE_KEY`), 그 키는 SCREAMING_SNAKE(`RETURN_TO`). `STORAGE_KEYS`·`SS_KEY` 금지. 키 값은 `'{범위}.{키}'` camelCase(`'socialLogin.returnTo'`). 키 하나를 다루는 함수는 `save{키}`·`read{키}`·`clear{키}`(`saveSocialSignup`)이고 `get`·`set`·`take` 금지(`get` 은 서버 조회, `set` 은 React 상태다). 담는 값의 타입은 `{키}StorageValue`(`SocialSignupStorageValue`)이고, 서버 DTO 와 모양이 같으면 그 DTO 를 쓴다 |
| 대역 | 가짜 제공자 | `fake` | - | 접두어. 로컬·e2e 에서 외부 제공자를 흉내 내는 서버 화면과 그것을 조작하는 e2e 함수(`submitFakeSocialProvider`, 버튼 값 타입 `FakeSocialProviderAction`, 폼 값 타입 `FakeSocialProviderFormValues`). `mock`·`stub`·`dummy` 금지. 대역의 폼 id 와 버튼 값은 서버 계약 이름 그대로 쓴다 |
| 이동 주소 | 링크 주소 | `href` | - | 접미어. 앱 안 경로에 쿼리를 붙인 이동 값(`Link` 의 `href`, `router.replace` 인자). 변수 `{대상}Href`(`signupHref`), 상수 `{대상}_HREF`(`SOCIAL_SIGNUP_HREF`). `url`·`link`·`path` 를 이 뜻으로 쓰지 않는다. 쿼리 없는 경로는 `ROUTES`, 서버가 준 외부 주소는 `uri` 다 |
| 성공 | 완료 | `succeeded` | - | 접미어. 동작이 이루어진 상태. 문구 키는 `{동작}_SUCCEEDED`(`SIGNUP_SUCCEEDED`, `PASSWORD_RESET_SUCCEEDED`). `SUCCESS`·`DONE`·`COMPLETE` 금지. 짝은 `failed` 다 |
| 요소 id 접두 | id 앞부분 | `idPrefix` | - | 여러 화면이 쓰는 공통 컴포넌트가 요소 id 앞에 붙이도록 받는 화면 이름(`'signup'`, `'password-reset'`). `idBase`·`namespace`·`keyPrefix` 금지. 요소 id 는 `${idPrefix}-{칸 kebab}`(`signup-email`), 화면 상수는 `ID_PREFIX`. 이 `id` 는 HTML 속성이라 공통 `식별자` 의 접미 규칙을 받지 않는다 |
| 화면 경유 | UI 조작 | `throughScreen` | - | 접미어. e2e 에서 API 를 직접 부르지 않고 화면을 조작해 한 동작을 마치는 함수(`loginThroughScreen`, `logoutThroughScreen`). 앞의 동작 이름은 등록된 낱말을 쓴다(소셜 가입은 `socialSignup…ThroughScreen`, `signupWithKakao…` 금지). `ViaUi`·`ByUi`·`OnScreen` 금지 |
| 이름 | 명칭 | `name` | - | 접미어. 사람이 읽는 이름 글(`clubName`, `sidoName`). `nm`·`title`·`label` 을 이 뜻으로 쓰지 않는다(화면 제목·라벨은 `text` 다). 책의 제목은 서지 정보라 `title` 이다(`bookTitle`) |
| 켬 | 사용 여부 | `enabled` | - | 접미어. 기능을 켰는지 담는 서버 boolean 필드 `{기능}Enabled`(`chatEnabled`, `joinApprovalEnabled`). `Yn`·`use{기능}`·`is{기능}On` 금지. 칸·버튼을 잠시 막는 표시는 `is{대상}Disabled` 다(`비활성` 행) |
| 시간 | 하루 중 시간, 시:분 | `time` | `tm` | 접미어. 서버 `LocalTime` 을 `'HH:mm'` 문자열로 담는 필드(`startTm`, `endTm`). `Time`·`Hour` 접미 금지. 날짜는 `dt`, 날짜와 시각은 `dtm` 이다. 화면 글로 바꾸는 함수는 `toTmText('14:00')`('오후 2:00', `services/club`)이고 `toTmLabel` 금지 |
| 기본 | 기본값 | `default` | - | 접두어. 따로 고르지 않으면 쓰는 값이나 서비스가 미리 준비한 것(`defaultPlace`, `defaultImageId`). 상태를 되돌릴 처음 값 상수는 `INITIAL_` 이다(`초기화` 행) |
| 크기 | 용량 | `size` | - | 접미어. 바이트 수. 정수 바이트 상수는 단위 `_BYTES` 를 붙인다(`MAX_UPLOAD_SIZE_BYTES`). `LENGTH` 를 이 뜻으로 쓰지 않는다. 이미지 픽셀 길이는 `긴 변`(`longSide`)이다 |
| 비율 | 가로세로 비 | `ratio` | - | 접미어. 이미지의 가로:세로 비(대표 1:1, 커버 24:7). `aspect`·`proportion` 금지 |
| 대화상자 | 팝업 | `dialog` | - | 접미어. 바깥 클릭·ESC 로 닫히는 radix `Dialog` 컴포넌트(`ClubImageDialog`, 글 `CLUB_IMAGE_DIALOG_TEXT`). 기획서의 '팝업'도 이 이름이다. `Modal`·`Popup`·`Picker` 접미 금지. 열림 상태는 `is{대화상자}Open`(`isInviteShareDialogOpen`)이고 `isShow`·`visible` 금지. 버튼으로만 닫히면 `alert` 다 |
| 그림 경로 | 정적 이미지 경로 | `src` | - | 접미어. 같은 출처 정적 그림 파일의 경로로 `<img>`·`next/image` 의 `src` 에 넣는 값(`DEFAULT_IMAGE_SRC`). `path`·`url`·`file` 을 이 뜻으로 쓰지 않는다. 서버가 주는 파일 주소는 `uri`(`toPublicFileUri`)다 |
| 경로 앞부분 | 라우트 접두 | `routePrefix` | - | 동적 세그먼트가 붙는 라우트 묶음을 가르는 경로 앞부분. 상수 객체 `ROUTE_PREFIX.{묶음}`(`ROUTE_PREFIX.CLUB` = `'/clubs/'`)이고 `constants/routes.ts` 에 `ROUTES` 와 함께 둔다. `ROUTE_PREFIXES`·`PATH_PREFIX`·`ROUTE_BASE` 를 객체 이름으로 쓰지 않는다. 앞부분 값의 배열은 `{대상}_ROUTE_PREFIXES`(`PROTECTED_ROUTE_PREFIXES`)다 |
| 단위 글 | 단위 표시 | `unit` | - | 입력 칸 값 오른쪽에 붙여 그리는 단위 글(`'명'`). `Input` 의 prop `unit`. `suffix`·`addon`·`endAdornment` 를 이 뜻으로 쓰지 않는다. 상수 이름 끝의 단위 표기(`_BYTES`·`_MS`·`_PX`)와는 다른 말이다 |
| 선택지 | 보기 | `option` | - | 접미어. 칩·셀렉트·선택 카드에서 고르는 값 하나(`{ value, label }`). 목록 상수는 `{대상}_OPTION_LIST`(`VISIBILITY_OPTION_LIST`). `_OPTIONS`·`_CHOICES`·`_ITEMS` 금지. 컴포넌트 이름의 `ImageOption`(공통 틀 `이미지 옵션`)과는 다른 말이다 |
| 최대 길이 | 글자 수 상한 | `maxLength` | - | 접미어. 입력 칸 값의 글자 수 상한. 상수 `{칸}_MAX_LENGTH`(`INTRODUCTION_MAX_LENGTH`), 하한은 `{칸}_MIN_LENGTH`. `{칸}_INPUT_MAX_LENGTH`·`MAX_{칸}_LENGTH` 금지. 검증 스키마와 화면 `maxLength` 가 같은 상수를 쓴다. 바이트 수는 `크기`(`_BYTES`)다 |
| API 직접 호출 | API 로 준비 | `byApi` | - | 접미어. e2e 에서 화면을 거치지 않고 서버 API 를 직접 불러 준비 상태를 만드는 함수(`registerClubsByApi`, `loginByApi`). `ViaApi`·`WithApi`·`Directly` 금지. 화면을 조작하는 함수는 `화면 경유`(`throughScreen`)다 |
| 취소 | - | `cancel` | - | 하던 동작이나 쓰지 않은 값을 그만두게 하는 동작(`cancelInviteCode`). 과거형 값·상수는 `cancelled`(`'CANCELLED'`, `INVITE_CODE_CANCELLED`)이고 `canceled`·`abort` 를 쓰지 않는다. 취소되지 않은 조건은 `NotCancelled`(`hasNotCancelledMeeting`)이고 `active`·`uncancelled` 금지. 서버 용어사전 `취소` 행과 같은 철자다. 버튼 글 '취소' 는 `text` 다 |
| 남은 일수 | 일 단위 기간 | `inDays` | - | 접미어. 서버가 주는 남은 기간을 일 단위로 올림한 정수(`expiresInDays`). `남은 초`(`inSeconds`)와 같은 꼴이다. `remainingDayCount`·`daysLeft`·`dDay` 금지. FE 가 날짜로 계산하지 않는다 |
| 탭 | 탭 메뉴 | `tab` | - | 접미어. radix `Tabs` 로 고르는 화면 안 갈래. 값 타입은 `{화면}Tab`(`MyClubsTab`), 문구 키는 `TAB_{값}`(`TAB_PARTICIPATING`). `TabType`·`segment` 금지 |
| 단언 | 조건 요구 | `require` | - | 접두어(동사). 조건이 맞지 않으면 예외를 던지고 맞으면 아무것도 돌려주지 않는 함수 `require{조건}`(서버 `requireManager`). `check`·`ensure`·`assert`·`guard` 를 이 뜻으로 쓰지 않는다. 서버 용어사전 `단언` 행과 같은 물리명이다. boolean 을 돌려주는 판정은 `is{조건}`(`isUnauthorizedError`), 규칙에 맞지 않으면 기본값을 돌려주는 함수는 `resolve`, 조건이 맞을 때만 그리는 컴포넌트는 `guard` 다. e2e 의 이메일 인증 동작 `verifyEmailThroughScreen` 은 이 뜻이 아니다 |
| 행 잠금 | 배타 행 잠금, FOR UPDATE 잠금 | `rowLock` | - | 서버가 `SELECT … FOR UPDATE` 로 잡아 다른 요청이 같은 행을 기다리게 하는 DB 잠금. 막힘 상태 `{대상}Lock`(`loginLock`·`inviteCodeLock`)과 다른 말이라 `{대상}Lock` 을 이 뜻으로 쓰지 않는다. 서버 용어사전 `행 잠금` 행과 같은 물리명이다(모임 행 잠금 → 서버 테스트 `…WaitsOnClubRowLock`). FE 는 이 잠금을 보지 않는다 — 기다린 뒤의 결과는 서버 에러 코드로만 안다. 입력 칸·버튼을 막는 표시는 `is{대상}Disabled` 다(`비활성` 행) |
| 순번 | 순서 번호 | `number` | `no` | 접미어. 한 묶음 안에서 1부터 매겨 화면에 보이는 순서 번호(회차 번호 `meetingNo`, 대기 순번 `waitingNo`). 행을 가리키는 식별자가 아니며 식별자는 `id` 다. `seq`·`order`·`ordinal` 을 이 뜻으로 쓰지 않는다. 화면에 보이지 않는 순서 값은 `seq` 다. 서버 용어사전 `순번` 행과 같은 물리명이다 |
| 순서 값 | 접수 순서, 저장 순서 | `sequence` | `seq` | 접미어. 앞뒤나 최신 여부를 가리려고 서버가 매기는 정수이고 화면에 보이지 않는다(`rsvpReqSeq`). 화면에 보이는 순서 번호는 `순번`(`no`), 행이나 요청 한 건을 가리키는 값은 `식별자`(`id`)다. `order`·`version`·`revision` 을 이 뜻으로 쓰지 않는다 |
| 검색 | 찾기 | `search` | - | 검색어로 목록을 찾는 동작. 서비스 함수 `search{대상 복수}`(`searchBooks`, 훅 `useSearchBooks`), 타입 `{대상}SearchResponse`(`BookSearchResponse`). 검색어 질의 이름은 `query` 다. `find`·`lookup` 을 이 뜻으로 쓰지 않는다 |
| 한국 시간 | KST, 서울 시간 | `kst` | - | 접두어. 브라우저 시간대와 상관없이 `Asia/Seoul` 로 읽은 벽시계 값. 서버 일시 문자열은 오프셋 없는 한국 시간이다. 지금 일시를 구하는 함수는 `getKstNow` 다. `seoul`·`korea`·`local` 을 이 뜻으로 쓰지 않는다 |
| 한국 일시 계산 | 일시 더하기 | `kstDtm` | - | 공통 `한국 시간`. 모듈 `shared/lib/kst-dtm.ts`. 분 더하기 `addMinutesToDtm(dtm, minutes)`(빼기는 음수), 요일 번호 `getDayOfWeekIndex(dt)`(0=일요일). `plusMinutes`·`shiftDtm`·`getWeekday` 금지. 19자 일시 문자열(`YYYY-MM-DDTHH:mm:ss`)을 `Date` 상태 없이 다루고 비교는 문자열 `<` 다. 요일 값 타입은 `요일` 행의 `DayOfWeek` 다(ADR 0135) |
| 이탈 경고 | 나가기 경고 | `leaveWarning` | - | 문서를 떠나려 할 때 브라우저가 묻는 확인(`beforeunload`). 훅 `useLeaveWarning(isDirty)`, 끄기 함수 `disableLeaveWarning`. `exitWarning`·`unsavedWarning`·`useBeforeUnload`·`usePrompt` 금지. 파일은 `hooks/use-leave-warning.ts` 다. 저장 성공 뒤 이동 전에 끈다. 앱 안 링크 이동은 막지 않는다 |
| 경로 식별자 | 경로 ID | `routeId` | - | 공통 `해석`. 동적 세그먼트 값(`[clubId]`·`[meetingId]`)을 1 이상 안전 정수로 확정하는 함수 `resolveRouteId`(`shared/lib/route-id.ts`)이고 맞지 않으면 `null` 이다. `parseRouteId`·`toRouteId`·`validateRouteId` 금지. page 마다 정규식을 따로 쓰지 않는다 |
| 권한 없음 | 403 | `forbidden` | - | 서버가 403 과 `COMMON_ERROR_CODE.FORBIDDEN`(`'900005'`)을 돌려준 상태. 판정 함수 `isForbiddenError`. `isPermissionError`·`isAccessDeniedError`·`notAllowed` 금지. 키는 서버 상수 `FORBIDDEN` 그대로다. 401 은 `unauthorized` 다 |
| 달력 | 날짜 격자 | `calendar` | - | 한 달을 7열 격자로 보이고 날 하나를 고르는 컴포넌트 `MonthCalendar`. `DatePicker`·`DateGrid`·`Calendar` 단독 금지(shadcn `Calendar`·`react-day-picker` 를 들이지 않는다). 날짜 칸의 팝오버(radix `Popover`, `components/ui/popover.tsx`) 안에 둔다 |
| 직접 입력 | 손으로 적기 | `manual` | - | 접두어. 검색·선택 대신 사용자가 칸에 손으로 적는 값과 그 칸. `custom`·`direct`·`selfInput`·`typed` 금지. 길이 상수 `MANUAL_BOOK_TITLE_MAX_LENGTH`·`MANUAL_BOOK_AUTHOR_MAX_LENGTH`(검색으로 고른 값에는 걸리지 않는 상한이라 `BOOK_TITLE_MAX_LENGTH` 로 줄이지 않는다). 검색으로 고른 값까지 덮는 열 길이 상한은 접두 없이 칸마다 `BOOK_TITLE_MAX_LENGTH`·`BOOK_AUTHOR_MAX_LENGTH` 이고 `SEARCHED_BOOK_TEXT_MAX_LENGTH` 금지 |
| 경로 패턴 | 라우트 정규식 | `routePattern` | - | 접미어. 현재 경로가 어느 화면인지 가르는 정규식 상수 `{라우트}_ROUTE_PATTERN`(`MEETING_ROUTE_PATTERN` 은 `ROUTES.MEETING` 모양만 맞는다)이고 `constants/routes.ts` 에 `ROUTES` 와 함께 둔다. `ROUTE_REGEX`·`PATH_PATTERN` 금지. 앞부분만 보면 `ROUTE_PREFIX`, 세그먼트 값 확정은 `resolveRouteId` 다 |
| 스피너 | 로딩 표시 | `spinner` | - | 접미어. 처리 중(`isPending`)에 돌아가는 표시. 자리마다 묶은 컴포넌트는 `{자리}Spinner`(`ClubFrameSpinner`), 접근성 이름 문구 키는 `SPINNER_LABEL`, 스타일 키는 `spinner`. `{자리}Loading`·`Loader`·`LoadingIndicator`·문구 키 `LOADING` 금지(공통 `처리 중` 이 `loading` 을 금지한다) |
| 모바일 폭 | 좁은 화면 | `mobile` | - | 화면 폭 768 미만(Tailwind `md` 아래). `sm`·`narrow`·`small` 금지. 대상 뒤에 둔다. 그 폭 전용 컴포넌트는 `MeetingMobileHeader` 꼴, 그 폭에서 숨기는 boolean 은 `is{대상}MobileHidden`(`isClubHeaderMobileHidden`)이고 `isMobileHeaderHidden` 금지(`MeetingMobileHeader` 를 숨긴다고 읽힌다) |
| e2e 값 타입 | 테스트 미러 타입 | `e2e` | - | 접두어. 앱 함수를 다시 적는 e2e 함수는 앱과 같은 이름이고 `toMeetingDtText`·`toMeetingTmText`·`getKstNowDtm` 금지(`toDtText`·`toTmText`·`getKstNow`). e2e 는 앱 코드를 import 하지 않으므로 서버 값 타입을 다시 적을 때 `E2e{타입}` 으로 쓴다(`E2eClubType`, `E2eDayOfWeek`). 값 철자는 서버 그대로다. 서버 응답 타입을 다시 적을 때도 앱 타입 이름을 그대로 붙인다(`E2eMeetingResponse`, `E2eMeetingDetail` 금지) |
| 잘못된 요청 | 400, 요청 검증 실패 | `badRequest` | - | 서버가 400 과 `COMMON_ERROR_CODE.BAD_REQUEST`(`'900004'`)를 돌려준 상태. 판정 함수 `isBadRequestError`. `isValidationError`·`isInvalidRequestError` 금지. 키는 서버 상수 `BAD_REQUEST` 그대로다. 이 코드를 업무 코드와 묶어 보는 판정은 공통 `거부`(`is{업무}RejectedError`)다 |

## 업무 도메인 용어

### 인증

> 로그인·가입·이메일 인증·소셜 로그인 화면과 `services/auth`·`services/session` 의 용어다. 백엔드(`pyeolchim-server`) 용어사전에 같은 물리명으로 등록돼 있다. `types.ts` 의 타입명과 필드명은 서버 DTO 이름을 그대로 쓴다. 근거는 스펙 0006·0007 이다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 인증 | 로그인 인증 | `auth` | - | 접근 인증(로그인·토큰·세션). 서비스 디렉터리 `services/auth`, 상수 `AUTH_API`, 서버 경로 `/v1/auth`. 이메일 소유 확인은 `verification` 이고 `auth` 로 쓰지 않는다 |
| 계정 | 회원, 사용자 계정 | `account` | - | 이메일 또는 소셜 로그인으로 가입한 사용자 한 명. 세션 응답의 식별자는 서버 계약명 `userId` 를 그대로 쓴다. `member` 를 계정 뜻으로 쓰지 않는다 |
| 이메일 | 이메일 주소 | `email` | - | 필드 `email`. `emailAddress`·`mailAddr` 금지 |
| 비밀번호 | - | `password` | - | 요청 필드 `password`. `pwd`·`passwd` 금지 |
| 닉네임 | 별명 | `nickname` | - | 화면에 보이는 사용자 이름. 필드 `nickname`. `nickName`·`displayName` 금지. 모임원 닉네임이 null 이면 '모임원' 을 대신 돌려주는 함수는 `toMemberNickname`(`services/club`)이고 화면마다 따로 적지 않는다 |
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
| 세션 마커 | - | `sessionMarker` | - | middleware 가 유무만 보는 값 없는 쿠키. 쿠키 `session_marker`. FE 는 읽기만 하고 굽거나 지우지 않는다. `loginFlag`·`auth_marker` 금지. middleware 가 화면에 넘기는 요청 헤더 이름은 `SESSION_MARKER_HEADER`(`features/auth/constants.ts`), 받는 props 는 `hasSessionMarker` 다 |
| 갱신 | 토큰 갱신, 리프레시 | `refresh` | - | 리프레시 쿠키로 액세스 토큰을 새로 받는 동작. 서버 경로 `/v1/auth/refresh`, 상수 키 `AUTH_API.REFRESH`, 함수 `refreshAccessToken`. `renew`·`reissue` 금지. 동시 401 의 갱신을 등록된 세션 처리기로 한 번에 묶는 전송 계층 함수는 `refreshAccessTokenOnce`(`shared/api`)이고 서버 호출 `refreshAccessToken`(`services/auth`)과 다르다 |
| 액세스 토큰 | - | `accessToken` | - | API 요청에 Bearer 로 싣는 짧은 수명 토큰. 서버 필드 `accessToken` 을 그대로 쓴다. FE 는 메모리에만 두고 `getAccessToken`·`setAccessToken`·`clearAccessToken` 으로 다룬다. `token`·`jwt` 단독 금지 |
| 돌아갈 화면 | 복귀 경로 | `returnTo` | - | 로그인 뒤 이동할 앱 내부 경로를 담는 쿼리 파라미터(`/login?returnTo=%2F`). `next`·`redirect`·`callbackUrl`·`from` 금지. 이름 상수 `RETURN_TO_PARAM`, 판정 함수 `resolveReturnTo`. 경로에 이 쿼리를 붙이는 함수는 `withReturnTo(route, returnTo)`(홈이면 붙이지 않는다)이고 쿼리를 손으로 조립하지 않는다 |
| 세션 종료 | 강제 로그아웃 | `sessionEnd` | - | 갱신 401·로그아웃 뒤 토큰과 세션 캐시를 비우고 보호 화면이면 로그인으로 보내는 FE 정리 절차. `terminate`·`signOut`·`SessionExpired` 금지(유효 기간 끝인 `expire` 와 다르다). 함수 `endSession`(`useEndSession`), 처리기 `onSessionEnd`. 전송 계층은 `markSessionEnded` 로 종료 횟수를 올리고 `getSessionEndCount` 로 읽는다. React 쪽 횟수 훅은 `useSessionEndCount` |
| 비로그인 화면 | 손님 화면 | `guest` | - | 접두어. 세션 마커가 있으면 `returnTo`(`resolveReturnTo` 가 확정, 안전하지 않으면 홈)로 보내는 라우트 묶음 `GUEST_ROUTES`(로그인·가입·비밀번호 재설정). `public`(Next `public/` 과 겹침)·`anonymous` 금지 |
| 보호 화면 | 로그인 필요 화면 | `protected` | - | 접두어. 세션 마커가 없으면 로그인으로 보내는 라우트 묶음 `PROTECTED_ROUTES`, 판정 함수 `isProtectedRoute`. `private`·`secured`·`authRequired` 금지. 경로 앞부분으로 판정하는 목록은 `PROTECTED_ROUTE_PREFIXES` 이고 `isProtectedRoute` 가 함께 본다 |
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
| 헤더 | 상단 바 | `header` | - | 모든 화면 위의 공통 틀. 컴포넌트 `AppHeader`(비로그인·로그인 두 모양), 글 상수 `APP_HEADER_TEXT`. `SiteHeader`·`GlobalHeader`·`Gnb`·`TopBar` 를 쓰지 않는다. 초대 화면 375 열의 로고 줄(Figma `mobile-top-bar`)은 `InviteHeader` 다(`MobileTopBar` 금지). 모임 화면의 모임 머리(Figma `group-header`)는 `ClubHeader`, 회차 상세 375 폭의 뒤로·제목 줄은 `MeetingMobileHeader`, 모임 틀의 로딩·오류 화면 위 뒤로 줄은 `ClubFrameMobileHeader` 다 |
| 푸터 | 하단 정보 | `footer` | - | 모든 화면 아래의 공통 틀. 컴포넌트 `AppFooter`. `SiteFooter`·`GlobalFooter` 를 쓰지 않는다 |
| 프로필 메뉴 | - | `profileMenu` | - | 헤더의 닉네임 원을 누르면 열리는 메뉴. 컴포넌트 `ProfileMenu`. `UserMenu`·`AccountMenu`·`MyMenu` 를 쓰지 않는다 |
| 첫 글자 아바타 | 닉네임 첫 글자 원, 프로필 원 | `initialAvatar` | - | 닉네임 첫 글자를 원 안에 보이는 표시. 컴포넌트 `InitialAvatar`(`components/common/initial-avatar`). `NicknameCircle`·`UserIcon` 을 쓰지 않는다. 색은 props `accountId` 로 골라 같은 사람이 어디서나 같은 색이다. 프로필 사진은 이 이름으로 다루지 않는다. 이름을 함께 보이는 모임원 얼굴 목록은 `MemberAvatarList`, 375 폭의 겹친 참석자 얼굴 줄은 `AttendeeMobileAvatarList` 다(`…AvatarRow` 금지, `Row` 는 목록의 한 행이다) |
| 토스트 | - | `toast` | - | 화면 아래 가운데에 잠시 보이는 한 줄 안내. 컴포넌트 `Toast`, 훅 `useToast`, 갈래는 `variant`(결과 모름은 `'unknownResult'`). `Snackbar`·`notify` 를 쓰지 않는다. 헤더의 알림 종(`notification`)과 다르다 |
| 연결 끊김 띠 | 오프라인 띠 | `offlineBanner` | - | 네트워크 연결이 끊기면 화면 위에 보이는 띠. 컴포넌트 `OfflineBanner`. `NetworkBanner`·`DisconnectedBar` 를 쓰지 않는다 |
| 로고 | 워드마크 | `logo` | - | 서비스 이름을 글자로 그린 로고. 아이콘 컴포넌트 `LogoWordmarkIcon`. `BrandLogo`·`SiteLogo` 금지. 소셜 브랜드 표시는 `symbol` 이다(`소셜 로그인` 행) |
| 홈 | 첫 화면 | `home` | - | 로그인 뒤 첫 화면 `/`(`ROUTES.HOME`). 화면 파일 `HomeContent`·`HomeView`, 문구 `HOME_TEXT`. `Landing`·`Index` 를 화면 이름으로 쓰지 않는다 |
| 없는 페이지 | 404 화면 | `notFound` | - | Next 규약 파일 `not-found.tsx` 를 따른 이름. 뷰 `NotFoundView`, 문구 `NOT_FOUND_TEXT`. `Error404`·`PageNotFound` 금지 |
| 가운데 카드 틀 | 카드 레이아웃 | `centeredCardLayout` | - | 화면 가운데 카드 하나에 본문을 담는 공통 틀. 컴포넌트 `CenteredCardLayout`(`components/common/centered-card-layout`). `AuthLayout`(인증 화면만 쓰지 않는다)·`CardPage`·`FormCard` 금지. Next 의 `layout.tsx` 와 달리 뷰가 직접 감싼다 |
| 칸 문구 | 도움말, 칸 아래 안내 | `fieldMessage` | - | 입력 칸 아래 한 줄 도움말·오류 문구 컴포넌트 `FieldMessage`. `HelperText`·`FieldHint`·`{화면}FieldMessage` 금지. 위치 `components/common/field-message`, 값 타입 `FieldMessageValue`(`text`·`variant`: `'help'`·`'brand'`·`'danger'`), props `FieldMessageProps`. 칸별 문구 변수는 `{칸}Message`(`emailMessage`). shadcn `FieldDescription`·`FieldError` 를 고르는 래퍼라 `components/ui` 에 두지 않는다 |
| 선택 카드 | 라디오 카드 | `choiceCard` | - | 제목·설명 두 줄을 담은 카드 가운데 하나만 고르는 묶음(Figma `choice-card`). 컴포넌트 `ChoiceCardGroup`·`ChoiceCard`(`components/common/choice-card-group`). `RadioCard`·`OptionCard` 금지 |
| 칩 묶음 | 칩 | `chip` | - | 둥근 칩 가운데 하나만 고르는 줄(Figma `chip`). 컴포넌트 `ChipGroup`(`components/common/chip-group`). `TagGroup`·`Pill`·`ToggleChip` 금지 |
| 설정 카드 | 설정 줄 | `settingCard` | - | 제목·설명과 토글을 한 줄씩 담은 카드(Figma `setting-card`·`setting-row`). 컴포넌트 `SettingCard`·`SettingRow`(`components/common/setting-card`). `SettingsCard`·`ToggleRow` 금지 |
| 이미지 옵션 | 그림 칸 | `imageOption` | - | 격자에서 고르는 그림 한 칸(Figma `image-option`). 컴포넌트 `ImageOption`(`components/common/image-option`). `ImageTile`·`Thumbnail` 금지 |
| 앱 틀 | 공통 틀 묶음 | `appFrame` | - | 루트 레이아웃 안에서 헤더·푸터를 경로에 따라 그리거나 빼는 클라이언트 컴포넌트 `AppFrame`(`components/common/app-frame`, props `header`·`footer`·`children`). `AppShell`·`AppLayout`·`Chrome` 금지(`*Layout` 은 Next `layout.tsx` 와 `CenteredCardLayout` 이다) |
| 하단 바 | 하단 고정 바, 버튼 바 | `bottomBar` | - | 화면 아래에 붙어 주요 버튼을 담는 띠(Figma `mobile-bottom-bar`). 초대 화면은 `InviteBottomBar`, 회차 상세는 `RsvpBottomBar` 다. 하단 정보 `AppFooter`(`footer`)와 다르다. `MobileBottomBar`·`ActionBar`·`StickyFooter` 금지 |
| 링크 버튼 | 글자 버튼 | `link` | - | 테두리 없이 글자(와 오른쪽 화살표)로 된 버튼(Figma `link-button`). 새 컴포넌트를 만들지 않고 `Button` 의 `variant="link"` 로 그린다. `LinkButton`·`TextButton`·`GhostButton` 금지. 다른 화면으로 가는 링크는 `next/link` 다 |
| 소셜 버튼 | 브랜드 버튼 | `socialButton` | - | 카카오·네이버·Google 색을 입힌 버튼(Figma `social-button`). `KakaoButton`·`BrandButton`·`SnsButton` 금지. 컴포넌트 `SocialButton`(`components/common/social-button`), 갈래 `variant`(`SocialButtonVariant` = `'kakao'`·`'naver'`·`'google'`), 스타일 상수 `SOCIAL_BUTTON_VARIANT`. 카카오톡 공유 버튼도 이것을 쓴다. 로그인 화면이 제공자 표와 처리 중 표시를 얹은 것은 `SocialLoginButton` 이다 |

### 모임

> 모임 만들기·모임 홈·초대·내 모임 화면과 `services/club` 의 용어다. 백엔드(`pyeolchim-server`) 용어사전에 같은 물리명으로 등록돼 있다. `types.ts` 의 타입명과 필드명은 서버 DTO 이름을 그대로 쓴다. 근거는 스펙 0009·0010 이다. 모임에 들어오는 동작은 `join`, 들어와 있는 상태는 `participation` 으로 가른다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 모임 | 클럽 | `club` | - | `group`·`community` 금지. 모임 만들기는 공통 `등록` 이고 `create` 금지(경로 세그먼트 `new` 는 라우트 규약이다). 서비스 디렉터리 `services/club`, 상수 `CLUB_API`, 서버 경로 `/v1/clubs`, 쿼리 키 `queryKeys.club`, 에러 코드 `CLUB_ERROR_CODE`. 만들기 라우트 `/clubs/new`(`ROUTES.CLUB_REGISTER`), 화면 `ClubRegisterContent`, 문구 `CLUB_REGISTER_TEXT`, 타입 `ClubRegisterRequest`, 서비스 `registerClub`(`useRegisterClub`). 조회는 `getClub`(`useClub`) |
| 모임 홈 | - | `clubHome` | - | 모임 하나의 첫 화면 `/clubs/[clubId]`(`ROUTES.CLUB_HOME(clubId)`), 화면 `ClubHomeContent`, 문구 `CLUB_HOME_TEXT`. `ClubDetail`·`CLUB_DETAIL` 금지(공통 `상세` 는 접두어다). 모임 하나의 쿼리 키도 `detail` 이 아니라 `queryKeys.club.byId(clubId)` 다. 없는 모임은 `not-found.tsx` 로 보내고, 그 판정 함수는 `isClubNotFoundError`(서버 상수 `CLUB_NOT_FOUND`)다 |
| 모임원 | 멤버 | `clubMember` | - | 모임에 들어와 있는 계정. 모임 응답 안에서는 `member` 단독(`memberCount`, `maxMemberCount`)이다. 계정 뜻의 `member` 금지(`계정` 행)와 다르다. 역할 값은 `'LEADER'`(모임장)·`'SUB_LEADER'`(부모임장)·`'MEMBER'`(모임원)이고 세션 계정의 역할 필드는 `myMemberRole` 이다. 역할 타입 `ClubMemberRole`(서버 enum 이름), 표시 글 `CLUB_MEMBER_ROLE_TEXT`. 역할 배지는 `ClubMemberRoleBadge`(`components/common/club-member-role-badge`, 안에서 `Badge` 변형 `brand`·`neutral` 을 쓴다)이고 `RoleBadge` 단독 금지 |
| 공개 여부 | 공개·비공개 | `visibility` | - | 값 `'PUBLIC'`·`'PRIVATE'`(타입 `ClubVisibility`). `isPublic`·`openType` 금지. 라우트 묶음 이름 `public` 금지(`비로그인 화면` 행)와 다르다 |
| 모임 정원 | 최대 인원 | `maxMemberCount` | - | 모임원 수의 상한(2~50, 폼 기본값 20). `capacity`·`memberLimit` 금지 |
| 소개 | 모임 소개 | `introduction` | - | 모임을 설명하는 글. 필드 `introduction`. `description`·`intro` 금지 |
| 만나는 방식 | 활동 방식 | `meetingMethod` | - | 값 `'OFFLINE'`·`'ONLINE'`·`'BOTH'`(타입 `MeetingMethod`). `method` 단독·`meetingType` 금지. 회차의 `meetingMethod` 는 `'BOTH'` 를 뺀 값이다. 선택지 목록은 모임 폼과 회차 폼이 같은 칸을 고르므로 두 라우트 모두 `MEETING_METHOD_OPTION_LIST` 이고 `MEETING_FORM_METHOD_OPTION_LIST` 같은 둘째 이름을 만들지 않는다 |
| 지역 | 행정구역 | `region` | - | 시·도와 시·군·구 이름의 쌍. 서버 경로 `/v1/clubs/regions`, 타입 `RegionResponse`(`sidoName`·`sigunguNameList`), 서비스 `getRegions`(`useRegions`). FE 는 목록을 따로 두지 않는다. `area`·`location` 금지 |
| 시·도 | 광역자치단체 | `sido` | - | 필드 `sidoName`. `province`·`city` 금지 |
| 시·군·구 | 기초자치단체 | `sigungu` | - | 필드 `sigunguName`, 목록 필드 `sigunguNameList`. `district`·`gu` 금지 |
| 정기 일정 | 반복 일정 | `regularSchedule` | - | `recurring`·`routine` 금지. 요청 필드 `regularSchedule`(타입 `RegularScheduleRequest`, 정하지 않으면 null). 다음 날짜 미리보기는 서버 경로 `/v1/clubs/regular-schedules/next-dts`, 타입 `RegularScheduleNextDtResponse`(`nextDtList`), 질의 타입 `RegularScheduleNextDtParams`, 서비스 `getRegularScheduleNextDts`(`useRegularScheduleNextDts`)이고 FE 가 날짜를 계산하지 않는다. 화면 글은 `toRegularScheduleText`(`services/club`) 하나로 만든다 |
| 반복 유형 | 반복 | `repeatType` | - | 값 `'WEEKLY'`·`'BIWEEKLY'`·`'MONTHLY_NTH_WEEKDAY'`(타입 `RepeatType`). `recurrence`·`cycle`·`frequency` 금지 |
| 요일 | - | `dayOfWeek` | - | 값 `'MONDAY'`~`'SUNDAY'`(서버 `java.time.DayOfWeek` 이름). `weekday`·`dow` 금지. 값 타입은 `DayOfWeek` 다. 표시 글은 `DAY_OF_WEEK_TEXT`(`services/club/constants.ts`)이고 선택지 `DAY_OF_WEEK_OPTION_LIST` 의 `label` 도 이것을 쓴다 |
| 몇째 주 | n번째 요일 | `weekOfMonth` | - | 매월 n번째 그 요일의 n(1~5). 달력의 몇 번째 줄이 아니다. `nthWeek`·`weekNo` 금지 |
| 장소 기본값 | 기본 장소 | `defaultPlace` | - | 회차에 처음 채우는 장소 글. 공통 `기본`. `location`·`venue` 금지 |
| 가입 승인 | - | `joinApproval` | - | 모임에 들어오려는 신청을 승인해야 들어오는지. boolean `joinApprovalEnabled`. 계정 `가입`(`signup`)과 다르다. `approvalRequired`·`needApproval` 금지 |
| 신청 질문 | 가입 질문 | `joinQuestion` | - | 가입 신청 때 묻는 질문 하나. 가입 승인이 켜졌을 때만 칸을 보인다. `question` 단독·`applyQuestion` 금지 |
| 모임 채팅 | 채팅 | `chat` | - | 모임 안의 채팅. 사용 설정 `chatEnabled`. `talk`·`messenger` 금지 |
| 오픈채팅 링크 | 카카오 오픈채팅 | `openChatUri` | - | 모임 채팅을 끈 모임의 외부 채팅 주소. 공통 `주소`(`uri`). `openChatUrl`·`kakaoLink` 금지 |
| 대표 이미지 | 프로필 이미지 | `representativeImage` | - | 모임의 1:1 이미지. 칸 객체 타입 `ClubImage`(`defaultImageId`·`fileId` 중 하나만 값). 바꾸는 대화상자는 `ClubImageDialog` 다. `profileImage`·`thumbnail` 금지. `ClubImage` 를 `next/image` 의 `src`·`unoptimized` 로 바꾸는 함수는 `toClubImageProps`(`services/club`)다(`toImageSource` 금지) |
| 커버 이미지 | 배경 이미지 | `coverImage` | - | 모임의 24:7 이미지. 칸 객체 타입 `ClubImage`. `bannerImage`·`backgroundImage` 금지. 서버 상수 `CLUB_IMAGE_FILE_INVALID` 면 파일 ID 칸을 되돌린다 |
| 기본 이미지 | 기본 그림 | `defaultImage` | - | 서비스가 준비한 그림. 번호(1~8)는 공통 `식별자` 를 따라 `defaultImageId` 다. `defaultImageNo` 금지. 그림은 정적 파일이고 번호와 그림의 대응은 `DEFAULT_IMAGE_SRC`(번호마다 키 `representativeImage`·`coverImage`) 한 곳에 둔다. 수는 `DEFAULT_IMAGE_COUNT` 다. `CLUB_DEFAULT_IMAGE_SRC` 금지 |
| 모임 만들기 요청 번호 | 요청 번호 | `clubRegisterReqId` | - | `signupReqId` 와 같은 꼴이다. `clubReqId`·`requestId` 금지. 모임 만들기 화면에 들어올 때 `crypto.randomUUID()` 로 만들고 [모임 만들기] 재클릭과 [다시 확인] 에 같은 값을 쓴다 (서버 ADR 0116) |
| 참여 | 참여 중 | `participation` | - | 계정이 모임원으로 들어와 있는 상태. `membership`·`joinedCount` 금지. 서버 경로 `/v1/clubs/me/participation`, 타입 `ClubParticipationResponse`(`participatingClubCount`·`maxParticipatingClubCount`), 서비스 `getMyClubParticipation`(`useMyClubParticipation`), 쿼리 키 `queryKeys.club.myParticipation()`(세그먼트 `'me'`·`'participation'`). 상한은 응답 값을 쓰고 상수로 두지 않는다 |
| 모임 관리자 | 운영진 | `manager` | - | 모임의 초대 코드·설정을 다루는 역할 묶음. `admin`(서비스 운영자)·`owner`·`staff` 를 이 뜻으로 쓰지 않는다. 모임장(`'LEADER'`)과 부모임장(`'SUB_LEADER'`)이다. 서버 판정은 `ClubMemberRole.isManager()` 한 곳이다. FE 판정 함수는 `isClubManager(memberRole)`(`services/club`) 하나이고 화면에서 `'LEADER'` 와 직접 비교하지 않는다. `isAdmin`·`isLeader` 를 이 뜻으로 쓰지 않는다 |
| 모임 참여 | 들어오기, 참여하기 | `join` | - | 계정이 모임원이 되는 동작. 들어와 있는 상태는 `participation` 이다. `enter`·`participate` 금지. 서비스 `joinClubByInviteLink`·`joinClubByInviteCode`(훅 `use` 접두), 서버 경로 마디 `/join`, 응답 `InviteJoinResponse`. 참여 가능 상태 `joinAvailability`(타입 `JoinAvailability`)의 값은 `'AVAILABLE'` 과 같은 사실의 서버 에러 상수 이름(`CLUB_MEMBER_ALREADY_EXISTS`·`RECRUIT_CLOSED`·`JOIN_APPROVAL_REQUIRED`·`CLUB_MEMBER_COUNT_EXCEEDED`·`PARTICIPATING_CLUB_COUNT_EXCEEDED`)이고 FE 가 따로 계산하지 않는다 |
| 모임 종류 | 종류 | `clubType` | - | 공통 `유형`. 값 `'REGULAR'`(정기 모임)·`'ONE_TIME'`(한 번 모임). `category`·`kind`·`meetingType` 금지. 값 타입 `ClubType`, 배지 글 `CLUB_TYPE_TEXT`(`services/club`, '정기'·'한 번'). 모임 만들기의 종류 카드는 새 컴포넌트 없이 `ChoiceCardGroup` 이고 `ClubTypeField`·`ClubTypeRadioCard` 금지. 카드 제목·설명 글은 `CLUB_REGISTER_TEXT` 에 둔다 |
| 초대 링크 | 공유 링크 | `inviteLink` | - | 모임마다 하나인 여러 사람용 초대 주소 `${origin}/invite/{inviteLinkToken}`. `inviteUrl`·`shareLink`·`invitation` 금지. 응답 `InviteLinkResponse`(`inviteLinkToken`), 서버 경로 `/v1/clubs/{clubId}/invite-link`, 서비스 `getInviteLink`(`useInviteLink`), 쿼리 키 `queryKeys.club.inviteLink(clubId)`, 서버 상수 `INVITE_LINK_NOT_FOUND` |
| 초대 코드 | 1회용 코드 | `inviteCode` | - | 한 사람이 7일 안에 한 번 쓰는 6자리 코드. `code` 단독·`otp`·`invitationCode` 금지. 요청 `InviteCodeRequest`, 응답 `InviteCodeResponse`·`InviteCodeListResponse`, 서비스 `confirmInviteCode`·`registerInviteCode`·`cancelInviteCode`·`getInviteCodes`(훅 `use` 접두), 쿼리 키 `queryKeys.club.inviteCodes(clubId)`, 대화상자 `InviteShareDialog`·`InviteCodeManageDialog`·`InviteCodeConfirmDialog`. 초대 페이지로 넘기는 코드는 `INVITE_STORAGE_KEY.INVITE_CODE`(`saveInviteCode`·`readInviteCode`·`clearInviteCode`)다 |
| 코드 상태 | 초대 코드 상태 | `inviteCodeStat` | - | 공통 `현황`. 타입 `InviteCodeStat`, 값 `'UNUSED'`·`'USED'`·`'EXPIRED'`·`'CANCELLED'`. `CANCELED`·`inviteCodeStatus` 금지. 쓰지 않은 코드(`unused`)는 `UNUSED` 이고 만료 전인 코드다(`unusedInviteCodeCount`·`maxUnusedInviteCodeCount`·`unusedInviteCodeList`). 쓴 코드 `usedInviteCodeList`(`useNickname`·`useDtm`, 이 `use` 는 훅이 아니다), 지난·취소 `endedInviteCodeList`(`endDtm`), 만든 사람 `registerNickname`, 남은 일수 `expiresInDays`. 상한 20 은 응답 값을 쓴다 |
| 코드 입력 막힘 | 코드 잠금 | `inviteCodeLock` | - | 없는 코드를 5번 연속 넣은 계정의 코드 입력을 10분 막는 서버 상태. FE 는 서버 상수 `INVITE_CODE_LOCKED`(`CLUB_ERROR_CODE`)로만 안다. `block`·`ATTEMPTS_EXCEEDED` 를 이 뜻으로 쓰지 않는다. 막힌 동안 칸·버튼을 막는 표시는 `is{대상}Disabled` 다(`비활성` 행) |
| 초대 페이지 | 초대 화면 | `invite` | - | 링크·코드로 온 사람이 모임 정보를 보고 참여하는 375 폭 화면. `invitation`·`InvitePage`·`services/invite`·`queryKeys.invite` 금지. 라우트 `/invite/[inviteLinkToken]`(`ROUTES.INVITE(token)`)·`/invite/code`(`ROUTES.INVITE_CODE`), 화면 `InviteLinkContent`·`InviteCodeContent`(뷰 `InviteView`), 문구 `INVITE_TEXT`. 응답 `ClubInviteResponse`(`leaderNickname`·`joinAvailability`), 서비스 `getPublicClubInvite`(로그인 없음)·`getClubInvite`(훅 `use` 접두), 쿼리 키 `queryKeys.club.publicInvite(token)`·`invite(token)` |
| 초대 공유 | 공유 팝업 | `inviteShare` | - | 초대 링크·코드를 알리는 대화상자 `InviteShareDialog`(열림 `isInviteShareDialogOpen`). `requestInviteShare`·`isInviteSharePending` 금지(`pending` 은 처리 중, 요청 명사는 `req`). 모임 만들기 뒤 한 번 열라는 신호는 `features/club/invite-share-club-id.ts` 의 `saveInviteShareClubId`·`readInviteShareClubId`·`clearInviteShareClubId` 다 |
| 카카오톡 공유 | 카카오로 보내기 | `kakaoShare` | - | 초대 링크를 카카오 JavaScript SDK 로 보내는 동작. `KAKAO_SDK_SRC`·`kakaoLink`·`sendKakaoLink` 금지. 래퍼 `shared/lib/kakao/kakao-share.ts` 의 `initKakaoSdk`·`sendKakaoShare`(`KakaoShareParams`), 상수 `KAKAO_SDK_URI`·`KAKAO_SDK_INTEGRITY`·`KAKAO_SDK_SCRIPT_ID`·`KAKAO_JAVASCRIPT_KEY`, 실패 문구 키 `KAKAO_SHARE_FAILED`. 컴포넌트에서 `window.Kakao` 를 부르지 않는다(ADR 0126). 회차 주소도 같은 래퍼로 보내고 링크 매개변수는 `linkUri`(`inviteLinkUri` 금지), 스크립트 컴포넌트는 `KakaoSdkScript` 다 |
| 내 모임 | 참여 모임 목록 | `myClub` | - | 세션 계정이 모임원인 모임. 공통 `본인` 의 `my` 접두어다. `/my-clubs`·`MyClubList*`·`useMyClubList`·`joinedClubs` 금지. 라우트 `/clubs/me`(`ROUTES.MY_CLUBS`), 화면 `MyClubsContent`, 문구 `MY_CLUBS_TEXT`, 응답 `MyClubResponse[]`, 서비스 `getMyClubs`(`useMyClubs`), 쿼리 키 `queryKeys.club.myClubs()`(세그먼트 `'me'`·`'clubs'`) |
| 참여 막힘 사유 | 참여 안내 | `joinReason` | - | 초대 화면 하단 바의 참여 버튼 아래 한 줄로, 참여할 수 없는 까닭이나 코드 오류를 알리는 값. `joinError`·`joinNotice` 금지. 타입 `InviteJoinReason`(`message`·`isDanger`), 훅 `useInviteJoinReason`. 참여 거절 에러 코드를 `JoinAvailability` 갈래로 바꾸는 표는 `JOIN_ERROR_JOIN_AVAILABILITY` 다 |
| 모임 오류 문구 | 코드 오류 문구 | `clubErrorMessage` | - | 공통 `안내 문구`. 에러 코드별 문구 `CLUB_ERROR_MESSAGE`(`services/club/constants.ts`). `INVITE_CODE_ERROR_MESSAGE`·`BAD_REQUEST_ERROR_CODE` 금지. 초대 코드 입력의 900004 를 틀린 코드로 읽는 함수는 `getInviteCodeErrorMessage(error)`(`services/club`)이고 900004 는 `COMMON_ERROR_CODE.BAD_REQUEST` 로 쓴다 |
| 부모임장 | - | `subLeader` | - | 모임장이 정하는 모임 관리자 역할. 역할 값 `'SUB_LEADER'` 이고 `isClubManager` 가 참이다. `CO_LEADER`·`VICE_LEADER`·`deputy` 금지. 정하는 화면은 스펙 0016 이 더한다 |
| 모임 탭 | 모임 탭 줄 | `clubTab` | - | 모임 머리 아래에서 모임의 화면으로 가는 링크 탭 줄. 컴포넌트 `ClubTabs`, 값 타입 `ClubTab`(`'home'`·`'meetings'`). `ClubTabBar`·`ClubNav` 금지. radix 로 화면 안 갈래를 바꾸는 공통 `탭` 과 달리 각 탭이 `next/link` 다 |
| 모임 틀 | 모임 화면 틀 | `clubFrame` | - | 모임 하위 화면(회차 넷)이 함께 쓰는 틀 `ClubFrame`(`app/clubs/[clubId]/_components`). 모임 조회·로딩·모임원 전용 화면·`ClubHeader`·`ClubTabs`·초대 대화상자·공유 신호를 맡는다. `ClubLayout`·`ClubShell`·`ClubPageWrapper` 금지(공통 틀 `앱 틀` 의 `frame`). 탭 글은 `CLUB_TAB_TEXT`(`Record<ClubTab, string>`)다 |
| 초대 대화상자 묶음 | - | `inviteDialogs` | - | `InviteShareDialog` 와 `InviteCodeManageDialog` 를 번갈아 여는 묶음 컴포넌트 `InviteDialogs`. `ClubInviteDialogs` 금지(`ClubInvite` 는 초대 페이지 응답 `ClubInviteResponse` 의 낱말이다). 열림 상태는 `is{대화상자}Open` 이다 |
| 모집 | 모집 상태, 모집 마감 | `recruit` | - | 모임이 새 모임원을 받는지. `recruiting`·`recruitment`·`CLUB_RECRUIT_CLOSED` 금지. 모집 마감은 `RECRUIT_CLOSED` 이고 참여 가능 상태의 값과 서버 에러 상수(`'200026'`)가 같은 이름이다. 참여 가능 상태의 이 값은 회차가 시작된 한 번 모임만 가리키고, 정원이 찬 것은 `CLUB_MEMBER_COUNT_EXCEEDED` 다. 스펙 0015 의 모집 상태도 이 낱말을 쓴다 |

### 회차

> 회차 목록·만들기·수정·상세, 책 검색 화면과 `services/club` 의 회차 용어다. 백엔드(`pyeolchim-server`) 용어사전에 같은 물리명으로 등록돼 있다. `types.ts` 의 타입명과 필드명은 서버 DTO 이름을 그대로 쓴다. 근거는 스펙 0011·0012 다. 서버 경로가 `CLUB_API` 아래라 서비스·쿼리 키는 `club` 범위에 둔다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 회차 | 모임 일정 | `meeting` | - | 모임이 한 번 만나는 일정. `session`(세션)·`gathering` 금지. 라우트 `/clubs/[clubId]/meetings`(`ROUTES.MEETINGS`)·`/new`(`ROUTES.MEETING_REGISTER`)·`/[meetingId]`(`ROUTES.MEETING`)·`/[meetingId]/edit`(`ROUTES.MEETING_UPDATE`). 세그먼트 `edit` 는 라우트 규약이고 상수·화면은 공통 `수정` 이라 `MEETING_EDIT`·`MeetingEditContent` 금지. 화면 `MeetingsContent`·`MeetingRegisterContent`·`MeetingUpdateContent`·`MeetingContent`, 공용 폼 `MeetingForm`, 취소 알럿 `MeetingCancelAlert`. 서비스 `getMeeting`·`getMeetingForm`·`registerMeeting`·`updateMeeting`·`cancelMeeting`(훅 `use` 접두), 쿼리 키 `queryKeys.club.meeting(clubId, meetingId)`·`meetingForm(clubId)` |
| 회차 번호 | 회차 | `meetingNo` | - | 공통 `순번`. '{n}회차' 의 n. `meetingSeq`·`meetingNumber` 금지. 만들기 제목의 다음 번호는 `nextMeetingNo` 다. 회차를 가리키는 값은 `meetingId` 다 |
| 회차 상태 | - | `meetingStat` | - | 공통 `현황`. 타입 `MeetingStat`(`'RSVP_OPEN'`·`'RSVP_CLOSED'`·`'RECORD_OPEN'`·`'PAST'`·`'CANCELLED'`), 표시 글 `MEETING_STAT_TEXT`(`services/club`). `meetingStatus`·`CANCELED` 금지. 배지는 `Badge` 변형 `subtle`(응답 받는 중·기록 받는 중·지난 회차)·`muted`(응답 마감·취소됨)이고 Figma 이름 `closed` 를 변형 이름으로 쓰지 않는다. 취소 안내 띠는 `MeetingCancelledBanner` 다 |
| 회차 기간 구분 | 예정·지난 회차 | `meetingPeriod` | - | 목록 탭의 값. 타입 `MeetingPeriod`(`'UPCOMING'`·`'PAST'`), 주소 질의 `period`. 목록 행은 `MeetingRow` 이고 `SessionRow` 금지. 상태 `'PAST'` 와 범위가 다르다. 서비스 `getMeetings`·`getMeetingCount`(`upcomingCount`·`pastCount`), 쿼리 키 `queryKeys.club.meetings(clubId, meetingPeriod)`(무한 쿼리, 쪽은 `pageParam`)·`meetingCount(clubId)`(뿌리 `meetingsRoot(clubId)`) |
| 다음 회차 | - | `nextMeeting` | - | 모임의 예정 회차 가운데 시작이 가장 가까운 회차. `upcomingMeeting` 을 이 뜻으로 쓰지 않는다. 응답 필드 `nextMeeting`(`InviteNextMeetingResponse`·`MyClubNextMeetingResponse`)·`nextMeetingId`(참여 뒤 이동). 초대 화면 카드는 `NextMeetingCard` 다 |
| 참석 응답 | 응답, 응답 바꾸기, RSVP | `rsvp` | - | 모임원이 회차에 참석·불참을 답하는 것. 공통 `응답`(`response`, API 응답)과 다른 말이라 `response`·`reply`·`answer` 를 이 뜻으로 쓰지 않는다. `attendance` 는 스펙 0012 의 테스트 파일 이름(`e2e/attendance.spec.ts`)에만 쓴다. 서비스 `updateMyRsvp`·`updateMemberRsvp`(모임 관리자의 [응답 바꾸기], 훅 `use` 접두), 타입 `RsvpUpdateRequest`·`RsvpResponse`·`MemberRsvpResponse`, 필드 `myRsvp`·`memberRsvpList`. 응답 마감 `rsvpDeadlineDtm`, 회차 상태 값 `'RSVP_OPEN'`·`'RSVP_CLOSED'`, 응답한 모임원 수 `rsvpCount` |
| 참석 응답 상태 | 참석, 불참, 미응답 | `rsvpStat` | - | 공통 `현황`. 타입 `RsvpStat`(`'ATTENDING'` 참석·`'WAITING'` 대기·`'ABSENT'` 불참·`'NO_RSVP'` 미응답). `UNANSWERED`·`NOT_ATTENDING`·`DECLINED`·`PENDING` 금지. 요청에는 `'ATTENDING'`·`'ABSENT'` 만 싣는다(`RsvpRequestStat` 금지, `RsvpUpdateRequest['rsvpStat']` 을 쓴다). 표시 글 `RSVP_STAT_TEXT`, 순번을 붙인 글 `toRsvpStatText`. 응답 버튼 하나는 공통 `선택지` 의 `RsvpOption`(목록 `getRsvpOptionList`, 묶음 `RsvpButtonGroup`)이고 `RsvpAction` 금지. 참석 현황의 칩 값도 이 타입이고 `MemberRsvpTab` 금지. 회차 상태 `meetingStat` 과 다르다 |
| 참석 응답 요청 번호 | 요청 번호 | `rsvpReqSeq` | - | 공통 `순서 값`. 서버가 `nextRsvpReqSeq` 로 알려 준 정수를 그대로 싣는 요청 필드. `rsvpReqNo`·`rsvpReqId` 금지. FE 가 UUID 를 만드는 `{동작}ReqId` 와 달리 FE 는 이 값을 만들거나 더하지 않는다. 맞지 않으면 서버 상수 `RSVP_REQ_SEQ_MISMATCH` 다 |
| 대기 | 대기자, 대기 순번 | `waiting` | - | 회차 정원이 차서 자리를 기다리는 참석 응답. `wait` 단독·`queue`·`standby` 금지. 상태 값 `'WAITING'`, 대기 수 `waitingCount`, '대기 {순번}번' 의 순번 `waitingNo`(공통 `순번`, `waitNo` 금지). 처리 중(`isPending`)과 다르다 |
| 리마인드 | 미응답 알림 | `reminder` | - | 모임 관리자가 미응답자에게 응답을 부탁하는 알림을 보내는 것. 동작은 `send` 이고 `register`·`remind`·`nudge` 금지. 서비스 `sendReminder`(훅 `use` 접두), 타입 `ReminderResponse`(`reminderTargetCount`). 버튼은 `reminderAvailability` 하나로 고르고, 값은 `'AVAILABLE'` 과 서버 에러 상수 이름 `REMINDER_ALREADY_SENT`·`REMINDER_TARGET_EMPTY` 다(null 이면 버튼이 없다). 보내기를 거절한 코드를 묶어 보는 판정 함수는 `isReminderRejectedError`(공통 `거부`) |
| 참석자 | 참석 | `attendee` | - | 회차에 참석으로 답한 모임원. `participant`·`guest`·`capacity` 금지. 참석 수 `attendeeCount`, 회차 정원 `maxAttendeeCount`(null 은 제한 없음). 정원이 찼는지 보는 판정 함수는 `isMeetingFull` 이고, 서버가 정원 때문에 거부한 상수는 `ATTENDEE_COUNT_EXCEEDED` 다. 상세 오른쪽 열(참석 수·공유)은 `MeetingSidePanel` 이다 |
| 발제자 | - | `presenter` | - | 회차의 발제를 맡은 모임원. `speaker`·`host` 금지. `presenterAccountId`·`presenterNickname`, 후보 목록 `presenterCandidateList`(세션 계정이면 boolean `myself`) |
| 안내문 | 회차 안내 | `notice` | - | 모임 관리자가 회차에 적는 글(0~1000자). `guide`·`memo`·`description` 금지. 공통 `안내 문구`(`message`, 화면이 알리는 문장)와 다르다. 상세의 안내 묶음은 `MeetingNotice` 다. 모임 공지(0020)는 `notice` 를 쓰지 않는다 |
| 장소 | - | `place` | - | 오프라인 회차가 만나는 곳의 글(1~60자). 처음 채우는 값은 `장소 기본값`(`defaultPlace`). `location`·`venue` 금지. 온라인 회차의 주소는 공통 `주소` 를 따른 `onlineUri` 이고 `onlineUrl`·`meetingLink` 금지 |
| 회차 기록 | 독서 기록 | `record` | - | 회차가 시작한 뒤 모임원이 남기는 글(스펙 0019). 상태 값 `'RECORD_OPEN'`. 공통 `기록`(`history`, 이력)과 다르다. `review`·`log` 금지 |
| 회차 머리 | 회차 요약 | `meetingHeader` | - | 회차 상세 위의 표지·상태 배지·'{n}회차'·책 제목·정보 목록 묶음(Figma `session-hero`). 컴포넌트 `MeetingHeader`. `MeetingHero`·`SessionHero` 금지. 정보·안내 절은 `MeetingSection` 이다 |
| 책 | 도서 | `book` | - | 회차에 함께 읽는 책. 필드 `bookTitle`·`bookAuthor`·`bookIsbn`·`bookCoverUri`·`publisherName`·`publishYear`. `bookName`·`coverUrl`·`thumbnail` 금지. 폼의 책 칸은 공통 `입력 칸` 을 따른 `BookField`(Figma `book-picker`)이고 `BookPicker` 금지 |
| 책 검색 | - | `bookSearch` | - | 공통 `검색`. 서비스 `searchBooks`(훅 `useSearchBooks`, 무한 쿼리), 대화상자 `BookSearchDialog`(문구 `BOOK_SEARCH_DIALOG_TEXT`), 결과 행 `BookRow`. `useBookSearch`·`BOOK_SEARCH_TEXT`·`BookResultRow` 금지. 서버 경로 `/v1/clubs/books`, 타입 `BookSearchResponse`(`bookList`·`hasNext`·전체 결과 수 `bookCount`, `totalCount` 금지)·`BookItemResponse`, 쿼리 키 `queryKeys.club.books(query)`. 실패는 서버 상수 `BOOK_SEARCH_FAILED` 다 |
| 책 표지 | 표지 | `bookCover` | - | 책 표지 그림. 그림이 없거나 못 읽으면 회색 빈 칸이다. 공용 컴포넌트 `BookCover`(`components/common/book-cover`, props `src`·`alt`·`className`). `BookImage`·`BookThumbnail`·`CoverImage` 금지(`coverImage` 는 모임 커버다). 주소 필드는 `bookCoverUri` 다 |
| 회차 일시 글 | - | `meetingDtmText` | - | 회차 일시를 화면 글로 바꾸는 함수(`services/club`). `toMeetingDtmText`('12월 23일(수) 오후 7:30')·`toMeetingDtmRangeText`(시작 ~ 끝)·날짜만 `toDtText`('12월 23일'). `toMonthDayText`·`formatMeetingDate`·`toDateText` 금지. 시각은 `toTmText`. 응답 마감 기본값은 `getDefaultRsvpDeadlineDtm(startDtm, now)` 다 |
| 회차 폼 | - | `meetingForm` | - | 만들기·수정이 함께 쓰는 폼 `MeetingForm`(뷰 `MeetingFormView`, 폴더 `meetings/_components/meeting-form`). 갈래 props 는 공통 `갈래` 의 `variant`(`MeetingFormVariant` = `'register'`·`'update'`)이고 `mode`·`isEdit` 금지. 처음 값 props 는 `initial`. 칸 `BookField`·`MeetingDtField`·`MeetingRsvpDeadlineField`(`MeetingDateField` 금지), 칸 문구 함수 `getMeetingFieldErrorMessages` |
| 회차 화면 문구 | - | `meetingText` | - | 공통 `화면 문구` 를 화면마다 나눈다. 목록 `MEETINGS_TEXT`, 상세 `MEETING_TEXT`, 만들기 `MEETING_REGISTER_TEXT`, 수정 `MEETING_UPDATE_TEXT`, 폼 `MEETING_FORM_TEXT`. 한 객체로 모으지 않는다. 상태 → 배지 변형 표는 `MEETING_STAT_BADGE_VARIANT`, 재조회 주기는 `MEETING_REFETCH_INTERVAL_MS`(목록 라우트 상수 하나)다 |
| 모임원 전용 | 모임원만 | `clubMemberRequired` | - | 회차 엔드포인트가 모임원이 아닌 계정에 주는 403, 서버 상수 `CLUB_MEMBER_REQUIRED`(`'200014'`). 판정 함수 `isClubMemberRequiredError` 는 이 코드 하나만 본다. `isNotMemberError`·`isMemberOnlyError` 금지. 모임 조회의 `CLUB_NOT_FOUND`(`'200003'`)는 `isClubNotFoundError` 로 따로 판정한다 |
| 회차 폼 스키마 | 회차 검증 | `meetingSchema` | - | 맥락을 받아 zod 스키마를 만드는 함수 `getMeetingSchema(params)`, 인자 타입 `MeetingSchemaParams`. `MeetingSchemaContext`(React context 이름 꼴)·`createMeetingSchema` 금지. 인자는 `now`·`clubType`·`maxMemberCount`·`attendeeCount`·`initial`, 입력 타입 `MeetingFormValues`(`z.input`, 출력은 `MeetingUpdateRequest`). 칸 문구 `MEETING_FIELD_ERROR_MESSAGE` 는 한 칸에 문구가 여럿이라 키가 규칙(`PAST_DTM`·`BLANK`·`{칸}_REQUIRED`)이고, `MeetingFieldErrorKey` 는 서버 `errors[].field` 칸 이름이다 |
| 온라인 참여 | 참여하기 | `onlineJoin` | - | 온라인 회차의 링크로 들어가는 동작. `join` 단독(`### 모임` 의 모임 참여)·`isJoinableAt`(`At` 접미)·`enter` 금지. 판정 `isOnlineJoinable(meeting, now)`·props `isOnlineJoinable`, 분 상수 `ONLINE_JOIN_OPEN_MINUTES_BEFORE_START`, 문구 키 `MEETING_TEXT.ONLINE_JOIN`. 시작 30분 전부터 링크 글자 대신 [참여하기] 버튼을 보인다 |

### 파일

> 이미지 올리기와 `services/file` 의 용어다. 백엔드 용어사전에 같은 물리명으로 등록돼 있다. 업로드는 `httpClient` 밖의 TUS 클라이언트로 한다. 근거는 스펙 0009 다.

| 논리명 | 동의어 | 물리명 | 약어 | 비고 |
|---|---|---|---|---|
| 파일 | 첨부 | `file` | - | 서비스 디렉터리 `services/file`, 상수 `FILE_API`, 서버 경로 `/v1/files`(TUS `/v1/files/tus`). `attachment` 금지. 올리는 서비스 함수는 `uploadFile` 이고 그 자체는 훅이 아니다. 화면은 변경 요청 훅 `useUploadFile`(`hooks/queries/file/use-file-queries.ts`)로 부른다 |
| 파일 ID | - | `fileId` | - | 업로드 주소(`Location`)의 마지막 마디. 마지막 `PATCH` 가 성공한 값만 칸에 둔다. `uploadId`·`fileKey`·`fileNo` 금지 |
| 파일 용도 | 용도 | `filePurpose` | - | TUS 메타데이터 키 `filePurpose`, 값 `'CLUB_REPRESENTATIVE_IMAGE'`·`'CLUB_COVER_IMAGE'`(타입 `FilePurpose`). `purpose` 단독·`category` 금지 |
| 긴 변 | - | `longSide` | - | 이미지의 가로·세로 중 긴 쪽 픽셀 수. 상수 `MAX_{칸}_LONG_SIDE_PX`(`MAX_COVER_IMAGE_LONG_SIDE_PX`). `maxDimension`·`maxWidth` 금지. 작은 사진 경고 기준도 같은 꼴의 `MIN_{칸}_LONG_SIDE_PX`(`MIN_COVER_IMAGE_LONG_SIDE_PX`)이고 막지 않고 경고만 한다. `MIN_{칸}_WIDTH_PX`·`MIN_{칸}_SIDE_PX` 금지. 작은 사진 판정 함수는 `isSmallImage(cropRect, minLongSidePx)` 이고 `isLowResolution`·`isTooSmall` 금지 |
| 업로드 전송 | TUS 클라이언트 | `uploadClient` | - | `httpClient` 가 다루지 못하는 TUS 업로드를 보내는 전송 계층 객체(`shared/api/upload-client.ts`). `tusClient`·`uploader` 금지(라이브러리 `tus-js-client` 와 겹치고, 전송 방식을 바꾸면 이름이 틀린다). 서비스 함수 `uploadFile` 만 이것을 부른다. 보내는 값 타입은 `UploadRequest` 다 |
| 받는 형식 | 허용 형식 | `allowed` | - | 접두어. 올릴 수 있는 원본 형식. `accepted`·`supported`·`ext` 금지. MIME 목록 `ALLOWED_IMAGE_TYPE_LIST`(`File.type` 값), 확장자 목록 `ALLOWED_IMAGE_EXTENSION_LIST`, 판정 함수 `isAllowedImageFile`. 서버 상수 `FILE_TYPE_NOT_ALLOWED` 와 같은 낱말이다 |
| 디코딩 | 풀기 | `decode` | - | 원본 파일을 그릴 수 있는 그림(`ImageBitmap`)으로 푸는 동작. 함수 `decodeImageFile`(`shared/lib/image/decode-image-file.ts`, HEIC 라이브러리를 import 하는 유일한 파일). `convert`·`parse`·`load` 를 이 뜻으로 쓰지 않는다 |
| 자르기 | 크롭 | `crop` | - | 비율 틀에 맞춰 그림 일부를 잘라 내는 동작. 원본 픽셀 좌표의 자를 사각형은 `cropRect`(계산 함수 `toCropRect`), 끌기·확대 화면은 `ImageCropArea`, 잘라 줄인 뒤 JPEG 로 만드는 함수는 `cropImageToJpeg` 다. `trim`·`clip`·`Cropper` 금지. 사각형 타입은 `CropRect`, 끌기로 옮긴 거리는 `offset`, 그 값을 사진 안으로 되돌리는 함수는 `clampCropOffset` 이다. 화면 좌표의 영역 크기는 `area`(`CROP_AREA`), 비율 틀은 `frame`(`CROP_FRAME`)이고 `CROP_AREA_SIZE` 금지 |
| 공개 이미지 | 공개 파일 | `public` | - | 접두어. 로그인 없이 여는 파일 주소 `${NEXT_PUBLIC_API_BASE_URL}/v1/files/public/{fileId}`. 만드는 함수는 `toPublicFileUri(fileId)` 이고 공통 `주소`(`uri`)를 따른다. 라우트 묶음 이름 `public` 금지(`비로그인 화면` 행)와 다르다 |
| 확대 | 줌, 배율 | `zoom` | - | 자르기 화면에서 사진을 키우는 배율. 배수 값은 `zoom`(1 이 영역을 덮는 크기), 백분율 값은 `zoomPercent`, 범위 상수는 `ZOOM_PERCENT`(`MIN`·`MAX`·`STEP`)다. `magnification`·`zoomLevel` 금지. `scale` 을 이 뜻으로 쓰지 않는다(화면에 맞춰 줄이는 비는 `viewScale`) |

## 등록 규칙

- 물리명은 영문 소문자 camelCase. 테이블/컬럼은 snake_case로 변환해 쓴다.
- 표준 약어가 있으면 풀네임 대신 약어를 쓴다.
- 동의어가 여러 개면 **물리명은 하나로 고정**한다. 같은 개념에 두 이름이 생기는 것을 막는 게 이 문서의 목적이다.
- 외부 API·프레임워크가 강제하는 계약 명칭은 이 표의 대상이 아니다 (변경하지 않는다).
