import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { resolveVoteCandidateRouteParams } from '../_components/meeting-form/vote-candidate-route-params';
import { MeetingRegisterContent } from './_components/meeting-register-content';

export default async function MeetingRegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ clubId: rawClubId }, query] = await Promise.all([params, searchParams]);
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <MeetingRegisterContent clubId={clubId} voteCandidateParams={resolveVoteCandidateRouteParams(query)} />
    </SessionGuard>
  );
}
