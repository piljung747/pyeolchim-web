import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { SESSION_MARKER_HEADER } from '@/features/auth';
import { OPEN_JOIN_REQUEST_PARAM } from '@/features/club';
import { resolveRouteId } from '@/shared/lib/route-id';

import { ClubIntroductionContent } from '../_components/club-introduction-content';

export default async function ClubIntroductionPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { clubId: rawClubId } = await params;
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';
  const hasOpenJoinRequestParam = (await searchParams)[OPEN_JOIN_REQUEST_PARAM] !== undefined;

  return (
    <ClubIntroductionContent
      clubId={clubId}
      hasSessionMarker={hasSessionMarker}
      hasOpenJoinRequestParam={hasOpenJoinRequestParam}
    />
  );
}
