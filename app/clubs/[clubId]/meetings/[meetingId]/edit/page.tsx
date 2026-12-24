import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { resolveVoteCandidateRouteParams } from '../../_components/meeting-form/vote-candidate-route-params';
import { MeetingUpdateContent } from './_components/meeting-update-content';

export default async function MeetingUpdatePage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string; meetingId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ clubId: rawClubId, meetingId: rawMeetingId }, query] = await Promise.all([params, searchParams]);
  const clubId = resolveRouteId(rawClubId);
  const meetingId = resolveRouteId(rawMeetingId);
  if (clubId === null || meetingId === null) notFound();

  return (
    <SessionGuard>
      <MeetingUpdateContent
        clubId={clubId}
        meetingId={meetingId}
        voteCandidateParams={resolveVoteCandidateRouteParams(query)}
      />
    </SessionGuard>
  );
}
