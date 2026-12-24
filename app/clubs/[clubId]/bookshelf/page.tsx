import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { BookshelfContent } from './_components/bookshelf-content';

export default async function BookshelfPage({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId: rawClubId } = await params;
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <BookshelfContent clubId={clubId} />
    </SessionGuard>
  );
}
