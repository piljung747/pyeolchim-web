import { useCallback, useEffect, useRef } from 'react';

import { isFocusLost } from '@/hooks/use-return-focus';

// 폭에 따라 숨은 버튼, 비활성인 칸, 화면에서 빠진 요소는 focus() 를 불러도 초점을 받지 않으므로 실제로 받은 첫 요소에서 멈춘다
export const focusFirst = (elementList: readonly (HTMLElement | null)[]): void => {
  for (const element of elementList) {
    if (element === null) continue;
    element.focus({ preventScroll: true });
    if (document.activeElement === element) return;
  }
};

// 초점을 받을 버튼은 상태가 바뀐 뒤에야 그려지므로 다음 렌더 뒤에 옮긴다. 그 사이 사람이 다른 칸으로 갔으면 옮기지 않는다
export const useFocusAfterRender = (getElementList: () => readonly (HTMLElement | null)[]) => {
  const isRequestedRef = useRef(false);

  useEffect(() => {
    if (!isRequestedRef.current) return;
    isRequestedRef.current = false;
    if (isFocusLost()) focusFirst(getElementList());
  });

  return useCallback(() => {
    isRequestedRef.current = true;
  }, []);
};
