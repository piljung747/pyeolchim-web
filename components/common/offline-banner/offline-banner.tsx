'use client';

import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const OFFLINE_BANNER_TEXT = {
  MESSAGE: '인터넷 연결이 끊겼어요. 연결되면 다시 불러올게요',
} as const;

const styles = {
  root: 'flex h-10 items-center justify-center bg-status-warning-subtle text-label-14-medium text-text-primary',
};

// 재조회(refetchOnReconnect)와 같은 온라인 판정을 써야 띠가 사라지는 때와 다시 불러오는 때가 어긋나지 않는다
const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const getIsOnline = () => onlineManager.isOnline();
const getServerIsOnline = () => true;

export function OfflineBanner() {
  const isOnline = useSyncExternalStore(subscribe, getIsOnline, getServerIsOnline);
  if (isOnline) return null;
  return (
    <div role="status" className={styles.root}>
      {OFFLINE_BANNER_TEXT.MESSAGE}
    </div>
  );
}
