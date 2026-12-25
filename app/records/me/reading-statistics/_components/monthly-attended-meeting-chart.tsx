import { READING_STATISTICS_ID, READING_STATISTICS_TEXT } from '../constants';
import type { MonthlyAttendedMeetingChartProps } from '../types';
import { MonthlyAttendedMeetingBar } from './monthly-attended-meeting-bar';

const styles = {
  root: 'flex flex-col gap-6 md:rounded-lg md:border md:border-border-default md:px-8 md:py-7',
  head: 'flex items-center justify-between gap-4',
  title: 'text-label-17-bold text-text-primary md:text-label-18-bold',
  countLabel: 'text-caption-12-regular text-text-tertiary md:text-label-13-regular',
  barList: 'flex items-end justify-between border-b border-border-default pb-3',
} as const;

export function MonthlyAttendedMeetingChart({
  monthlyAttendedMeetingCountList,
  currentMonth,
}: MonthlyAttendedMeetingChartProps) {
  const maxAttendedMeetingCount = Math.max(
    1,
    ...monthlyAttendedMeetingCountList.map(({ attendedMeetingCount }) => attendedMeetingCount ?? 0)
  );

  return (
    <section aria-labelledby={READING_STATISTICS_ID.MONTHLY_ATTENDED_MEETING_TITLE} className={styles.root}>
      <div className={styles.head}>
        <h2 id={READING_STATISTICS_ID.MONTHLY_ATTENDED_MEETING_TITLE} className={styles.title}>
          {READING_STATISTICS_TEXT.MONTHLY_ATTENDED_MEETING}
        </h2>
        <p className={styles.countLabel}>{READING_STATISTICS_TEXT.ATTENDED_MEETING_COUNT_LABEL}</p>
      </div>
      <ul className={styles.barList}>
        {monthlyAttendedMeetingCountList.map(({ month, attendedMeetingCount }) => (
          <MonthlyAttendedMeetingBar
            key={month}
            month={month}
            attendedMeetingCount={attendedMeetingCount}
            maxAttendedMeetingCount={maxAttendedMeetingCount}
            isCurrentMonth={month === currentMonth}
          />
        ))}
      </ul>
    </section>
  );
}
