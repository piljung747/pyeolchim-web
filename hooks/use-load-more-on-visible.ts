import { useEffect, useRef, useState } from 'react';

// 다 불러오기 전에 미리 부르려고 화면 아래 끝보다 이만큼 앞에서 닿은 것으로 본다
const LOAD_MORE_ROOT_MARGIN = '0px 0px 200px 0px';

export const useLoadMoreOnVisible = (onVisible: () => void, enabled: boolean) => {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onVisibleRef.current = onVisible;
  }, [onVisible]);

  // enabled 가 다시 켜질 때 관찰을 새로 걸어, 불러온 뒤에도 끝이 보이면 또 부른다
  useEffect(() => {
    if (!enabled || target === null) return;
    const observer = new IntersectionObserver(
      (entryList) => {
        if (entryList.some((entry) => entry.isIntersecting)) onVisibleRef.current();
      },
      { rootMargin: LOAD_MORE_ROOT_MARGIN }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [enabled, target]);

  return setTarget;
};
