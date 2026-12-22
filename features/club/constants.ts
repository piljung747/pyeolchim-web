import { JOIN_ANSWER_MAX_LENGTH } from '@/services/club';

// 코드는 모임원 자격을 주는 값이라 주소와 기록에 남지 않게, 코드를 넣은 화면에서 초대 페이지로 넘길 때 탭 저장소에 둔다
export const INVITE_STORAGE_KEY = {
  INVITE_CODE: 'invite.inviteCode',
} as const;

// 비로그인으로 [참여 신청] 을 누른 사람이 로그인하고 돌아왔을 때 신청 팝업을 열라는 표식 질의다
export const OPEN_JOIN_REQUEST_PARAM = 'openJoinRequest';

// 모임 소개·초대 페이지·내 모임이 같은 팝업과 알럿을 띄우므로 결과 토스트 문구도 여기에 함께 둔다
export const JOIN_REQUEST_DIALOG_TEXT = {
  TITLE: '참여 신청',
  QUESTION_LABEL: (leaderNickname: string) => `${leaderNickname}님의 질문`,
  ANSWER_PLACEHOLDER: '답을 적어 주세요',
  ANSWER_LENGTH: (length: number) => `${length} / ${JOIN_ANSWER_MAX_LENGTH}`,
  CONFIRM_GUIDE: '모임 관리자가 7일 안에 확인해요. 결과는 알림으로 알려 드려요.',
  ONE_TIME_GUIDE: (dtText: string) => `승인되면 ${dtText} 모임에 참석으로 응답돼요`,
  CANCEL: '취소',
  SUBMIT: '신청하기',
  SUBMITTED: '신청했어요. 승인되면 알려 드릴게요',
  CLUB_MEMBER_COUNT_EXCEEDED: '방금 모집이 마감됐어요',
} as const;

export const JOIN_REQUEST_CANCEL_ALERT_TEXT = {
  TITLE: '신청을 취소할까요?',
  DESCRIPTION: '다시 신청할 수 있어요.',
  BACK: '돌아가기',
  CONFIRM: '취소하기',
  CANCELLED: '신청을 취소했어요',
  ALREADY_APPROVED: '이미 승인됐어요',
} as const;

export const JOIN_REQUEST_SAFETY_NOTICE_TEXT = {
  MEETING_PLACE: '처음 만나는 자리는 공개된 장소에서 만나요.',
  REPORT: '불편한 일이 있으면 신고해 주세요.',
} as const;
