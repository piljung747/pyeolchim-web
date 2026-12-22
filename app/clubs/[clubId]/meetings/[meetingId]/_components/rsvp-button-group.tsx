import { useRef } from 'react';

import { CheckIcon } from '@/components/common/icons/check-icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { RSVP_STAT_TEXT } from '@/services/club';

import type { MeetingLayoutVariant, RsvpButtonGroupProps } from '../types';
import { useReturnFocus } from './use-return-focus';

// 저장하는 동안은 흐려지지 않고 마감은 불투명도 하나로 흐려지므로, 공통 버튼의 비활성 색을 원래 색으로 되돌린다
const styles = {
  root: 'flex gap-2',
  faded: 'opacity-40',
  button: 'min-w-0 flex-1 gap-1',
  primary: 'disabled:bg-action-primary disabled:text-text-on-brand',
  secondary: 'disabled:border-border-strong disabled:bg-bg-page',
} as const;

const SECONDARY_TEXT_CLASS_NAME: Readonly<Record<MeetingLayoutVariant, string>> = {
  web: 'text-text-secondary disabled:text-text-secondary',
  mobile: 'text-text-primary disabled:text-text-primary',
};

export function RsvpButtonGroup({
  optionList,
  variant,
  disabled = false,
  isPending,
  attendingDisabledReasonId,
  onSelect,
}: RsvpButtonGroupProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const rememberPressedButton = useReturnFocus(isPending, () =>
    rootRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  );
  const hasSelectedOption = optionList.some(({ isSelected }) => isSelected);

  return (
    <div ref={rootRef} className={cn(styles.root, disabled && styles.faded)}>
      {optionList.map(({ value, label, isSelected }) => {
        const isPrimary = isSelected || (value === 'ATTENDING' && !hasSelectedOption);
        const disabledReasonId = value === 'ATTENDING' ? attendingDisabledReasonId : undefined;
        return (
          <Button
            key={value}
            type="button"
            variant={isPrimary ? 'primary' : 'secondary'}
            size={variant === 'web' ? 'md' : 'lg'}
            disabled={disabled || isPending || disabledReasonId !== undefined}
            aria-pressed={label === RSVP_STAT_TEXT[value] ? isSelected : undefined}
            aria-describedby={disabledReasonId}
            className={cn(
              styles.button,
              isPrimary ? styles.primary : [styles.secondary, SECONDARY_TEXT_CLASS_NAME[variant]],
              disabledReasonId !== undefined && styles.faded
            )}
            onClick={(event) => {
              rememberPressedButton(event);
              onSelect(value);
            }}
          >
            {isSelected && <CheckIcon variant="chip" />}
            {label}
          </Button>
        );
      })}
    </div>
  );
}
