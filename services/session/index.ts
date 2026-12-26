import { httpClient, setSessionAccountId, type ApiResponse } from '@/shared/api';

import { MAX_ACCOUNT_ID_REQ_DURATION_MS, SESSION_API } from './constants';
import type { SessionResponse } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

export const getSession = async (): Promise<SessionResponse> => {
  const response = await httpClient.get<ApiResponse<SessionResponse>>(SESSION_API.ME);
  setSessionAccountId(response.data.sessionId, response.data.userId);
  return response.data;
};

// 갱신 통로가 답을 기다리며 부르므로, 이 요청이 401 로 갱신을 다시 타면 서로를 기다리며 멈춘다
export const getAccountIdByAccessToken = async (accessToken: string): Promise<string> => {
  const response = await httpClient.get<ApiResponse<SessionResponse>>(SESSION_API.ME, {
    accessToken,
    skipRefresh: true,
    signal: AbortSignal.timeout(MAX_ACCOUNT_ID_REQ_DURATION_MS),
  });
  return response.data.userId;
};
