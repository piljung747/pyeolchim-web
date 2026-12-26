import { headers } from 'next/headers';

import { SESSION_MARKER_HEADER } from '@/features/auth';

import { InquiriesContent } from './_components/inquiries-content';

export default async function InquiriesPage() {
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return <InquiriesContent hasSessionMarker={hasSessionMarker} />;
}
