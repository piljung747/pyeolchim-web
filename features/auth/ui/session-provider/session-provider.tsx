'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ROUTES } from '@/constants/routes';
import { isProtectedRoute } from '@/features/auth/return-to';
import { useRestoreRecord } from '@/features/auth/use-reload-on-restore';
import { clearAccessToken, refreshAccessToken, registerSessionHandlers } from '@/services/auth';
import { queryKeys } from '@/shared/lib/query-key-factory';

interface SessionContextValue {
  endSession: () => void;
  sessionEndCount: number;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [sessionEndCount, setSessionEndCount] = useState(0);
  const pathnameRef = useRef(pathname);
  useRestoreRecord();

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const endSession = useCallback(() => {
    // 횟수를 캐시 삭제보다 먼저 올려야 세션 게이트가 지운 직후 같은 조회를 다시 내보내지 않는다.
    setSessionEndCount((count) => count + 1);
    clearAccessToken();
    queryClient.removeQueries({ queryKey: queryKeys.session.all });
    // 관찰자가 붙은 쿼리까지 지우면 공개 화면이 다시 그려질 때 같은 조회가 나가 401 과 리프레시가 되풀이된다
    queryClient.removeQueries({ type: 'inactive' });
    // 하드 리로드는 쿠키가 남았을 때 middleware 와 다시 만나 새로고침 루프가 되므로 소프트 이동으로만 보낸다
    if (isProtectedRoute(pathnameRef.current)) router.replace(ROUTES.LOGIN);
  }, [queryClient, router]);

  useEffect(
    () =>
      registerSessionHandlers({
        refresh: async () => {
          await refreshAccessToken();
        },
        onSessionEnd: endSession,
      }),
    [endSession]
  );

  const value = useMemo(() => ({ endSession, sessionEndCount }), [endSession, sessionEndCount]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function useSessionContext(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('세션 훅은 SessionProvider 안에서만 쓴다');
  return value;
}

export function useEndSession(): () => void {
  return useSessionContext().endSession;
}

export function useSessionEndCount(): number {
  return useSessionContext().sessionEndCount;
}
