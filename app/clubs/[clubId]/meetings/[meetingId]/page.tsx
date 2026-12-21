import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { MeetingContent } from './_components/meeting-content';

export default async function MeetingPage({ params }: { params: Promise<{ clubId: string; meetingId: string }> }) {
  const { clubId: rawClubId, meetingId: rawMeetingId } = await params;
  const clubId = resolveRouteId(rawClubId);
  const meetingId = resolveRouteId(rawMeetingId);
  if (clubId === null || meetingId === null) notFound();

  return (
    <SessionGuard>
      <MeetingContent clubId={clubId} meetingId={meetingId} />
    </SessionGuard>
  );
}
