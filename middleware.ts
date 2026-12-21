import { NextResponse, type NextRequest } from 'next/server';

import { ROUTES } from '@/constants/routes';
import { GUEST_ROUTES, RETURN_TO_PARAM, SESSION_MARKER_HEADER } from '@/features/auth/constants';
import { isProtectedRoute, resolveReturnTo } from '@/features/auth/return-to';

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
  // 다른 탭에서 로그인한 뒤 로그인 화면으로 온 사람도 가려던 화면으로 보낸다. 외부 주소는 resolveReturnTo 가 홈으로 바꾼다
  if (hasSessionMarker && GUEST_ROUTES.includes(pathname)) {
    const returnTo = resolveReturnTo(request.nextUrl.searchParams.get(RETURN_TO_PARAM) ?? undefined);
    return NextResponse.redirect(new URL(returnTo, request.url));
  }
  // 브라우저가 같은 이름의 헤더를 보내도 남지 않게 늘 덮어쓴다
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(SESSION_MARKER_HEADER, hasSessionMarker ? '1' : '0');
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|design/).*)'],
};
