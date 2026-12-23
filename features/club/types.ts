import type { DayOfWeek, RepeatType } from '@/services/club';

// 칸에 보이는 그대로의 값이다. 요청 본문은 화면이 이 값으로 만든다
export interface RegularScheduleFormState {
  repeatType: RepeatType | null;
  dayOfWeek: DayOfWeek | null;
  weekOfMonth: number | null;
  startTm: string | null;
  endTm: string | null;
  defaultPlace: string;
}
