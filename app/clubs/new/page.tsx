import { SessionGuard } from '@/features/auth';

import { ClubRegisterContent } from './_components/club-register-content';

export default function ClubRegisterPage() {
  return (
    <SessionGuard>
      <ClubRegisterContent />
    </SessionGuard>
  );
}
