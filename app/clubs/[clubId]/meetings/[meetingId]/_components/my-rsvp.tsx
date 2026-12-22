import { RsvpButtonGroup } from '@/components/common/rsvp-button-group/rsvp-button-group';

import type { MyRsvpProps } from '../types';

const styles = {
  rsvpText: 'rounded-[10px] bg-bg-subtle px-4 py-3.5 text-label-16-semibold text-text-primary',
} as const;

export function MyRsvp({ rsvpText, optionList, disabled, isPending, onSelect }: MyRsvpProps) {
  return (
    <>
      {rsvpText !== null && <p className={styles.rsvpText}>{rsvpText}</p>}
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
