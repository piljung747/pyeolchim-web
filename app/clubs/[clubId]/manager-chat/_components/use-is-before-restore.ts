import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

// 떠나 있던 사이 권한이 빠졌을 수 있다. 되살아난 첫 프레임에 옛 화면이 남지 않게 문서가 멈추기 전에 알린다
export const useIsBeforeRestore = (): boolean => {
  const [isBeforeRestore, setIsBeforeRestore] = useState(false);

  useEffect(() => {
    const handlePageHide = (event: PageTransitionEvent) => {
      if (event.persisted) flushSync(() => setIsBeforeRestore(true));
    };
    const handlePageShow = () => setIsBeforeRestore(false);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  return isBeforeRestore;
};
