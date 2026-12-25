import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ChatMessageResponse } from '@/services/chat';

import type { UseChatScrollParams } from '../types';

const BOTTOM_THRESHOLD = 48;
const TOP_THRESHOLD = 24;

interface ScrollAnchor {
  element: Element;
  top: number;
}

// 맨 아래를 보고 있으면 맨 아래를, 아니면 보던 메시지의 자리를 지킨다. 브라우저의 스크롤 고정은 맨 위에서 멈추고 Safari 에는 없다
export const useChatScroll = ({ messageList, unsentMessageCount, onTopReach }: UseChatScrollParams) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLUListElement>(null);
  const isAtBottomRef = useRef(true);
  const anchorRef = useRef<ScrollAnchor | null>(null);
  const previousUnsentMessageCountRef = useRef(unsentMessageCount);
  // 맨 아래를 떠날 때 갖고 있던 메시지다. 맨 아래를 보고 있으면 null 이다
  const [seenMessageList, setSeenMessageList] = useState<readonly ChatMessageResponse[] | null>(null);

  const rememberAnchor = () => {
    const scroller = scrollerRef.current;
    if (scroller === null || contentRef.current === null) return;
    const { top: scrollerTop } = scroller.getBoundingClientRect();
    anchorRef.current = null;
    for (let element = contentRef.current.lastElementChild; element; element = element.previousElementSibling) {
      if (element.getAttribute('role') === 'presentation') continue;
      const top = element.getBoundingClientRect().top - scrollerTop;
      anchorRef.current = { element, top };
      if (top <= 0) return;
    }
  };

  const restorePosition = () => {
    const scroller = scrollerRef.current;
    if (scroller === null) return;
    if (isAtBottomRef.current) {
      scroller.scrollTop = scroller.scrollHeight;
      return;
    }
    const anchor = anchorRef.current;
    if (!anchor?.element.isConnected) return;
    const top = anchor.element.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    if (top !== anchor.top) scroller.scrollTop += top - anchor.top;
  };

  const scrollToBottom = () => {
    isAtBottomRef.current = true;
    setSeenMessageList(null);
    restorePosition();
  };

  useLayoutEffect(() => {
    const isSendStarted = unsentMessageCount > previousUnsentMessageCountRef.current;
    previousUnsentMessageCountRef.current = unsentMessageCount;
    if (isSendStarted) scrollToBottom();
    else restorePosition();
  });

  // 창 크기와 입력칸 높이는 이 목록을 다시 그리지 않고 바뀐다
  useEffect(() => {
    if (scrollerRef.current === null || contentRef.current === null) return;
    const observer = new ResizeObserver(restorePosition);
    observer.observe(scrollerRef.current);
    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, []);

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (scroller === null) return;
    const isAtBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= BOTTOM_THRESHOLD;
    if (isAtBottom !== isAtBottomRef.current) {
      isAtBottomRef.current = isAtBottom;
      setSeenMessageList(isAtBottom ? null : messageList);
    }
    rememberAnchor();
    if (scroller.scrollTop <= TOP_THRESHOLD) onTopReach();
  };

  return { scrollerRef, contentRef, seenMessageList, scrollToBottom, handleScroll };
};
