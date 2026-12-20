import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';

import { ClubHomeContent } from './_components/club-home-content';

const CLUB_ID_PATTERN = /^\d+$/;

export default async function ClubHomePage({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId: rawClubId } = await params;
  const clubId = Number(rawClubId);
  if (!CLUB_ID_PATTERN.test(rawClubId) || !Number.isSafeInteger(clubId) || clubId < 1) notFound();

  return (
    <SessionGuard>
      <ClubHomeContent clubId={clubId} />
    </SessionGuard>
  );
}
