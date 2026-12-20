'use client';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { FieldDescription, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { DEFAULT_PLACE_MAX_LENGTH } from '@/services/club';

import {
  CLUB_REGISTER_TEXT,
  DAY_OF_WEEK_OPTION_LIST,
  NO_REGULAR_SCHEDULE,
  REPEAT_TYPE_OPTION_LIST,
  TM_OPTION_LIST,
  WEEK_OF_MONTH_OPTION_LIST,
} from '../constants';
import type { RegularScheduleFieldsProps } from '../types';

const LEGEND_ID = 'club-register-regular-schedule-legend';
const ERROR_ID = 'club-register-regular-schedule-error';
const DEFAULT_PLACE_HELP_ID = 'club-register-default-place-help';

const styles = {
  group: 'flex flex-col gap-3',
  legend: 'text-label-16-bold text-text-primary',
  selectBlock: 'flex flex-col gap-2',
  // 모바일은 요일을 한 줄로 두고 시간 둘을 반씩 나눈다(매월이면 몇째 주·요일이 첫 줄). 웹은 한 줄에 똑같이 나눈다
  selectRow: 'grid grid-cols-2 gap-2 md:flex',
  select: 'md:min-w-0 md:flex-1',
  fullRow: 'col-span-2',
  nextDt: 'text-body-14-regular text-text-secondary',
  place: 'flex flex-col gap-2',
};

export function RegularScheduleFields({
  repeatType,
  dayOfWeek,
  weekOfMonth,
  startTm,
  endTm,
  defaultPlace,
  nextDtLabel,
  errorMessage,
  disabled,
  onChange,
  onTouch,
}: RegularScheduleFieldsProps) {
  const isMonthly = repeatType === 'MONTHLY_NTH_WEEKDAY';
  const hasError = errorMessage !== undefined;
  const isEndBeforeStart = startTm !== null && endTm !== null && endTm <= startTm;
  const describedBy = hasError ? ERROR_ID : undefined;

  const handleDayOfWeekChange = (value: string) => {
    const option = DAY_OF_WEEK_OPTION_LIST.find((item) => item.value === value);
    if (option) onChange({ dayOfWeek: option.value });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) onTouch();
  };

  return (
    <div className={styles.group}>
      <span id={LEGEND_ID} className={styles.legend}>
        {CLUB_REGISTER_TEXT.REGULAR_SCHEDULE_LEGEND}
      </span>
      <ChipGroup
        value={repeatType ?? NO_REGULAR_SCHEDULE}
        onValueChange={(value) => onChange({ repeatType: value === NO_REGULAR_SCHEDULE ? null : value })}
        options={REPEAT_TYPE_OPTION_LIST}
        disabled={disabled}
        aria-labelledby={LEGEND_ID}
      />
      {repeatType !== null && (
        <>
          <div className={styles.selectBlock}>
            <div className={styles.selectRow}>
              {isMonthly && (
                <Select
                  value={weekOfMonth === null ? '' : String(weekOfMonth)}
                  onValueChange={(value) => onChange({ weekOfMonth: Number(value) })}
                  onOpenChange={handleOpenChange}
                  disabled={disabled}
                >
                  <SelectTrigger
                    aria-label={CLUB_REGISTER_TEXT.WEEK_OF_MONTH_PLACEHOLDER}
                    aria-invalid={hasError && weekOfMonth === null}
                    aria-describedby={describedBy}
                    className={styles.select}
                  >
                    <SelectValue placeholder={CLUB_REGISTER_TEXT.WEEK_OF_MONTH_PLACEHOLDER} />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEK_OF_MONTH_OPTION_LIST.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Select
                value={dayOfWeek ?? ''}
                onValueChange={handleDayOfWeekChange}
                onOpenChange={handleOpenChange}
                disabled={disabled}
              >
                <SelectTrigger
                  aria-label={CLUB_REGISTER_TEXT.DAY_OF_WEEK_PLACEHOLDER}
                  aria-invalid={hasError && dayOfWeek === null}
                  aria-describedby={describedBy}
                  className={cn(styles.select, !isMonthly && styles.fullRow)}
                >
                  <SelectValue placeholder={CLUB_REGISTER_TEXT.DAY_OF_WEEK_PLACEHOLDER} />
                </SelectTrigger>
                <SelectContent>
                  {DAY_OF_WEEK_OPTION_LIST.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={startTm ?? ''}
                onValueChange={(value) => onChange({ startTm: value })}
                onOpenChange={handleOpenChange}
                disabled={disabled}
              >
                <SelectTrigger
                  aria-label={CLUB_REGISTER_TEXT.START_TM_PLACEHOLDER}
                  aria-invalid={hasError && startTm === null}
                  aria-describedby={describedBy}
                  className={styles.select}
                >
                  <SelectValue placeholder={CLUB_REGISTER_TEXT.START_TM_PLACEHOLDER} />
                </SelectTrigger>
                <SelectContent>
                  {TM_OPTION_LIST.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={endTm ?? ''}
                onValueChange={(value) => onChange({ endTm: value })}
                onOpenChange={handleOpenChange}
                disabled={disabled}
              >
                <SelectTrigger
                  aria-label={CLUB_REGISTER_TEXT.END_TM_PLACEHOLDER}
                  aria-invalid={hasError && (endTm === null || isEndBeforeStart)}
                  aria-describedby={describedBy}
                  className={styles.select}
                >
                  <SelectValue placeholder={CLUB_REGISTER_TEXT.END_TM_PLACEHOLDER} />
                </SelectTrigger>
                <SelectContent>
                  {TM_OPTION_LIST.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {hasError && <FieldError id={ERROR_ID}>{errorMessage}</FieldError>}
          </div>
          {!hasError && nextDtLabel !== null && <p className={styles.nextDt}>{nextDtLabel}</p>}
          <div className={styles.place}>
            <Input
              aria-label={CLUB_REGISTER_TEXT.DEFAULT_PLACE_LABEL}
              placeholder={CLUB_REGISTER_TEXT.DEFAULT_PLACE_PLACEHOLDER}
              value={defaultPlace}
              maxLength={DEFAULT_PLACE_MAX_LENGTH}
              disabled={disabled}
              aria-describedby={DEFAULT_PLACE_HELP_ID}
              onChange={(event) => onChange({ defaultPlace: event.target.value })}
            />
            <FieldDescription id={DEFAULT_PLACE_HELP_ID}>{CLUB_REGISTER_TEXT.DEFAULT_PLACE_HELP}</FieldDescription>
          </div>
        </>
      )}
    </div>
  );
}
