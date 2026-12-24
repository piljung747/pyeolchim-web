import { useEffect, useRef, type FocusEvent } from 'react';

const PRESS_START_EVENT_LIST = ['pointerdown', 'mousedown'] as const;
const PRESS_END_EVENT_LIST = ['pointerup', 'pointercancel', 'mouseup'] as const;

// 누르는 중에 문구가 생겨 버튼이 밀리면 뗀 자리가 달라져 click 이 나지 않으므로, 누름이 끝난 뒤에 칸을 벗어난 것으로 본다
export const useBlurAfterPress = (onBlur: (input: HTMLInputElement) => void) => {
  const isPressingRef = useRef(false);
  const pendingBlurRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const handlePressStart = ({ button }: MouseEvent) => {
      isPressingRef.current = button === 0;
    };
    const handlePressEnd = () => {
      isPressingRef.current = false;
      const pendingBlur = pendingBlurRef.current;
      pendingBlurRef.current = null;
      // click 은 떼는 이벤트와 같은 태스크에서 나므로 다음 태스크로 미룬다
      if (pendingBlur !== null) setTimeout(pendingBlur);
    };
    // 터치는 pointerup 뒤의 mousedown 에서 초점이 옮겨 가므로 마우스 이벤트도 함께 본다
    for (const type of PRESS_START_EVENT_LIST) window.addEventListener(type, handlePressStart, options);
    for (const type of PRESS_END_EVENT_LIST) window.addEventListener(type, handlePressEnd, options);
    return () => controller.abort();
  }, []);

  return ({ currentTarget: input }: FocusEvent<HTMLInputElement>): void => {
    if (!isPressingRef.current) return onBlur(input);
    pendingBlurRef.current = () => {
      if (document.activeElement !== input) onBlur(input);
    };
  };
};
