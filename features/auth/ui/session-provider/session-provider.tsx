'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { ROUTES } from '@/constants/routes';
import { isProtectedRoute } from '@/features/auth/return-to';
import { useRestoreRecord } from '@/features/auth/use-reload-on-restore';
import {
  clearSession,
  finishSessionReplace,
  getHasSession,
  getSessionChangeCount,
  getSessionStartCount,
  markSessionReplaced,
  refreshAccessToken,
  refreshAccessTokenOnce,
  registerSessionHandlers,
} from '@/services/auth';
import { getAccountIdByAccessToken } from '@/services/session';
import { queryKeys } from '@/shared/lib/query-key-factory';

interface SessionContextValue {
  endSession: (sessionEndHref?: string) => void;
  endWithdrawnSession: (openedSessionStartCount: number) => Promise<void>;
  holdSessionEnd: () => () => void;
  sessionEndCount: number;
  sessionGuardResetCount: number;
  isSessionScreenCleared: boolean;
}

// 홈은 주소가 서비스 소개와 같아 보호 화면 목록에 없지만, 세션이 끝나면 보호 화면처럼 떠나야 한다
const isHomeOrProtectedRoute = (pathname: string): boolean => pathname === ROUTES.HOME || isProtectedRoute(pathname);

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [sessionEndCount, setSessionEndCount] = useState(0);
  const [sessionGuardResetCount, setSessionGuardResetCount] = useState(0);
  const [isSessionScreenCleared, setIsSessionScreenCleared] = useState(false);
  const pathnameRef = useRef(pathname);
  const sessionEndHoldCountRef = useRef(0);
  const heldSessionChangeCountRef = useRef<number | null>(null);
  const isSessionEndedRef = useRef(false);
  const isEndingWithdrawnSessionRef = useRef(false);
  useRestoreRecord();

  // useEffect 면 떠나는 화면이 미룬 종료를 풀 때 아직 그 화면의 주소라, 공개 화면으로 가도 로그인 화면으로 보낸다
  useLayoutEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // useEffect 면 새 화면이 열리며 보내는 쓰기까지 막는다
  useLayoutEffect(() => {
    if (!isSessionScreenCleared) finishSessionReplace();
  }, [isSessionScreenCleared]);

  // 종료하며 바로 지우면 아직 떠 있는 앞 계정의 화면이 쓰던 조회가 남아, 다른 탭의 새 계정으로 이어질 때 그 화면에 보인다. 화면이 치워진 뒤에 지운다
  // 관찰자가 붙은 쿼리까지 지우면 공개 화면이 다시 그려질 때 같은 조회가 나가 401 과 리프레시가 되풀이된다
  useEffect(() => {
    if (sessionEndCount > 0) queryClient.removeQueries({ type: 'inactive' });
  }, [sessionEndCount, queryClient]);

  const endSession = useCallback((sessionEndHref: string = ROUTES.LOGIN) => {
    isSessionEndedRef.current = true;
    // 횟수를 캐시 삭제보다 먼저 올려야 세션 게이트가 지운 직후 같은 조회를 다시 내보내지 않는다.
    setSessionEndCount((count) => count + 1);
    clearSession();
    queryClient.removeQueries({ queryKey: queryKeys.session.all });
    if (!isHomeOrProtectedRoute(pathnameRef.current)) return;
    // 하드 리로드는 쿠키가 남았을 때 middleware 와 다시 만나 새로고침 루프가 되므로 소프트 이동으로만 보낸다
    // 도착지가 지금 주소면 옮길 곳이 없어, 지워진 세션 마커로 화면을 다시 받아야 홈이 서비스 소개로 바뀐다
    if (pathnameRef.current === sessionEndHref) router.refresh();
    else router.replace(sessionEndHref);
  }, [queryClient, router]);

  const resetSessionGuard = useCallback(() => {
    setSessionGuardResetCount((count) => count + 1);
    void queryClient.resetQueries();
  }, [queryClient]);

  // 쿠키가 다른 탭에서 로그인한 새 계정의 것일 수 있는 종료다
  const endUnknownSession = useCallback(() => {
    // 홈에서 로그인 화면으로 보내면 middleware 가 종료로 비운 홈에 되돌려 놓아 빈 화면에 멈춘다. 쿠키가 죽었으면 다음 갱신의 401 이 끝낸다
    if (pathnameRef.current === ROUTES.HOME) {
      // 늦게 온 탈퇴 결과가 이미 정리한 세션을 또 끝내며 새 계정으로 쓰던 화면을 옮기지 않게 한다
      isSessionEndedRef.current = true;
      clearSession();
      resetSessionGuard();
      return;
    }
    endSession();
    // 보호 화면은 종료가 본문을 비워 같은 조회가 다시 나가지 않는다. 남기면 middleware 가 돌려보낸 새 계정의 홈에 앞 계정의 자료가 보인다
    if (isProtectedRoute(pathnameRef.current)) queryClient.removeQueries();
  }, [endSession, queryClient, resetSessionGuard]);

  const replaceSession = useCallback((): void => {
    if (isEndingWithdrawnSessionRef.current && !isHomeOrProtectedRoute(pathnameRef.current)) {
      resetSessionGuard();
      return;
    }
    // 화면이 치워지며 내는 쓰기도 막아야 해서 치우기 전에 부른다
    markSessionReplaced();
    // 화면을 먼저 치워야 캐시를 버리며 끊긴 조회의 실패를 앞 화면이 알리지 않는다
    flushSync(() => setIsSessionScreenCleared(true));
    queryClient.removeQueries();
    // 답을 받지 못할 변경이 남으면 새 계정의 같은 화면이 아직 저장 중인 것으로 보고, 연결을 기다리던 것은 새 계정으로 나간다
    const mutationCache = queryClient.getMutationCache();
    for (const mutation of mutationCache.findAll({ status: 'pending' })) mutationCache.remove(mutation);
    setSessionGuardResetCount((count) => count + 1);
    // 이동과 한 트랜지션이라야, 홈 대신 다른 링크나 뒤로 가기로 끝나도 그 화면이 그려질 때 함께 풀린다
    startTransition(() => {
      setIsSessionScreenCleared(false);
      // 로그인 화면을 거치면 middleware 가 홈으로 돌려보낸 결과가 라우터 캐시에 남아, 로그아웃한 뒤 로그인 화면으로 가는 이동이 또 홈으로 간다
      if (pathnameRef.current !== ROUTES.HOME) router.replace(ROUTES.HOME);
    });
  }, [queryClient, resetSessionGuard, router]);

  const holdSessionEnd = useCallback(() => {
    sessionEndHoldCountRef.current += 1;
    // 앞 세션의 종료가 남아 있으면 다른 탭의 로그인으로 이어진 지금 세션을 이미 끝난 것으로 잘못 본다
    isSessionEndedRef.current = false;
    return () => {
      sessionEndHoldCountRef.current -= 1;
      if (sessionEndHoldCountRef.current > 0) return;
      // 미룬 뒤에 이 탭에서 로그인했거나 새 계정으로 갱신했으면 앞 세션의 종료다
      if (heldSessionChangeCountRef.current !== getSessionChangeCount()) return;
      // 같은 계정으로 이어지면 횟수가 그대로라, 남기면 다음에 풀 때도 종료를 미룬 것으로 보고 화면을 또 처음부터 만든다
      heldSessionChangeCountRef.current = null;
      // 미룬 뒤에 같은 계정으로 이어졌으면 끝낼 세션이 없다. 탈퇴 화면은 처음부터 다시 만들어야 끝나기 전의 횟수를 버리고 다시 탈퇴할 수 있다
      if (getHasSession()) resetSessionGuard();
      else endUnknownSession();
    };
  }, [endUnknownSession, resetSessionGuard]);

  // 다른 탭에서 로그인한 새 계정의 쿠키였으면 갱신 통로가 새 세션을 이미 시작해, 이 탭에서 로그인한 것과 같게 본다
  const endWithdrawnSession = useCallback(
    async (openedSessionStartCount: number): Promise<void> => {
      const isAlreadyEnded = () => isSessionEndedRef.current || getSessionStartCount() !== openedSessionStartCount;
      // 종료를 만든 갱신의 401 이나 로그아웃이 쿠키를 이미 지웠다. 더 부르면 그사이 새로 로그인한 쿠키를 늦은 401 이 지울 수 있다
      if (isAlreadyEnded()) return;
      const releaseSessionEnd = holdSessionEnd();
      isEndingWithdrawnSessionRef.current = true;
      try {
        const refreshed = await refreshAccessTokenOnce().catch(() => null);
        if (isAlreadyEnded()) return;
        if (refreshed === false) endSession(ROUTES.HOME);
        else endUnknownSession();
      } finally {
        isEndingWithdrawnSessionRef.current = false;
        releaseSessionEnd();
      }
    },
    [endSession, endUnknownSession, holdSessionEnd]
  );

  useEffect(
    () =>
      registerSessionHandlers({
        refresh: refreshAccessToken,
        getAccountId: getAccountIdByAccessToken,
        onSessionEnd: () => {
          if (sessionEndHoldCountRef.current > 0) heldSessionChangeCountRef.current = getSessionChangeCount();
          else endSession();
        },
        onSessionReplace: replaceSession,
      }),
    [endSession, replaceSession]
  );

  const value = useMemo(
    () => ({
      endSession,
      endWithdrawnSession,
      holdSessionEnd,
      sessionEndCount,
      sessionGuardResetCount,
      isSessionScreenCleared,
    }),
    [
      endSession,
      endWithdrawnSession,
      holdSessionEnd,
      sessionEndCount,
      sessionGuardResetCount,
      isSessionScreenCleared,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function useSessionContext(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('세션 훅은 SessionProvider 안에서만 쓴다');
  return value;
}

export function useEndSession(): (sessionEndHref?: string) => void {
  return useSessionContext().endSession;
}

export function useEndWithdrawnSession(): (openedSessionStartCount: number) => Promise<void> {
  return useSessionContext().endWithdrawnSession;
}

// 탈퇴가 끝난 뒤 다른 조회의 401 이 결과를 알리기 전에 로그인 화면으로 보내지 않게, 그동안 온 종료를 미뤘다가 풀 때 처리한다
export function useHoldSessionEnd(isHeld: boolean): void {
  const { holdSessionEnd } = useSessionContext();
  useEffect(() => (isHeld ? holdSessionEnd() : undefined), [isHeld, holdSessionEnd]);
}

export function useSessionEndCount(): number {
  return useSessionContext().sessionEndCount;
}

export function useSessionGuardResetCount(): number {
  return useSessionContext().sessionGuardResetCount;
}

// 다른 탭에서 계정이 바뀌어 홈으로 가는 동안에는 새 계정의 자료로도 그 화면을 그리지 않는다. 그리면 앞 계정이 열어 둔 화면에 새 계정의 자료가 보인다
export function useIsSessionScreenCleared(): boolean {
  return useSessionContext().isSessionScreenCleared;
}
