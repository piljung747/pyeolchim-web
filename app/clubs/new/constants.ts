import {
  CLUB_VISIBILITY_TEXT,
  DAY_OF_WEEK_TEXT,
  INTRODUCTION_MAX_LENGTH,
  MEETING_METHOD_TEXT,
  REPEAT_TYPE_TEXT,
  WEEK_OF_MONTH_TEXT,
  type ClubImageFieldKey,
  type ClubType,
  type ClubVisibility,
  type DayOfWeek,
  type MeetingMethod,
  type RepeatType,
} from '@/services/club';
import {
  COVER_IMAGE_RATIO,
  MAX_COVER_IMAGE_LONG_SIDE_PX,
  MAX_REPRESENTATIVE_IMAGE_LONG_SIDE_PX,
  MIN_COVER_IMAGE_LONG_SIDE_PX,
  MIN_REPRESENTATIVE_IMAGE_LONG_SIDE_PX,
  REPRESENTATIVE_IMAGE_RATIO,
  type FilePurpose,
} from '@/services/file';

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
  REPRESENTATIVE_IMAGE: '대표 이미지',
  COVER_IMAGE: '커버 이미지',
  CHANGE_IMAGE: '바꾸기',
  IMAGE_HELP_FIRST: '고르지 않으면 기본 이미지로 만들어져요.',
  IMAGE_HELP_SECOND: '나중에 모임 설정에서 바꿀 수 있어요',
  IMAGE_UPLOAD_FAILED: '사진을 올리지 못했어요. 다시 골라 주세요',
  INTRODUCTION_LABEL: '소개',
  INTRODUCTION_PLACEHOLDER: '어떤 책을, 어떤 분위기로 읽는지 적어 주세요',
  INTRODUCTION_LENGTH: (length: number) =>
    `${length.toLocaleString('ko-KR')} / ${INTRODUCTION_MAX_LENGTH.toLocaleString('ko-KR')}`,
  MEETING_METHOD_LEGEND: '주로 어떻게 만나나요?',
  REGION_LABEL: '지역',
  SIDO_PLACEHOLDER: '시·도',
  SIGUNGU_PLACEHOLDER: '구·군',
  REGULAR_SCHEDULE_LEGEND: '정기 일정 (선택)',
  WEEK_OF_MONTH_PLACEHOLDER: '몇 번째',
  DAY_OF_WEEK_PLACEHOLDER: '요일',
  START_TM_PLACEHOLDER: '시작 시간',
  END_TM_PLACEHOLDER: '끝 시간',
  NEXT_DT_LABEL: '다음 날짜',
  NEXT_DT: (month: number, day: number, dayOfWeekShortLabel: string) =>
    `${month}월 ${day}일 (${dayOfWeekShortLabel})`,
  DEFAULT_PLACE_LABEL: '장소 기본값',
  DEFAULT_PLACE_PLACEHOLDER: '장소 기본값 · 예: 합정역 카페 ○○ 2층',
  DEFAULT_PLACE_HELP: '정해 두면 모임이 끝날 때마다 다음 회차를 미리 준비해 둬요',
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

export const CLUB_IMAGE_DIALOG_TEXT = {
  TAB_DEFAULT_IMAGE: '기본 이미지',
  TAB_UPLOAD: '올리기',
  CLOSE: '닫기',
  DEFAULT_IMAGE_OPTION: (defaultImageId: number) => `기본 ${defaultImageId}`,
  CURRENT_DEFAULT_IMAGE: (defaultImageId: number) => `지금 쓰는 이미지: 기본 ${defaultImageId}`,
  CURRENT_UPLOADED_IMAGE: '지금 쓰는 이미지: 올린 사진',
  COVER_PREVIEW_LABEL: '미리보기 · 모임 머리',
  COVER_PREVIEW_CAPTION: '커버 1440×420 (모임 머리와 같은 비율로 보여요)',
  REPRESENTATIVE_PREVIEW_LABEL: '미리보기 · 찾기 카드',
  REPRESENTATIVE_PREVIEW_CAPTION: '대표 1:1',
  CLUB_NAME_FALLBACK: '모임 이름',
  DROP_GUIDE: '사진을 끌어다 놓거나 골라 주세요',
  SELECT_FILE: '파일 고르기',
  FILE_INPUT_LABEL: '사진 파일',
  CROP_GUIDE: '끌어서 위치를 맞춰 주세요',
  ZOOM_LABEL: '확대',
  ZOOM_VALUE: (zoomPercent: number) => `${zoomPercent}%`,
  FILE_INVALID: '10MB 이하 JPG · PNG · HEIC 사진을 골라 주세요',
  SMALL_IMAGE: '사진이 작아 흐리게 보일 수 있어요',
  FACE_GUIDE: '이 모임을 보는 사람에게 보여요. 얼굴이 나온 사진은 피해 주세요',
  CANCEL: '취소',
  SAVE: '저장',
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

export const NO_REGULAR_SCHEDULE = 'NONE';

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

export const REPEAT_TYPE_OPTION_LIST: readonly { value: RepeatType | typeof NO_REGULAR_SCHEDULE; label: string }[] = [
  { value: NO_REGULAR_SCHEDULE, label: '정하지 않음' },
  { value: 'WEEKLY', label: REPEAT_TYPE_TEXT.WEEKLY },
  { value: 'BIWEEKLY', label: REPEAT_TYPE_TEXT.BIWEEKLY },
  { value: 'MONTHLY_NTH_WEEKDAY', label: REPEAT_TYPE_TEXT.MONTHLY_NTH_WEEKDAY },
];

export const DAY_OF_WEEK_OPTION_LIST: readonly { value: DayOfWeek; label: string; shortLabel: string }[] = [
  { value: 'MONDAY', label: DAY_OF_WEEK_TEXT.MONDAY, shortLabel: '월' },
  { value: 'TUESDAY', label: DAY_OF_WEEK_TEXT.TUESDAY, shortLabel: '화' },
  { value: 'WEDNESDAY', label: DAY_OF_WEEK_TEXT.WEDNESDAY, shortLabel: '수' },
  { value: 'THURSDAY', label: DAY_OF_WEEK_TEXT.THURSDAY, shortLabel: '목' },
  { value: 'FRIDAY', label: DAY_OF_WEEK_TEXT.FRIDAY, shortLabel: '금' },
  { value: 'SATURDAY', label: DAY_OF_WEEK_TEXT.SATURDAY, shortLabel: '토' },
  { value: 'SUNDAY', label: DAY_OF_WEEK_TEXT.SUNDAY, shortLabel: '일' },
];

export const WEEK_OF_MONTH_OPTION_LIST: readonly { value: number; label: string }[] = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: WEEK_OF_MONTH_TEXT[value] ?? '',
}));

export const ZOOM_PERCENT = { MIN: 100, MAX: 200, STEP: 5 } as const;

// 자르기 영역과 틀은 웹 크기다. 375 폭에서는 같은 비율로 줄여 그린다
export const CROP_AREA = { width: 592, height: 300 } as const;

export const CROP_FRAME = {
  coverImage: { x: 32, y: 65, width: 528, height: 154 },
  representativeImage: { x: 186, y: 32, width: 220, height: 220 },
} as const;

export const CLUB_IMAGE_FIELD_KEY_LIST: readonly ClubImageFieldKey[] = ['representativeImage', 'coverImage'];

export const CLUB_IMAGE_FIELD_RULE: Readonly<
  Record<
    ClubImageFieldKey,
    {
      filePurpose: FilePurpose;
      ratio: { width: number; height: number };
      maxLongSidePx: number;
      minLongSidePx: number;
    }
  >
> = {
  representativeImage: {
    filePurpose: 'CLUB_REPRESENTATIVE_IMAGE',
    ratio: REPRESENTATIVE_IMAGE_RATIO,
    maxLongSidePx: MAX_REPRESENTATIVE_IMAGE_LONG_SIDE_PX,
    minLongSidePx: MIN_REPRESENTATIVE_IMAGE_LONG_SIDE_PX,
  },
  coverImage: {
    filePurpose: 'CLUB_COVER_IMAGE',
    ratio: COVER_IMAGE_RATIO,
    maxLongSidePx: MAX_COVER_IMAGE_LONG_SIDE_PX,
    minLongSidePx: MIN_COVER_IMAGE_LONG_SIDE_PX,
  },
};
