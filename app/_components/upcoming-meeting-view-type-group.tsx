import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

import { HOME_TEXT, UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST } from '../constants';
import type { UpcomingMeetingViewTypeGroupProps } from '../types';

// 칸 그림 30 은 그대로 두고 누르는 자리만 세로 44 로 넓힌다
const styles = {
  root: 'grid h-9 w-29.5 grid-cols-2 rounded-md bg-bg-track p-0.75',
  item: 'relative flex items-center justify-center rounded-[6px] text-label-16-medium text-text-tertiary outline-none before:absolute before:inset-x-0 before:-inset-y-1.75 focus-visible:ring-2 focus-visible:ring-border-focus data-[state=checked]:bg-bg-page data-[state=checked]:text-label-16-semibold data-[state=checked]:text-text-primary data-[state=checked]:shadow-[0_1px_2px_#00000014]',
};

export function UpcomingMeetingViewTypeGroup({ value, onValueChange }: UpcomingMeetingViewTypeGroupProps) {
  const handleValueChange = (nextValue: string) => {
    const option = UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST.find((item) => item.value === nextValue);
    if (option) onValueChange(option.value);
  };

  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={handleValueChange}
      aria-label={HOME_TEXT.UPCOMING_MEETING_VIEW_TYPE}
      className={styles.root}
    >
      {UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST.map((option) => (
        <RadioGroupPrimitive.Item key={option.value} value={option.value} className={styles.item}>
          {option.label}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
