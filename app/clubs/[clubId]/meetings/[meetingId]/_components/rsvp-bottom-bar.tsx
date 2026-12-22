import { RsvpButtonGroup } from '@/components/common/rsvp-button-group/rsvp-button-group';

import { MEETING_TEXT } from '../constants';
import type { RsvpBottomBarProps } from '../types';

const styles = {
  root: 'sticky bottom-0 border-t border-border-default bg-bg-page px-4 pt-3 pb-[calc(8px+env(safe-area-inset-bottom))]',
  rsvpMessage: 'mb-2 text-center text-label-13-regular text-text-secondary',
  row: 'flex min-h-12 items-center gap-2 *:flex-1',
  rsvpText: 'text-center text-label-16-semibold text-text-primary',
} as const;

export function RsvpBottomBar({ rsvpMessage, rsvpText, optionList, disabled, isPending, onSelect }: RsvpBottomBarProps) {
  return (
    <section aria-label={MEETING_TEXT.MY_RSVP} data-bottom-bar="" className={styles.root}>
      {rsvpMessage !== null && <p className={styles.rsvpMessage}>{rsvpMessage}</p>}
      <div className={styles.row}>
        {rsvpText !== null && <p className={styles.rsvpText}>{rsvpText}</p>}
        {optionList.length > 0 && (
          <RsvpButtonGroup
            optionList={optionList}
            variant="mobile"
            disabled={disabled}
            isPending={isPending}
            onSelect={onSelect}
          />
        )}
      </div>
    </section>
  );
}
