import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toDtText, toTmText } from '@/services/club';

import { INVITE_TEXT } from '../constants';
import type { InviteBottomBarProps } from '../types';

const ID = { JOIN_REASON: 'invite-join-reason' } as const;

const styles = {
  root: 'sticky bottom-0 border-t border-border-default bg-bg-page px-4 pt-3 pb-[calc(8px+env(safe-area-inset-bottom))]',
  join: 'w-full',
  reason: 'mt-2 text-center text-label-13-regular',
  reasonTertiary: 'text-text-tertiary',
  reasonDanger: 'text-text-danger',
  pendingBox: 'flex flex-col gap-1 rounded-lg bg-bg-brand-subtle px-4 py-3.5',
  pendingTitle: 'text-label-14-semibold text-text-brand',
  pendingInfo: 'text-caption-12-regular text-text-secondary',
  joinRequestCancelRow: 'mt-2 flex justify-center',
} as const;

export function InviteBottomBar({
  joinLabel,
  isJoinDisabled,
  isJoinPending,
  joinReason,
  onJoin,
  pendingJoinRequest = null,
  onJoinRequestCancelClick,
}: InviteBottomBarProps) {
  if (pendingJoinRequest !== null) {
    const { requestDtm, hasJoinAnswer } = pendingJoinRequest;
    return (
      <div data-bottom-bar="always" className={styles.root}>
        <div className={styles.pendingBox}>
          <p className={styles.pendingTitle}>{INVITE_TEXT.JOIN_REQUEST_WAITING_APPROVAL}</p>
          {requestDtm !== null && (
            <p className={styles.pendingInfo}>
              {INVITE_TEXT.JOIN_REQUEST_DTM(toDtText(requestDtm), toTmText(requestDtm.slice(11, 16)), hasJoinAnswer)}
            </p>
          )}
        </div>
        <div className={styles.joinRequestCancelRow}>
          <Button type="button" variant="link" onClick={onJoinRequestCancelClick}>
            {INVITE_TEXT.JOIN_REQUEST_CANCEL}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div data-bottom-bar="always" className={styles.root}>
      <Button
        size="lg"
        className={styles.join}
        disabled={isJoinDisabled}
        isPending={isJoinPending}
        aria-describedby={joinReason ? ID.JOIN_REASON : undefined}
        onClick={onJoin}
      >
        {joinLabel}
      </Button>
      {joinReason && (
        <p id={ID.JOIN_REASON} className={cn(styles.reason, joinReason.isDanger ? styles.reasonDanger : styles.reasonTertiary)}>
          {joinReason.message}
        </p>
      )}
    </div>
  );
}
