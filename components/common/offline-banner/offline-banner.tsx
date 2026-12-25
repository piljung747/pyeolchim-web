'use client';

import { useIsOnline } from '@/hooks/use-is-online';

const OFFLINE_BANNER_TEXT = {
  MESSAGE: '인터넷 연결이 끊겼어요. 연결되면 다시 불러올게요',
} as const;

const styles = {
  root: 'flex h-10 items-center justify-center bg-status-warning-subtle text-label-14-medium text-text-primary',
};

export function OfflineBanner() {
  const isOnline = useIsOnline();
  return isOnline ? null : <DisconnectedBanner />;
}

// 브라우저는 연결돼 있는데 서버와의 연결만 끊긴 화면이 같은 띠를 자기 자리에 그린다
export function DisconnectedBanner() {
  return (
    <div role="status" className={styles.root}>
      {OFFLINE_BANNER_TEXT.MESSAGE}
    </div>
  );
}
