'use client';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useEndSession } from '@/features/auth';
import { useLogout } from '@/hooks/queries/auth/use-auth-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { isUnauthorizedError } from '@/services/auth';

import { HomeView } from './home-view';

export function HomeContent() {
  // 조회는 감싼 세션 게이트가 이미 마쳤다. 여기서 다시 실행하면 종료 직후 캐시를 지운 자리에 조회가 한 번 더 나간다
  const { data } = useSession({ enabled: false });
  const endSession = useEndSession();
  const logoutMutation = useLogout();
  const { showToast } = useToast();

  const handleLogout = () =>
    logoutMutation.mutate(undefined, {
      onSuccess: endSession,
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });

  if (!data) return null;

  return <HomeView nickname={data.nickname} isLoggingOut={logoutMutation.isPending} onLogout={handleLogout} />;
}
