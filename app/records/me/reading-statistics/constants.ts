export const FIRST_VISIBLE_BOOK_COUNT = 10;

export const READING_STATISTICS_TEXT = {
  YEAR_LABEL: '연도',
  YEAR: (year: number) => `${year}년`,
  READ_BOOK_COUNT: '읽은 책',
  READ_BOOK_COUNT_UNIT: '권',
  ATTENDED_MEETING_COUNT: '참석',
  ATTENDED_MEETING_COUNT_UNIT: '번',
  PRESENTATION_COUNT: '발제',
  REFLECTION_COUNT: '후기',
  RECORD_COUNT_UNIT: '개',
  ANSWER_COUNT: (answerCount: number) => `발제 질문에 남긴 답 ${answerCount}개`,
  MONTHLY_ATTENDED_MEETING: '월별 참석',
  ATTENDED_MEETING_COUNT_LABEL: '참석한 회차 수',
  MONTH: (month: number) => `${month}월`,
  MONTHLY_ATTENDED_MEETING_COUNT: (month: number, attendedMeetingCount: number) =>
    `${month}월 ${attendedMeetingCount}번`,
  READ_BOOKS: (year: number) => `${year}년에 읽은 책`,
  READ_BOOKS_COUNT: (readBookCount: number) => `${readBookCount}권`,
  MORE: '더 보기',
  EMPTY: (year: number) => `${year}년에는 아직 참석한 모임이 없어요`,
  CLUB_SEARCH: '모임 찾기',
  ONLY_ME_MESSAGE: '나만 볼 수 있어요',
  MESSAGE_SEPARATOR: '. ',
  COUNT_MESSAGE: '참석으로 응답한 지난 회차의 책을 읽은 책으로 셌어요. 나간 모임의 기록도 함께 셌어요.',
} as const;

export const READING_STATISTICS_ID = {
  MONTHLY_ATTENDED_MEETING_TITLE: 'reading-statistics-monthly-attended-meeting-title',
  READ_BOOKS_TITLE: 'reading-statistics-read-books-title',
  BOOK: (meetingId: number) => `reading-statistics-book-${meetingId}`,
} as const;
