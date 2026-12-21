'use client';

import { useState } from 'react';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { cn } from '@/lib/utils';
import { getDayOfWeekIndex } from '@/shared/lib/kst-dtm';

import { MONTH_CALENDAR_TEXT } from './constants';
import type { MonthCalendarProps } from './types';

const styles = {
  root: 'flex w-63 flex-col gap-3',
  head: 'flex items-center justify-between',
  month: 'text-label-16-semibold text-text-primary',
  monthNav: 'flex items-center gap-1',
  monthButton:
    'flex size-8 items-center justify-center rounded-full text-icon-secondary outline-none hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent',
  prevIcon: 'rotate-180',
  grid: 'grid grid-cols-7',
  dayOfWeek: 'flex size-9 items-center justify-center text-label-13-regular text-text-tertiary',
  day: 'flex size-9 items-center justify-center rounded-full text-label-14-regular text-text-primary outline-none hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent',
  today: 'border border-border-strong',
  selected: 'bg-bg-brand text-text-on-brand hover:bg-bg-brand',
} as const;

const pad2 = (value: number) => String(value).padStart(2, '0');

const toDt = (year: number, month: number, day: number) => `${year}-${pad2(month)}-${pad2(day)}`;

// 날짜 글자를 잘라 읽는다. Date 로 읽으면 브라우저 시간대에 따라 하루가 밀린다
const toYearMonth = (dt: string) => {
  const [year, month] = dt.split('-').map(Number);
  return { year, month };
};

const getDayCount = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function MonthCalendar({ value, today, onValueChange }: MonthCalendarProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => toYearMonth(value ?? today));
  const { year, month } = visibleMonth;
  const todayMonth = toYearMonth(today);
  const isPrevDisabled = year < todayMonth.year || (year === todayMonth.year && month <= todayMonth.month);
  const leadingBlankCount = getDayOfWeekIndex(toDt(year, month, 1));
  const dayList = Array.from({ length: getDayCount(year, month) }, (_, index) => index + 1);

  const moveMonth = (delta: number) =>
    setVisibleMonth((current) => {
      const monthIndex = current.year * 12 + (current.month - 1) + delta;
      return { year: Math.floor(monthIndex / 12), month: (monthIndex % 12) + 1 };
    });

  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <span className={styles.month} aria-live="polite">
          {MONTH_CALENDAR_TEXT.MONTH(year, month)}
        </span>
        <div className={styles.monthNav}>
          <button
            type="button"
            aria-label={MONTH_CALENDAR_TEXT.PREV_MONTH}
            disabled={isPrevDisabled}
            className={styles.monthButton}
            onClick={() => moveMonth(-1)}
          >
            <ChevronRightIcon className={styles.prevIcon} />
          </button>
          <button
            type="button"
            aria-label={MONTH_CALENDAR_TEXT.NEXT_MONTH}
            className={styles.monthButton}
            onClick={() => moveMonth(1)}
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>
      <div className={styles.grid}>
        {MONTH_CALENDAR_TEXT.DAY_OF_WEEK_LIST.map((dayOfWeek) => (
          <span key={dayOfWeek} aria-hidden="true" className={styles.dayOfWeek}>
            {dayOfWeek}
          </span>
        ))}
        {Array.from({ length: leadingBlankCount }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden="true" />
        ))}
        {dayList.map((day) => {
          const dt = toDt(year, month, day);
          const isSelected = dt === value;
          const isToday = dt === today;
          return (
            <button
              key={dt}
              type="button"
              aria-label={MONTH_CALENDAR_TEXT.DT(year, month, day)}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              disabled={dt < today}
              className={cn(styles.day, isToday && styles.today, isSelected && styles.selected)}
              onClick={() => onValueChange(dt)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
