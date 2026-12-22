import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type { InviteBottomBarProps } from '../types';

const ID = { JOIN_REASON: 'invite-join-reason' } as const;

const styles = {
  root: 'sticky bottom-0 border-t border-border-default bg-bg-page px-4 pt-3 pb-[calc(8px+env(safe-area-inset-bottom))]',
  join: 'w-full',
  reason: 'mt-2 text-center text-label-13-regular',
  reasonTertiary: 'text-text-tertiary',
  reasonDanger: 'text-text-danger',
} as const;

export function InviteBottomBar({ joinLabel, isJoinDisabled, isJoinPending, joinReason, onJoin }: InviteBottomBarProps) {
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
