import { useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';

// 팝업보다 나중에 뜬 결과 모름 토스트가 있으면 radix 는 ESC 를 토스트에만 보내고 토스트는 닫히지 않으므로, 그때만 팝업을 대신 닫는다
export const useCloseOnToastEscape = (onClose: () => void) => {
  const receivedEventRef = useRef<KeyboardEvent | null>(null);
  return {
    onEscapeKeyDown: (event: KeyboardEvent): void => {
      receivedEventRef.current = event;
    },
    onKeyDown: (event: ReactKeyboardEvent): void => {
      // 저절로 닫히는 토스트는 ESC 를 취소하지 않고 자기만 닫으므로 팝업은 그대로 둔다
      const isIgnoredByToast = event.defaultPrevented && event.nativeEvent !== receivedEventRef.current;
      if (event.key === 'Escape' && isIgnoredByToast) onClose();
    },
  };
};
