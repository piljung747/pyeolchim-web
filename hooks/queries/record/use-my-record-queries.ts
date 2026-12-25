import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/shared/lib/query-key-factory';

// 낡음 표시만 하면 다시 연 내 기록이 옛 값을 확정된 것처럼 보이고, 다시 받기가 실패해도 옛 값이 실패 안내를 가린다
export const useRemoveMyRecordQueriesOnMyRecordChange = () => {
  const queryClient = useQueryClient();
  return () => queryClient.removeQueries({ queryKey: queryKeys.record.myRoot(), type: 'inactive' });
};
