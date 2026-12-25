import { useEffect, useEffectEvent, useReducer, useRef } from 'react';

import { isUnauthorizedError } from '@/services/auth';
import { getChatMessages, registerChatMessage } from '@/services/chat';
import { getErrorCode, isUnknownResultError } from '@/services/club';

import type { UnsentChatMessage, UseChatMessagesParams } from '../types';
import { chatMessageReducer, INITIAL_CHAT_MESSAGE_STATE } from './chat-message-state';
import { useChatStream } from './use-chat-stream';

// 메시지는 이 훅의 메모리에만 둔다. 쿼리 캐시와 브라우저 저장소에는 두지 않는다
export const useChatMessages = ({ clubId, chatRoomType, onChatChange, onAccessEnd }: UseChatMessagesParams) => {
  const [state, dispatch] = useReducer(chatMessageReducer, INITIAL_CHAT_MESSAGE_STATE);
  const { chatStreamStat, reopenStream, retryMessageList } = useChatStream({
    clubId,
    chatRoomType,
    dispatch,
    onChatChange,
    onAccessEnd,
  });
  const isMountedRef = useRef(false);
  const isPreviousRequestedRef = useRef(false);
  const registeringReqIdSetRef = useRef(new Set<string>());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const register = async (
    { messageRegisterReqId, messageText }: Pick<UnsentChatMessage, 'messageRegisterReqId' | 'messageText'>,
    { isResultChecked = false }: { isResultChecked?: boolean } = {}
  ): Promise<void> => {
    if (registeringReqIdSetRef.current.has(messageRegisterReqId)) return;
    registeringReqIdSetRef.current.add(messageRegisterReqId);
    try {
      const chatMessage = await registerChatMessage(clubId, chatRoomType, { messageRegisterReqId, messageText });
      dispatch({ type: 'MESSAGE_RECEIVED', chatMessage });
    } catch (error) {
      if (!isMountedRef.current) return;
      const isUnknownResult = isUnknownResultError(error);
      dispatch({
        type: 'UNSENT_MESSAGE_STAT_CHANGED',
        messageRegisterReqId,
        // 스트림으로 확인하고 다시 냈는데도 모르면 사람에게 맡긴다. 번호가 같아 다시 보내도 둘이 되지 않는다
        unsentChatMessageStat: isUnknownResult && !isResultChecked ? 'UNKNOWN_RESULT' : 'SEND_FAILED',
      });
      const code = getErrorCode(error);
      if (isUnknownResult) reopenStream();
      else if (code !== null) onAccessEnd(code);
    } finally {
      registeringReqIdSetRef.current.delete(messageRegisterReqId);
    }
  };

  const registerUnknownResultMessages = useEffectEvent(() => {
    for (const unsentMessage of state.unsentMessageList) {
      if (unsentMessage.unsentChatMessageStat === 'UNKNOWN_RESULT') {
        void register(unsentMessage, { isResultChecked: true });
      }
    }
  });

  // READY 앞에 온 메시지까지 합친 목록을 보아야 이미 저장된 메시지를 다시 내지 않는다
  useEffect(() => {
    if (state.readyCount > 0) registerUnknownResultMessages();
  }, [state.readyCount]);

  const send = (messageText: string) => {
    const messageRegisterReqId = crypto.randomUUID();
    dispatch({ type: 'SEND_STARTED', messageRegisterReqId, messageText });
    void register({ messageRegisterReqId, messageText });
  };

  const resend = (unsentMessage: UnsentChatMessage) => {
    const { messageRegisterReqId } = unsentMessage;
    dispatch({ type: 'UNSENT_MESSAGE_STAT_CHANGED', messageRegisterReqId, unsentChatMessageStat: 'SENDING' });
    void register(unsentMessage);
  };

  const requestPreviousMessageList = async (): Promise<void> => {
    const firstMessageId = state.messageList[0]?.messageId;
    if (!state.hasPrevious || firstMessageId === undefined || isPreviousRequestedRef.current) return;
    isPreviousRequestedRef.current = true;
    dispatch({ type: 'PREVIOUS_MESSAGE_LIST_REQUESTED' });
    try {
      const response = await getChatMessages(clubId, chatRoomType, { firstMessageId });
      dispatch({ type: 'PREVIOUS_MESSAGE_LIST_RECEIVED', firstMessageId, response });
    } catch (error) {
      if (!isMountedRef.current || isUnauthorizedError(error)) return;
      dispatch({ type: 'PREVIOUS_MESSAGE_LIST_REQ_FAILED' });
      const code = getErrorCode(error);
      if (code !== null) onAccessEnd(code);
    } finally {
      isPreviousRequestedRef.current = false;
    }
  };

  return { state, dispatch, chatStreamStat, isMountedRef, retryMessageList, send, resend, requestPreviousMessageList };
};
