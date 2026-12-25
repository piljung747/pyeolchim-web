import type { ChatRoomType } from '@/services/chat';

import type { ChatRoomText } from './types';

export const CHAT_ID = {
  MESSAGE_LIST: 'chat-message-list',
  MESSAGE_TEXT: 'chat-message-text',
  MESSAGE_MENU: (messageId: number) => `chat-message-menu-${messageId}`,
  INFO: 'chat-info',
  LEAVE: 'chat-leave',
  REENTER: 'chat-reenter',
} as const;

export const CHAT_TEXT = {
  INFO_CLOSE: '닫기',
  TODAY: '오늘',
  DELETED_MESSAGE: '삭제된 메시지예요',
  EMPTY: '첫 인사를 남겨 보세요',
  EMPTY_GUIDE: '이 모임 모임원만 볼 수 있어요',
  LEFT: '채팅방에서 나갔어요',
  LEFT_GUIDE: '모임은 그대로예요. 다시 들어가면 가입한 뒤의 대화를 볼 수 있어요',
  REENTER: '다시 들어가기',
  CLUB_CLOSED: '끝난 모임이라 읽기만 할 수 있어요',
} as const;

export const CHAT_ROOM_TEXT: Readonly<Record<ChatRoomType, ChatRoomText>> = {
  ALL_MEMBER: {
    INFO: '채팅 정보',
    MEMBER_TITLE: (memberCount) => `채팅 모임원 ${memberCount}명`,
    NOTIFICATION_ENABLED: '이 모임 채팅 알림',
    GUIDE: '이 모임 모임원만 볼 수 있어요. 들어온 뒤의 대화부터 보여요',
  },
  MANAGER: {
    INFO: '함께 보는 사람',
    MEMBER_TITLE: (memberCount) => `함께 보는 사람 ${memberCount}명`,
    NOTIFICATION_ENABLED: '이 방 알림',
    GUIDE: '부모임장을 해제하면 이 방을 볼 수 없어요. 지정된 뒤의 대화부터 보여요',
  },
};

export const CHAT_MESSAGE_LIST_TEXT = {
  LABEL: '대화',
  UNSEEN_MESSAGE_COUNT: (unseenMessageCount: number) => `새 메시지 ${unseenMessageCount}개`,
  PREVIOUS_SPINNER_LABEL: '이전 메시지를 불러오는 중',
  PREVIOUS_REQ_FAILED: '잠시 문제가 생겼어요',
  PREVIOUS_RETRY: '다시 시도',
} as const;

export const CHAT_MESSAGE_MENU_TEXT = {
  LABEL: '메시지 메뉴',
  DELETE: '지우기',
  REPORT: '신고',
} as const;

export const UNSENT_CHAT_MESSAGE_TEXT = {
  SEND_FAILED: '보내지 못했어요',
  RESEND: '다시 보내기',
  REMOVE: '지우기',
} as const;

export const CHAT_MESSAGE_FORM_TEXT = {
  LABEL: '메시지',
  PLACEHOLDER: '메시지를 입력해 주세요',
  SUBMIT: '보내기',
  KEY_GUIDE: 'Enter 보내기 · Shift+Enter 줄바꿈',
  DISCONNECTED: '연결되면 보낼 수 있어요',
  MAX_LENGTH_EXCEEDED: (maxLength: number) => `${maxLength}자까지 보낼 수 있어요`,
} as const;

export const CHAT_MEMBER_TEXT = {
  ME: ' (나)',
  MORE: (hiddenMemberCount: number) => `모임원 ${hiddenMemberCount}명 더 보기`,
} as const;

export const CHAT_SETTING_TEXT = {
  LEAVE: '채팅방 나가기',
} as const;

export const CHAT_LEAVE_ALERT_TEXT = {
  TITLE: '채팅방에서 나갈까요?',
  DESCRIPTION: '모임은 그대로예요.\n채팅 탭에서 언제든 다시 들어올 수 있어요.',
  CONFIRM: '나가기',
  LEFT: '채팅방에서 나갔어요',
} as const;

export const CHAT_MESSAGE_REPORT_TEXT = {
  TITLE: '메시지 신고',
  REPORTED: '신고를 접수했어요',
} as const;
