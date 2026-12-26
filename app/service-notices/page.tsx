import { headers } from 'next/headers';

import { SESSION_MARKER_HEADER } from '@/features/auth';

import { ServiceNoticesContent } from './_components/service-notices-content';

export default async function ServiceNoticesPage() {
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return <ServiceNoticesContent hasSessionMarker={hasSessionMarker} />;
}
