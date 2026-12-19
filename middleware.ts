import { NextResponse, type NextRequest } from 'next/server';

import { GUEST_ROUTES, RETURN_TO_PARAM, ROUTES } from '@/constants/routes';

const PROTECTED_ROUTES: readonly string[] = [ROUTES.HOME];

// 마커 유무만 보는 1차 판정이다 — 죽은 쿠키도 통과시키고, 살았는지는 보호 화면의 세션 조회 401 이 최종 판정한다
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSessionMarker = request.cookies.has('session_marker');

  if (!hasSessionMarker && PROTECTED_ROUTES.includes(pathname)) {
    const loginUrl = new URL(ROUTES.LOGIN, request.url);
    loginUrl.searchParams.set(RETURN_TO_PARAM, `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }
  if (hasSessionMarker && GUEST_ROUTES.includes(pathname)) {
    return NextResponse.redirect(new URL(ROUTES.HOME, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|design/).*)'],
};
