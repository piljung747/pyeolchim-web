import {
  DAY_OF_WEEK_TEXT,
  JOIN_ANSWER_MAX_LENGTH,
  REPEAT_TYPE_TEXT,
  WEEK_OF_MONTH_TEXT,
  type ClubImageFieldKey,
  type DayOfWeek,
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

export const CLUB_IMAGE_FIELD_TEXT: Readonly<Record<ClubImageFieldKey, string>> = {
  representativeImage: '대표 이미지',
  coverImage: '커버 이미지',
};

export const CLUB_IMAGE_UPDATED_MESSAGE: Readonly<Record<ClubImageFieldKey, string>> = {
  representativeImage: '대표 이미지를 바꿨어요',
  coverImage: '커버 이미지를 바꿨어요',
};

export { CLUB_CLOSED_MESSAGE } from '@/services/club';

export const CLUB_IMAGE_DIALOG_TEXT = {
  TAB_DEFAULT_IMAGE: '기본 이미지',
  TAB_PHOTO: '사진첩에서',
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
  PHOTO_SELECT: '사진 고르기',
  PHOTO_SPINNER_LABEL: '불러오는 중',
  PHOTO_EMPTY: '사진첩에 사진이 없어요',
  CROP_GUIDE: '끌어서 위치를 맞춰 주세요',
  ZOOM_LABEL: '확대',
  ZOOM_VALUE: (zoomPercent: number) => `${zoomPercent}%`,
  FILE_INVALID: '10MB 이하 JPG · PNG · HEIC 사진을 골라 주세요',
  IMAGE_UPLOAD_FAILED: '사진을 올리지 못했어요. 다시 골라 주세요',
  SMALL_IMAGE: '사진이 작아 흐리게 보일 수 있어요',
  FACE_GUIDE: '이 모임을 보는 사람에게 보여요. 얼굴이 나온 사진은 피해 주세요',
  CANCEL: '취소',
  SAVE: '저장',
} as const;

export const ZOOM_PERCENT = { MIN: 100, MAX: 200, STEP: 5 } as const;

// 자르기 영역과 틀은 웹 크기다. 375 폭에서는 같은 비율로 줄여 그린다
export const CROP_AREA = { width: 592, height: 300 } as const;

export const CROP_FRAME = {
  coverImage: { x: 32, y: 65, width: 528, height: 154 },
  representativeImage: { x: 186, y: 32, width: 220, height: 220 },
} as const;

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

export const REGULAR_SCHEDULE_FIELDS_TEXT = {
  LEGEND: '정기 일정 (선택)',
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
} as const;

export const NO_REGULAR_SCHEDULE = 'NONE';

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
