export const PHOTO_VIEW_DIALOG_TEXT = {
  TITLE: '사진 보기',
  CLOSE: '닫기',
  PHOTO_NO: (photoNo: number, photoCount: number) =>
    `${photoNo.toLocaleString('ko-KR')} / ${photoCount.toLocaleString('ko-KR')}`,
  PREV_PHOTO: '이전 사진',
  NEXT_PHOTO: '다음 사진',
  HIDDEN_GUIDE: '숨긴 사진이에요. 모임 관리자와 올린 사람만 볼 수 있어요',
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  SAVE: '저장',
  SAVED: '사진을 저장했어요',
  SAVE_FAILED: '사진을 저장하지 못했어요',
  DELETED: '사진을 지웠어요',
  HIDDEN: '사진을 숨겼어요',
  UNHIDDEN: '사진을 다시 보이게 했어요',
  REQ_FAILED: '잠시 문제가 생겼어요',
  RETRY: '다시 시도',
} as const;

export const PHOTO_MENU_TEXT = {
  LABEL: '사진 메뉴',
  ACTION: { hide: '숨기기', unhide: '다시 보이기', delete: '지우기' },
} as const;

export const PHOTO_DELETE_ALERT_TEXT = {
  TITLE: '이 사진을 지울까요?',
  DESCRIPTION: '사진첩에서 바로 사라져요.',
  CONFIRM: '지우기',
} as const;
