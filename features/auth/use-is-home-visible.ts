'use client';

import { useHasSession } from './use-has-session';

// 이 문서의 세션이 끝났어도 다른 탭에서 로그인한 새 계정의 쿠키가 있으면 홈을 열어, 세션 게이트가 그 계정으로 잇게 한다
export function useIsHomeVisible(hasSessionMarker: boolean): boolean {
  const isSessionActive = useHasSession(false);
  return hasSessionMarker || isSessionActive;
}
