import { SessionGuard } from '@/features/auth';

import { HomeContent } from './_components/home-content';

export default function HomePage() {
  return (
    <SessionGuard>
      <HomeContent />
    </SessionGuard>
  );
}
