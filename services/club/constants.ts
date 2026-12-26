import type {
  ClubMemberRole,
  ClubSearchRequest,
  ClubType,
  ClubVisibility,
  DayOfWeek,
  MeetingMethod,
  MeetingStat,
  RecruitStat,
  RepeatType,
  RsvpStat,
} from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const CLUB_API = {
  CLUBS: '/v1/clubs',
  DETAIL: (clubId: number) => `/v1/clubs/${clubId}`,
  MY_PARTICIPATION: '/v1/clubs/me/participation',
  MY_CLUBS: '/v1/clubs/me',
  REGIONS: '/v1/clubs/public/regions',
  PUBLIC_SEARCH: '/v1/clubs/public/search',
  SEARCH: '/v1/clubs/search',
  PUBLIC_INTRODUCTION: (clubId: number) => `/v1/clubs/public/${clubId}/introduction`,
  INTRODUCTION: (clubId: number) => `/v1/clubs/${clubId}/introduction`,
  JOIN_REQUESTS: (clubId: number) => `/v1/clubs/${clubId}/join-requests`,
  INVITE_JOIN_REQUESTS: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}/join-requests`,
  MY_JOIN_REQUEST: (clubId: number) => `/v1/clubs/${clubId}/join-requests/me`,
  JOIN_REQUEST_APPROVE: (clubId: number, joinRequestId: number) =>
    `/v1/clubs/${clubId}/join-requests/${joinRequestId}/approve`,
  JOIN_REQUEST_REJECT: (clubId: number, joinRequestId: number) =>
    `/v1/clubs/${clubId}/join-requests/${joinRequestId}/reject`,
  MY_JOIN_REQUESTS: '/v1/clubs/me/join-requests',
  CLUB_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/members`,
  CLUB_MEMBER: (clubId: number, accountId: number) => `/v1/clubs/${clubId}/members/${accountId}`,
  CLUB_MEMBER_ROLE: (clubId: number, accountId: number) => `/v1/clubs/${clubId}/members/${accountId}/role`,
  LEADER_TRANSFER: (clubId: number, accountId: number) => `/v1/clubs/${clubId}/members/${accountId}/transfer-leader`,
  REMOVED_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/removed-members`,
  REMOVED_MEMBER_RELEASE: (clubId: number, removedMemberId: number) =>
    `/v1/clubs/${clubId}/removed-members/${removedMemberId}/release`,
  MY_CLUB_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/members/me`,
  CLUB_SETTING: (clubId: number) => `/v1/clubs/${clubId}/settings`,
  BASIC_INFO: (clubId: number) => `/v1/clubs/${clubId}/basic-info`,
  VISIBILITY: (clubId: number) => `/v1/clubs/${clubId}/visibility`,
  RECRUIT: (clubId: number) => `/v1/clubs/${clubId}/recruit`,
  CHAT_ENABLED: (clubId: number) => `/v1/clubs/${clubId}/chat-enabled`,
  OPEN_CHAT_URI: (clubId: number) => `/v1/clubs/${clubId}/open-chat-uri`,
  JOIN_SETTING: (clubId: number) => `/v1/clubs/${clubId}/join-setting`,
  REGULAR_SCHEDULE: (clubId: number) => `/v1/clubs/${clubId}/regular-schedule`,
  INVITE_LINK_REISSUE: (clubId: number) => `/v1/clubs/${clubId}/invite-link/reissue`,
  REPRESENTATIVE_IMAGE: (clubId: number) => `/v1/clubs/${clubId}/representative-image`,
  COVER_IMAGE: (clubId: number) => `/v1/clubs/${clubId}/cover-image`,
  CLUB_CLOSE: (clubId: number) => `/v1/clubs/${clubId}/close`,
  RECOMMENDED_CLUBS: '/v1/clubs/recommended',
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
  MEETING_FORM: (clubId: number) => `/v1/clubs/${clubId}/meetings/form`,
  MEETINGS: (clubId: number) => `/v1/clubs/${clubId}/meetings`,
  MEETING_COUNT: (clubId: number) => `/v1/clubs/${clubId}/meetings/count`,
  MEETING: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_CANCEL: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/cancel`,
  MEETING_RSVP_OPEN: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/open-rsvp`,
  MY_RSVP: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/me`,
  MEMBER_RSVP: (clubId: number, meetingId: number, accountId: number) =>
    `/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/${accountId}`,
  REMINDERS: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/reminders`,
  CLUB_HOME: (clubId: number) => `/v1/clubs/${clubId}/home`,
  MY_MEETINGS: '/v1/clubs/me/meetings',
  BOOKS: '/v1/clubs/books',
  ANNOUNCEMENTS: (clubId: number) => `/v1/clubs/${clubId}/announcements`,
  ANNOUNCEMENT: (clubId: number, announcementId: number) => `/v1/clubs/${clubId}/announcements/${announcementId}`,
  BOOKSHELF: (clubId: number) => `/v1/clubs/${clubId}/bookshelf`,
} as const;

// 표지 주소를 응답마다 외부에서 새로 찾는 조회라 회차 화면보다 뜸하게 다시 받는다
export const HOME_REFETCH_INTERVAL_MS = 4 * 60_000;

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
  CLUB_MEMBER_REQUIRED: '200014',
  MEETING_NOT_FOUND: '200015',
  ONE_TIME_CLUB_MEETING_ALREADY_EXISTS: '200016',
  MEETING_NOT_UPDATABLE: '200017',
  MAX_ATTENDEE_COUNT_BELOW_ATTENDEE_COUNT: '200018',
  BOOK_SEARCH_FAILED: '200019',
  MEETING_RSVP_NOT_OPEN: '200020',
  MEETING_RSVP_NOT_CLOSED: '200021',
  RSVP_REQ_SEQ_MISMATCH: '200022',
  ATTENDEE_COUNT_EXCEEDED: '200023',
  REMINDER_ALREADY_SENT: '200024',
  REMINDER_TARGET_EMPTY: '200025',
  RECRUIT_CLOSED: '200026',
  JOIN_REQUEST_ALREADY_EXISTS: '200028',
  JOIN_REQUEST_RECENTLY_REJECTED: '200029',
  PENDING_JOIN_REQUEST_COUNT_EXCEEDED: '200030',
  JOIN_REQUEST_ALREADY_APPROVED: '200031',
  JOIN_REQUEST_NOT_FOUND: '200032',
  JOIN_APPROVAL_NOT_REQUIRED: '200033',
  CLUB_MEMBER_NOT_FOUND: '200034',
  CLUB_MEMBER_ALREADY_LEFT: '200035',
  REMOVED_MEMBER_ALREADY_RELEASED: '200036',
  REMOVED_MEMBER_JOIN_BLOCKED: '200037',
  RECRUIT_CLOSED_BY_MANAGER: '200038',
  CLUB_CLOSED: '200039',
  MAX_MEMBER_COUNT_BELOW_OCCUPIED_COUNT: '200040',
  MEETING_NOT_ENDED: '200041',
  LEADER_LEAVE_NOT_ALLOWED: '200042',
  MEETING_NOT_PREPARING: '200043',
  RECORD_NOT_FOUND: '200044',
  RECORD_ALREADY_EXISTS: '200045',
  RECORD_PERMISSION_REQUIRED: '200046',
  MEETING_NOT_RECORDABLE: '200047',
  RECORD_QUESTION_ANSWER_EXISTS: '200048',
  RECORD_QUESTION_NOT_FOUND: '200049',
  RECORD_ANSWER_ALREADY_EXISTS: '200050',
  RECORD_ANSWER_NOT_FOUND: '200051',
  RECORD_COMMENT_NOT_FOUND: '200052',
  ANNOUNCEMENT_NOT_FOUND: '200053',
  VOTE_NOT_FOUND: '200054',
  VOTE_CANDIDATE_NOT_FOUND: '200055',
  VOTE_CLOSED: '200056',
  OPEN_VOTE_COUNT_EXCEEDED: '200057',
  VOTE_CANDIDATE_COUNT_EXCEEDED: '200058',
  VOTE_CANDIDATE_ALREADY_EXISTS: '200059',
  VOTE_CANDIDATE_BALLOT_EXISTS: '200060',
  VOTE_CANDIDATE_EMPTY: '200061',
  PHOTO_NOT_FOUND: '200062',
  PHOTO_COUNT_EXCEEDED: '200063',
  CHAT_DISABLED: '200064',
  CHAT_LEFT: '200065',
  CHAT_MESSAGE_NOT_FOUND: '200066',
  REPORT_ALREADY_EXISTS: '200067',
} as const;

// 신청 쓰기가 거부된 이유는 다시 받은 소개·초대 정보의 참여 가능 상태가 문구로 보이므로 화면은 팝업을 닫고 다시 받기만 한다
export const JOIN_REQUEST_REGISTER_REJECTED_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.CLUB_MEMBER_ALREADY_EXISTS,
  CLUB_ERROR_CODE.RECRUIT_CLOSED,
  CLUB_ERROR_CODE.RECRUIT_CLOSED_BY_MANAGER,
  CLUB_ERROR_CODE.REMOVED_MEMBER_JOIN_BLOCKED,
  CLUB_ERROR_CODE.JOIN_REQUEST_RECENTLY_REJECTED,
  CLUB_ERROR_CODE.PENDING_JOIN_REQUEST_COUNT_EXCEEDED,
  CLUB_ERROR_CODE.PARTICIPATING_CLUB_COUNT_EXCEEDED,
  CLUB_ERROR_CODE.JOIN_APPROVAL_NOT_REQUIRED,
];

// 기본값은 서버 기본값과 같다. 화면 주소에는 싣지 않고, 조회 요청은 이 값을 채운 모양 하나로 보내 캐시 항목이 갈리지 않게 한다
export const DEFAULT_CLUB_SEARCH_REQUEST = {
  online: false,
  recruitOpenOnly: true,
  clubSort: 'NEXT_MEETING',
  page: 1,
} as const satisfies ClubSearchRequest;

export const CLUB_CLOSED_MESSAGE = '끝난 모임이에요';

// 코드로 참여 대화상자와 초대 코드 페이지가 같은 코드에 같은 문구를 보여야 하므로 여기에만 둔다
export const CLUB_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  [CLUB_ERROR_CODE.INVITE_CODE_NOT_FOUND]: '코드를 다시 확인해 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_USED]: '이미 사용된 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_EXPIRED]: '기간이 지난 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_CANCELLED]: '취소된 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  [CLUB_ERROR_CODE.INVITE_CODE_LOCKED]: '10분 뒤에 다시 입력해 주세요',
  [CLUB_ERROR_CODE.MEETING_RSVP_NOT_OPEN]: '응답이 마감됐어요. 바꾸려면 모임 관리자에게 알려 주세요',
  [CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH]: '응답이 그사이 바뀌었어요. 다시 골라 주세요',
  [CLUB_ERROR_CODE.ATTENDEE_COUNT_EXCEEDED]: '정원이 찼어요',
  [CLUB_ERROR_CODE.CLUB_CLOSED]: CLUB_CLOSED_MESSAGE,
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

// 회차 칸 문구다. 한 칸에 규칙별로 문구가 갈려서 칸이 아니라 규칙으로 고른다
export const MEETING_FIELD_ERROR_MESSAGE = {
  BOOK_REQUIRED: '함께 읽을 책을 정해 주세요',
  PAST_DTM: '지난 시간은 고를 수 없어요',
  END_DTM_NOT_AFTER_START: '끝 시간은 시작 뒤로 정해 주세요',
  RSVP_DEADLINE_NOT_BEFORE_START: '모임 시작 전으로 정해 주세요',
  PLACE_REQUIRED: '장소를 입력해 주세요',
  ONLINE_URI_INVALID: '링크 주소를 확인해 주세요',
  BLANK: '내용을 입력해 주세요',
  MAX_ATTENDEE_COUNT_OUT_OF_RANGE: (maxMemberCount: number) => `모임 정원 ${maxMemberCount}명 안에서 정해 주세요`,
  MAX_ATTENDEE_COUNT_BELOW_ATTENDEE_COUNT: (attendeeCount: number) =>
    `참석자 ${attendeeCount}명보다 작게 정할 수 없어요`,
} as const;

export const ANNOUNCEMENT_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  [CLUB_ERROR_CODE.CLUB_CLOSED]: CLUB_CLOSED_MESSAGE,
  [CLUB_ERROR_CODE.ANNOUNCEMENT_NOT_FOUND]: '지워진 공지예요',
};

export const ANNOUNCEMENT_FIELD_ERROR_MESSAGE = {
  BLANK: '내용을 입력해 주세요',
  MAX_LENGTH_EXCEEDED: (maxLength: number) => `${maxLength.toLocaleString('ko-KR')}자까지 쓸 수 있어요`,
} as const;

export const MAX_MEMBER_COUNT_BELOW_OCCUPIED_COUNT_MESSAGE: Readonly<
  Record<ClubType, (occupiedCount: number) => string>
> = {
  REGULAR: (occupiedCount) => `모임원 ${occupiedCount}명보다 작게 정할 수 없어요`,
  ONE_TIME: MEETING_FIELD_ERROR_MESSAGE.MAX_ATTENDEE_COUNT_BELOW_ATTENDEE_COUNT,
};

// 서버 errors[].field 와 같은 이름이다
export type MeetingFieldErrorKey =
  | 'bookTitle'
  | 'startDtm'
  | 'endDtm'
  | 'rsvpDeadlineDtm'
  | 'place'
  | 'onlineUri'
  | 'maxAttendeeCount';

export type MeetingFieldErrorMessages = Partial<Record<MeetingFieldErrorKey, string>>;

// 모임 만들기·모임 홈·찾기가 같은 값을 같은 이름으로 그려야 하므로 값별 표시 이름은 여기에만 둔다
export const CLUB_VISIBILITY_TEXT: Readonly<Record<ClubVisibility, string>> = {
  PUBLIC: '공개',
  PRIVATE: '비공개',
};

export const CLUB_MEMBER_ROLE_TEXT: Readonly<Record<ClubMemberRole, string>> = {
  LEADER: '모임장',
  SUB_LEADER: '부모임장',
  MEMBER: '모임원',
};

// 탈퇴한 사람의 닉네임은 null 로 온다. 서버가 알림 문구에 쓰는 글자와 같아야 한다
export const WITHDRAWN_MEMBER_NICKNAME = '탈퇴한 모임원';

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

// 서버는 5 를 그 달의 마지막 요일로 센다(다섯째가 없는 달도 있다)
export const WEEK_OF_MONTH_TEXT: Readonly<Partial<Record<number, string>>> = {
  1: '첫째',
  2: '둘째',
  3: '셋째',
  4: '넷째',
  5: '마지막',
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
  ONE_TIME: '한 번',
};

export const RECRUIT_STAT_TEXT: Readonly<Record<RecruitStat, string>> = {
  OPEN: '모집 중',
  CLOSED: '모집 마감',
};

export const MEETING_STAT_TEXT: Readonly<Record<MeetingStat, string>> = {
  PREPARING: '준비 중',
  RSVP_OPEN: '응답 받는 중',
  RSVP_CLOSED: '응답 마감',
  RECORD_OPEN: '기록 받는 중',
  PAST: '지난 회차',
  CANCELLED: '취소됨',
};

export const RSVP_STAT_TEXT: Readonly<Record<RsvpStat, string>> = {
  ATTENDING: '참석',
  WAITING: '대기',
  ABSENT: '불참',
  NO_RSVP: '미응답',
};

export const RSVP_OPTION_TEXT = {
  WAITING: '대기 신청',
  ATTENDING_AGAIN: '다시 참석',
  ABSENT_UPDATE: '불참으로 바꾸기',
} as const;

export const RSVP_UPDATED_MESSAGE: Readonly<Record<Exclude<RsvpStat, 'NO_RSVP'>, string>> = {
  ATTENDING: '참석으로 응답했어요',
  WAITING: '대기로 응답했어요. 자리가 나면 참석으로 바뀌어요',
  ABSENT: '불참으로 응답했어요',
};

export const EMPTY_BOOK_IMAGE_SRC = '/design/illust-empty-book.svg';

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
