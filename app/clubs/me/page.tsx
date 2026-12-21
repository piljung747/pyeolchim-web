import { SessionGuard } from '@/features/auth';

import { MyClubsContent } from './_components/my-clubs-content';

export default function MyClubsPage() {
  return (
    <SessionGuard>
      <MyClubsContent />
    </SessionGuard>
  );
}
