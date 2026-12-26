import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';

import { useInvalidateQueryKeyList } from '@/hooks/queries/club/use-club-member-queries';
import { getInquiries, isInquiryRegisterRejectedError, registerInquiry } from '@/services/inquiry';
import { queryKeys } from '@/shared/lib/query-key-factory';

// 실패하면 그 자리의 [다시 시도] 가 맡으므로 재시도로 실패 자리를 늦추지 않는다
export const inquiriesQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.inquiry.list(),
    queryFn: getInquiries,
    retry: false,
  });

export const useInquiries = () => useQuery(inquiriesQueryOptions());

// 상자를 접을 때 새 줄이 이미 있도록 목록을 다시 받을 때까지 기다린다
export const useRegisterInquiry = () => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: registerInquiry,
    onSuccess: () => invalidateQueryKeyList([queryKeys.inquiry.list()]),
    // 저장됐을지 모르는 문의가 있다. 화면을 떠났다 돌아온 사람이 목록에 없는 줄 알고 또 보내지 않게 다시 받는다
    onError: (error) => {
      if (!isInquiryRegisterRejectedError(error)) void invalidateQueryKeyList([queryKeys.inquiry.list()]);
    },
  });
};
