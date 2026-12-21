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
  ATTENDEE_COUNT: (attendeeCount: number, maxAttendeeCount: number | null) =>
    maxAttendeeCount === null ? `참석 ${attendeeCount}명` : `참석 ${attendeeCount}/${maxAttendeeCount}명`,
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
