import { useRef } from 'react';

import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';

import { VOTE_ID } from '../constants';

// 후보를 내리거나 투표가 마감되면 초점을 받을 버튼이 없을 수 있어 [후보 올리기], 본문 순으로 물러난다
const FALLBACK_ID_LIST: readonly string[] = [VOTE_ID.CANDIDATE_REGISTER, VOTE_ID.CONTENT];

export const useVoteFocus = () => {
  const targetIdListRef = useRef<readonly string[]>([]);
  const getElementList = () =>
    [...targetIdListRef.current, ...FALLBACK_ID_LIST].map((id) => document.getElementById(id));
  const requestFocusAfterRender = useFocusAfterRender(getElementList);

  const setFocusTarget = (idList: readonly string[]) => {
    targetIdListRef.current = idList;
  };

  return {
    setFocusTarget,
    focusTarget: () => focusFirst(getElementList()),
    focusNow: (idList: readonly string[]) => {
      setFocusTarget(idList);
      focusFirst(getElementList());
    },
    requestFocus: (idList: readonly string[]) => {
      setFocusTarget(idList);
      requestFocusAfterRender();
    },
  };
};
