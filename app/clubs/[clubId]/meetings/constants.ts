import type { MeetingStat } from '@/services/club';

// 서버가 상태를 조회 시각으로 판정하므로 목록·상세가 열려 있는 동안 이 주기로 다시 받는다
export const MEETING_REFETCH_INTERVAL_MS = 60_000;

export const MEETING_STAT_BADGE_VARIANT: Readonly<Record<MeetingStat, 'subtle' | 'muted'>> = {
  PREPARING: 'muted',
  RSVP_OPEN: 'subtle',
  RSVP_CLOSED: 'muted',
  RECORD_OPEN: 'subtle',
  PAST: 'subtle',
  CANCELLED: 'muted',
};

export const PREPARING_MEETING_DELETE_ALERT_TEXT = {
  TITLE: (startDtText: string) => `${startDtText} 회차를 지울까요?`,
  DESCRIPTION: '아직 응답을 받지 않아서\n모임원에게 알림은 가지 않아요.',
  REGULAR_SCHEDULE_DELETE: '정기 일정도 끝낼게요',
  REGULAR_SCHEDULE_DELETE_DESCRIPTION: '다음 회차를 더 만들지 않아요',
  CONFIRM: '지우기',
  DELETED: (startDtText: string) => `${startDtText} 회차를 지웠어요`,
  REGULAR_SCHEDULE_DELETED: '정기 일정을 끝냈어요',
  MEETING_NOT_PREPARING: '준비 중인 회차가 아니에요',
  DELETE_FAILED: '회차를 지우지 못했어요. 다시 시도해 주세요',
} as const;

export const MEETINGS_TEXT = {
  MEETING_PERIOD_LABEL: '회차 구분',
  UPCOMING_CHIP: (upcomingCount: number) => `예정 ${upcomingCount}`,
  PAST_CHIP: (pastCount: number) => `지난 회차 ${pastCount}`,
  MEETING_REGISTER: '회차 만들기',
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  ATTENDEE_COUNT: (attendeeCount: number) => `참석 ${attendeeCount}`,
  RECORD_COUNT: (recordCount: number) => `기록 ${recordCount}`,
  CANCELLED_ATTENDEE_COUNT: '-',
  PREPARING_BOOK_TITLE: '책 미정',
  PREPARING_META: (startDtmText: string) => `${startDtmText} · 모임 관리자에게만 보여요`,
  PREPARING_ATTENDEE_COUNT: '응답 전',
  BOOK_CHOOSE: '책 정하기',
  INFO_SEPARATOR: ' · ',
  UPCOMING_GUIDE: '예정된 회차는 가까운 순으로 보여요',
  UPCOMING_EMPTY: '예정된 회차가 없어요',
  PAST_EMPTY: '아직 지난 회차가 없어요',
  MORE: '더 보기',
} as const;
