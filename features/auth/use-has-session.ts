'use client';

import { useSyncExternalStore } from 'react';

import { getHasSession, subscribeHasSession } from '@/services/auth';

import { useReloadOnRestore } from './use-reload-on-restore';

const getServerHasSession = (): null => null;

// 세션 마커는 서버가 문서를 만든 때의 값이고 뒤로 가기는 그 값을 되살리므로, 이 문서에서 겪은 로그인·종료가 있으면 그것을 따른다
export function useHasSessionWithoutReload(hasSessionMarker: boolean): boolean {
  const hasSession = useSyncExternalStore(subscribeHasSession, getHasSession, getServerHasSession);
  return hasSession ?? hasSessionMarker;
}

export function useHasSession(hasSessionMarker: boolean): boolean {
  useReloadOnRestore();
  return useHasSessionWithoutReload(hasSessionMarker);
}
