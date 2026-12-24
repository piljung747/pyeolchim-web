import { useEffect, useEffectEvent, useRef, type MouseEvent } from 'react';

// 포커스를 가진 버튼이 비활성이 되면 브라우저가 다음 프레임에 body 로, 포커스를 가진 토스트가 닫히면 Radix 가 토스트 목록으로 보내므로 그 전후를 모두 잃은 것으로 본다
export const isFocusLost = (): boolean => {
  const { activeElement } = document;
  if (activeElement === null || activeElement === document.body) return true;
  return activeElement.matches(':disabled, [data-toast-viewport]');
};

// 저장하는 동안 비활성이 된 버튼은 포커스를 잃는다. 끝나면 누른 버튼으로 되돌리고, 그 버튼을 쓸 수 없으면 focusFallback 에 맡긴다
export const useReturnFocus = (isPending: boolean, focusFallback: () => void) => {
  const pressedButtonRef = useRef<HTMLButtonElement | null>(null);

  const returnFocus = useEffectEvent(() => {
    const pressedButton = pressedButtonRef.current;
    pressedButtonRef.current = null;
    if (pressedButton === null || !isFocusLost()) return;
    // 그 사이 화면을 내렸을 수 있으므로 포커스가 스크롤을 옮기지 않게 한다
    if (pressedButton.isConnected && !pressedButton.disabled) pressedButton.focus({ preventScroll: true });
    else focusFallback();
  });

  useEffect(() => {
    if (!isPending) returnFocus();
  }, [isPending]);

  return (event: MouseEvent<HTMLButtonElement>) => {
    pressedButtonRef.current = event.currentTarget;
  };
};
