import { z } from 'zod';

import { getErrorCode } from '@/services/auth';
import { toPublicFileUri } from '@/services/file';
import { COMMON_ERROR_CODE, HttpError, httpClient, type ApiResponse, type PaginatedData } from '@/shared/api';
import { addMinutesToDtm, getDayOfWeekIndex, getKstNow } from '@/shared/lib/kst-dtm';

import {
  ANNOUNCEMENT_ERROR_MESSAGE,
  CLUB_API,
  CLUB_CLOSED_MESSAGE,
  CLUB_ERROR_CODE,
  CLUB_ERROR_MESSAGE,
  JOIN_REQUEST_REGISTER_REJECTED_ERROR_CODE_LIST,
  CLUB_FIELD_ERROR_MESSAGE,
  DAY_OF_WEEK_TEXT,
  DEFAULT_IMAGE_SRC,
  MAX_MEMBER_COUNT_BELOW_OCCUPIED_COUNT_MESSAGE,
  MEETING_METHOD_TEXT,
  REPEAT_TYPE_TEXT,
  RSVP_OPTION_TEXT,
  RSVP_STAT_TEXT,
  WEEK_OF_MONTH_TEXT,
  WITHDRAWN_MEMBER_NICKNAME,
  type ClubFieldErrorKey,
  type ClubFieldErrorMessages,
  type MeetingFieldErrorKey,
  type MeetingFieldErrorMessages,
} from './constants';
import { TIME_MINUTE_STEP } from './schema';
import type {
  AnnouncementListResponse,
  AnnouncementRegisterRequest,
  AnnouncementRegisterResponse,
  AnnouncementUpdateRequest,
  BasicInfoUpdateRequest,
  BookSearchResponse,
  BookshelfResponse,
  ChatEnabledUpdateRequest,
  ClubHomeResponse,
  ClubImage,
  ClubImageFieldKey,
  ClubImageUpdateRequest,
  ClubIntroductionResponse,
  ClubInviteResponse,
  ClubMemberItemResponse,
  ClubMemberListResponse,
  ClubMemberMenuAction,
  ClubMemberRole,
  ClubMemberRoleUpdateRequest,
  ClubParticipationResponse,
  ClubRegisterRequest,
  ClubRegisterResponse,
  ClubResponse,
  ClubSearchItemResponse,
  ClubSearchRequest,
  ClubSettingResponse,
  ClubType,
  DayOfWeek,
  InviteCodeCancelParams,
  InviteCodeListResponse,
  InviteCodeRequest,
  InviteCodeResponse,
  InviteJoinResponse,
  InviteLinkResponse,
  JoinRequestListResponse,
  JoinRequestRegisterRequest,
  JoinSettingUpdateRequest,
  MeetingCountResponse,
  MeetingFormResponse,
  MeetingItemResponse,
  MeetingPeriod,
  MeetingRegisterRequest,
  MeetingRegisterResponse,
  MeetingResponse,
  MeetingUpdateRequest,
  MyClubResponse,
  MyJoinRequestResponse,
  MyMeetingListResponse,
  OpenChatUriUpdateRequest,
  PreparingMeetingDeleteParams,
  RecruitUpdateRequest,
  RegionResponse,
  RegularScheduleNextDtParams,
  RegularScheduleNextDtResponse,
  RegularScheduleRequest,
  RegularScheduleResponse,
  RegularScheduleSettingResponse,
  ReminderResponse,
  RemovedMemberResponse,
  RsvpOption,
  RsvpResponse,
  RsvpStat,
  RsvpUpdateRequest,
  VisibilityUpdateRequest,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';
// 결과 모름(응답 없음·502·504)과 그 밖 실패를 가르는 기준이 가입과 같아서 다시 만들지 않는다
export { getErrorCode, isUnknownResultError } from '@/services/auth';

const REGULAR_SCHEDULE_FIELD_PREFIX = 'regularSchedule';
const DEFAULT_PLACE_FIELD = 'regularSchedule.defaultPlace';

// 봉투는 여기서 벗긴다. 훅과 화면은 data 만 본다
export const registerClub = async (body: ClubRegisterRequest): Promise<ClubRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<ClubRegisterResponse>>(CLUB_API.CLUBS, body);
  return response.data;
};

export const getClub = async (clubId: number): Promise<ClubResponse> => {
  const response = await httpClient.get<ApiResponse<ClubResponse>>(CLUB_API.DETAIL(clubId));
  return response.data;
};

export const getMyClubParticipation = async (): Promise<ClubParticipationResponse> => {
  const response = await httpClient.get<ApiResponse<ClubParticipationResponse>>(CLUB_API.MY_PARTICIPATION);
  return response.data;
};

export const getRegions = async (): Promise<RegionResponse[]> => {
  const response = await httpClient.get<ApiResponse<RegionResponse[]>>(CLUB_API.REGIONS);
  return response.data;
};

export const getRegularScheduleNextDts = async ({
  repeatType,
  dayOfWeek,
  weekOfMonth,
}: RegularScheduleNextDtParams): Promise<RegularScheduleNextDtResponse> => {
  const response = await httpClient.get<ApiResponse<RegularScheduleNextDtResponse>>(
    CLUB_API.REGULAR_SCHEDULE_NEXT_DTS,
    { params: { repeatType, dayOfWeek, weekOfMonth: weekOfMonth ?? undefined } }
  );
  return response.data;
};

export const getMyClubs = async (): Promise<MyClubResponse[]> => {
  const response = await httpClient.get<ApiResponse<MyClubResponse[]>>(CLUB_API.MY_CLUBS);
  return response.data;
};

export const getClubHome = async (clubId: number): Promise<ClubHomeResponse> => {
  const response = await httpClient.get<ApiResponse<ClubHomeResponse>>(CLUB_API.CLUB_HOME(clubId));
  return response.data;
};

export const getMyMeetings = async (): Promise<MyMeetingListResponse> => {
  const response = await httpClient.get<ApiResponse<MyMeetingListResponse>>(CLUB_API.MY_MEETINGS);
  return response.data;
};

export const getPublicClubInvite = async (inviteLinkToken: string): Promise<ClubInviteResponse> => {
  const response = await httpClient.get<ApiResponse<ClubInviteResponse>>(CLUB_API.PUBLIC_INVITE(inviteLinkToken));
  return response.data;
};

export const getClubInvite = async (inviteLinkToken: string): Promise<ClubInviteResponse> => {
  const response = await httpClient.get<ApiResponse<ClubInviteResponse>>(CLUB_API.INVITE(inviteLinkToken));
  return response.data;
};

export const joinClubByInviteLink = async (inviteLinkToken: string): Promise<InviteJoinResponse> => {
  const response = await httpClient.post<ApiResponse<InviteJoinResponse>>(CLUB_API.INVITE_JOIN(inviteLinkToken));
  return response.data;
};

// 코드는 모임원 자격을 주는 값이라 접근 로그에 남는 주소·질의에 싣지 않고 본문으로만 보낸다
export const confirmInviteCode = async (body: InviteCodeRequest): Promise<ClubInviteResponse> => {
  const response = await httpClient.post<ApiResponse<ClubInviteResponse>>(CLUB_API.INVITE_CODE_CONFIRM, body);
  return response.data;
};

export const joinClubByInviteCode = async (body: InviteCodeRequest): Promise<InviteJoinResponse> => {
  const response = await httpClient.post<ApiResponse<InviteJoinResponse>>(CLUB_API.INVITE_CODE_JOIN, body);
  return response.data;
};

export const getInviteLink = async (clubId: number): Promise<InviteLinkResponse> => {
  const response = await httpClient.get<ApiResponse<InviteLinkResponse>>(CLUB_API.INVITE_LINK(clubId));
  return response.data;
};

export const getInviteCodes = async (clubId: number): Promise<InviteCodeListResponse> => {
  const response = await httpClient.get<ApiResponse<InviteCodeListResponse>>(CLUB_API.INVITE_CODES(clubId));
  return response.data;
};

export const registerInviteCode = async (clubId: number): Promise<InviteCodeResponse> => {
  const response = await httpClient.post<ApiResponse<InviteCodeResponse>>(CLUB_API.INVITE_CODES(clubId));
  return response.data;
};

export const cancelInviteCode = async ({ clubId, inviteCodeId }: InviteCodeCancelParams): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.INVITE_CODE_CANCEL(clubId, inviteCodeId));
};

export const getMeetingForm = async (clubId: number): Promise<MeetingFormResponse> => {
  const response = await httpClient.get<ApiResponse<MeetingFormResponse>>(CLUB_API.MEETING_FORM(clubId));
  return response.data;
};

export const registerMeeting = async (clubId: number, body: MeetingRegisterRequest): Promise<MeetingRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<MeetingRegisterResponse>>(CLUB_API.MEETINGS(clubId), body);
  return response.data;
};

// 한 쪽 개수는 서버가 20 으로 고정해 보내지 않는다
export const getMeetings = async (
  clubId: number,
  meetingPeriod: MeetingPeriod,
  page: number
): Promise<PaginatedData<MeetingItemResponse>> => {
  const response = await httpClient.get<ApiResponse<PaginatedData<MeetingItemResponse>>>(CLUB_API.MEETINGS(clubId), {
    params: { meetingPeriod, page },
  });
  return response.data;
};

export const getMeetingCount = async (clubId: number): Promise<MeetingCountResponse> => {
  const response = await httpClient.get<ApiResponse<MeetingCountResponse>>(CLUB_API.MEETING_COUNT(clubId));
  return response.data;
};

export const getMeeting = async (clubId: number, meetingId: number): Promise<MeetingResponse> => {
  const response = await httpClient.get<ApiResponse<MeetingResponse>>(CLUB_API.MEETING(clubId, meetingId));
  return response.data;
};

export const updateMeeting = async (clubId: number, meetingId: number, body: MeetingUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.MEETING(clubId, meetingId), body);
};

export const cancelMeeting = async (clubId: number, meetingId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.MEETING_CANCEL(clubId, meetingId));
};

export const openRsvp = async (
  clubId: number,
  meetingId: number,
  body: MeetingRegisterRequest
): Promise<MeetingRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<MeetingRegisterResponse>>(
    CLUB_API.MEETING_RSVP_OPEN(clubId, meetingId),
    body
  );
  return response.data;
};

export const deletePreparingMeeting = async (
  clubId: number,
  meetingId: number,
  { deleteRegularSchedule }: PreparingMeetingDeleteParams
): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.MEETING(clubId, meetingId), {
    params: { deleteRegularSchedule },
  });
};

export const updateMyRsvp = async (clubId: number, meetingId: number, body: RsvpUpdateRequest): Promise<RsvpResponse> => {
  const response = await httpClient.put<ApiResponse<RsvpResponse>>(CLUB_API.MY_RSVP(clubId, meetingId), body);
  return response.data;
};

export const updateMemberRsvp = async (
  clubId: number,
  meetingId: number,
  accountId: number,
  body: RsvpUpdateRequest
): Promise<RsvpResponse> => {
  const response = await httpClient.put<ApiResponse<RsvpResponse>>(
    CLUB_API.MEMBER_RSVP(clubId, meetingId, accountId),
    body
  );
  return response.data;
};

export const sendReminder = async (clubId: number, meetingId: number): Promise<ReminderResponse> => {
  const response = await httpClient.post<ApiResponse<ReminderResponse>>(CLUB_API.REMINDERS(clubId, meetingId));
  return response.data;
};

export const searchBooks = async (query: string, page: number): Promise<BookSearchResponse> => {
  const response = await httpClient.get<ApiResponse<BookSearchResponse>>(CLUB_API.BOOKS, { params: { query, page } });
  return response.data;
};

// 한 쪽 개수는 서버가 24 로 고정해 보내지 않는다
export const searchPublicClubs = async (params: ClubSearchRequest): Promise<PaginatedData<ClubSearchItemResponse>> => {
  const response = await httpClient.get<ApiResponse<PaginatedData<ClubSearchItemResponse>>>(CLUB_API.PUBLIC_SEARCH, {
    params: { ...params },
  });
  return response.data;
};

export const searchClubs = async (params: ClubSearchRequest): Promise<PaginatedData<ClubSearchItemResponse>> => {
  const response = await httpClient.get<ApiResponse<PaginatedData<ClubSearchItemResponse>>>(CLUB_API.SEARCH, {
    params: { ...params },
  });
  return response.data;
};

export const getPublicClubIntroduction = async (clubId: number): Promise<ClubIntroductionResponse> => {
  const response = await httpClient.get<ApiResponse<ClubIntroductionResponse>>(CLUB_API.PUBLIC_INTRODUCTION(clubId));
  return response.data;
};

export const getClubIntroduction = async (clubId: number): Promise<ClubIntroductionResponse> => {
  const response = await httpClient.get<ApiResponse<ClubIntroductionResponse>>(CLUB_API.INTRODUCTION(clubId));
  return response.data;
};

export const registerJoinRequest = async (clubId: number, body: JoinRequestRegisterRequest): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.JOIN_REQUESTS(clubId), body);
};

export const registerJoinRequestByInviteLink = async (
  inviteLinkToken: string,
  body: JoinRequestRegisterRequest
): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.INVITE_JOIN_REQUESTS(inviteLinkToken), body);
};

// 지울 승인 대기 신청이 없어도 성공이다. 그새 승인됐으면 200031 이다
export const cancelMyJoinRequest = async (clubId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.MY_JOIN_REQUEST(clubId));
};

export const getJoinRequests = async (clubId: number): Promise<JoinRequestListResponse> => {
  const response = await httpClient.get<ApiResponse<JoinRequestListResponse>>(CLUB_API.JOIN_REQUESTS(clubId));
  return response.data;
};

export const approveJoinRequest = async (clubId: number, joinRequestId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.JOIN_REQUEST_APPROVE(clubId, joinRequestId));
};

export const rejectJoinRequest = async (clubId: number, joinRequestId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.JOIN_REQUEST_REJECT(clubId, joinRequestId));
};

export const getMyJoinRequests = async (): Promise<MyJoinRequestResponse[]> => {
  const response = await httpClient.get<ApiResponse<MyJoinRequestResponse[]>>(CLUB_API.MY_JOIN_REQUESTS);
  return response.data;
};

export const getRecommendedClubs = async (): Promise<ClubSearchItemResponse[]> => {
  const response = await httpClient.get<ApiResponse<ClubSearchItemResponse[]>>(CLUB_API.RECOMMENDED_CLUBS);
  return response.data;
};

export const getClubMembers = async (clubId: number): Promise<ClubMemberListResponse> => {
  const response = await httpClient.get<ApiResponse<ClubMemberListResponse>>(CLUB_API.CLUB_MEMBERS(clubId));
  return response.data;
};

export const updateClubMemberRole = async (
  clubId: number,
  accountId: number,
  body: ClubMemberRoleUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.CLUB_MEMBER_ROLE(clubId, accountId), body);
};

export const transferLeader = async (clubId: number, accountId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.LEADER_TRANSFER(clubId, accountId));
};

export const removeClubMember = async (clubId: number, accountId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.CLUB_MEMBER(clubId, accountId));
};

export const getRemovedMembers = async (clubId: number): Promise<RemovedMemberResponse[]> => {
  const response = await httpClient.get<ApiResponse<RemovedMemberResponse[]>>(CLUB_API.REMOVED_MEMBERS(clubId));
  return response.data;
};

export const releaseRemovedMember = async (clubId: number, removedMemberId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.REMOVED_MEMBER_RELEASE(clubId, removedMemberId));
};

export const getClubSetting = async (clubId: number): Promise<ClubSettingResponse> => {
  const response = await httpClient.get<ApiResponse<ClubSettingResponse>>(CLUB_API.CLUB_SETTING(clubId));
  return response.data;
};

export const updateBasicInfo = async (clubId: number, body: BasicInfoUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.BASIC_INFO(clubId), body);
};

export const updateVisibility = async (clubId: number, body: VisibilityUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.VISIBILITY(clubId), body);
};

export const updateRecruit = async (clubId: number, body: RecruitUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.RECRUIT(clubId), body);
};

export const updateChatEnabled = async (clubId: number, body: ChatEnabledUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.CHAT_ENABLED(clubId), body);
};

export const updateOpenChatUri = async (clubId: number, body: OpenChatUriUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.OPEN_CHAT_URI(clubId), body);
};

export const updateJoinSetting = async (clubId: number, body: JoinSettingUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.JOIN_SETTING(clubId), body);
};

export const updateRegularSchedule = async (clubId: number, body: RegularScheduleRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.REGULAR_SCHEDULE(clubId), body);
};

export const deleteRegularSchedule = async (clubId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.REGULAR_SCHEDULE(clubId));
};

export const reissueInviteLink = async (clubId: number): Promise<InviteLinkResponse> => {
  const response = await httpClient.post<ApiResponse<InviteLinkResponse>>(CLUB_API.INVITE_LINK_REISSUE(clubId));
  return response.data;
};

export const updateRepresentativeImage = async (clubId: number, body: ClubImageUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.REPRESENTATIVE_IMAGE(clubId), body);
};

export const updateCoverImage = async (clubId: number, body: ClubImageUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.COVER_IMAGE(clubId), body);
};

export const closeClub = async (clubId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CLUB_API.CLUB_CLOSE(clubId));
};

export const deleteClub = async (clubId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.DETAIL(clubId));
};

export const leaveMyClub = async (clubId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.MY_CLUB_MEMBER(clubId));
};

export const getAnnouncements = async (
  clubId: number,
  lastAnnouncementId?: number
): Promise<AnnouncementListResponse> => {
  const response = await httpClient.get<ApiResponse<AnnouncementListResponse>>(CLUB_API.ANNOUNCEMENTS(clubId), {
    params: { lastAnnouncementId },
  });
  return response.data;
};

export const registerAnnouncement = async (
  clubId: number,
  body: AnnouncementRegisterRequest
): Promise<AnnouncementRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<AnnouncementRegisterResponse>>(
    CLUB_API.ANNOUNCEMENTS(clubId),
    body
  );
  return response.data;
};

export const updateAnnouncement = async (
  clubId: number,
  announcementId: number,
  body: AnnouncementUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CLUB_API.ANNOUNCEMENT(clubId, announcementId), body);
};

export const deleteAnnouncement = async (clubId: number, announcementId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CLUB_API.ANNOUNCEMENT(clubId, announcementId));
};

export const getBookshelf = async (clubId: number, query: string): Promise<BookshelfResponse> => {
  const response = await httpClient.get<ApiResponse<BookshelfResponse>>(CLUB_API.BOOKSHELF(clubId), {
    params: { query: query === '' ? undefined : query },
  });
  return response.data;
};

// 올린 이미지는 공개 파일 주소라 Next 이미지 최적화를 거치지 않는다
export const toClubImageProps = (
  image: ClubImage,
  fieldKey: ClubImageFieldKey
): { src: string; unoptimized: boolean } | null => {
  if (image.fileId !== null) return { src: toPublicFileUri(image.fileId), unoptimized: true };
  const defaultImageSrc = image.defaultImageId === null ? undefined : DEFAULT_IMAGE_SRC[image.defaultImageId]?.[fieldKey];
  return defaultImageSrc === undefined ? null : { src: defaultImageSrc, unoptimized: false };
};

export const toTmText = (tm: string): string => {
  const [hour, minute] = tm.split(':').map(Number);
  const period = hour < 12 ? '오전' : '오후';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${period} ${displayHour}:${String(minute).padStart(2, '0')}`;
};

const MINUTES_PER_DAY = 24 * 60;

// 서버는 5분 단위 HH:mm 만 받는다. 표시 글을 toTmText 로 만들어서 상수 파일이 아니라 여기 둔다
export const TM_OPTION_LIST: readonly { value: string; label: string }[] = Array.from(
  { length: MINUTES_PER_DAY / TIME_MINUTE_STEP },
  (_, index) => {
    const totalMinutes = index * TIME_MINUTE_STEP;
    const value = `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
    return { value, label: toTmText(value) };
  }
);

export const toRegularScheduleText = ({ repeatType, dayOfWeek, weekOfMonth, startTm }: RegularScheduleResponse): string => {
  const weekOfMonthText =
    repeatType === 'MONTHLY_NTH_WEEKDAY' && weekOfMonth !== null ? WEEK_OF_MONTH_TEXT[weekOfMonth] : undefined;
  const repeatText = [REPEAT_TYPE_TEXT[repeatType], weekOfMonthText].filter(Boolean).join(' ');
  return `${repeatText} ${DAY_OF_WEEK_TEXT[dayOfWeek]} ${toTmText(startTm)}`;
};

// 규칙이 같으면 서버가 저장된 기준 일을 지킨다. 시간과 장소는 기준 일을 바꾸지 않는다
export const isSameRegularScheduleRule = (
  a: RegularScheduleNextDtParams,
  b: RegularScheduleNextDtParams
): boolean => a.repeatType === b.repeatType && a.dayOfWeek === b.dayOfWeek && a.weekOfMonth === b.weekOfMonth;

const TM_PERIOD_LENGTH = '오전 '.length;

export const toEndTmText = (startTm: string, endTm: string): string => {
  const startTmText = toTmText(startTm);
  const endTmText = toTmText(endTm);
  const isSamePeriod = startTmText.slice(0, TM_PERIOD_LENGTH) === endTmText.slice(0, TM_PERIOD_LENGTH);
  return isSamePeriod ? endTmText.slice(TM_PERIOD_LENGTH) : endTmText;
};

export const toRegularScheduleSettingText = (regularSchedule: RegularScheduleSettingResponse): string => {
  const { startTm, endTm, defaultPlace } = regularSchedule;
  const scheduleText = `${toRegularScheduleText(regularSchedule)}~${toEndTmText(startTm, endTm)}`;
  return defaultPlace === null ? scheduleText : `${scheduleText} · ${defaultPlace}`;
};

const HANGUL_SYLLABLE_FIRST_CODE = 0xac00;
const HANGUL_SYLLABLE_LAST_CODE = 0xd7a3;
const HANGUL_FINAL_CONSONANT_COUNT = 28;

export const toClubNameWithObjectParticle = (clubName: string): string => {
  const lastCode = clubName.charCodeAt(clubName.length - 1);
  const isHangulSyllable = lastCode >= HANGUL_SYLLABLE_FIRST_CODE && lastCode <= HANGUL_SYLLABLE_LAST_CODE;
  if (!isHangulSyllable) return `${clubName}을(를)`;
  const hasFinalConsonant = (lastCode - HANGUL_SYLLABLE_FIRST_CODE) % HANGUL_FINAL_CONSONANT_COUNT !== 0;
  return `${clubName}${hasFinalConsonant ? '을' : '를'}`;
};

// 회차 날짜는 모임 만들기의 다음 날짜 줄과 달리 괄호 앞을 띄우지 않는다('12월 23일(수)')
const DAY_OF_WEEK_SHORT_TEXT_LIST = ['일', '월', '화', '수', '목', '금', '토'] as const;
const MINUTES_PER_HOUR = 60;

// 일시 문자열을 잘라 쓴다. Date 로 읽으면 브라우저 시간대에 따라 날짜가 밀린다
export const toDtText = (dtm: string, { hasDayOfWeek = false }: { hasDayOfWeek?: boolean } = {}): string => {
  const [, month, day] = dtm.slice(0, 10).split('-').map(Number);
  const dtText = `${month}월 ${day}일`;
  return hasDayOfWeek ? `${dtText}(${DAY_OF_WEEK_SHORT_TEXT_LIST[getDayOfWeekIndex(dtm)]})` : dtText;
};

const YEAR_LENGTH = 4;

// 여러 해의 글과 책이 함께 쌓이는 화면은 올해가 아닌 날짜에 연도를 붙인다
export const toDtTextWithYear = (dtm: string, options: { hasDayOfWeek?: boolean } = {}): string => {
  const year = dtm.slice(0, YEAR_LENGTH);
  const dtText = toDtText(dtm, options);
  return year === getKstNow().slice(0, YEAR_LENGTH) ? dtText : `${year}년 ${dtText}`;
};

// getDayOfWeekIndex 의 순서(0 이 일요일)다
const DAY_OF_WEEK_LIST: readonly DayOfWeek[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export const toDayOfWeekText = (dtm: string): string => DAY_OF_WEEK_TEXT[DAY_OF_WEEK_LIST[getDayOfWeekIndex(dtm)]];

export const toMeetingDtmText = (dtm: string): string =>
  `${toDtText(dtm, { hasDayOfWeek: true })} ${toTmText(dtm.slice(11, 16))}`;

export const toMeetingDtmRangeText = (startDtm: string, endDtm: string): string =>
  `${toMeetingDtmText(startDtm)} ~ ${toEndTmText(startDtm.slice(11, 16), endDtm.slice(11, 16))}`;

// 정기 일정이 없는 정기 모임과 한 번 모임은 다음 회차 일시를 일정으로 보인다. 둘 다 없으면 지역만 남긴다
export const toClubScheduleRegionText = ({
  regularSchedule,
  nextMeeting,
  regionName,
}: Pick<ClubSearchItemResponse, 'regularSchedule' | 'nextMeeting' | 'regionName'>): string => {
  const regionText = regionName ?? MEETING_METHOD_TEXT.ONLINE;
  if (regularSchedule !== null) return `${toRegularScheduleText(regularSchedule)} · ${regionText}`;
  if (nextMeeting !== null) return `${toMeetingDtmText(nextMeeting.startDtm)} · ${regionText}`;
  return regionText;
};

// 한 시간 전도 지났으면 그대로 돌려주고 칸 검사가 지난 시간 문구를 낸다
export const getDefaultRsvpDeadlineDtm = (startDtm: string, now: string): string => {
  const dayBeforeDtm = addMinutesToDtm(startDtm, -24 * MINUTES_PER_HOUR);
  return now < dayBeforeDtm ? dayBeforeDtm : addMinutesToDtm(startDtm, -MINUTES_PER_HOUR);
};

// 화면마다 역할 값을 직접 비교하지 않는다
export const isClubManager = (memberRole: ClubMemberRole): boolean =>
  memberRole === 'LEADER' || memberRole === 'SUB_LEADER';

// 바깥 키가 보는 사람의 역할, 안쪽 키가 그 줄의 역할이다. 배열 순서가 메뉴에 놓이는 순서다
const CLUB_MEMBER_MENU_ACTION_LIST: Readonly<
  Record<ClubMemberRole, Readonly<Record<ClubMemberRole, readonly ClubMemberMenuAction[]>>>
> = {
  LEADER: {
    LEADER: [],
    SUB_LEADER: ['unassignSubLeader', 'transferLeader'],
    MEMBER: ['assignSubLeader', 'transferLeader', 'removeClubMember'],
  },
  SUB_LEADER: { LEADER: [], SUB_LEADER: [], MEMBER: ['removeClubMember'] },
  MEMBER: { LEADER: [], SUB_LEADER: [], MEMBER: [] },
};

export const getClubMemberMenuActionList = (
  myMemberRole: ClubMemberRole,
  { memberRole, myself }: Pick<ClubMemberItemResponse, 'memberRole' | 'myself'>
): readonly ClubMemberMenuAction[] => (myself ? [] : CLUB_MEMBER_MENU_ACTION_LIST[myMemberRole][memberRole]);

export const isLeaderTransferred = (memberList: readonly ClubMemberItemResponse[], accountId: number): boolean =>
  memberList.some((member) => member.accountId === accountId && member.memberRole === 'LEADER');

export const isMeetingFull = ({
  attendeeCount,
  maxAttendeeCount,
}: Pick<MeetingResponse, 'attendeeCount' | 'maxAttendeeCount'>): boolean =>
  maxAttendeeCount !== null && attendeeCount >= maxAttendeeCount;

export const toRsvpStatText = ({ rsvpStat, waitingNo }: Pick<RsvpResponse, 'rsvpStat' | 'waitingNo'>): string =>
  rsvpStat === 'WAITING' ? `${RSVP_STAT_TEXT.WAITING} ${waitingNo}번` : RSVP_STAT_TEXT[rsvpStat];

export const toMemberNickname = (nickname: string | null): string => nickname ?? WITHDRAWN_MEMBER_NICKNAME;

export const getRsvpOptionList = ({
  clubType,
  rsvpStat,
  isMeetingFull,
}: {
  clubType: ClubType;
  rsvpStat: RsvpStat;
  isMeetingFull: boolean;
}): RsvpOption[] => {
  const isAttendingOrWaiting = rsvpStat === 'ATTENDING' || rsvpStat === 'WAITING';
  if (clubType === 'ONE_TIME') {
    if (isAttendingOrWaiting) return [{ value: 'ABSENT', label: RSVP_OPTION_TEXT.ABSENT_UPDATE, isSelected: false }];
    const label = isMeetingFull ? RSVP_OPTION_TEXT.WAITING : RSVP_OPTION_TEXT.ATTENDING_AGAIN;
    return [{ value: 'ATTENDING', label, isSelected: false }];
  }
  const absentOption: RsvpOption = { value: 'ABSENT', label: RSVP_STAT_TEXT.ABSENT, isSelected: rsvpStat === 'ABSENT' };
  if (rsvpStat === 'WAITING') return [absentOption];
  const isWaitingOption = isMeetingFull && rsvpStat !== 'ATTENDING';
  return [
    absentOption,
    {
      value: 'ATTENDING',
      label: isWaitingOption ? RSVP_OPTION_TEXT.WAITING : RSVP_STAT_TEXT.ATTENDING,
      isSelected: rsvpStat === 'ATTENDING',
    },
  ];
};

export const isClubNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_NOT_FOUND;

export const isClubMemberRequiredError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_MEMBER_REQUIRED;

export const isForbiddenError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === COMMON_ERROR_CODE.FORBIDDEN;

// 900005 는 그새 내 역할이 바뀐 것이고 200014 는 내가 모임에서 빠진 것이다
export const isMyMemberRoleChangedError = (error: unknown): boolean =>
  isForbiddenError(error) || isClubMemberRequiredError(error);

export const isBadRequestError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === COMMON_ERROR_CODE.BAD_REQUEST;

export const isMeetingNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MEETING_NOT_FOUND;

export const isMeetingNotUpdatableError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MEETING_NOT_UPDATABLE;

export const isMeetingNotPreparingError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MEETING_NOT_PREPARING;

export const isMeetingRsvpNotOpenError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MEETING_RSVP_NOT_OPEN;

export const isMeetingRsvpNotClosedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MEETING_RSVP_NOT_CLOSED;

export const isRsvpReqSeqMismatchError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH;

export const isAttendeeCountExceededError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.ATTENDEE_COUNT_EXCEEDED;

const REMINDER_REJECTED_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.MEETING_RSVP_NOT_OPEN,
  CLUB_ERROR_CODE.REMINDER_ALREADY_SENT,
  CLUB_ERROR_CODE.REMINDER_TARGET_EMPTY,
];

export const isReminderRejectedError = (error: unknown): boolean =>
  error instanceof HttpError && REMINDER_REJECTED_ERROR_CODE_LIST.includes(error.code);

export const isParticipatingClubCountExceededError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.PARTICIPATING_CLUB_COUNT_EXCEEDED;

export const isClubMemberCountExceededError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_MEMBER_COUNT_EXCEEDED;

export const isRecruitClosedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.RECRUIT_CLOSED;

export const isJoinRequestAlreadyExistsError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.JOIN_REQUEST_ALREADY_EXISTS;

export const isJoinRequestAlreadyApprovedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.JOIN_REQUEST_ALREADY_APPROVED;

export const isJoinRequestNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.JOIN_REQUEST_NOT_FOUND;

export const isClubMemberNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_MEMBER_NOT_FOUND;

export const isClubMemberAlreadyLeftError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_MEMBER_ALREADY_LEFT;

export const isRemovedMemberAlreadyReleasedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.REMOVED_MEMBER_ALREADY_RELEASED;

export const isRemovedMemberJoinBlockedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.REMOVED_MEMBER_JOIN_BLOCKED;

export const isClubClosedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_CLOSED;

export const getClubClosedMessage = (error: unknown): string | null =>
  isClubClosedError(error) ? CLUB_CLOSED_MESSAGE : null;

export const isAnnouncementNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.ANNOUNCEMENT_NOT_FOUND;

export const getAnnouncementErrorMessage = (error: unknown): string | null => {
  const code = getErrorCode(error);
  return code === null ? null : (ANNOUNCEMENT_ERROR_MESSAGE[code] ?? null);
};

// 5xx 봉투는 같은 요청 번호의 앞 요청이 저장됐는지 말하지 않으므로 들지 않는다
export const isAnnouncementRegisterRejectedError = (error: unknown): boolean =>
  error instanceof HttpError && error.status >= 400 && error.status < 500 && error.code !== String(error.status);

export const isMaxMemberCountBelowOccupiedCountError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MAX_MEMBER_COUNT_BELOW_OCCUPIED_COUNT;

export const isMeetingNotEndedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.MEETING_NOT_ENDED;

export const isLeaderLeaveNotAllowedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.LEADER_LEAVE_NOT_ALLOWED;

export const isJoinRequestRegisterRejectedError = (error: unknown): boolean =>
  error instanceof HttpError && JOIN_REQUEST_REGISTER_REJECTED_ERROR_CODE_LIST.includes(error.code);

// 900004 는 6자를 채운 뒤에도 서버 글자 집합 밖의 글자(O·I·0·1 등)를 넣으면 나오므로 틀린 코드와 같은 문구를 쓴다
export const getInviteCodeErrorMessage = (error: unknown): string | null => {
  const code = getErrorCode(error);
  if (code === null) return null;
  const messageCode = code === COMMON_ERROR_CODE.BAD_REQUEST ? CLUB_ERROR_CODE.INVITE_CODE_NOT_FOUND : code;
  return CLUB_ERROR_MESSAGE[messageCode] ?? null;
};

const isClubFieldErrorKey = (field: string): field is ClubFieldErrorKey =>
  Object.hasOwn(CLUB_FIELD_ERROR_MESSAGE, field);

const toClubFieldErrorKey = (field: string): ClubFieldErrorKey | null => {
  if (field === DEFAULT_PLACE_FIELD) return null;
  if (field === REGULAR_SCHEDULE_FIELD_PREFIX || field.startsWith(`${REGULAR_SCHEDULE_FIELD_PREFIX}.`)) {
    return 'regularSchedule';
  }
  return isClubFieldErrorKey(field) ? field : null;
};

const toErrorFieldList = (error: unknown): string[] => {
  // 폼 검사도 서버 900004 와 같은 칸 규칙으로 읽어야 칸 문구가 없는 issue(장소 등)의 zod 기본 문구가 화면에 나가지 않는다
  if (error instanceof z.ZodError) return error.issues.map((issue) => issue.path.map(String).join('.'));
  if (error instanceof HttpError && error.code === COMMON_ERROR_CODE.BAD_REQUEST) {
    return (error.errors ?? []).map(({ field }) => field);
  }
  return [];
};

// 칸을 찾지 못한 field(요청 번호·이미지 칸 등)는 빠진다. 서버 오류의 결과가 비면 화면은 저장 실패 토스트를 보인다
export const getClubFieldErrorMessages = (error: unknown): ClubFieldErrorMessages => {
  const messages: ClubFieldErrorMessages = {};
  for (const field of toErrorFieldList(error)) {
    const key = toClubFieldErrorKey(field);
    if (key) messages[key] = CLUB_FIELD_ERROR_MESSAGE[key];
  }
  return messages;
};

// 하한은 모임마다 다른 수라 칸 이름으로 고르는 CLUB_FIELD_ERROR_MESSAGE 에 담지 못한다. 2~50명 규칙을 먼저 본 뒤에 부른다
export const getMaxMemberCountBelowOccupiedCountMessage = (
  maxMemberCount: number,
  { clubType, occupiedCount }: Pick<ClubResponse, 'clubType'> & Pick<ClubSettingResponse, 'occupiedCount'>
): string | null =>
  maxMemberCount < occupiedCount ? MAX_MEMBER_COUNT_BELOW_OCCUPIED_COUNT_MESSAGE[clubType](occupiedCount) : null;

const MEETING_FIELD_ERROR_KEY_LIST: readonly string[] = [
  'bookTitle',
  'startDtm',
  'endDtm',
  'rsvpDeadlineDtm',
  'place',
  'onlineUri',
  'maxAttendeeCount',
] satisfies readonly MeetingFieldErrorKey[];

const isMeetingFieldErrorKey = (field: string): field is MeetingFieldErrorKey =>
  MEETING_FIELD_ERROR_KEY_LIST.includes(field);

// 회차 스키마 검사 결과를 칸 문구로 읽는다. 900004 는 보낸 본문을 지금 한국 시각으로 다시 검사해 이 함수로 읽고, 비면 저장 실패 토스트다
export const getMeetingFieldErrorMessages = (error: unknown): MeetingFieldErrorMessages => {
  const messages: MeetingFieldErrorMessages = {};
  if (!(error instanceof z.ZodError)) return messages;
  for (const issue of error.issues) {
    const field = issue.path.map(String).join('.');
    if (isMeetingFieldErrorKey(field) && messages[field] === undefined) messages[field] = issue.message;
  }
  return messages;
};
