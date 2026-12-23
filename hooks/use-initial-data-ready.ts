import { useState } from 'react';

import type { UseQueryResult } from '@tanstack/react-query';

type InitialQuery = Pick<UseQueryResult, 'data' | 'isStale' | 'isFetching'>;

const isInitialDataReceived = ({ data, isStale, isFetching }: InitialQuery): boolean =>
  data !== undefined && !(isStale && isFetching);

// 낡은 캐시는 새 값보다 먼저 오고 폼은 처음 값을 한 번만 읽으므로, 다시 받기가 끝날 때까지 폼을 만들지 않게 한다
export const useInitialDataReady = (queryList: readonly InitialQuery[]): boolean => {
  // 편집 중의 재조회가 폼을 내리지 않게, 한 번 참이 되면 참으로 남긴다
  const [isReady, setIsReady] = useState(false);
  if (!isReady && queryList.every(isInitialDataReceived)) setIsReady(true);
  return isReady;
};
