import { ROUTES } from '@/constants/routes';

import { GUEST_ROUTES, PROTECTED_ROUTE_PREFIXES, PROTECTED_ROUTES, RETURN_TO_PARAM } from './constants';

// 경로만 해석하려고 쓰는 기준 출처라 실제 주소가 아니다. 해석한 출처가 이것과 다르면 바깥 주소다
const INTERNAL_ORIGIN = 'http://return-to.invalid';
// 브라우저는 '//host'·'/\host' 를 다른 출처로 읽는다. '/x/..//host' 는 정규화한 뒤에야 이 모양이 되므로 정규화한 경로로 본다
const UNSAFE_PREFIX = /^\/[\\/]/;
const CONTROL_CHAR = /[\u0000-\u001F\u007F]/;

export function resolveReturnTo(raw: string | string[] | undefined): string {
  if (typeof raw !== 'string' || !raw.startsWith('/') || CONTROL_CHAR.test(raw)) return ROUTES.HOME;
  let url: URL;
  try {
    url = new URL(raw, INTERNAL_ORIGIN);
  } catch {
    return ROUTES.HOME;
  }
  if (url.origin !== INTERNAL_ORIGIN || UNSAFE_PREFIX.test(url.pathname) || GUEST_ROUTES.includes(url.pathname)) {
    return ROUTES.HOME;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.includes(pathname) || PROTECTED_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function withReturnTo(route: string, returnTo: string): string {
  return returnTo === ROUTES.HOME ? route : `${route}?${new URLSearchParams({ [RETURN_TO_PARAM]: returnTo }).toString()}`;
}
