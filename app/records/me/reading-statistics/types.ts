import type {
  MonthlyAttendedMeetingCountResponse,
  ReadingStatisticsBookResponse,
  ReadingStatisticsResponse,
} from '@/services/record';

export interface ReadingStatisticsContentProps {
  // 주소에 연도가 없거나 양의 안전 정수가 아니면 null 이다
  requestedYear: number | null;
}

export interface ReadingStatisticsViewProps {
  year: number;
  yearList: readonly number[];
  // 고른 해가 올해가 아니면 null 이다
  currentMonth: number | null;
  readingStatistics: ReadingStatisticsResponse | null;
  isFailed: boolean;
  isExpanded: boolean;
  onYearChange: (year: number) => void;
  onMoreClick: () => void;
  onRetry: () => void;
}

export interface MonthlyAttendedMeetingChartProps {
  monthlyAttendedMeetingCountList: MonthlyAttendedMeetingCountResponse[];
  currentMonth: number | null;
}

export interface MonthlyAttendedMeetingBarProps {
  month: number;
  attendedMeetingCount: number | null;
  maxAttendedMeetingCount: number;
  isCurrentMonth: boolean;
}

export interface ReadingStatisticsBookCardProps {
  book: ReadingStatisticsBookResponse;
}
