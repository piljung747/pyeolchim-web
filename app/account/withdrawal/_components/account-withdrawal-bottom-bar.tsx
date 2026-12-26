import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { ACCOUNT_WITHDRAWAL_ID, ACCOUNT_WITHDRAWAL_TEXT } from '../constants';
import type { AccountWithdrawalBottomBarProps } from '../types';

// 초점을 되돌릴 때 ID 로 버튼을 찾으므로, 폭마다 따로 그리지 않고 한 벌을 768 미만에서만 고정 바로 바꾼다
const styles = {
  root: 'flex flex-col gap-2 max-md:sticky max-md:bottom-0 max-md:-mx-5 max-md:mt-auto max-md:flex-col-reverse max-md:border-t max-md:border-border-default max-md:bg-bg-page max-md:px-4 max-md:pt-3 max-md:pb-[calc(8px+env(safe-area-inset-bottom))]',
  actionRow: 'grid grid-cols-2 gap-2',
  reason: 'text-center text-label-13-regular text-text-tertiary',
} as const;

export function AccountWithdrawalBottomBar({
  isReasonVisible,
  isCancelDisabled,
  isSubmitDisabled,
  isSubmitting,
  onSubmit,
}: AccountWithdrawalBottomBarProps) {
  return (
    <div data-bottom-bar="" className={styles.root}>
      <div className={styles.actionRow}>
        {isCancelDisabled ? (
          <Button type="button" variant="secondary" size="lg" disabled>
            {ACCOUNT_WITHDRAWAL_TEXT.CANCEL}
          </Button>
        ) : (
          <Button asChild variant="secondary" size="lg">
            <Link href={ROUTES.ACCOUNT}>{ACCOUNT_WITHDRAWAL_TEXT.CANCEL}</Link>
          </Button>
        )}
        <Button
          id={ACCOUNT_WITHDRAWAL_ID.SUBMIT}
          type="button"
          size="lg"
          disabled={isSubmitDisabled}
          isPending={isSubmitting}
          aria-describedby={isReasonVisible ? ACCOUNT_WITHDRAWAL_ID.SUBMIT_REASON : undefined}
          onClick={onSubmit}
        >
          {ACCOUNT_WITHDRAWAL_TEXT.SUBMIT}
        </Button>
      </div>
      {isReasonVisible && (
        <p id={ACCOUNT_WITHDRAWAL_ID.SUBMIT_REASON} className={styles.reason}>
          {ACCOUNT_WITHDRAWAL_TEXT.SUBMIT_REASON}
        </p>
      )}
    </div>
  );
}
