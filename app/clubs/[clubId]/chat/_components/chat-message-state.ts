import type { ChatMessageResponse } from '@/services/chat';

import type { ChatMessageAction, ChatMessageState, UnsentChatMessage } from '../types';

export const INITIAL_CHAT_MESSAGE_STATE: ChatMessageState = {
  messageListStat: 'PENDING',
  messageList: [],
  undrawnMessageList: [],
  unsentMessageList: [],
  hasPrevious: false,
  previousMessageListStat: 'IDLE',
  readyCount: 0,
};

// 스트림은 hasMyReport 를 늘 false 로, 읽지 못한 닉네임을 null 로 주므로 이미 아는 값을 지킨다
const mergeChatMessage = (current: ChatMessageResponse, received: ChatMessageResponse): ChatMessageResponse => {
  const [latest, previous] = received.changeSeq > current.changeSeq ? [received, current] : [current, received];
  const deleted = latest.deleted || previous.deleted;
  return {
    ...latest,
    nickname: latest.nickname ?? previous.nickname,
    messageRegisterReqId: latest.messageRegisterReqId ?? previous.messageRegisterReqId,
    hasMyReport: latest.hasMyReport || previous.hasMyReport,
    deleted,
    messageText: deleted ? null : latest.messageText,
  };
};

const mergeMessageList = (
  messageList: readonly ChatMessageResponse[],
  receivedList: readonly ChatMessageResponse[]
): ChatMessageResponse[] => {
  const messageById = new Map(messageList.map((chatMessage) => [chatMessage.messageId, chatMessage]));
  for (const received of receivedList) {
    const current = messageById.get(received.messageId);
    messageById.set(received.messageId, current === undefined ? received : mergeChatMessage(current, received));
  }
  return [...messageById.values()].sort((a, b) => a.messageId - b.messageId);
};

const removeSentMessages = (
  unsentMessageList: UnsentChatMessage[],
  receivedList: readonly ChatMessageResponse[]
): UnsentChatMessage[] =>
  unsentMessageList.filter(
    ({ messageRegisterReqId }) =>
      !receivedList.some((received) => received.messageRegisterReqId === messageRegisterReqId)
  );

// 가진 것보다 앞의 메시지를 바로 그리면 그 사이의 불러오지 않은 메시지가 없는 것처럼 보인다
const receiveMessages = (
  state: ChatMessageState,
  receivedList: readonly ChatMessageResponse[]
): ChatMessageState => {
  const firstMessageId = state.hasPrevious ? (state.messageList[0]?.messageId ?? 0) : 0;
  const isUndrawn = ({ messageId }: ChatMessageResponse) => messageId < firstMessageId;
  return {
    ...state,
    messageList: mergeMessageList(
      state.messageList,
      receivedList.filter((received) => !isUndrawn(received))
    ),
    undrawnMessageList: mergeMessageList(state.undrawnMessageList, receivedList.filter(isUndrawn)),
    unsentMessageList: removeSentMessages(state.unsentMessageList, receivedList),
  };
};

const patchMessage = (
  state: ChatMessageState,
  messageId: number,
  patch: Partial<ChatMessageResponse>
): ChatMessageState => ({
  ...state,
  messageList: state.messageList.map((chatMessage) =>
    chatMessage.messageId === messageId ? { ...chatMessage, ...patch } : chatMessage
  ),
});

export const chatMessageReducer = (state: ChatMessageState, action: ChatMessageAction): ChatMessageState => {
  switch (action.type) {
    case 'MESSAGE_LIST_REQUESTED':
      return {
        ...INITIAL_CHAT_MESSAGE_STATE,
        unsentMessageList: state.unsentMessageList,
        readyCount: state.readyCount,
      };
    case 'MESSAGE_LIST_RECEIVED':
      return {
        ...state,
        messageListStat: 'RECEIVED',
        messageList: mergeMessageList([], action.response.messageList),
        hasPrevious: action.response.hasPrevious,
        unsentMessageList: removeSentMessages(state.unsentMessageList, action.response.messageList),
      };
    case 'MESSAGE_LIST_REQ_FAILED':
      return { ...state, messageListStat: 'REQ_FAILED' };
    case 'PREVIOUS_MESSAGE_LIST_REQUESTED':
      return { ...state, previousMessageListStat: 'PENDING' };
    case 'PREVIOUS_MESSAGE_LIST_RECEIVED':
      // 기다리는 사이 목록을 처음부터 다시 받았으면 이 응답은 지금 목록의 앞이 아니다
      if (state.messageList[0]?.messageId !== action.firstMessageId) return state;
      return receiveMessages(
        {
          ...state,
          messageList: mergeMessageList(state.messageList, action.response.messageList),
          undrawnMessageList: [],
          hasPrevious: action.response.hasPrevious,
          previousMessageListStat: 'IDLE',
        },
        state.undrawnMessageList
      );
    case 'PREVIOUS_MESSAGE_LIST_REQ_FAILED':
      return state.previousMessageListStat === 'PENDING' ? { ...state, previousMessageListStat: 'REQ_FAILED' } : state;
    case 'MESSAGE_RECEIVED':
      return receiveMessages(state, [action.chatMessage]);
    case 'MESSAGE_DELETED':
      return patchMessage(state, action.messageId, { deleted: true, messageText: null });
    case 'MESSAGE_REPORTED':
      return patchMessage(state, action.messageId, { hasMyReport: true });
    case 'SEND_STARTED':
      return {
        ...state,
        unsentMessageList: [
          ...state.unsentMessageList,
          {
            messageRegisterReqId: action.messageRegisterReqId,
            messageText: action.messageText,
            unsentChatMessageStat: 'SENDING',
          },
        ],
      };
    case 'UNSENT_MESSAGE_STAT_CHANGED':
      return {
        ...state,
        unsentMessageList: state.unsentMessageList.map((unsentMessage) =>
          unsentMessage.messageRegisterReqId === action.messageRegisterReqId
            ? { ...unsentMessage, unsentChatMessageStat: action.unsentChatMessageStat }
            : unsentMessage
        ),
      };
    case 'UNSENT_MESSAGE_REMOVED':
      return {
        ...state,
        unsentMessageList: state.unsentMessageList.filter(
          ({ messageRegisterReqId }) => messageRegisterReqId !== action.messageRegisterReqId
        ),
      };
    case 'READY':
      return { ...state, readyCount: state.readyCount + 1 };
  }
};

// seenMessageList 가 null 이면 맨 아래를 보고 있다. 끊긴 사이 놓친 메시지는 내가 보낸 것보다 ID 가 작을 수 있어, 가장 큰 ID 뒤의 것만 세면 빠진다
export const countUnseenMessages = (
  messageList: readonly ChatMessageResponse[],
  { seenMessageList, myAccountId }: { seenMessageList: readonly ChatMessageResponse[] | null; myAccountId: number }
): number => {
  if (seenMessageList === null) return 0;
  const seenMessageIdSet = new Set(seenMessageList.map(({ messageId }) => messageId));
  const firstSeenMessageId = seenMessageList[0]?.messageId ?? 0;
  return messageList.filter(
    ({ messageId, accountId, deleted }) =>
      messageId > firstSeenMessageId && !seenMessageIdSet.has(messageId) && accountId !== myAccountId && !deleted
  ).length;
};
