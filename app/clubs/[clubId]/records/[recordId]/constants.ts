export const RECORD_TEXT = {
  TITLE: (nickname: string, recordTypeText: string) => `${nickname}님의 ${recordTypeText}`,
  MEETING_TITLE: (meetingNo: number, bookTitle: string) => `${meetingNo}회차 · ${bookTitle}`,
  BACK: '회차 상세로',
  RECORD_MENU: '기록 메뉴',
  UPDATE: '수정',
  DELETE: '삭제',
  DELETED: '기록을 지웠어요',
} as const;

export const LEFT_CLUB_RECORD_TEXT = {
  TITLE: '나간 모임의 내 글이에요',
  DESCRIPTION: (clubName: string) =>
    `${clubName}에서 나왔어요. 읽기만 할 수 있고, 다른 모임원의 글과 댓글은 보이지 않아요`,
  BACK: '내 기록',
  BACK_LABEL: '내 기록으로',
  MY_NICKNAME: (nickname: string) => `${nickname} (나)`,
  FORMER_CLUB_MEMBER: '전 모임원',
  FORMER_CLUB_MEMBER_TITLE: (recordTypeText: string) => `전 모임원의 ${recordTypeText}`,
  ANSWER_EMPTY: '답을 남기지 않았어요',
} as const;

export const RECORD_QUESTION_SECTION_TEXT = {
  TITLE: (questionCount: number) => `발제 질문 ${questionCount}`,
  CLUB_MEMBER_ONLY: '이 모임 모임원만 답을 볼 수 있어요',
  QUESTION_NO: (questionNo: number) => `질문 ${questionNo}`,
  ANSWER_COUNT: (answerCount: number) => `답 ${answerCount}`,
  ANSWER_MORE: (hiddenAnswerCount: number) => `답 ${hiddenAnswerCount}개 더 보기`,
  ANSWER_EMPTY: '아직 답이 없어요. 먼저 생각을 남겨 보세요',
  ANSWER_EMPTY_READ_ONLY: '아직 답이 없어요',
  ANSWER_REGISTER: '내 답 쓰기',
  ANSWER_LABEL: (questionNo: number) => `질문 ${questionNo} 내 답`,
  ANSWER_MENU: (questionNo: number) => `질문 ${questionNo} 내 답 메뉴`,
  MY_ANSWER: '내 답',
  QUESTION_UPDATED: '질문이 바뀌었어요',
  ANSWER_LENGTH: (length: number, maxLength: number) =>
    `${length.toLocaleString('ko-KR')} / ${maxLength.toLocaleString('ko-KR')}`,
  ANSWER_CANCEL: '취소',
  ANSWER_SUBMIT: { register: '답 올리기', update: '저장' },
} as const;

export const RECORD_COMMENT_SECTION_TEXT = {
  TITLE: '댓글',
  TITLE_WITH_COUNT: (commentCount: number) => `댓글 ${commentCount}`,
  EMPTY: '첫 댓글을 남겨 보세요',
  EMPTY_READ_ONLY: '아직 댓글이 없어요',
  PLACEHOLDER: '댓글을 남겨 주세요',
  SUBMIT: '등록',
  MENU: '내 댓글 메뉴',
} as const;

export const RECORD_ALERT_TEXT = {
  RECORD_DELETE_TITLE: '이 기록을 지울까요?',
  RECORD_DELETE_DESCRIPTION: '댓글과 답도 함께 지워져요.',
  ANSWER_DELETE_TITLE: '이 답을 지울까요?',
  COMMENT_DELETE_TITLE: '이 댓글을 지울까요?',
  CONFIRM: '지우기',
} as const;
