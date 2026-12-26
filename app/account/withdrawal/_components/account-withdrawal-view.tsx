import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toProviderUnlinkMessage } from '@/services/auth';

import { ACCOUNT_WITHDRAWAL_ID, ACCOUNT_WITHDRAWAL_TEXT } from '../constants';
import type { AccountWithdrawalViewProps } from '../types';
import { AccountWithdrawalBottomBar } from './account-withdrawal-bottom-bar';
import { AccountWithdrawalMessageBox } from './account-withdrawal-message-box';
import { LeaderClubBox } from './leader-club-box';

const styles = {
  checkRow: 'flex items-center gap-2',
  checkbox: 'relative before:absolute before:top-1/2 before:left-1/2 before:size-11 before:-translate-1/2 disabled:opacity-45',
  checkLabel: 'relative text-label-15-medium before:absolute before:inset-x-0 before:-inset-y-3 peer-disabled:opacity-45',
} as const;

export function AccountWithdrawalView({
  manualUnlinkProviderList,
  leaderClubList,
  isChecked,
  isInputDisabled,
  isSubmitting,
  onCheckedChange,
  onSubmit,
}: AccountWithdrawalViewProps) {
  const hasLeaderClub = leaderClubList.length > 0;

  return (
    <>
      <AccountWithdrawalMessageBox
        title={ACCOUNT_WITHDRAWAL_TEXT.KEPT}
        messageList={[ACCOUNT_WITHDRAWAL_TEXT.KEPT_MESSAGE, ...manualUnlinkProviderList.map(toProviderUnlinkMessage)]}
      />
      {hasLeaderClub && <LeaderClubBox leaderClubList={leaderClubList} />}
      <div className={styles.checkRow}>
        <Checkbox
          id={ACCOUNT_WITHDRAWAL_ID.CHECK}
          checked={isChecked}
          disabled={isInputDisabled}
          className={styles.checkbox}
          onCheckedChange={(checked) => onCheckedChange(checked === true)}
        />
        <Label htmlFor={ACCOUNT_WITHDRAWAL_ID.CHECK} className={styles.checkLabel}>
          {ACCOUNT_WITHDRAWAL_TEXT.CHECK}
        </Label>
      </div>
      <AccountWithdrawalBottomBar
        isReasonVisible={!hasLeaderClub && !isChecked}
        isCancelDisabled={isInputDisabled}
        isSubmitDisabled={hasLeaderClub || !isChecked || isInputDisabled}
        isSubmitting={isSubmitting}
        onSubmit={onSubmit}
      />
    </>
  );
}
