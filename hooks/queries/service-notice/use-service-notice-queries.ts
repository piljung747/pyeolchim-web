import { queryOptions, useQuery } from '@tanstack/react-query';

import type { RefetchOptions } from '@/hooks/queries/club/use-club-queries';
import {
  getImportantServiceNotice,
  getServiceNotices,
  type ServiceNoticeSearchRequest,
} from '@/services/service-notice';
import { queryKeys } from '@/shared/lib/query-key-factory';

// 실패하면 그 자리의 [다시 시도] 가 맡으므로 재시도로 실패 자리를 늦추지 않는다
export const serviceNoticesQueryOptions = (params: ServiceNoticeSearchRequest) =>
  queryOptions({
    queryKey: queryKeys.serviceNotice.list(params),
    queryFn: () => getServiceNotices(params),
    retry: false,
  });

export const importantServiceNoticeQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.serviceNotice.important(),
    queryFn: getImportantServiceNotice,
  });

export const useServiceNotices = (params: ServiceNoticeSearchRequest) => useQuery(serviceNoticesQueryOptions(params));

export const useImportantServiceNotice = (options: RefetchOptions = {}) =>
  useQuery({ ...importantServiceNoticeQueryOptions(), refetchInterval: options.refetchInterval });
