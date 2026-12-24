import { RsvpButtonGroup } from '@/components/common/rsvp-button-group/rsvp-button-group';

import type { MyRsvpProps } from '../types';

const styles = {
  rsvpBox: 'flex flex-col gap-1 rounded-[10px] bg-bg-subtle px-4 py-3.5',
  rsvpText: 'text-label-16-semibold text-text-primary',
  reflectionMessage: 'text-label-14-regular text-text-secondary',
} as const;

export function MyRsvp({ rsvpText, reflectionMessage, optionList, disabled, isPending, onSelect }: MyRsvpProps) {
  return (
    <>
      {rsvpText !== null && (
        <div className={styles.rsvpBox}>
          <p className={styles.rsvpText}>{rsvpText}</p>
          {reflectionMessage !== undefined && <p className={styles.reflectionMessage}>{reflectionMessage}</p>}
        </div>
      )}
      {optionList.length > 0 && (
        <RsvpButtonGroup
          optionList={optionList}
          variant="web"
          disabled={disabled}
          isPending={isPending}
          onSelect={onSelect}
        />
      )}
    </>
  );
}
