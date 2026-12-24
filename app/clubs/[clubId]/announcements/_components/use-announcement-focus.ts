import { useCallback, useEffect, useRef } from 'react';

import { focusFirst } from '@/hooks/use-focus-after-render';
import { isFocusLost } from '@/hooks/use-return-focus';

import { ANNOUNCEMENT_ID } from '../constants';

// 권한이 바뀌거나 공지가 지워지면 초점을 받을 버튼이 없을 수 있어 [공지 쓰기], 목록 순으로 물러난다
const FALLBACK_ID_LIST: readonly string[] = [ANNOUNCEMENT_ID.REGISTER, ANNOUNCEMENT_ID.LIST];

export const useAnnouncementFocus = () => {
  const targetIdListRef = useRef<readonly string[]>([]);
  const isRequestedRef = useRef(false);

  const focusTarget = useCallback(() => {
    focusFirst([...targetIdListRef.current, ...FALLBACK_ID_LIST].map((id) => document.getElementById(id)));
    // 고정이 바뀐 줄은 화면 밖으로 옮겨 갈 수 있다
    document.activeElement?.scrollIntoView({ block: 'nearest' });
  }, []);

  // 초점을 받을 줄과 버튼은 상태가 바뀐 뒤에야 그려진다. 그 사이 사람이 다른 곳으로 갔으면 옮기지 않는다
  useEffect(() => {
    if (!isRequestedRef.current) return;
    isRequestedRef.current = false;
    if (isFocusLost()) focusTarget();
  });

  const setFocusTarget = useCallback((idList: readonly string[]) => {
    targetIdListRef.current = idList;
  }, []);

  const requestFocus = useCallback((idList: readonly string[]) => {
    targetIdListRef.current = idList;
    isRequestedRef.current = true;
  }, []);

  return { focusTarget, setFocusTarget, requestFocus };
};
