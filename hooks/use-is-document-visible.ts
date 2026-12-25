import { useSyncExternalStore } from 'react';

const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

const getIsDocumentVisible = (): boolean => document.visibilityState === 'visible';

const getServerIsDocumentVisible = () => true;

export const useIsDocumentVisible = (): boolean =>
  useSyncExternalStore(subscribeVisibility, getIsDocumentVisible, getServerIsDocumentVisible);
