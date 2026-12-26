import { SessionGuard } from '@/features/auth';

import { AccountWithdrawalContent } from './_components/account-withdrawal-content';

export default function AccountWithdrawalPage() {
  return (
    <SessionGuard>
      <AccountWithdrawalContent />
    </SessionGuard>
  );
}
