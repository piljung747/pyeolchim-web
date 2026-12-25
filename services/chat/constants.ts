import { CLUB_ERROR_CODE } from '@/services/club';

import type { ReportReason } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const CHAT_API = {
  CHAT: (clubId: number) => `/v1/clubs/${clubId}/chat`,
  MANAGER_CHAT: (clubId: number) => `/v1/clubs/${clubId}/manager-chat`,
  MESSAGES: {
    ALL_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/messages`,
    MANAGER: (clubId: number) => `/v1/clubs/${clubId}/manager-chat/messages`,
  },
  STREAM: {
    ALL_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/stream`,
    MANAGER: (clubId: number) => `/v1/clubs/${clubId}/manager-chat/stream`,
  },
  MESSAGE: {
    ALL_MEMBER: (clubId: number, messageId: number) => `/v1/clubs/${clubId}/chat/messages/${messageId}`,
    MANAGER: (clubId: number, messageId: number) => `/v1/clubs/${clubId}/manager-chat/messages/${messageId}`,
  },
  // 관리자 톡방의 메시지도 이 경로로 신고한다
  MESSAGE_REPORTS: (clubId: number, messageId: number) => `/v1/clubs/${clubId}/chat/messages/${messageId}/reports`,
  READ: {
    ALL_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/read`,
    MANAGER: (clubId: number) => `/v1/clubs/${clubId}/manager-chat/read`,
  },
  NOTIFICATION_ENABLED: {
    ALL_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/notification-enabled`,
    MANAGER: (clubId: number) => `/v1/clubs/${clubId}/manager-chat/notification-enabled`,
  },
  MY_CHAT_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/members/me`,
  UNREAD_COUNTS: '/v1/clubs/me/chat/unread-counts',
} as const;

export const CHAT_REFETCH_INTERVAL_MS = 60_000;
// 권한이 빠진 화면은 스트림의 신호를 놓쳐도 15초 안에 닫혀야 한다. 나머지 3초는 응답을 기다리는 몫이다
export const MANAGER_CHAT_REFETCH_INTERVAL_MS = 12_000;

export const CHAT_MESSAGE_TEXT_MAX_LENGTH = 1000;
export const REPORT_REASON_TEXT_MAX_LENGTH = 300;

// 서버가 여기서 세기를 멈추므로 이 값은 '이상' 이라는 뜻이다
export const MAX_CHAT_UNREAD_COUNT = 100;
export const MAX_VISIBLE_CHAT_UNREAD_COUNT = 99;

export const CHAT_UNREAD_COUNT_TEXT = {
  COUNT: (unreadCount: number) => `안 읽은 메시지 ${unreadCount}개`,
  COUNT_OR_MORE: (unreadCount: number) => `안 읽은 메시지 ${unreadCount}개 이상`,
} as const;

export const REPORT_REASON_OPTION_LIST: readonly { value: ReportReason; label: string }[] = [
  { value: 'ABUSE', label: '욕설·비방' },
  { value: 'PERSONAL_INFO', label: '개인정보 노출' },
  { value: 'SPAM', label: '광고·도배' },
  { value: 'ETC', label: '기타' },
];

export const CHAT_ERROR_MESSAGE = {
  [CLUB_ERROR_CODE.CHAT_DISABLED]: '이 모임은 채팅을 쓰지 않아요',
  [CLUB_ERROR_CODE.CHAT_LEFT]: '채팅방에서 나갔어요',
  [CLUB_ERROR_CODE.CHAT_MESSAGE_NOT_FOUND]: '지워진 메시지예요',
  [CLUB_ERROR_CODE.REPORT_ALREADY_EXISTS]: '이미 신고했어요',
} as const;
