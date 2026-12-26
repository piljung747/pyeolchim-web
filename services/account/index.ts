import { httpClient, type ApiResponse } from '@/shared/api';

import { ACCOUNT_API } from './constants';
import type {
  AccountResponse,
  AccountWithdrawalRequest,
  AccountWithdrawalResponse,
  AccountWithdrawalResultResponse,
  EmailNotificationUpdateRequest,
  NicknameUpdateRequest,
  ProfileImageUpdateRequest,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';

export const getMyAccount = async (): Promise<AccountResponse> => {
  const response = await httpClient.get<ApiResponse<AccountResponse>>(ACCOUNT_API.ME);
  return response.data;
};

export const updateNickname = async (body: NicknameUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(ACCOUNT_API.NICKNAME, body);
};

export const updateProfileImage = async (body: ProfileImageUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(ACCOUNT_API.PROFILE_IMAGE, body);
};

export const deleteProfileImage = async (): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(ACCOUNT_API.PROFILE_IMAGE);
};

export const updateEmailNotification = async (body: EmailNotificationUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(ACCOUNT_API.EMAIL_NOTIFICATION, body);
};

export const withdrawAccount = async ({
  openedSessionChangeCount,
  ...body
}: AccountWithdrawalRequest & { openedSessionChangeCount: number }): Promise<AccountWithdrawalResponse> => {
  const response = await httpClient.post<ApiResponse<AccountWithdrawalResponse>>(ACCOUNT_API.WITHDRAWAL, body, {
    openedSessionChangeCount,
  });
  return response.data;
};

// 로그인 없이 답하는 조회이고, 탈퇴가 끝났으면 갱신할 세션도 없다
export const getAccountWithdrawalResult = async (withdrawReqId: string): Promise<AccountWithdrawalResultResponse> => {
  const response = await httpClient.get<ApiResponse<AccountWithdrawalResultResponse>>(
    ACCOUNT_API.WITHDRAWAL_RESULT(withdrawReqId),
    { skipRefresh: true }
  );
  return response.data;
};
