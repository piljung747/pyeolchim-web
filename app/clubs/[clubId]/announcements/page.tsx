import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { ClubAnnouncementsContent } from './_components/club-announcements-content';

export default async function ClubAnnouncementsPage({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId: rawClubId } = await params;
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <ClubAnnouncementsContent clubId={clubId} />
    </SessionGuard>
  );
}
