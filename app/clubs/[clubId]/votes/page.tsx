import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { VotesContent } from './_components/votes-content';

export default async function VotesPage({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId: rawClubId } = await params;
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <VotesContent clubId={clubId} />
    </SessionGuard>
  );
}
