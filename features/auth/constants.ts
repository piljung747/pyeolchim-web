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
} as const;

export const GUEST_ROUTES: readonly string[] = [ROUTES.LOGIN, ROUTES.SIGNUP, ROUTES.PASSWORD_RESET];

export const PROTECTED_ROUTES: readonly string[] = [ROUTES.HOME];

// /clubs/[clubId] 처럼 목록으로 다 적을 수 없는 보호 화면은 경로 앞부분으로 판정한다
export const PROTECTED_ROUTE_PREFIXES: readonly string[] = [ROUTE_PREFIX.CLUB];
