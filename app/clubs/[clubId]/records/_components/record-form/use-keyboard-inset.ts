import { useEffect, type RefObject } from 'react';

// 모바일 브라우저의 키보드는 sticky 의 기준인 레이아웃 화면을 줄이지 않고 덮기만 해서, 가려진 높이를 CSS 변수로 넘겨 바를 옮긴다
export const useKeyboardInset = (rootRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const { visualViewport } = window;
    if (visualViewport === null) return;
    const updateInset = () => {
      const { offsetTop, height } = visualViewport;
      const bottomInset = Math.max(0, document.documentElement.clientHeight - offsetTop - height);
      rootRef.current?.style.setProperty('--keyboard-inset-top', `${Math.max(0, offsetTop)}px`);
      rootRef.current?.style.setProperty('--keyboard-inset-bottom', `${bottomInset}px`);
    };
    updateInset();
    visualViewport.addEventListener('resize', updateInset);
    visualViewport.addEventListener('scroll', updateInset);
    return () => {
      visualViewport.removeEventListener('resize', updateInset);
      visualViewport.removeEventListener('scroll', updateInset);
    };
  }, [rootRef]);
};
