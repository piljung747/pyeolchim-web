import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { BookRecordContent } from './_components/book-record-content';

export default async function BookRecordPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId: rawMeetingId } = await params;
  const meetingId = resolveRouteId(rawMeetingId);
  if (meetingId === null) notFound();

  return (
    <SessionGuard>
      <BookRecordContent meetingId={meetingId} />
    </SessionGuard>
  );
}
