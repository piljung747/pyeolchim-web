// 화면·링크는 경로 문자열 대신 여기를 쓰고, 새 라우트를 만들면 함께 등재한다
export const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  LOGIN: '/login',
  SIGNUP: '/signup',
} as const;

export const RETURN_TO_PARAM = 'returnTo';

export const GUEST_ROUTES: readonly string[] = [ROUTES.LOGIN, ROUTES.SIGNUP];
