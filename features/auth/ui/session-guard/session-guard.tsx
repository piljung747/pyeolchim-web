'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useSessionEndCount } from '@/features/auth/ui/session-provider/session-provider';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { isUnauthorizedError } from '@/services/auth';

export function SessionGuard({ children }: { children: ReactNode }) {
  const sessionEndCount = useSessionEndCount();
  const [mountedSessionEndCount] = useState(sessionEndCount);
  const isEnded = sessionEndCount !== mountedSessionEndCount;
  const session = useSession({ enabled: !isEnded });
  const { showToast } = useToast();
  const hasSession = session.data !== undefined;
  const failedDtm =
    session.isError && !hasSession && !isUnauthorizedError(session.error) ? session.errorUpdatedAt : 0;

  // 첫 조회의 401 아닌 실패만 본문을 비우고 알린다. 다시 불러오기(연결 복구·창 포커스)가 성공하면 본문이 돌아온다
  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  if (isEnded || !hasSession) return null;
  return <>{children}</>;
}
