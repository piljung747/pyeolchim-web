import { headers } from 'next/headers';

import { SESSION_MARKER_HEADER } from '@/features/auth';

import { TermsContent } from './_components/terms-content';

export default async function TermsPage() {
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return <TermsContent hasSessionMarker={hasSessionMarker} />;
}
