import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { MeetingUpdateContent } from './_components/meeting-update-content';

export default async function MeetingUpdatePage({ params }: { params: Promise<{ clubId: string; meetingId: string }> }) {
  const { clubId: rawClubId, meetingId: rawMeetingId } = await params;
  const clubId = resolveRouteId(rawClubId);
  const meetingId = resolveRouteId(rawMeetingId);
  if (clubId === null || meetingId === null) notFound();

  return (
    <SessionGuard>
      <MeetingUpdateContent clubId={clubId} meetingId={meetingId} />
    </SessionGuard>
  );
}
