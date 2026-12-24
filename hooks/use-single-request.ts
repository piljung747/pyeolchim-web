import { useRef } from 'react';

// isPending 은 다음 렌더에야 버튼을 잠그므로, 그 사이의 둘째 클릭은 동기로 막는다
export const useSingleRequest = () => {
  const isStartedRef = useRef(false);
  return {
    start: (): boolean => {
      if (isStartedRef.current) return false;
      isStartedRef.current = true;
      return true;
    },
    finish: (): void => {
      isStartedRef.current = false;
    },
  };
};
