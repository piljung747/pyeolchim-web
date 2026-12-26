import { ROUTE_PREFIX, ROUTES } from '@/constants/routes';

// 메뉴 ID 는 서버 권한 맵의 키라 지어내지 않는다 — 틀린 번호는 그 화면만 조용히 403 이 되거나 검사를 통과시킨다
export const ADMIN_MENU_ID = {
  DASHBOARD: 1,
} as const;

export const PERMISSION_ACTION = {
  READ: 1,
  WRITE: 2,
} as const;

export const RETURN_TO_PARAM = 'returnTo';

export const SIGNUP_VARIANT_PARAM = 'variant';

// 제공자 왕복으로 앱을 떠났다 돌아오는 사이에 넘길 값이다. 이메일이 URL 과 기록에 남지 않게 주소 대신 탭 저장소에 둔다
export const SOCIAL_LOGIN_STORAGE_KEY = {
  RETURN_TO: 'socialLogin.returnTo',
  SOCIAL_SIGNUP: 'socialLogin.socialSignup',
  OTHER_SIGNUP_METHOD: 'socialLogin.otherSignupMethod',
  ERROR_CODE: 'socialLogin.errorCode',
  SOCIAL_LINK: 'socialLogin.socialLink',
  SOCIAL_LINK_RESULT: 'socialLogin.socialLinkResult',
} as const;

export const GUEST_ROUTES: readonly string[] = [ROUTES.LOGIN, ROUTES.SIGNUP, ROUTES.PASSWORD_RESET];

// 초대 페이지는 비로그인도 열어야 하므로 /invite/ 앞부분이 아니라 코드로 온 초대 하나만 정확히 막는다
export const PROTECTED_ROUTES: readonly string[] = [
  ROUTES.HOME,
  ROUTES.INVITE_CODE,
  ROUTES.NOTIFICATIONS,
  ROUTES.MY_RECORDS,
  ROUTES.ACCOUNT,
  ROUTES.ACCOUNT_WITHDRAWAL,
];

// /clubs/[clubId] 처럼 목록으로 다 적을 수 없는 보호 화면은 경로 앞부분으로 판정한다
export const PROTECTED_ROUTE_PREFIXES: readonly string[] = [ROUTE_PREFIX.CLUB, ROUTE_PREFIX.MY_RECORDS];

// 마커 쿠키는 HttpOnly 라 화면이 못 읽는다. middleware 가 마커 유무를 이 요청 헤더로 서버 컴포넌트에 넘긴다
export const SESSION_MARKER_HEADER = 'x-session-marker';
