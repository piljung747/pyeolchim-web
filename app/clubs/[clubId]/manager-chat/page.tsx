import { notFound } from 'next/navigation';

import { SessionGuard } from '@/features/auth';
import { resolveRouteId } from '@/shared/lib/route-id';

import { ManagerChatContent } from './_components/manager-chat-content';

export default async function ManagerChatPage({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId: rawClubId } = await params;
  const clubId = resolveRouteId(rawClubId);
  if (clubId === null) notFound();

  return (
    <SessionGuard>
      <ManagerChatContent key={clubId} clubId={clubId} />
    </SessionGuard>
  );
}
