import { httpClient, type ApiResponse } from '@/shared/api';

import { SESSION_API } from './constants';
import type { SessionResponse } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

export const getSession = async (): Promise<SessionResponse> => {
  const response = await httpClient.get<ApiResponse<SessionResponse>>(SESSION_API.ME);
  return response.data;
};
