'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  useIsSessionScreenCleared,
  useSessionEndCount,
  useSessionGuardResetCount,
} from '@/features/auth/ui/session-provider/session-provider';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { isUnauthorizedError } from '@/services/auth';

// 처음부터 다시 만들어야 앞 계정이 체크한 화면이 새 계정의 값으로 이어 그려지지 않고, 종료로 비운 화면도 다시 열린다
export function SessionGuard({ children }: { children: ReactNode }) {
  const sessionGuardResetCount = useSessionGuardResetCount();
  if (useIsSessionScreenCleared()) return null;
  return <SessionGuardContent key={sessionGuardResetCount}>{children}</SessionGuardContent>;
}

function SessionGuardContent({ children }: { children: ReactNode }) {
  const sessionEndCount = useSessionEndCount();
  const [mountedSessionEndCount] = useState(sessionEndCount);
  const isEnded = sessionEndCount !== mountedSessionEndCount;
  const session = useSession({ enabled: !isEnded });
  const { showNextToast, hideToast } = useToast();
  const failedToastIdRef = useRef<number | null>(null);
  const hasSession = session.data !== undefined;
  const failedDtm =
    session.isError && !hasSession && !isUnauthorizedError(session.error) ? session.errorUpdatedAt : 0;

  // 첫 조회의 401 아닌 실패만 본문을 비우고 알린다. 다시 불러오기(연결 복구·창 포커스)가 성공하면 본문이 돌아온다
  useEffect(() => {
    if (failedDtm === 0) return;
    // 창 포커스마다 거듭 실패하면 같은 안내가 차례로 쌓인다
    if (failedToastIdRef.current !== null) hideToast(failedToastIdRef.current);
    // 바로 바꾸면 탈퇴가 끝났다는 앞의 안내가 사라져 탈퇴가 실패한 것으로 읽힌다
    failedToastIdRef.current = showNextToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showNextToast, hideToast]);

  if (isEnded || !hasSession) return null;
  return <>{children}</>;
}
