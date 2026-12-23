'use client';

import { useRegularScheduleNextDts } from '@/hooks/queries/club/use-club-queries';
import { isSameRegularScheduleRule, type RegularScheduleSettingResponse } from '@/services/club';

import { DAY_OF_WEEK_OPTION_LIST, REGULAR_SCHEDULE_FIELDS_TEXT } from './constants';
import type { RegularScheduleFormState } from './types';

// 날짜만 다루므로 UTC 로 읽어 실행 환경의 시간대에 따라 요일이 밀리지 않게 한다
const formatNextDt = (nextDt: string): string => {
  const [year, month, day] = nextDt.split('-').map(Number);
  const weekdayIndex = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  return REGULAR_SCHEDULE_FIELDS_TEXT.NEXT_DT(month, day, DAY_OF_WEEK_OPTION_LIST[weekdayIndex].shortLabel);
};

// 저장된 일정과 규칙이 같으면 서버가 저장된 기준 일로 센 날짜를 쓴다. 새로 세면 격주에서 한 주 어긋날 수 있다
export const useRegularScheduleNextDtText = (
  form: RegularScheduleFormState | null,
  hasFieldError: boolean,
  savedRegularSchedule: RegularScheduleSettingResponse | null = null
): string | null => {
  const isMonthly = form?.repeatType === 'MONTHLY_NTH_WEEKDAY';
  const params =
    form !== null &&
    form.repeatType !== null &&
    form.dayOfWeek !== null &&
    (!isMonthly || form.weekOfMonth !== null)
      ? { repeatType: form.repeatType, dayOfWeek: form.dayOfWeek, weekOfMonth: isMonthly ? form.weekOfMonth : null }
      : null;
  // 방금 저장하고 아직 다시 받지 못한 규칙은 날짜가 비어 있다. 그때는 새 기준 일이 오늘부터라 새로 세도 같다
  const isSavedRule =
    params !== null &&
    savedRegularSchedule !== null &&
    savedRegularSchedule.nextDtList.length > 0 &&
    isSameRegularScheduleRule(params, savedRegularSchedule);
  const nextDts = useRegularScheduleNextDts(isSavedRule ? null : params);
  const nextDtList = isSavedRule ? savedRegularSchedule.nextDtList : nextDts.data?.nextDtList;
  const isComplete = params !== null && form?.startTm !== null && form?.endTm !== null && !hasFieldError;
  return isComplete && nextDtList
    ? `${REGULAR_SCHEDULE_FIELDS_TEXT.NEXT_DT_LABEL} ${nextDtList.map(formatNextDt).join(' · ')}`
    : null;
};
