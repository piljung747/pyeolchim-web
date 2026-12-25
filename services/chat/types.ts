import type { ClubMemberRole } from '@/services/club';

// ALL_MEMBER 는 모임 채팅, MANAGER 는 모임장과 부모임장만 보는 관리자 톡방이다
export type ChatRoomType = 'ALL_MEMBER' | 'MANAGER';

export interface ChatMemberResponse {
  accountId: number;
  nickname: string | null;
  memberRole: ClubMemberRole;
}

export interface ChatResponse {
  myAccountId: number;
  chatLeft: boolean;
  notificationEnabled: boolean;
  clubClosed: boolean;
  memberList: ChatMemberResponse[];
}

export interface ManagerChatResponse {
  myAccountId: number;
  notificationEnabled: boolean;
  clubClosed: boolean;
  memberList: ChatMemberResponse[];
}

export interface ChatMessageResponse {
  messageId: number;
  accountId: number;
  // 스트림에서는 닉네임을 읽지 못했을 때도 null 이다
  nickname: string | null;
  // 모임을 떠난 사람이면 null 이다
  memberRole: ClubMemberRole | null;
  // 지운 메시지면 null 이다
  messageText: string | null;
  sendDtm: string;
  deleted: boolean;
  // 스트림에서는 늘 false 라 화면이 가진 true 를 되돌리지 않는다
  hasMyReport: boolean;
  // 내가 보낸 메시지만 값이 있다
  messageRegisterReqId: string | null;
  changeSeq: number;
}

export interface ChatMessageListResponse {
  messageList: ChatMessageResponse[];
  hasPrevious: boolean;
  lastChangeSeq: number;
}

export interface ChatMessageRegisterRequest {
  messageText: string;
  messageRegisterReqId: string;
}

export type ReportReason = 'ABUSE' | 'PERSONAL_INFO' | 'SPAM' | 'ETC';

export interface ReportRegisterRequest {
  reportReason: ReportReason;
  // reportReason 이 ETC 일 때만 값이 있다
  reportReasonText: string | null;
}

export interface ChatReadUpdateRequest {
  lastReadMessageId: number;
}

export interface ChatNotificationEnabledUpdateRequest {
  notificationEnabled: boolean;
}

export interface ChatUnreadCountResponse {
  clubId: number;
  unreadCount: number;
  // 내가 모임 관리자인 모임에만 있다
  managerChatUnreadCount?: number;
}

export type ChatStreamEvent =
  | { eventType: 'HEARTBEAT' }
  | { eventType: 'MESSAGE_CHANGED'; data: ChatMessageResponse }
  | { eventType: 'READY'; data: { lastChangeSeq: number } }
  | { eventType: 'CHAT_CHANGED' }
  | { eventType: 'RESET' }
  | { eventType: 'ACCESS_ENDED'; data: { code: string } };
