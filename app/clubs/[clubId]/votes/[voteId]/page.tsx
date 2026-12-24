import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { VoteContent } from './_components/vote-content';

export default async function VotePage({ params }: { params: Promise<{ clubId: string; voteId: string }> }) {
  const { clubId: rawClubId, voteId: rawVoteId } = await params;
  const clubId = resolveRouteId(rawClubId);
  const voteId = resolveRouteId(rawVoteId);
  if (clubId === null || voteId === null) notFound();

  return (
    <SessionGuard>
      <VoteContent clubId={clubId} voteId={voteId} />
    </SessionGuard>
  );
}
