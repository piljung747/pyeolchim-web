import { z } from 'zod';

import { COMMON_ERROR_CODE, HttpError, httpClient, type ApiResponse } from '@/shared/api';

import {
  CLUB_API,
  CLUB_ERROR_CODE,
  CLUB_FIELD_ERROR_MESSAGE,
  type ClubFieldErrorKey,
  type ClubFieldErrorMessages,
} from './constants';
import type {
  ClubParticipationResponse,
  ClubRegisterRequest,
  ClubRegisterResponse,
  ClubResponse,
  RegionResponse,
  RegularScheduleNextDtParams,
  RegularScheduleNextDtResponse,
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

export const isClubNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === CLUB_ERROR_CODE.CLUB_NOT_FOUND;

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
