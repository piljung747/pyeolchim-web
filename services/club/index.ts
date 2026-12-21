import type { ImageProps } from 'next/image';
import { z } from 'zod';

import { getErrorCode } from '@/services/auth';
import { toPublicFileUri } from '@/services/file';
import { COMMON_ERROR_CODE, HttpError, httpClient, type ApiResponse } from '@/shared/api';

import {
  CLUB_API,
  CLUB_ERROR_CODE,
  CLUB_ERROR_MESSAGE,
  CLUB_FIELD_ERROR_MESSAGE,
  DAY_OF_WEEK_TEXT,
  DEFAULT_IMAGE_SRC,
  REPEAT_TYPE_TEXT,
  type ClubFieldErrorKey,
  type ClubFieldErrorMessages,
} from './constants';
import type {
  ClubImage,
  ClubImageFieldKey,
  ClubInviteResponse,
  ClubMemberRole,
  ClubParticipationResponse,
  ClubRegisterRequest,
  ClubRegisterResponse,
  ClubResponse,
  InviteCodeCancelParams,
  InviteCodeListResponse,
  InviteCodeRequest,
  InviteCodeResponse,
  InviteJoinResponse,
  InviteLinkResponse,
  MyClubResponse,
  RegionResponse,
  RegularScheduleNextDtParams,
  RegularScheduleNextDtResponse,
  RegularScheduleResponse,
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

// 올린 이미지는 공개 파일 주소라 Next 이미지 최적화를 거치지 않는다
export const toClubImageProps = (
  image: ClubImage,
  fieldKey: ClubImageFieldKey
): Pick<ImageProps, 'src' | 'unoptimized'> | null => {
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

export const toRegularScheduleText = ({ repeatType, dayOfWeek, weekOfMonth, startTm }: RegularScheduleResponse): string => {
  const weekOfMonthText = repeatType === 'MONTHLY_NTH_WEEKDAY' && weekOfMonth !== null ? ` ${weekOfMonth}번째` : '';
  return `${REPEAT_TYPE_TEXT[repeatType]}${weekOfMonthText} ${DAY_OF_WEEK_TEXT[dayOfWeek]} ${toTmText(startTm)}`;
};

// 부모임장이 더해지면 이 판정만 고친다
export const isClubManager = (memberRole: ClubMemberRole): boolean => memberRole === 'LEADER';

export const isClubNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_NOT_FOUND;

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
