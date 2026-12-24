'use client';

import { useState, type ComponentProps } from 'react';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { MonthCalendar } from '@/components/common/month-calendar/month-calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { toDtText } from '@/services/club';

interface DtTriggerProps extends ComponentProps<'button'> {
  placeholder: string;
  text: string | null;
}

interface DtFieldProps {
  id?: string;
  value: string | null;
  today: string;
  placeholder: string;
  disabled: boolean;
  isPastSelectable?: boolean;
  'aria-label'?: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
  onValueChange: (dt: string) => void;
  onClose?: () => void;
}

// 트리거는 SelectTrigger 와 같은 모양이다
const styles = {
  trigger: cn(
    'flex h-12 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-border-strong bg-bg-page pr-3.5 pl-4 text-left text-label-16-regular text-text-primary outline-none',
    'focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:ring-inset',
    'aria-invalid:border-text-danger',
    'disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-sunken disabled:text-text-disabled'
  ),
  placeholder: 'text-text-tertiary',
  text: 'line-clamp-1',
  icon: 'shrink-0 text-text-secondary',
} as const;

export function DtTrigger({ placeholder, text, className, ...props }: DtTriggerProps) {
  return (
    <button type="button" className={cn(styles.trigger, className)} {...props}>
      <span className={cn(styles.text, text === null && !props.disabled && styles.placeholder)}>
        {text ?? placeholder}
      </span>
      <ChevronDownIcon variant="select" className={styles.icon} />
    </button>
  );
}

export function DtField({
  id,
  value,
  today,
  placeholder,
  disabled,
  isPastSelectable,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  onClose,
}: DtFieldProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) onClose?.();
  };

  const handleValueChange = (dt: string) => {
    onValueChange(dt);
    handleOpenChange(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <DtTrigger
          id={id}
          placeholder={placeholder}
          text={value === null ? null : toDtText(value, { hasDayOfWeek: true })}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedby}
        />
      </PopoverTrigger>
      <PopoverContent align="start">
        <MonthCalendar
          value={value}
          today={today}
          isPastSelectable={isPastSelectable}
          onValueChange={handleValueChange}
        />
      </PopoverContent>
    </Popover>
  );
}
