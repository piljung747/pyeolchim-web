import type { RsvpStat } from '@/services/club';

export const MEETING_TEXT = {
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  BOOK_AUTHOR: (bookAuthor: string, publisherName: string | null) =>
    publisherName === null ? bookAuthor : `${bookAuthor} · ${publisherName}`,
  DTM_LABEL: '일시',
  PLACE_LABEL: '장소',
  ONLINE_URI_LABEL: '링크',
  RSVP_DEADLINE_LABEL: '응답 마감',
  PRESENTER_LABEL: '발제자',
  ONLINE_JOIN: '참여하기',
  NOTICE_TITLE: '안내',
  NOTICE_MORE: '더 보기',
  MY_RSVP: '내 응답',
  ATTENDEE_COUNT: (attendeeCount: number, maxAttendeeCount: number | null) =>
    maxAttendeeCount === null ? `참석 ${attendeeCount}명` : `참석 ${attendeeCount}/${maxAttendeeCount}명`,
  WAITING_COUNT: (waitingCount: number) => ` · 대기 ${waitingCount}명`,
  RSVP_OPEN_GUIDE: (rsvpDeadlineDtmText: string) => `응답은 ${rsvpDeadlineDtmText}까지 바꿀 수 있어요`,
  RSVP_CLOSED_GUIDE: '응답이 마감됐어요. 바꾸려면 모임 관리자에게 알려 주세요',
  MEMBER_RSVP_TITLE: '참석 현황',
  RSVP_STAT_COUNT: (rsvpStatText: string, count: number) => `${rsvpStatText} ${count}`,
  RSVP_STAT_COUNT_SEPARATOR: ' · ',
  WAITING_NO: (waitingNo: number) => `${waitingNo}번`,
  ATTENDEE_CONFIRMED: '참석 확정',
  REMAINING_ATTENDEE_COUNT: (count: number) => `+${count}`,
  MEMBER_RSVP_UPDATE_GUIDE: '응답 마감 뒤에는 모임 관리자가 응답을 바꿀 수 있어요',
  MEMBER_RSVP_UPDATE: (nickname: string) => `${nickname}님 응답 바꾸기`,
  MEMBER_RSVP_UPDATED: (nickname: string) => `${nickname}님 응답을 바꿨어요`,
  CLOSE: '닫기',
  REMINDER_SEND: '리마인드 보내기',
  REMINDER_SENT: (reminderTargetCount: number) => `${reminderTargetCount}명에게 알림을 보냈어요`,
  REMINDER_ALREADY_SENT: '내일 다시 보낼 수 있어요',
  REMINDER_TARGET_EMPTY: '모두 응답했어요',
  KAKAO_SHARE: '카카오톡 공유',
  KAKAO_SHARE_FAILED: '카카오톡을 열 수 없어서 링크를 복사했어요',
  // 카카오가 긴 설명을 뒤에서 자르므로 책 제목을 맨 뒤에 둔다
  KAKAO_SHARE_DESCRIPTION: (meetingNo: number, startDtmText: string, bookTitle: string) =>
    `${meetingNo}회차 · ${startDtmText} · ${bookTitle}`,
  KAKAO_SHARE_BUTTON: '회차 보기',
  MEETING_UPDATE: '회차 수정',
  CANCELLED_TITLE: '취소된 회차예요',
  CANCELLED_DESCRIPTION: (cancelDtText: string) => `${cancelDtText} 모임 관리자가 취소했어요`,
  BACK: '모임 홈으로',
  MORE_MENU: '더 보기 메뉴',
} as const;

export const MEMBER_RSVP_EMPTY_TEXT: Readonly<Record<Exclude<RsvpStat, 'WAITING'>, string>> = {
  ATTENDING: '참석한 모임원이 없어요',
  ABSENT: '불참한 모임원이 없어요',
  NO_RSVP: '모두 응답했어요',
};
