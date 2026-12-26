import { headers } from 'next/headers';

import { SESSION_MARKER_HEADER } from '@/features/auth';

import { FirstScreenContent } from './_components/first-screen-content';

export default async function HomePage() {
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return <FirstScreenContent hasSessionMarker={hasSessionMarker} />;
}
