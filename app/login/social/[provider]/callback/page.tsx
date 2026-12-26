import { headers } from 'next/headers';

import { SESSION_MARKER_HEADER } from '@/features/auth';
import { resolveSocialProvider } from '@/services/auth';

import { SocialLoginCallbackContent } from './_components/social-login-callback-content';

const toSingleValue = (value: string | string[] | undefined): string | null =>
  typeof value === 'string' ? value : null;

export default async function SocialLoginCallbackPage({
  params,
  searchParams,
}: {
  params: Promise<{ provider: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ provider }, query, requestHeaders] = await Promise.all([params, searchParams, headers()]);
  return (
    <SocialLoginCallbackContent
      provider={resolveSocialProvider(provider)}
      state={toSingleValue(query.state)}
      authorizationCode={toSingleValue(query.code)}
      error={toSingleValue(query.error)}
      hasSessionMarker={requestHeaders.get(SESSION_MARKER_HEADER) === '1'}
    />
  );
}
