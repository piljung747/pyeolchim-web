import type { Faq, UpcomingMeetingViewType } from './types';

export const HOME_TEXT = {
  BANNER_TITLE: '같이 읽을 사람, 여기서 만나요',
  BANNER_DESCRIPTION: '정기 독서모임도, 한 번 모임도. 회차마다 발제와 후기가 책장에 쌓여요.',
  CLUB_SEARCH: '모임 찾기',
  CLUB_REGISTER: '모임 만들기',
  RSVP_TARGET_TITLE: (count: number) => `응답할 회차 ${count}개`,
  RSVP_TARGET_DESCRIPTION: '응답 마감 전에 참석 여부를 알려 주세요',
  RSVP_BUTTON_GROUP: (clubName: string, meetingNo: number) => `${clubName} ${meetingNo}회차 응답`,
  MEETING_NO: (meetingNo: number) => ` · ${meetingNo}회차`,
  MEETING_DTM_PLACE: (dtmText: string, placeText: string) => `${dtmText} · ${placeText}`,
  RSVP_DEADLINE: (dtmText: string) => `응답 마감 ${dtmText}`,
  UPCOMING_MEETING_TITLE: '다가오는 회차',
  UPCOMING_MEETING_EMPTY: '예정된 회차가 없어요',
  UPCOMING_MEETING_VIEW_TYPE: '다가오는 회차 보기 방식',
  MONTH: (month: number) => `${month}월`,
  MEETING_NO_DAY_OF_WEEK: (meetingNo: number, dayOfWeekText: string) => ` · ${meetingNo}회차 · ${dayOfWeekText}`,
  SELECTED_DT_TITLE: (dtText: string, count: number) => (count > 0 ? `${dtText} 모임 ${count}개` : dtText),
  SELECTED_DT_EMPTY: '이날은 모임이 없어요',
  CALENDAR_DAY: (dtText: string, dayOfWeekText: string) => `${dtText} ${dayOfWeekText}`,
  CALENDAR_DAY_MEETING_COUNT: (count: number) => `모임 ${count}개`,
  CALENDAR_LEGEND_TODAY: '오늘',
  CALENDAR_LEGEND_SELECTED_DT: '고른 날',
  BOOK_PREPARING: '책 준비 중',
  MEETING_DETAIL: '회차 상세 보기',
  MY_CLUB_TITLE: '내 모임',
  MY_CLUB_ALL: '내 모임 전체',
  REGULAR_SCHEDULE: (clubTypeText: string, regularScheduleText: string) => `${clubTypeText} · ${regularScheduleText}`,
  MEMBER_COUNT: (memberCount: number) => `${memberCount}명`,
  NEXT_MEETING: (dtText: string, memberCount: number) => `다음 모임 ${dtText} · ${memberCount}명`,
  EMPTY_TITLE: '아직 참여한 모임이 없어요',
  EMPTY_DESCRIPTION: '같이 읽을 모임을 찾거나 직접 열어 보세요',
  RECOMMENDED_CLUB_TITLE: '이번 주 모집 중인 모임',
  RECOMMENDED_CLUB_MORE: '찾기에서 더 보기',
  INVITE_CODE_GUIDE: '초대 코드를 받았다면',
  INVITE_CODE_JOIN: '코드로 참여',
  FAQ_TITLE: '자주 묻는 질문',
} as const;

export const HOME_STORAGE_KEY = {
  UPCOMING_MEETING_VIEW_TYPE: 'home.upcomingMeetingViewType',
} as const;

export const UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST: readonly { value: UpcomingMeetingViewType; label: string }[] = [
  { value: 'list', label: '목록' },
  { value: 'calendar', label: '달력' },
];

export const FAQ_LIST: readonly Faq[] = [
  {
    question: '무료로 쓸 수 있나요?',
    answer:
      '네, 모임을 찾고 참여하고 운영하는 기능은 무료예요. 회비는 모임마다 달라요. 모임 채팅에서 모임장에게 물어보세요.',
  },
  {
    question: '정기 모임과 한 번 모임은 뭐가 다른가요?',
    answer:
      '정기 모임은 매주, 매달처럼 정해진 날에 계속 만나는 모임이에요. 한 번 모임은 한 번만 만나요. 승인되면 그날 참석으로 바로 잡혀요.',
  },
  {
    question: '신청하면 바로 참여할 수 있나요?',
    answer:
      '모임 관리자가 승인하면 참여할 수 있어요. 승인되면 알림으로 알려 드려요. 모임 관리자에게 초대 코드를 받았다면 승인 없이 바로 참여해요.',
  },
  {
    question: '아는 사람끼리만 모일 수 있나요?',
    answer: '네, 비공개 모임으로 만들면 돼요. 찾기에 나오지 않고, 초대 링크나 초대 코드를 받은 사람만 들어올 수 있어요.',
  },
];

export const NOT_FOUND_TEXT = {
  TITLE: '페이지를 찾을 수 없어요',
  GO_HOME: '홈으로',
} as const;
