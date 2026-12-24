import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { RecordContent } from './_components/record-content';

export default async function RecordPage({ params }: { params: Promise<{ clubId: string; recordId: string }> }) {
  const { clubId: rawClubId, recordId: rawRecordId } = await params;
  const clubId = resolveRouteId(rawClubId);
  const recordId = resolveRouteId(rawRecordId);
  if (clubId === null || recordId === null) notFound();

  return (
    <SessionGuard>
      <RecordContent clubId={clubId} recordId={recordId} />
    </SessionGuard>
  );
}
