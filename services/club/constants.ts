import type { ClubVisibility, MeetingMethod, RepeatType } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const CLUB_API = {
  CLUBS: '/v1/clubs',
  DETAIL: (clubId: number) => `/v1/clubs/${clubId}`,
  MY_PARTICIPATION: '/v1/clubs/me/participation',
  REGIONS: '/v1/clubs/regions',
  REGULAR_SCHEDULE_NEXT_DTS: '/v1/clubs/regular-schedules/next-dts',
} as const;

export const CLUB_ERROR_CODE = {
  PARTICIPATING_CLUB_COUNT_EXCEEDED: '200001',
  CLUB_IMAGE_FILE_INVALID: '200002',
  CLUB_NOT_FOUND: '200003',
} as const;

// 900004 의 errors[].field 별 칸 문구다. 서버 reason 은 화면에 쓰지 않는다. regularSchedule 은 defaultPlace 를 뺀 regularSchedule.* 를 모두 받는다
export const CLUB_FIELD_ERROR_MESSAGE = {
  clubName: '2~20자로 입력해 주세요',
  introduction: '어떤 모임인지 20자 이상 적어 주세요',
  sidoName: '모임 지역을 골라 주세요',
  sigunguName: '모임 지역을 골라 주세요',
  maxMemberCount: '2~50명 사이로 정해 주세요',
  regularSchedule: '요일과 시간을 정해 주세요',
  openChatUri: '오픈채팅 링크를 확인해 주세요',
} as const;

export type ClubFieldErrorKey = keyof typeof CLUB_FIELD_ERROR_MESSAGE;

export type ClubFieldErrorMessages = Partial<Record<ClubFieldErrorKey, string>>;

// 모임 만들기·모임 홈·찾기가 같은 값을 같은 이름으로 그려야 하므로 값별 표시 이름은 여기에만 둔다
export const CLUB_VISIBILITY_TEXT: Readonly<Record<ClubVisibility, string>> = {
  PUBLIC: '공개',
  PRIVATE: '비공개',
};

export const MEETING_METHOD_TEXT: Readonly<Record<MeetingMethod, string>> = {
  OFFLINE: '오프라인',
  ONLINE: '온라인',
  BOTH: '둘 다',
};

export const REPEAT_TYPE_TEXT: Readonly<Record<RepeatType, string>> = {
  WEEKLY: '매주',
  BIWEEKLY: '격주',
  MONTHLY_NTH_WEEKDAY: '매월',
};

// 같은 번호의 대표·커버가 짝이다. 앱도 같은 순서를 써야 하는 공개 대응이라 번호를 바꾸지 않는다
export const DEFAULT_IMAGE_COUNT = 8;

export const DEFAULT_IMAGE_SRC: Readonly<Record<number, { representativeImage: string; coverImage: string }>> = {
  1: { representativeImage: '/design/club-default/thumbnail-01.png', coverImage: '/design/club-default/cover-01.png' },
  2: { representativeImage: '/design/club-default/thumbnail-02.png', coverImage: '/design/club-default/cover-02.png' },
  3: { representativeImage: '/design/club-default/thumbnail-03.png', coverImage: '/design/club-default/cover-03.png' },
  4: { representativeImage: '/design/club-default/thumbnail-04.png', coverImage: '/design/club-default/cover-04.png' },
  5: { representativeImage: '/design/club-default/thumbnail-05.png', coverImage: '/design/club-default/cover-05.png' },
  6: { representativeImage: '/design/club-default/thumbnail-06.png', coverImage: '/design/club-default/cover-06.png' },
  7: { representativeImage: '/design/club-default/thumbnail-07.png', coverImage: '/design/club-default/cover-07.png' },
  8: { representativeImage: '/design/club-default/thumbnail-08.png', coverImage: '/design/club-default/cover-08.png' },
};
