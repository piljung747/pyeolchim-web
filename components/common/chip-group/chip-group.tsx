'use client';

import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

import { CheckIcon } from '@/components/common/icons/check-icon';
import { cn } from '@/lib/utils';

interface ChipGroupProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  disabled?: boolean;
  className?: string;
  'aria-labelledby'?: string;
}

// 칩 그림은 36 높이 그대로 두고 누르는 영역만 44 로 넓힌다. 줄 간격이 8 이라 칩 바깥으로 위아래 4 씩(테두리 안쪽에서 재면 5) 넓혀야 다음 줄과 겹치지 않는다
const styles = {
  group: 'flex flex-wrap gap-2',
  chip: 'relative flex h-9 items-center gap-1 rounded-full border border-border-strong bg-bg-page px-3.5 text-label-15-medium text-text-primary outline-none before:absolute before:inset-x-0 before:-inset-y-1.25 focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:cursor-not-allowed data-[state=checked]:border-bg-brand data-[state=checked]:bg-bg-brand data-[state=checked]:text-text-on-brand',
};

export function ChipGroup<T extends string>({
  value,
  onValueChange,
  options,
  disabled,
  className,
  'aria-labelledby': ariaLabelledby,
}: ChipGroupProps<T>) {
  const handleValueChange = (next: string) => {
    const option = options.find((item) => item.value === next);
    if (option) onValueChange(option.value);
  };

  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={handleValueChange}
      disabled={disabled}
      aria-labelledby={ariaLabelledby}
      className={cn(styles.group, className)}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item key={option.value} value={option.value} className={styles.chip}>
          <RadioGroupPrimitive.Indicator asChild>
            <CheckIcon variant="chip" />
          </RadioGroupPrimitive.Indicator>
          {option.label}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
