'use client';

import { toast } from 'sonner';

import { COMMON_MESSAGE } from '@/constants/messages';
import { useEndSession } from '@/features/auth';
import { useLogout } from '@/hooks/queries/auth/use-auth-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { isUnauthorizedError } from '@/services/auth';

import { HomeView } from './home-view';

export function HomeContent() {
  const { data } = useSession();
  const endSession = useEndSession();
  const logoutMutation = useLogout();

  const handleLogout = () =>
    logoutMutation.mutate(undefined, {
      onSuccess: endSession,
      onError: (error) => {
        if (isUnauthorizedError(error)) {
          endSession();
          return;
        }
        toast(COMMON_MESSAGE.NETWORK_ERROR);
      },
    });

  if (!data) return null;

  return <HomeView nickname={data.nickname} isLoggingOut={logoutMutation.isPending} onLogout={handleLogout} />;
}
