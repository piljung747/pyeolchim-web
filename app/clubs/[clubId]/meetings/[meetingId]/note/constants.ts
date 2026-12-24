export const MEETING_NOTE_ID = {
  CONTENT: 'meeting-note-content',
  SUMMARY_REGISTER: 'meeting-note-summary-register',
  SUMMARY_UPDATE: 'meeting-note-summary-update',
  SUMMARY_CANCEL: 'meeting-note-summary-cancel',
  SUMMARY_SUBMIT: 'meeting-note-summary-submit',
} as const;

export const MEETING_NOTE_TEXT = {
  TITLE: (meetingNo: number) => `${meetingNo}회차 노트`,
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  BACK: '회차 상세로',
  ATTENDEE_COUNT: (attendeeCount: number) => `참석 ${attendeeCount}명`,
  INFO_SEPARATOR: ' · ',
  LINK_COPY: '링크 복사',
  LINK_COPIED: '링크를 복사했어요',
  LINK_ARROW: ' ›',
  AUTHOR: (nickname: string, dtText: string) => `${nickname} · ${dtText}`,
  EMPTY: '아직 남긴 생각이 없어요',
  EMPTY_GUIDE: '후기를 남기면 여기에 모여요',
  RECORD_REGISTER: '기록 쓰기',
  RECORD_PERMISSION_REQUIRED: '참석한 모임원만 후기를 남길 수 있어요',
} as const;

export const MEETING_NOTE_SUMMARY_TEXT = {
  TITLE: '이번 회차 정리',
  REGISTER: '정리 쓰기',
  UPDATE: '수정',
  LENGTH: (length: number, maxLength: number) => `${length}/${maxLength}`,
  CANCEL: '취소',
  SUBMIT: '저장',
  SAVED: '정리를 저장했어요',
} as const;

export const MEETING_NOTE_QUESTION_TEXT = {
  TITLE: '발제 질문별 답',
  PRESENTATION_AUTHOR: (nickname: string) => `${nickname} 발제`,
  QUESTION_NO: (questionNo: number) => `질문 ${questionNo}`,
  ANSWER_COUNT: (answerCount: number) => `답 ${answerCount}`,
  ANSWER_EMPTY: '아직 답이 없어요. 먼저 생각을 남겨 보세요',
  CLUB_CLOSED_ANSWER_EMPTY: '아직 답이 없어요',
  ANSWERS_LINK: '답 모두 보기',
} as const;

export const MEETING_NOTE_REFLECTION_TEXT = {
  TITLE: '후기에서',
  REFLECTION_COUNT: (reflectionCount: number) => `후기 ${reflectionCount}`,
  RECORD_LINK: '전체 보기',
} as const;

export const MEETING_NOTE_QUOTE_TEXT = {
  TITLE: '기억에 남는 구절',
} as const;

export const MEETING_NOTE_PHOTO_TEXT = {
  TITLE: '이 회차 사진',
  PHOTO_COUNT: (photoCount: number) => `${photoCount.toLocaleString('ko-KR')}장`,
  PHOTOS_LINK: '사진첩 보기',
} as const;
