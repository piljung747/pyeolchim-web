import { NextResponse, type NextRequest } from 'next/server';

import { ROUTES } from '@/constants/routes';
import { GUEST_ROUTES, RETURN_TO_PARAM } from '@/features/auth/constants';
import { isProtectedRoute } from '@/features/auth/return-to';

// 마커 유무만 보는 1차 판정이다 — 죽은 쿠키도 통과시키고, 살았는지는 보호 화면의 세션 조회가 최종 판정한다
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // 쿠키 이름을 리터럴로 둬야 죽은 쿠키 스모크가 읽는다. 브라우저 코드는 HttpOnly 라 이 쿠키를 읽지 못한다
  const hasSessionMarker = request.cookies.has('session_marker');

  if (!hasSessionMarker && isProtectedRoute(pathname)) {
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
