import { SessionGuard } from '@/features/auth';

import { AccountContent } from './_components/account-content';

export default function AccountPage() {
  return (
    <SessionGuard>
      <AccountContent />
    </SessionGuard>
  );
}
