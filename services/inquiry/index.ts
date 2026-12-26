import { isAnnouncementRegisterRejectedError } from '@/services/club';
import { COMMON_ERROR_CODE, HttpError, httpClient, type ApiResponse } from '@/shared/api';

import { INQUIRY_API, INQUIRY_FIELD_ERROR_MESSAGE, type InquiryFieldErrorKey } from './constants';
import type { InquiryListResponse, InquiryRegisterRequest, InquiryRegisterResponse } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

export const registerInquiry = async (body: InquiryRegisterRequest): Promise<InquiryRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<InquiryRegisterResponse>>(INQUIRY_API.INQUIRIES, body);
  return response.data;
};

export const getInquiries = async (): Promise<InquiryListResponse> => {
  const response = await httpClient.get<ApiResponse<InquiryListResponse>>(INQUIRY_API.INQUIRIES);
  return response.data;
};

export const isInquiryRegisterRejectedError = (error: unknown): boolean => isAnnouncementRegisterRejectedError(error);

const isInquiryFieldErrorKey = (field: string): field is InquiryFieldErrorKey =>
  Object.hasOwn(INQUIRY_FIELD_ERROR_MESSAGE, field);

// 요청 번호처럼 칸이 없는 field 는 빠진다
export const getInquiryFieldErrorMessages = (error: unknown): Partial<Record<InquiryFieldErrorKey, string>> => {
  if (!(error instanceof HttpError) || error.code !== COMMON_ERROR_CODE.BAD_REQUEST) return {};
  const messages: Partial<Record<InquiryFieldErrorKey, string>> = {};
  for (const { field } of error.errors ?? []) {
    if (isInquiryFieldErrorKey(field)) messages[field] = INQUIRY_FIELD_ERROR_MESSAGE[field];
  }
  return messages;
};
