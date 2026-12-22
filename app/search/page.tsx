import { headers } from 'next/headers';

import { SESSION_MARKER_HEADER } from '@/features/auth';

import { ClubSearchContent } from './_components/club-search-content';

export default async function ClubSearchPage() {
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return <ClubSearchContent hasSessionMarker={hasSessionMarker} />;
}
