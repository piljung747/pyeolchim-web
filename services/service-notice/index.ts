import { httpClient, type ApiResponse, type PaginatedData } from '@/shared/api';

import { SERVICE_NOTICE_API } from './constants';
import type { ImportantServiceNoticeResponse, ServiceNoticeResponse, ServiceNoticeSearchRequest } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

export const getServiceNotices = async ({
  page,
  serviceNoticeId,
}: ServiceNoticeSearchRequest): Promise<PaginatedData<ServiceNoticeResponse>> => {
  const response = await httpClient.get<ApiResponse<PaginatedData<ServiceNoticeResponse>>>(
    SERVICE_NOTICE_API.SERVICE_NOTICES,
    { params: { page, serviceNoticeId } }
  );
  return response.data;
};

export const getImportantServiceNotice = async (): Promise<ImportantServiceNoticeResponse> => {
  const response = await httpClient.get<ApiResponse<ImportantServiceNoticeResponse>>(SERVICE_NOTICE_API.IMPORTANT);
  return response.data;
};
