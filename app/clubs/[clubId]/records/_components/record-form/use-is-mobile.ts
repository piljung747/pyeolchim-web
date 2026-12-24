import { useSyncExternalStore } from 'react';

// Tailwind 의 max-md 와 같은 조건이라야 768 경계에서 CSS 와 갈리지 않는다
const MOBILE_MEDIA_QUERY = 'not all and (min-width: 48rem)';

const subscribeMobile = (onChange: () => void) => {
  const mediaQueryList = window.matchMedia(MOBILE_MEDIA_QUERY);
  mediaQueryList.addEventListener('change', onChange);
  return () => mediaQueryList.removeEventListener('change', onChange);
};

const getServerIsMobile = () => false;

export const getIsMobile = (): boolean => window.matchMedia(MOBILE_MEDIA_QUERY).matches;

export const useIsMobile = (): boolean => useSyncExternalStore(subscribeMobile, getIsMobile, getServerIsMobile);
