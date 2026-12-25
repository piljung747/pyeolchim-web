import { useEffect, useEffectEvent, useRef } from 'react';

import { useMarkChatRead } from '@/hooks/queries/chat/use-chat-queries';
import { useIsDocumentVisible } from '@/hooks/use-is-document-visible';
import { isChatAccessEndCode } from '@/services/chat';
import { getErrorCode } from '@/services/club';

import type { UseChatReadParams } from '../types';

const CHAT_READ_INTERVAL_MS = 1_000;

// 보이는 동안 받은 메시지까지만 읽은 것으로 보낸다
export const useChatRead = ({ clubId, chatRoomType, lastMessageId, onAccessEnd }: UseChatReadParams): void => {
  const { mutateAsync } = useMarkChatRead(clubId, chatRoomType);
  const isDocumentVisible = useIsDocumentVisible();
  const readMessageIdRef = useRef(0);
  const sentMessageIdRef = useRef(0);
  const sentMsRef = useRef(0);
  const timerIdRef = useRef<number | undefined>(undefined);

  const sendRead = useEffectEvent(() => {
    window.clearTimeout(timerIdRef.current);
    timerIdRef.current = undefined;
    const lastReadMessageId = readMessageIdRef.current;
    const previousMessageId = sentMessageIdRef.current;
    if (lastReadMessageId <= previousMessageId) return;
    sentMessageIdRef.current = lastReadMessageId;
    sentMsRef.current = Date.now();
    // 실패하면 다음 메시지가 오거나 화면을 떠날 때 다시 보낸다
    mutateAsync({ lastReadMessageId }).catch((error: unknown) => {
      if (sentMessageIdRef.current === lastReadMessageId) sentMessageIdRef.current = previousMessageId;
      const code = getErrorCode(error);
      // 모임 채팅은 읽음의 실패를 알리지 않지만, 관리자 톡방은 권한이 빠진 것을 아는 대로 닫는다
      if (chatRoomType === 'MANAGER' && isChatAccessEndCode(code, chatRoomType)) onAccessEnd(code);
    });
  });

  useEffect(() => {
    if (!isDocumentVisible) {
      sendRead();
      return;
    }
    if (lastMessageId === undefined) return;
    readMessageIdRef.current = lastMessageId;
    if (timerIdRef.current !== undefined) return;
    const delayMs = sentMsRef.current + CHAT_READ_INTERVAL_MS - Date.now();
    if (delayMs <= 0) sendRead();
    else timerIdRef.current = window.setTimeout(() => sendRead(), delayMs);
  }, [lastMessageId, isDocumentVisible]);

  useEffect(() => () => sendRead(), []);
};
