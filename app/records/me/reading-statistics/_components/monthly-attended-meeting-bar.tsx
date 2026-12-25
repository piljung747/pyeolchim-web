import { cn } from '@/lib/utils';

import { READING_STATISTICS_TEXT } from '../constants';
import type { MonthlyAttendedMeetingBarProps } from '../types';

const MAX_BAR_HEIGHT = 120;
const MIN_BAR_HEIGHT = 4;

const styles = {
  root: 'relative w-16 min-w-0',
  label: 'sr-only',
  bar: 'flex flex-col items-center gap-1.5 whitespace-nowrap md:gap-2',
  count: 'text-caption-12-medium text-text-secondary md:text-label-13-semibold',
  countEmpty: 'text-text-tertiary',
  countCurrentMonth: 'text-caption-12-semibold text-text-brand md:text-label-13-bold',
  fill: 'w-4 rounded-t-[2px] bg-bg-brand/32 md:w-8',
  fillCurrentMonth: 'bg-bg-brand',
  fillEmpty: 'bg-bg-subtle',
  month: 'text-caption-11-regular text-text-tertiary md:text-label-13-regular',
  monthCurrentMonth: 'text-caption-11-semibold text-text-primary md:text-label-13-semibold',
} as const;

export function MonthlyAttendedMeetingBar({
  month,
  attendedMeetingCount,
  maxAttendedMeetingCount,
  isCurrentMonth,
}: MonthlyAttendedMeetingBarProps) {
  const monthText = (
    <span className={cn(styles.month, isCurrentMonth && styles.monthCurrentMonth)}>
      {READING_STATISTICS_TEXT.MONTH(month)}
    </span>
  );

  if (attendedMeetingCount === null) {
    return (
      <li aria-hidden="true" className={styles.root}>
        <div className={styles.bar}>{monthText}</div>
      </li>
    );
  }

  const isEmpty = attendedMeetingCount === 0;
  const height = Math.max(MIN_BAR_HEIGHT, (attendedMeetingCount / maxAttendedMeetingCount) * MAX_BAR_HEIGHT);

  return (
    <li className={styles.root}>
      <span className={styles.label}>
        {READING_STATISTICS_TEXT.MONTHLY_ATTENDED_MEETING_COUNT(month, attendedMeetingCount)}
      </span>
      <div aria-hidden="true" className={styles.bar}>
        <span className={cn(styles.count, isEmpty && styles.countEmpty, isCurrentMonth && styles.countCurrentMonth)}>
          {attendedMeetingCount}
        </span>
        <div
          className={cn(styles.fill, isCurrentMonth && styles.fillCurrentMonth, isEmpty && styles.fillEmpty)}
          style={{ height }}
        />
        {monthText}
      </div>
    </li>
  );
}
