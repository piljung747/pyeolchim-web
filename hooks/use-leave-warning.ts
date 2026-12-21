import { useCallback, useEffect, useRef } from 'react';

// 성공 뒤 이동이 문서 이동으로 바뀌어도 저장을 마친 화면이 경고를 띄우지 않게, 이동 전에 disableLeaveWarning 을 부른다
export const useLeaveWarning = (isDirty: boolean): { disableLeaveWarning: () => void } => {
  const isLeaveWarningOffRef = useRef(false);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isLeaveWarningOffRef.current) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const disableLeaveWarning = useCallback(() => {
    isLeaveWarningOffRef.current = true;
  }, []);

  return { disableLeaveWarning };
};
