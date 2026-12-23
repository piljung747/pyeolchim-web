export const MEETING_OPEN_RSVP_TEXT = {
  TITLE: (meetingNo: number) => `${meetingNo}회차 준비`,
  MEETING_DELETE: '이 회차 지우기',
} as const;

export const MEETING_UPDATE_TEXT = {
  TITLE: (meetingNo: number) => `${meetingNo}회차 수정`,
  MEETING_NOT_UPDATABLE_TITLE: '이 회차는 고칠 수 없어요',
  MEETING_VIEW: '회차 보기',
  MEETING_NOT_UPDATABLE: '시작했거나 취소된 회차는 바꿀 수 없어요',
  MEETING_CANCEL: '회차 취소하기',
  MEETING_CANCEL_ALERT_TITLE: (meetingNo: number) => `${meetingNo}회차를 취소할까요?`,
  MEETING_CANCEL_ALERT_DESCRIPTION: (rsvpCount: number) => `응답한 ${rsvpCount}명에게 알림이 가요.`,
  BACK: '돌아가기',
  MEETING_CANCEL_CONFIRM: '취소하기',
  MEETING_CANCELLED: (meetingNo: number) => `${meetingNo}회차를 취소했어요`,
  MEETING_CANCEL_FAILED: '회차를 취소하지 못했어요. 다시 시도해 주세요',
} as const;
