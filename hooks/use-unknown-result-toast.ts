import { useCallback, useEffect, useRef } from 'react';

import { useToast } from '@/components/common/toast/use-toast';

export const useUnknownResultToast = ({ isKept }: { isKept?: boolean } = {}) => {
  const { showToast, hideToast } = useToast();
  const toastIdRef = useRef<number | null>(null);

  const hideUnknownResultToast = useCallback(() => {
    if (toastIdRef.current !== null) hideToast(toastIdRef.current);
    toastIdRef.current = null;
  }, [hideToast]);

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 토스트를 함께 닫는다
  useEffect(() => hideUnknownResultToast, [hideUnknownResultToast]);

  const showUnknownResultToast = (onRetry: () => void) => {
    toastIdRef.current = showToast({ variant: 'unknownResult', onRetry, isKept });
  };

  return { showUnknownResultToast, hideUnknownResultToast };
};
