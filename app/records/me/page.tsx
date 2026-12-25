import { SessionGuard } from '@/features/auth';

import { MyRecordsContent } from './_components/my-records-content';

export default function MyRecordsPage() {
  return (
    <SessionGuard>
      <MyRecordsContent />
    </SessionGuard>
  );
}
