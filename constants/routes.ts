import type { SocialProviderSegment } from '@/services/auth/types';
import type { RecordType } from '@/services/record/types';
import type { TermsType } from '@/services/terms/types';

export interface VoteCandidateRouteParams {
  voteId: number;
  candidateId: number;
}

const toVoteCandidateQuery = (params?: VoteCandidateRouteParams): string =>
  params === undefined ? '' : `?voteId=${params.voteId}&candidateId=${params.candidateId}`;

export interface PhotosRouteParams {
  meetingId?: number;
  photoId?: number;
}

export interface ServiceNoticesRouteParams {
  page?: number;
  serviceNoticeId?: number;
}

const toRouteQuery = (params: PhotosRouteParams | ServiceNoticesRouteParams): string => {
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]]))
  ).toString();
  return query === '' ? '' : `?${query}`;
};

// 화면·링크는 경로 문자열 대신 여기를 쓰고, 새 라우트를 만들면 함께 등재한다
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  PASSWORD_RESET: '/password-reset',
  DASHBOARD: '/dashboard',
  SOCIAL_LOGIN_CALLBACK: (provider: SocialProviderSegment) => `/login/social/${provider}/callback`,
  CLUB_REGISTER: '/clubs/new',
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MY_CLUBS: '/clubs/me',
  MEETINGS: (clubId: number) => `/clubs/${clubId}/meetings`,
  // 투표 결과의 책으로 폼을 채울 때만 투표와 후보를 준다
  MEETING_REGISTER: (clubId: number, voteCandidate?: VoteCandidateRouteParams) =>
    `/clubs/${clubId}/meetings/new${toVoteCandidateQuery(voteCandidate)}`,
  MEETING: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_UPDATE: (clubId: number, meetingId: number, voteCandidate?: VoteCandidateRouteParams) =>
    `/clubs/${clubId}/meetings/${meetingId}/edit${toVoteCandidateQuery(voteCandidate)}`,
  MEETING_NOTE: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/note`,
  RECORD_REGISTER: (clubId: number, meetingId: number, recordType?: RecordType) =>
    `/clubs/${clubId}/meetings/${meetingId}/records/new${recordType === undefined ? '' : `?recordType=${recordType}`}`,
  RECORD: (clubId: number, recordId: number) => `/clubs/${clubId}/records/${recordId}`,
  RECORD_UPDATE: (clubId: number, recordId: number) => `/clubs/${clubId}/records/${recordId}/edit`,
  MY_RECORDS: '/records/me',
  READING_STATISTICS: (year?: number) =>
    `/records/me/reading-statistics${year === undefined ? '' : `?year=${year}`}`,
  BOOK_RECORD: (meetingId: number) => `/records/me/meetings/${meetingId}/book-record`,
  INVITE: (inviteLinkToken: string) => `/invite/${inviteLinkToken}`,
  INVITE_CODE: '/invite/code',
  NOTIFICATIONS: '/notifications',
  ACCOUNT: '/account',
  ACCOUNT_WITHDRAWAL: '/account/withdrawal',
  CLUB_SEARCH: '/search',
  CLUB_INTRODUCTION: (clubId: number) => `/introduction/${clubId}`,
  CLUB_MEMBERS: (clubId: number) => `/clubs/${clubId}/members`,
  CLUB_SETTING: (clubId: number) => `/clubs/${clubId}/settings`,
  CLUB_ANNOUNCEMENTS: (clubId: number) => `/clubs/${clubId}/announcements`,
  BOOKSHELF: (clubId: number) => `/clubs/${clubId}/bookshelf`,
  VOTES: (clubId: number) => `/clubs/${clubId}/votes`,
  VOTE: (clubId: number, voteId: number) => `/clubs/${clubId}/votes/${voteId}`,
  CHAT: (clubId: number) => `/clubs/${clubId}/chat`,
  MANAGER_CHAT: (clubId: number) => `/clubs/${clubId}/manager-chat`,
  // meetingId 는 그 회차의 묶음을, photoId 는 그 사진을 연다
  PHOTOS: (clubId: number, params: PhotosRouteParams = {}) => `/clubs/${clubId}/photos${toRouteQuery(params)}`,
  TERMS: (termsType?: TermsType) => `/terms${termsType === undefined ? '' : `?termsType=${termsType}`}`,
  // serviceNoticeId 는 그 공지가 있는 쪽을 열고 그 줄을 펼친다
  SERVICE_NOTICES: (params: ServiceNoticesRouteParams = {}) => `/service-notices${toRouteQuery(params)}`,
  INQUIRIES: '/inquiries',
  TEAM: '/team',
} as const;

// 동적 세그먼트가 붙는 라우트 묶음을 앞부분으로 가른다
export const ROUTE_PREFIX = {
  CLUB: '/clubs/',
  INVITE: '/invite/',
  CLUB_INTRODUCTION: '/introduction/',
  MY_RECORDS: '/records/me/',
} as const;

// 회차 상세는 768 미만에서 웹 헤더·푸터 대신 자기 상단 바를 쓴다. 만들기(new)·수정(edit) 주소는 걸리지 않는다
export const MEETING_ROUTE_PATTERN = /^\/clubs\/\d+\/meetings\/\d+$/;

// 회차 노트도 768 미만에서 자기 상단 바를 쓴다
export const MEETING_NOTE_ROUTE_PATTERN = /^\/clubs\/\d+\/meetings\/\d+\/note$/;

// 기록 쓰기·상세·고치기도 768 미만에서 자기 상단 바를 쓴다
export const RECORD_SCREEN_ROUTE_PATTERN = /^\/clubs\/\d+\/(meetings\/\d+\/records\/new|records\/\d+(\/edit)?)$/;

// 책 기록도 768 미만에서 자기 상단 바를 쓴다. 내 기록과 독서 통계는 웹 헤더·푸터를 그대로 쓴다
export const BOOK_RECORD_ROUTE_PATTERN = /^\/records\/me\/meetings\/\d+\/book-record$/;

export const ACCOUNT_WITHDRAWAL_ROUTE_PATTERN = /^\/account\/withdrawal$/;

// 모임 채팅과 관리자 톡방도 768 미만에서 자기 상단 바를 쓴다. 묶은 값은 모임 ID 다
export const CHAT_ROUTE_PATTERN = /^\/clubs\/(\d+)\/chat$/;
export const MANAGER_CHAT_ROUTE_PATTERN = /^\/clubs\/(\d+)\/manager-chat$/;
