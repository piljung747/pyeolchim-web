import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { getTermsVersion, getTermsVersions, type TermsType } from '@/services/terms';
import { queryKeys } from '@/shared/lib/query-key-factory';

// 실패하면 그 자리의 [다시 시도] 가 맡으므로 재시도로 실패 자리를 늦추지 않는다
export const termsVersionsQueryOptions = (termsType: TermsType) =>
  queryOptions({
    queryKey: queryKeys.terms.versions(termsType),
    queryFn: () => getTermsVersions(termsType),
    retry: false,
  });

export const termsVersionQueryOptions = (termsVersionId: number | null) =>
  queryOptions({
    queryKey: queryKeys.terms.version(termsVersionId),
    queryFn: termsVersionId === null ? skipToken : () => getTermsVersion(termsVersionId),
    retry: false,
  });

export const useTermsVersions = (termsType: TermsType) => useQuery(termsVersionsQueryOptions(termsType));

// 시행 중인 버전의 전문은 목록 조회에 들어 있다. 다른 버전을 고르기 전에는 null 을 줘서 부르지 않는다
export const useTermsVersion = (termsVersionId: number | null) => useQuery(termsVersionQueryOptions(termsVersionId));
