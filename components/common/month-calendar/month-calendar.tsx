'use client';

import { useState } from 'react';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { cn } from '@/lib/utils';
import { getDayOfWeekIndex } from '@/shared/lib/kst-dtm';

const MONTH_CALENDAR_TEXT = {
  MONTH: (year: number, month: number) => `${year}년 ${month}월`,
  PREV_MONTH: '이전 달',
  NEXT_MONTH: '다음 달',
  DT: (year: number, month: number, day: number) => `${year}년 ${month}월 ${day}일`,
  DAY_OF_WEEK_LIST: ['일', '월', '화', '수', '목', '금', '토'],
} as const;

export type CalendarDot = 'filled' | 'outlined' | 'faint';

// 1.5px border 는 브라우저가 1px 로 깎아 그려서 안쪽 ring 을 쓴다
export const CALENDAR_DOT_CLASS_NAME: Readonly<Record<CalendarDot, string>> = {
  filled: 'size-1.5 rounded-full bg-status-danger',
  outlined: 'size-1.5 rounded-full inset-ring-[1.5px] inset-ring-border-strong',
  faint: 'size-1.5 rounded-full bg-status-danger/60',
};

type MonthCalendarVariant = 'popover' | 'panel';

export interface MonthCalendarProps {
  value: string | null;
  today: string;
  // popover 는 폭이 고정된 폼의 팝오버 안, panel 은 부모 폭을 일곱 칸이 나누는 화면 안의 달력이다
  variant?: MonthCalendarVariant;
  // 지난 날을 누를 수 있고 이전 달로 제한 없이 옮겨 간다
  isPastSelectable?: boolean;
  // panel 만 점을 그린다
  getCalendarDot?: (dt: string) => CalendarDot | null;
  // 점 모양만으로 알리지 않도록 날마다 읽어 줄 이름이다. 주지 않으면 날짜만 읽는다
  getDayLabel?: (dt: string) => string;
  onValueChange: (dt: string) => void;
}

const MONTH_CALENDAR_VARIANT = {
  popover: {
    root: 'flex w-63 flex-col gap-3',
    head: 'flex items-center justify-between',
    month: 'text-label-16-semibold text-text-primary',
    monthButton:
      'flex size-8 items-center justify-center rounded-full text-icon-secondary outline-none hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent',
    grid: 'grid grid-cols-7',
    dayOfWeek: 'flex size-9 items-center justify-center text-label-13-regular text-text-tertiary',
    day: 'flex size-9 items-center justify-center rounded-full text-label-14-regular text-text-primary outline-none hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled disabled:hover:bg-transparent',
  },
  panel: {
    root: 'flex w-full flex-col gap-2.5',
    head: 'flex items-center justify-center gap-3',
    month: 'text-label-16-bold text-text-primary',
    // 그림 20 은 그대로 두고 누르는 자리만 44 로 넓힌다
    monthButton:
      'relative flex size-5 items-center justify-center rounded-sm text-text-secondary outline-none before:absolute before:-inset-3 focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled',
    grid: 'grid grid-cols-7 gap-y-0.5',
    dayOfWeek: 'flex h-6.5 items-center justify-center text-caption-12-medium text-text-tertiary',
    day: 'flex h-15 min-w-0 flex-col items-center gap-0.5 rounded-md pt-0.5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed',
  },
} as const satisfies Record<MonthCalendarVariant, Record<string, string>>;

const styles = {
  monthNav: 'flex items-center gap-1',
  popoverPrevIcon: 'rotate-180',
  popoverToday: 'border border-border-strong',
  popoverSelected: 'bg-bg-brand text-text-on-brand hover:bg-bg-brand',
  panelPrevIcon: 'size-5 shrink-0',
  panelNextIcon: 'shrink-0 text-current',
  panelDayNo: 'flex size-8 items-center justify-center rounded-full text-label-13-regular text-text-primary',
  panelToday: 'inset-ring-[1.5px] inset-ring-border-focus text-label-13-bold text-border-focus',
  panelSelected: 'bg-accent-point text-label-13-bold text-text-on-brand',
  panelDotSlot: 'size-1.5',
} as const;

const pad2 = (value: number) => String(value).padStart(2, '0');

const toDt = (year: number, month: number, day: number) => `${year}-${pad2(month)}-${pad2(day)}`;

// 날짜 글자를 잘라 읽는다. Date 로 읽으면 브라우저 시간대에 따라 하루가 밀린다
const toYearMonth = (dt: string) => {
  const [year, month] = dt.split('-').map(Number);
  return { year, month };
};

const getDayCount = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function MonthCalendar({
  value,
  today,
  variant = 'popover',
  isPastSelectable = false,
  getCalendarDot,
  getDayLabel,
  onValueChange,
}: MonthCalendarProps) {
  // 달을 옮기기 전에는 고른 날의 달을 따라가고, 옮긴 뒤에는 고른 날이 바뀌어도 옮긴 달에 머문다
  const [movedMonth, setMovedMonth] = useState<{ year: number; month: number } | null>(null);
  const { year, month } = movedMonth ?? toYearMonth(value ?? today);
  const isPanel = variant === 'panel';
  const variantStyles = MONTH_CALENDAR_VARIANT[variant];
  const todayMonth = toYearMonth(today);
  const isPrevDisabled =
    !isPastSelectable && (year < todayMonth.year || (year === todayMonth.year && month <= todayMonth.month));
  const leadingBlankCount = getDayOfWeekIndex(toDt(year, month, 1));
  const dayList = Array.from({ length: getDayCount(year, month) }, (_, index) => index + 1);

  const moveMonth = (delta: number) =>
    setMovedMonth((current) => {
      const from = current ?? { year, month };
      const monthIndex = from.year * 12 + (from.month - 1) + delta;
      return { year: Math.floor(monthIndex / 12), month: (monthIndex % 12) + 1 };
    });

  const monthText = (
    <span className={variantStyles.month} aria-live="polite">
      {MONTH_CALENDAR_TEXT.MONTH(year, month)}
    </span>
  );
  const prevButton = (
    <button
      type="button"
      aria-label={MONTH_CALENDAR_TEXT.PREV_MONTH}
      disabled={isPrevDisabled}
      className={variantStyles.monthButton}
      onClick={() => moveMonth(-1)}
    >
      {isPanel ? (
        <ChevronLeftIcon className={styles.panelPrevIcon} />
      ) : (
        <ChevronRightIcon className={styles.popoverPrevIcon} />
      )}
    </button>
  );
  const nextButton = (
    <button
      type="button"
      aria-label={MONTH_CALENDAR_TEXT.NEXT_MONTH}
      className={variantStyles.monthButton}
      onClick={() => moveMonth(1)}
    >
      {isPanel ? <ChevronRightIcon variant="meetingRow" className={styles.panelNextIcon} /> : <ChevronRightIcon />}
    </button>
  );

  const renderPanelDay = (dt: string, day: number) => {
    const dot = getCalendarDot?.(dt) ?? null;
    return (
      <>
        <span
          className={cn(styles.panelDayNo, dt === today && dt !== value && styles.panelToday, dt === value && styles.panelSelected)}
        >
          {day}
        </span>
        <span className={cn(styles.panelDotSlot, dot !== null && CALENDAR_DOT_CLASS_NAME[dot])} />
      </>
    );
  };

  return (
    <div className={variantStyles.root}>
      <div className={variantStyles.head}>
        {isPanel ? (
          <>
            {prevButton}
            {monthText}
            {nextButton}
          </>
        ) : (
          <>
            {monthText}
            <div className={styles.monthNav}>
              {prevButton}
              {nextButton}
            </div>
          </>
        )}
      </div>
      <div className={variantStyles.grid}>
        {MONTH_CALENDAR_TEXT.DAY_OF_WEEK_LIST.map((dayOfWeek) => (
          <span key={dayOfWeek} aria-hidden="true" className={variantStyles.dayOfWeek}>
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
              aria-label={getDayLabel?.(dt) ?? MONTH_CALENDAR_TEXT.DT(year, month, day)}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              disabled={!isPastSelectable && dt < today}
              className={cn(
                variantStyles.day,
                !isPanel && isToday && styles.popoverToday,
                !isPanel && isSelected && styles.popoverSelected
              )}
              onClick={() => onValueChange(dt)}
            >
              {isPanel ? renderPanelDay(dt, day) : day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
