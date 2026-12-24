import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { RecordUpdateContent } from './_components/record-update-content';

export default async function RecordUpdatePage({ params }: { params: Promise<{ clubId: string; recordId: string }> }) {
  const { clubId: rawClubId, recordId: rawRecordId } = await params;
  const clubId = resolveRouteId(rawClubId);
  const recordId = resolveRouteId(rawRecordId);
  if (clubId === null || recordId === null) notFound();

  return (
    <SessionGuard>
      <RecordUpdateContent clubId={clubId} recordId={recordId} />
    </SessionGuard>
  );
}
