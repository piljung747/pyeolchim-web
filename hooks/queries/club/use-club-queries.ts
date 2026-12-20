import { queryOptions, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  getClub,
  getMyClubParticipation,
  getRegions,
  getRegularScheduleNextDts,
  registerClub,
  type RegularScheduleNextDtParams,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

const NEXT_DT_REQUEST_DELAY_MS = 300;

// 없는 모임(200003)은 다시 물어도 같아서, 재시도가 없는 페이지 화면을 몇 초 늦추기만 한다
export const clubQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.byId(clubId),
    queryFn: () => getClub(clubId),
    retry: false,
  });

export const myClubParticipationQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.myParticipation(),
    queryFn: getMyClubParticipation,
  });

export const regionsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.regions(),
    queryFn: getRegions,
  });

export const regularScheduleNextDtsQueryOptions = (params: RegularScheduleNextDtParams | null) =>
  queryOptions({
    queryKey: params ? queryKeys.club.regularScheduleNextDts(params) : queryKeys.club.regularScheduleNextDtsRoot(),
    queryFn: params ? () => getRegularScheduleNextDts(params) : skipToken,
  });

export const useClub = (clubId: number) => useQuery(clubQueryOptions(clubId));

export const useMyClubParticipation = () => useQuery(myClubParticipationQueryOptions());

export const useRegions = () => useQuery(regionsQueryOptions());

const isSameParams = (a: RegularScheduleNextDtParams | null, b: RegularScheduleNextDtParams | null): boolean =>
  a?.repeatType === b?.repeatType && a?.dayOfWeek === b?.dayOfWeek && a?.weekOfMonth === b?.weekOfMonth;

// 칸 값이 정해지지 않았으면 null 을 받는다. 셀렉트를 연달아 바꿀 때마다 부르지 않게 마지막 값만 잠시 뒤 부른다
export const useRegularScheduleNextDts = (params: RegularScheduleNextDtParams | null) => {
  const [requestedParams, setRequestedParams] = useState(params);

  useEffect(() => {
    const timer = setTimeout(() => setRequestedParams(params), NEXT_DT_REQUEST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [params?.repeatType, params?.dayOfWeek, params?.weekOfMonth]);

  const isRequestable = requestedParams !== null && isSameParams(requestedParams, params);
  const query = useQuery({ ...regularScheduleNextDtsQueryOptions(requestedParams), enabled: isRequestable });
  // enabled 는 받아 둔 캐시를 지우지 않으므로, 지금 칸 값과 다른 날짜가 남아 보이지 않게 렌더 게이트를 함께 건다
  return { ...query, data: isRequestable ? query.data : undefined };
};

export const useRegisterClub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerClub,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.club.myParticipation() }),
  });
};
