import type { ClubMemberRole, ClubType, ClubVisibility, DayOfWeek, MeetingMethod, RepeatType } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const CLUB_API = {
  CLUBS: '/v1/clubs',
  DETAIL: (clubId: number) => `/v1/clubs/${clubId}`,
  MY_PARTICIPATION: '/v1/clubs/me/participation',
  MY_CLUBS: '/v1/clubs/me',
  REGIONS: '/v1/clubs/regions',
  REGULAR_SCHEDULE_NEXT_DTS: '/v1/clubs/regular-schedules/next-dts',
  PUBLIC_INVITE: (inviteLinkToken: string) => `/v1/clubs/public/invite-links/${inviteLinkToken}`,
  INVITE: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}`,
  INVITE_JOIN: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}/join`,
  INVITE_CODE_CONFIRM: '/v1/clubs/invite-codes/confirm',
  INVITE_CODE_JOIN: '/v1/clubs/invite-codes/join',
  INVITE_LINK: (clubId: number) => `/v1/clubs/${clubId}/invite-link`,
  INVITE_CODES: (clubId: number) => `/v1/clubs/${clubId}/invite-codes`,
  INVITE_CODE_CANCEL: (clubId: number, inviteCodeId: number) =>
    `/v1/clubs/${clubId}/invite-codes/${inviteCodeId}/cancel`,
} as const;

export const CLUB_ERROR_CODE = {
  PARTICIPATING_CLUB_COUNT_EXCEEDED: '200001',
  CLUB_IMAGE_FILE_INVALID: '200002',
  CLUB_NOT_FOUND: '200003',
  INVITE_LINK_NOT_FOUND: '200004',
  INVITE_CODE_NOT_FOUND: '200005',
  INVITE_CODE_USED: '200006',
  INVITE_CODE_EXPIRED: '200007',
  INVITE_CODE_CANCELLED: '200008',
  INVITE_CODE_LOCKED: '200009',
  UNUSED_INVITE_CODE_COUNT_EXCEEDED: '200010',
  CLUB_MEMBER_COUNT_EXCEEDED: '200011',
  CLUB_MEMBER_ALREADY_EXISTS: '200012',
  JOIN_APPROVAL_REQUIRED: '200013',
} as const;

// 코드로 참여 대화상자와 초대 코드 페이지가 같은 코드에 같은 문구를 보여야 하므로 여기에만 둔다
export const CLUB_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  [CLUB_ERROR_CODE.INVITE_CODE_NOT_FOUND]: '코드를 다시 확인해 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_USED]: '이미 사용된 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_EXPIRED]: '기간이 지난 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_CANCELLED]: '취소된 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_LOCKED]: '10분 뒤에 다시 입력해 주세요',
};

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

export const CLUB_MEMBER_ROLE_TEXT: Readonly<Record<ClubMemberRole, string>> = {
  LEADER: '모임장',
  MEMBER: '모임원',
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

export const DAY_OF_WEEK_TEXT: Readonly<Record<DayOfWeek, string>> = {
  MONDAY: '월요일',
  TUESDAY: '화요일',
  WEDNESDAY: '수요일',
  THURSDAY: '목요일',
  FRIDAY: '금요일',
  SATURDAY: '토요일',
  SUNDAY: '일요일',
};

export const CLUB_TYPE_TEXT: Readonly<Record<ClubType, string>> = {
  REGULAR: '정기',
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
