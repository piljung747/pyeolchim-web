import { httpClient, type ApiResponse } from '@/shared/api';

import { TERMS_API } from './constants';
import type { TermsType, TermsVersionListResponse, TermsVersionResponse } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

export const getTermsVersions = async (termsType: TermsType): Promise<TermsVersionListResponse> => {
  const response = await httpClient.get<ApiResponse<TermsVersionListResponse>>(TERMS_API.TERMS_VERSIONS, {
    params: { termsType },
  });
  return response.data;
};

export const getTermsVersion = async (termsVersionId: number): Promise<TermsVersionResponse> => {
  const response = await httpClient.get<ApiResponse<TermsVersionResponse>>(TERMS_API.TERMS_VERSION(termsVersionId));
  return response.data;
};
