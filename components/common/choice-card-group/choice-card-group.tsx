'use client';

import { RadioGroup } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

import { ChoiceCard, type ChoiceCardProps } from './choice-card';

interface ChoiceCardGroupProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly (Omit<ChoiceCardProps, 'value' | 'disabled'> & { value: T })[];
  disabled?: boolean;
  className?: string;
  'aria-labelledby'?: string;
}

export function ChoiceCardGroup<T extends string>({
  value,
  onValueChange,
  options,
  disabled,
  className,
  'aria-labelledby': ariaLabelledby,
}: ChoiceCardGroupProps<T>) {
  const handleValueChange = (next: string) => {
    const option = options.find((item) => item.value === next);
    if (option) onValueChange(option.value);
  };

  return (
    <RadioGroup
      value={value}
      onValueChange={handleValueChange}
      disabled={disabled}
      aria-labelledby={ariaLabelledby}
      className={cn('grid-cols-2 gap-3', className)}
    >
      {options.map((option) => (
        <ChoiceCard
          key={option.value}
          value={option.value}
          title={option.title}
          description={option.description}
          disabled={disabled}
        />
      ))}
    </RadioGroup>
  );
}
