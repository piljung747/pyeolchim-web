import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { MeetingsContent } from './_components/meetings-content';

export default async function MeetingsPage({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId: rawClubId } = await params;
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <MeetingsContent clubId={clubId} />
    </SessionGuard>
  );
}
