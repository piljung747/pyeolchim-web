import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

// 재조회(refetchOnReconnect)와 같은 온라인 판정을 써야 띠가 사라지는 때와 다시 불러오는 때가 어긋나지 않는다
const subscribeOnline = (onChange: () => void) => onlineManager.subscribe(onChange);

const getIsOnline = (): boolean => onlineManager.isOnline();

const getServerIsOnline = () => true;

export const useIsOnline = (): boolean => useSyncExternalStore(subscribeOnline, getIsOnline, getServerIsOnline);
