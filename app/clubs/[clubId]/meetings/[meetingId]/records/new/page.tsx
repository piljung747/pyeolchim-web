import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { RecordRegisterContent } from './_components/record-register-content';

export default async function RecordRegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string; meetingId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ clubId: rawClubId, meetingId: rawMeetingId }, { recordType }] = await Promise.all([params, searchParams]);
  const clubId = resolveRouteId(rawClubId);
  const meetingId = resolveRouteId(rawMeetingId);
  if (clubId === null || meetingId === null) notFound();

  return (
    <SessionGuard>
      <RecordRegisterContent clubId={clubId} meetingId={meetingId} recordTypeParam={recordType} />
    </SessionGuard>
  );
}
