import { SessionGuard } from '@/features/auth';

import { NotificationsContent } from './_components/notifications-content';

export default function NotificationsPage() {
  return (
    <SessionGuard>
      <NotificationsContent />
    </SessionGuard>
  );
}
