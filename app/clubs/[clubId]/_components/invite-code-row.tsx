import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { INVITE_CODE_MANAGE_DIALOG_TEXT } from '../constants';
import type { InviteCodeRowProps } from '../types';

const styles = {
  root: 'flex items-center gap-3 border-b border-border-default py-3.5',
  group: 'flex min-w-0 flex-1 flex-col gap-0.5',
  inviteCode: 'text-heading-20-bold text-text-primary',
  endedInviteCode: 'text-text-tertiary',
  info: 'text-label-13-regular text-text-tertiary',
  actions: 'flex shrink-0 gap-3',
  action: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
};

export function InviteCodeRow({ inviteCode, info, isEnded = false, onCopy, onCancel, isCancelPending }: InviteCodeRowProps) {
  return (
    <li className={styles.root}>
      <div className={styles.group}>
        <p className={cn(styles.inviteCode, isEnded && styles.endedInviteCode)}>{inviteCode}</p>
        <p className={styles.info}>{info}</p>
      </div>
      {onCopy && onCancel && (
        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className={styles.action}
            aria-label={INVITE_CODE_MANAGE_DIALOG_TEXT.COPY_LABEL(inviteCode)}
            onClick={onCopy}
          >
            {INVITE_CODE_MANAGE_DIALOG_TEXT.COPY}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className={styles.action}
            aria-label={INVITE_CODE_MANAGE_DIALOG_TEXT.CANCEL_LABEL(inviteCode)}
            isPending={isCancelPending}
            onClick={onCancel}
          >
            {INVITE_CODE_MANAGE_DIALOG_TEXT.CANCEL}
          </Button>
        </div>
      )}
    </li>
  );
}
