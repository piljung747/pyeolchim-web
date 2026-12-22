import { Button } from '@/components/ui/button';
import { useReturnFocus } from '@/hooks/use-return-focus';

import { MEETING_TEXT } from '../constants';
import type { ReminderButtonProps } from '../types';

const REMINDER_REASON_ID = 'meeting-reminder-reason';

const styles = {
  root: 'flex items-center gap-3',
  reason: 'text-label-13-regular text-text-tertiary',
} as const;

export function ReminderButton({ reminderAvailability, isPending, onSend, onFocusFallback }: ReminderButtonProps) {
  const reason = reminderAvailability === 'AVAILABLE' ? null : MEETING_TEXT[reminderAvailability];
  const rememberPressedButton = useReturnFocus(isPending, onFocusFallback);

  return (
    <div className={styles.root}>
      {reason !== null && (
        <p id={REMINDER_REASON_ID} className={styles.reason}>
          {reason}
        </p>
      )}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={reason !== null}
        isPending={isPending}
        aria-describedby={reason === null ? undefined : REMINDER_REASON_ID}
        onClick={(event) => {
          rememberPressedButton(event);
          onSend();
        }}
      >
        {MEETING_TEXT.REMINDER_SEND}
      </Button>
    </div>
  );
}
