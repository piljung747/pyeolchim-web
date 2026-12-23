import {
  CLUB_VISIBILITY_TEXT,
  INTRODUCTION_MAX_LENGTH,
  MEETING_METHOD_TEXT,
  type ClubImageFieldKey,
  type ClubType,
  type ClubVisibility,
  type MeetingMethod,
} from '@/services/club';

import type { ClubRegisterFormState } from './types';

export const CLUB_REGISTER_TEXT = {
  TITLE: '모임 만들기',
  DESCRIPTION: '세 단계만 채우면 바로 모임원을 모을 수 있어요',
  STEP_BASIC: '기본 정보',
  STEP_MEETING: '만나는 방식',
  STEP_PARTICIPATION: '참여 설정',
  CLUB_TYPE_LEGEND: '어떤 모임인가요?',
  REGULAR_CLUB_TITLE: '정기 모임',
  REGULAR_CLUB_DESCRIPTION: '정해진 날 꾸준히 만나요',
  ONE_TIME_CLUB_TITLE: '한 번 모임',
  ONE_TIME_CLUB_DESCRIPTION: '한 권으로 한 번 만나요',
  VISIBILITY_LEGEND: '누가 들어오나요?',
  PUBLIC_DESCRIPTION: '찾기에 나오고 누구나 신청할 수 있어요',
  PRIVATE_DESCRIPTION: '초대 링크·코드로만 들어와요',
  CLUB_NAME_LABEL: '모임 이름',
  CLUB_NAME_PLACEHOLDER: '예: 수요일 밤 책수다',
  IMAGE_LABEL: '모임 이미지 (선택)',
  CHANGE_IMAGE: '바꾸기',
  IMAGE_HELP_FIRST: '고르지 않으면 기본 이미지로 만들어져요.',
  IMAGE_HELP_SECOND: '나중에 모임 설정에서 바꿀 수 있어요',
  INTRODUCTION_LABEL: '소개',
  INTRODUCTION_PLACEHOLDER: '어떤 책을, 어떤 분위기로 읽는지 적어 주세요',
  INTRODUCTION_LENGTH: (length: number) =>
    `${length.toLocaleString('ko-KR')} / ${INTRODUCTION_MAX_LENGTH.toLocaleString('ko-KR')}`,
  MEETING_METHOD_LEGEND: '주로 어떻게 만나나요?',
  REGION_LABEL: '지역',
  SIDO_PLACEHOLDER: '시·도',
  SIGUNGU_PLACEHOLDER: '구·군',
  MAX_MEMBER_COUNT_LABEL: '모임 정원',
  MAX_MEMBER_COUNT_UNIT: '명',
  MAX_MEMBER_COUNT_HELP: '2~50명',
  JOIN_APPROVAL_TITLE: '가입 승인',
  JOIN_APPROVAL_PUBLIC_DESCRIPTION: '공개 모임은 모임 관리자가 승인해야 참여돼요',
  JOIN_APPROVAL_PRIVATE_DESCRIPTION: '켜면 모임 관리자가 승인해야 모임원이 돼요',
  JOIN_APPROVAL_PUBLIC_HELP: '찾기 · 초대 링크로 온 신청은 승인해요. 초대 코드로 온 사람은 바로 들어와요',
  JOIN_QUESTION_LABEL: '신청 질문 (선택)',
  JOIN_QUESTION_PLACEHOLDER: '예: 최근 재밌게 읽은 책은?',
  CHAT_TITLE: '모임 채팅',
  CHAT_DESCRIPTION: '모임원끼리 펼침 안에서 이야기해요. 공개 모임은 켜는 게 기본이에요',
  CHAT_HELP: '끄면 오픈채팅 링크 (선택) 칸이 나타나요',
  OPEN_CHAT_URI_LABEL: '오픈채팅 링크 (선택)',
  OPEN_CHAT_URI_PLACEHOLDER: 'https://open.kakao.com/…',
  OPEN_CHAT_URI_HELP: '모임원에게만 보여요',
  CANCEL: '취소',
  SUBMIT: '모임 만들기',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: (maxParticipatingClubCount: number) =>
    `모임은 ${maxParticipatingClubCount}개까지 참여할 수 있어요`,
  REGISTER_FAILED: '모임을 만들지 못했어요. 다시 시도해 주세요',
} as const;

export const INITIAL_CLUB_REGISTER_FORM: ClubRegisterFormState = {
  clubType: 'REGULAR',
  visibility: 'PRIVATE',
  clubName: '',
  introduction: '',
  meetingMethod: 'OFFLINE',
  sidoName: null,
  sigunguName: null,
  maxMemberCount: '20',
  privateJoinApprovalEnabled: false,
  joinQuestion: '',
  chatEnabled: null,
  openChatUri: '',
  repeatType: null,
  dayOfWeek: null,
  weekOfMonth: null,
  startTm: null,
  endTm: null,
  defaultPlace: '',
};

export const CLUB_TYPE_OPTION_LIST: readonly { value: ClubType; title: string; description: string }[] = [
  {
    value: 'REGULAR',
    title: CLUB_REGISTER_TEXT.REGULAR_CLUB_TITLE,
    description: CLUB_REGISTER_TEXT.REGULAR_CLUB_DESCRIPTION,
  },
  {
    value: 'ONE_TIME',
    title: CLUB_REGISTER_TEXT.ONE_TIME_CLUB_TITLE,
    description: CLUB_REGISTER_TEXT.ONE_TIME_CLUB_DESCRIPTION,
  },
];

export const VISIBILITY_OPTION_LIST: readonly { value: ClubVisibility; title: string; description: string }[] = [
  { value: 'PUBLIC', title: CLUB_VISIBILITY_TEXT.PUBLIC, description: CLUB_REGISTER_TEXT.PUBLIC_DESCRIPTION },
  { value: 'PRIVATE', title: CLUB_VISIBILITY_TEXT.PRIVATE, description: CLUB_REGISTER_TEXT.PRIVATE_DESCRIPTION },
];

export const MEETING_METHOD_OPTION_LIST: readonly { value: MeetingMethod; label: string }[] = [
  { value: 'OFFLINE', label: MEETING_METHOD_TEXT.OFFLINE },
  { value: 'ONLINE', label: MEETING_METHOD_TEXT.ONLINE },
  { value: 'BOTH', label: MEETING_METHOD_TEXT.BOTH },
];

export const CLUB_IMAGE_FIELD_KEY_LIST: readonly ClubImageFieldKey[] = ['representativeImage', 'coverImage'];
