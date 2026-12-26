import type { SocialProvider } from '@/services/auth';

export interface SocialLoginCallbackContentProps {
  provider: SocialProvider | null;
  state: string | null;
  authorizationCode: string | null;
  error: string | null;
  hasSessionMarker: boolean;
}
