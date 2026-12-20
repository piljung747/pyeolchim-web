import type { SocialProviderSegment } from '@/services/auth/types';

// 화면·링크는 경로 문자열 대신 여기를 쓰고, 새 라우트를 만들면 함께 등재한다
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  PASSWORD_RESET: '/password-reset',
  DASHBOARD: '/dashboard',
  SOCIAL_LOGIN_CALLBACK: (provider: SocialProviderSegment) => `/login/social/${provider}/callback`,
} as const;
