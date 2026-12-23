'use client';

import { useEffect, useSyncExternalStore } from 'react';

import { getHasSession, subscribeHasSession } from '@/services/auth';

const getServerHasSession = (): null => null;

// 세션 마커는 서버가 문서를 만든 때의 값이고 뒤로 가기는 그 값을 되살리므로, 이 문서에서 겪은 로그인·종료가 있으면 그것을 따른다
export function useHasSession(hasSessionMarker: boolean): boolean {
  const hasSession = useSyncExternalStore(subscribeHasSession, getHasSession, getServerHasSession);

  // 뒤로 가기 캐시에서 되살아난 문서는 떠나 있던 사이의 로그인·로그아웃을 모르고, 세션 쿠키는 HttpOnly 라 견줄 수도 없어 문서를 새로 받는다
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  return hasSession ?? hasSessionMarker;
}
