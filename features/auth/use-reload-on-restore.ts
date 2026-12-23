'use client';

import { useEffect } from 'react';

import { getSessionChangeCount } from '@/services/auth';

// 뒤로 가기 캐시에서 되살아난 때의 횟수다. 그 뒤 이 문서에서 로그인하거나 종료했으면 세션을 다시 아는 것이라 문서를 새로 받지 않는다
let restoredSessionChangeCount: number | null = null;

function listenRestore(onRestore: () => void): () => void {
  const handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted) onRestore();
  };
  window.addEventListener('pageshow', handlePageShow);
  return () => window.removeEventListener('pageshow', handlePageShow);
}

// useReloadOnRestore 를 쓰지 않는 화면에서 되살아난 것도 기억하도록 늘 떠 있는 SessionProvider 가 부른다
export function useRestoreRecord(): void {
  useEffect(
    () =>
      listenRestore(() => {
        restoredSessionChangeCount = getSessionChangeCount();
      }),
    []
  );
}

// 되살아난 문서는 떠나 있던 사이의 로그인·로그아웃을 모르고, 세션 쿠키는 HttpOnly 라 견줄 수도 없어 문서를 새로 받는다
export function useReloadOnRestore(): void {
  useEffect(() => {
    if (restoredSessionChangeCount === getSessionChangeCount()) window.location.reload();
    return listenRestore(() => window.location.reload());
  }, []);
}
