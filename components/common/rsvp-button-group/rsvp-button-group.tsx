import { useRef } from 'react';

import { CheckIcon } from '@/components/common/icons/check-icon';
import { Button } from '@/components/ui/button';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { cn } from '@/lib/utils';
import { RSVP_STAT_TEXT, type RsvpOption } from '@/services/club';

type RsvpButtonGroupVariant = 'web' | 'mobile';

export interface RsvpButtonGroupProps {
  optionList: RsvpOption[];
  variant: RsvpButtonGroupVariant;
  disabled?: boolean;
  isPending: boolean;
  attendingDisabledReasonId?: string;
  // 기본은 버튼들이 폭을 똑같이 나눈다. 폭을 따로 정하려면 flex-none 을 함께 준다
  buttonClassName?: string;
  onSelect: (rsvpStat: RsvpOption['value']) => void;
}

// 저장하는 동안은 흐려지지 않고 마감은 불투명도 하나로 흐려지므로, 공통 버튼의 비활성 색을 원래 색으로 되돌린다
const styles = {
  root: 'flex gap-2',
  faded: 'opacity-40',
  button: 'min-w-0 flex-1 gap-1',
  primary: 'disabled:bg-action-primary disabled:text-text-on-brand',
  secondary: 'disabled:border-border-strong disabled:bg-bg-page',
} as const;

const SECONDARY_TEXT_CLASS_NAME: Readonly<Record<RsvpButtonGroupVariant, string>> = {
  web: 'text-text-secondary disabled:text-text-secondary',
  mobile: 'text-text-primary disabled:text-text-primary',
};

export function RsvpButtonGroup({
  optionList,
  variant,
  disabled = false,
  isPending,
  attendingDisabledReasonId,
  buttonClassName,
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
              disabledReasonId !== undefined && styles.faded,
              buttonClassName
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
