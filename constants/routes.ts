import type { SocialProviderSegment } from '@/services/auth/types';

// 화면·링크는 경로 문자열 대신 여기를 쓰고, 새 라우트를 만들면 함께 등재한다
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  PASSWORD_RESET: '/password-reset',
  DASHBOARD: '/dashboard',
  SOCIAL_LOGIN_CALLBACK: (provider: SocialProviderSegment) => `/login/social/${provider}/callback`,
  CLUB_REGISTER: '/clubs/new',
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MY_CLUBS: '/clubs/me',
  INVITE: (inviteLinkToken: string) => `/invite/${inviteLinkToken}`,
  INVITE_CODE: '/invite/code',
} as const;

// 동적 세그먼트가 붙는 라우트 묶음을 앞부분으로 가른다
export const ROUTE_PREFIX = {
  CLUB: '/clubs/',
  INVITE: '/invite/',
} as const;
