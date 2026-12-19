'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useSessionEndHandler } from '@/hooks/queries/auth/use-auth-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { queryKeys } from '@/shared/lib/query-key-factory';

const SESSION_GUARD_TEXT = {
  RETRY: '다시 시도',
} as const;

const EndSessionContext = createContext<(() => void) | null>(null);

export function SessionGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isEnded, setIsEnded] = useState(false);
  // 전송 계층(리프레시 401)과 화면(로그아웃 401)이 같은 종료를 한 번씩 부를 수 있어 두 번째 호출은 버린다
  const isEndedRef = useRef(false);

  // 하드 리로드는 쿠키가 남았을 때 middleware 와 다시 만나 새로고침 루프가 되므로 소프트 내비게이션으로만 보낸다
  const endSession = useCallback(() => {
    if (isEndedRef.current) return;
    isEndedRef.current = true;
    setIsEnded(true);
    queryClient.removeQueries({ queryKey: queryKeys.session.all });
    router.replace(ROUTES.LOGIN);
  }, [queryClient, router]);

  useSessionEndHandler(endSession);
  const session = useSession({ enabled: !isEnded });

  if (isEnded || session.isPending) return null;

  if (session.isError) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-muted px-4">
        <p role="alert" className="text-[15px] leading-[1.4] text-foreground">
          {COMMON_MESSAGE.TEMPORARY_ERROR}
        </p>
        <Button variant="outline" onClick={() => void session.refetch()}>
          {SESSION_GUARD_TEXT.RETRY}
        </Button>
      </main>
    );
  }

  return <EndSessionContext.Provider value={endSession}>{children}</EndSessionContext.Provider>;
}

export function useEndSession(): () => void {
  const endSession = useContext(EndSessionContext);
  if (!endSession) throw new Error('useEndSession 은 SessionGuard 안에서만 쓴다');
  return endSession;
}
