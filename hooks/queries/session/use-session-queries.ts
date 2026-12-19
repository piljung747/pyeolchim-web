import { queryOptions, useQuery } from '@tanstack/react-query';

import { getSession } from '@/services/session';
import { queryKeys } from '@/shared/lib/query-key-factory';

// 401 은 전송 계층이 리프레시로 한 번 복구하고, 그래도 실패하면 세션 종료라 다시 시도할 이유가 없다
export const sessionQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.session.me(),
    queryFn: getSession,
    retry: false,
  });

export const useSession = (options: { enabled?: boolean } = {}) =>
  useQuery({ ...sessionQueryOptions(), enabled: options.enabled ?? true });
