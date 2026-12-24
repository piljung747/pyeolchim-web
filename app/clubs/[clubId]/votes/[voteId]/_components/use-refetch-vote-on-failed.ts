import { useEffect, useRef, useState } from 'react';

import type { RefetchVote } from '../types';

type RefetchedVote = Awaited<ReturnType<RefetchVote>>;

export const useRefetchVoteOnFailed = (refetchVote: RefetchVote) => {
  const isUnmountedRef = useRef(false);
  const [isRefetchingVote, setIsRefetchingVote] = useState(false);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  // 화면을 떠난 뒤에 끝난 조회가 결과 모름 토스트를 다시 띄우면 닫아 줄 화면이 없다
  const refetchVoteOnFailed = async (onRefetched: (refetchedVote: RefetchedVote) => void): Promise<void> => {
    setIsRefetchingVote(true);
    // 변경 훅이 이미 다시 받고 있으면 그 응답을 함께 쓴다. 서버가 부를 때마다 표지를 외부에서 찾는다
    const refetchedVote = await refetchVote({ cancelRefetch: false });
    if (isUnmountedRef.current) return;
    setIsRefetchingVote(false);
    onRefetched(refetchedVote);
  };

  return { isRefetchingVote, refetchVoteOnFailed };
};
