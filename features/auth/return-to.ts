import { ROUTES } from '@/constants/routes';

import { GUEST_ROUTES, PROTECTED_ROUTE_PREFIXES, PROTECTED_ROUTES, RETURN_TO_PARAM } from './constants';

// 브라우저는 '//host'·'/\host' 를 다른 출처로 읽고 탭·줄바꿈은 지운 뒤 읽으므로, 그런 값은 오픈 리다이렉트가 되지 않게 홈으로 보낸다
const UNSAFE_PREFIX = /^\/[\\/]/;
const CONTROL_CHAR = /[\u0000-\u001F\u007F]/;

export function resolveReturnTo(raw: string | string[] | undefined): string {
  if (typeof raw !== 'string' || !raw.startsWith('/') || UNSAFE_PREFIX.test(raw) || CONTROL_CHAR.test(raw)) {
    return ROUTES.HOME;
  }
  const pathname = raw.split(/[?#]/)[0];
  return GUEST_ROUTES.includes(pathname) ? ROUTES.HOME : raw;
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.includes(pathname) || PROTECTED_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function withReturnTo(route: string, returnTo: string): string {
  return returnTo === ROUTES.HOME ? route : `${route}?${new URLSearchParams({ [RETURN_TO_PARAM]: returnTo }).toString()}`;
}
