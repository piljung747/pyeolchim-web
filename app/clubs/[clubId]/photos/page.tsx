import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { PhotosContent } from './_components/photos-content';

export default async function PhotosPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ clubId: rawClubId }, { meetingId, photoId }] = await Promise.all([params, searchParams]);
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <PhotosContent
        clubId={clubId}
        initialMeetingId={resolveRouteId(String(meetingId))}
        initialPhotoId={resolveRouteId(String(photoId))}
      />
    </SessionGuard>
  );
}
