import { SessionGuard } from '@/features/auth';

import { InviteCodeContent } from '../_components/invite-code-content';

export default function InviteCodePage() {
  return (
    <SessionGuard>
      <InviteCodeContent />
    </SessionGuard>
  );
}
