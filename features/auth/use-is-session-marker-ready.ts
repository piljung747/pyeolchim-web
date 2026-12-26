'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useEffect, useState } from 'react';

import { getHasSession } from '@/services/auth';

// 뒤로 가기는 로그아웃하기 전에 받은 화면을 되살려 마커도 옛 값이다. 다른 탭에서 로그인한 새 계정의 것일 수도 있어 무시하지 않고, 지금 쿠키로 한 번 다시 받아 가른다
export function useIsSessionMarkerReady(hasSessionMarker: boolean): boolean {
  const router = useRouter();
  const [isReady, setIsReady] = useState(() => !hasSessionMarker || getHasSession() !== false);

  useEffect(() => {
    if (isReady) return;
    // 한 트랜지션이라야 새로 받은 마커와 함께 그려진다
    startTransition(() => {
      router.refresh();
      setIsReady(true);
    });
  }, [isReady, router]);

  return isReady;
}
