import { CLUB_ERROR_CODE } from '@/services/club';

import type { ReportReason } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const CHAT_API = {
  CHAT: (clubId: number) => `/v1/clubs/${clubId}/chat`,
  MESSAGES: (clubId: number) => `/v1/clubs/${clubId}/chat/messages`,
  STREAM: (clubId: number) => `/v1/clubs/${clubId}/chat/stream`,
  MESSAGE: (clubId: number, messageId: number) => `/v1/clubs/${clubId}/chat/messages/${messageId}`,
  MESSAGE_REPORTS: (clubId: number, messageId: number) => `/v1/clubs/${clubId}/chat/messages/${messageId}/reports`,
  READ: (clubId: number) => `/v1/clubs/${clubId}/chat/read`,
  NOTIFICATION_ENABLED: (clubId: number) => `/v1/clubs/${clubId}/chat/notification-enabled`,
  MY_CHAT_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/members/me`,
  UNREAD_COUNTS: '/v1/clubs/me/chat/unread-counts',
} as const;

export const CHAT_REFETCH_INTERVAL_MS = 60_000;

export const CHAT_MESSAGE_TEXT_MAX_LENGTH = 1000;
export const REPORT_REASON_TEXT_MAX_LENGTH = 300;

// 서버가 여기서 세기를 멈추므로 이 값은 '이상' 이라는 뜻이다
export const MAX_CHAT_UNREAD_COUNT = 100;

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
