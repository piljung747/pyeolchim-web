import type { MeetingStat } from '@/services/club';

// 서버가 상태를 조회 시각으로 판정하므로 목록·상세가 열려 있는 동안 이 주기로 다시 받는다
export const MEETING_REFETCH_INTERVAL_MS = 60_000;

export const MEETING_STAT_BADGE_VARIANT: Readonly<Record<MeetingStat, 'subtle' | 'muted'>> = {
  RSVP_OPEN: 'subtle',
  RSVP_CLOSED: 'muted',
  RECORD_OPEN: 'subtle',
  PAST: 'subtle',
  CANCELLED: 'muted',
};

export const MEETINGS_TEXT = {
  MEETING_PERIOD_LABEL: '회차 구분',
  UPCOMING_CHIP: (upcomingCount: number) => `예정 ${upcomingCount}`,
  PAST_CHIP: (pastCount: number) => `지난 회차 ${pastCount}`,
  MEETING_REGISTER: '회차 만들기',
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  ATTENDEE_COUNT: (attendeeCount: number) => `참석 ${attendeeCount}`,
  CANCELLED_ATTENDEE_COUNT: '-',
  INFO_SEPARATOR: ' · ',
  UPCOMING_GUIDE: '예정된 회차는 가까운 순으로 보여요',
  UPCOMING_EMPTY: '예정된 회차가 없어요',
  PAST_EMPTY: '아직 지난 회차가 없어요',
  MORE: '더 보기',
} as const;
