import {
  CLUB_VISIBILITY_TEXT,
  INTRODUCTION_MAX_LENGTH,
  MEETING_METHOD_TEXT,
  toClubNameWithObjectParticle,
  type ClubVisibility,
  type MeetingMethod,
} from '@/services/club';

export const CLUB_SETTING_TEXT = {
  SAVE: '저장',
  SAVED: '저장했어요',
  CHANGE: '바꾸기',
  CANCEL: '취소',

  BASIC_INFO_TITLE: '기본 정보',
  CLUB_IMAGE_TITLE: '모임 이미지',
  REPRESENTATIVE_IMAGE_RATIO: '대표 1:1',
  COVER_IMAGE_RATIO: '커버 24:7',
  CLUB_NAME_LABEL: '모임 이름',
  CLUB_NAME_PLACEHOLDER: '예: 수요일 밤 책수다',
  INTRODUCTION_LABEL: '소개',
  INTRODUCTION_PLACEHOLDER: '어떤 책을, 어떤 분위기로 읽는지 적어 주세요',
  INTRODUCTION_LENGTH: (length: number) =>
    `${length.toLocaleString('ko-KR')} / ${INTRODUCTION_MAX_LENGTH.toLocaleString('ko-KR')}`,
  MEETING_METHOD_LABEL: '만나는 방식',
  MAX_MEMBER_COUNT_LABEL: '모임 정원',
  MAX_MEMBER_COUNT_HELP: '2~50명',
  REGION_LABEL: '지역',
  SIDO_PLACEHOLDER: '시·도',
  SIGUNGU_PLACEHOLDER: '구·군',

  CHAT_TITLE: '모임 채팅',
  CHAT_ENABLED_TITLE: '채팅 켜기',
  CHAT_ENABLED_DESCRIPTION: '모임원끼리 펼침 안에서 이야기해요',
  CHAT_ENABLED_HELP: '끄면 오픈채팅 링크 (선택) 칸이 나타나요',
  CHAT_ON: '모임 채팅을 켰어요',
  OPEN_CHAT_URI_LABEL: '오픈채팅 링크 (선택)',
  OPEN_CHAT_URI_PLACEHOLDER: 'https://open.kakao.com/…',
  OPEN_CHAT_URI_HELP: '모임원에게만 보여요',

  VISIBILITY_TITLE: '공개 설정',
  BASIC_INFO_SAVE_REQUIRED: '소개와 지역을 먼저 저장해 주세요',
  RECRUIT_TITLE: '모집',
  RECRUIT_OPEN_GUIDE: "찾기에 '모집 중'으로 나와요",
  RECRUIT_CLOSED_GUIDE: "찾기에 '모집 마감'으로 나와요",
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요',
  RECRUIT_CLOSE: '모집 닫기',
  RECRUIT_REOPEN: '모집 다시 열기',
  RECRUIT_CLOSED: '모집을 닫았어요',
  RECRUIT_REOPENED: '모집을 다시 열었어요',

  REGULAR_SCHEDULE_TITLE: '정기 일정',
  REGULAR_SCHEDULE_EMPTY: '정하지 않음',
  REGULAR_SCHEDULE_DELETE: '정기 일정 끝내기',

  JOIN_SETTING_TITLE: '가입',
  JOIN_APPROVAL_TITLE: '가입 승인',
  JOIN_APPROVAL_PUBLIC_DESCRIPTION: '공개 모임은 모임 관리자가 승인해야 참여돼요',
  JOIN_APPROVAL_PRIVATE_DESCRIPTION: '켜면 모임 관리자가 승인해야 모임원이 돼요',
  JOIN_QUESTION_LABEL: '신청 질문',
  JOIN_QUESTION_PLACEHOLDER: '예: 최근 재밌게 읽은 책은?',
  INVITE_LINK_TITLE: '초대 링크',
  INVITE_LINK_COPY: '복사',
  INVITE_LINK_REISSUE: '새로 만들기',
  INVITE_CODE_TITLE: '초대 코드',
  UNUSED_INVITE_CODE_COUNT: (count: number) => `쓰지 않은 코드 ${count}개`,
  UNUSED_INVITE_CODE_COUNT_WITH_GUIDE: (count: number) =>
    `쓰지 않은 코드 ${count}개 · 코드로 온 사람은 승인 없이 바로 들어와요`,
  INVITE_CODE_REGISTER: '코드 만들기',
  INVITE_CODE_MANAGE: '코드 관리',

  DANGER_TITLE: '위험 구역',
  CLUB_CLOSE: '모임 끝내기',
  CLUB_CLOSE_DESCRIPTION: '찾기에서 빠지고 새 회차를 열 수 없어요. 기록은 그대로 남아요.',
  MEETING_NOT_ENDED: '진행 중인 회차가 끝난 뒤 끝낼 수 있어요',
  CLUB_DELETE: '모임 삭제',
  CLUB_DELETE_DESCRIPTION: '회차와 기록이 모두 지워지고 되돌릴 수 없어요.',
  CLUB_LEAVE: '모임 나가기',
  LEADER_LEAVE_DESCRIPTION: '모임장을 넘긴 뒤 나갈 수 있어요',
  CLUB_LEAVE_DESCRIPTION: '남긴 기록은 그대로 있어요',
  CLUB_MEMBERS_LINK: '모임원 관리로',
} as const;

export const CLUB_DELETE_ALERT_TEXT = {
  TITLE: (clubName: string) => `${toClubNameWithObjectParticle(clubName)} 삭제할까요?`,
  DESCRIPTION: '회차와 기록이 모두 지워지고 되돌릴 수 없어요.',
  CONFIRM: '삭제하기',
  DELETED: '모임을 삭제했어요',
} as const;

export const CLUB_PRIVATE_ALERT_TEXT = {
  TITLE: '비공개로 바꿀까요?',
  DESCRIPTION: (pendingJoinRequestCount: number) =>
    pendingJoinRequestCount > 0
      ? `찾기에서 빠지고, 기다리는 신청 ${pendingJoinRequestCount}건은 취소돼요.`
      : '찾기에서 빠져요.',
  CONFIRM: '바꾸기',
  UPDATED: '비공개로 바꿨어요',
} as const;

// 설명의 줄바꿈은 알럿이 그대로 그린다
export const CLUB_CLOSE_ALERT_TEXT = {
  TITLE: '모임을 끝낼까요?',
  DESCRIPTION: '찾기에서 빠지고 새 회차를 열 수 없어요.\n기록은 그대로 남아요.',
  CONFIRM: '끝내기',
  CLOSED: '모임을 끝냈어요',
} as const;

export const INVITE_LINK_REISSUE_ALERT_TEXT = {
  TITLE: '초대 링크를 새로 만들까요?',
  DESCRIPTION: '이전 링크로는 더 이상 들어올 수 없어요.\n만들어 둔 초대 코드는 그대로 쓸 수 있어요.',
  CONFIRM: '새로 만들기',
  REISSUED: '새 초대 링크를 만들었어요',
} as const;

export const CHAT_OFF_ALERT_TEXT = {
  TITLE: '모임 채팅을 끌까요?',
  DESCRIPTION: '모임원 모두 채팅을 볼 수 없고,\n30일이 지나면 대화가 지워져요.',
  CONFIRM: '끄기',
  CHAT_OFF: '모임 채팅을 껐어요',
} as const;

export const REGULAR_SCHEDULE_DELETE_ALERT_TEXT = {
  TITLE: '정기 일정을 끝낼까요?',
  DESCRIPTION: '준비 중인 회차도 함께 지워져요.',
  CONFIRM: '끝내기',
  DELETED: '정기 일정을 끝냈어요',
} as const;

export const MEETING_METHOD_OPTION_LIST: readonly { value: MeetingMethod; label: string }[] = [
  { value: 'OFFLINE', label: MEETING_METHOD_TEXT.OFFLINE },
  { value: 'ONLINE', label: MEETING_METHOD_TEXT.ONLINE },
  { value: 'BOTH', label: MEETING_METHOD_TEXT.BOTH },
];

export const VISIBILITY_OPTION_LIST: readonly { value: ClubVisibility; label: string }[] = [
  { value: 'PUBLIC', label: CLUB_VISIBILITY_TEXT.PUBLIC },
  { value: 'PRIVATE', label: CLUB_VISIBILITY_TEXT.PRIVATE },
];
