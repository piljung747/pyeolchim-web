import type { ReactNode, RefObject } from 'react';

import type {
  ChatMemberResponse,
  ChatMessageListResponse,
  ChatMessageResponse,
  ChatResponse,
  ChatRoomType,
  ChatUnreadCountResponse,
  ManagerChatResponse,
} from '@/services/chat';
import type { ClubMemberRole, ClubResponse } from '@/services/club';

export interface ChatContentProps {
  clubId: number;
}

export interface ChatRoomText {
  INFO: string;
  MEMBER_TITLE: (memberCount: number) => string;
  NOTIFICATION_ENABLED: string;
  GUIDE: string;
}

// 관리자 톡방에는 나가기가 없어 chatLeft 도 없다
export type ChatRoomInfo = ManagerChatResponse & Partial<Pick<ChatResponse, 'chatLeft'>>;

export type UnsentChatMessageStat = 'SENDING' | 'SEND_FAILED' | 'UNKNOWN_RESULT';

export interface UnsentChatMessage {
  messageRegisterReqId: string;
  messageText: string;
  unsentChatMessageStat: UnsentChatMessageStat;
}

export type ChatMessageListStat = 'PENDING' | 'RECEIVED' | 'REQ_FAILED';

export type PreviousChatMessageListStat = 'IDLE' | 'PENDING' | 'REQ_FAILED';

export interface ChatMessageState {
  messageListStat: ChatMessageListStat;
  messageList: ChatMessageResponse[];
  // 아직 불러오지 않은 앞쪽 메시지의 변경이다. 이전 메시지를 읽을 때 합친다
  undrawnMessageList: ChatMessageResponse[];
  unsentMessageList: UnsentChatMessage[];
  hasPrevious: boolean;
  previousMessageListStat: PreviousChatMessageListStat;
  readyCount: number;
}

export type ChatMessageAction =
  | { type: 'MESSAGE_LIST_REQUESTED' }
  | { type: 'MESSAGE_LIST_RECEIVED'; response: ChatMessageListResponse }
  | { type: 'MESSAGE_LIST_REQ_FAILED' }
  | { type: 'PREVIOUS_MESSAGE_LIST_REQUESTED' }
  | { type: 'PREVIOUS_MESSAGE_LIST_RECEIVED'; firstMessageId: number; response: ChatMessageListResponse }
  | { type: 'PREVIOUS_MESSAGE_LIST_REQ_FAILED' }
  | { type: 'MESSAGE_RECEIVED'; chatMessage: ChatMessageResponse }
  | { type: 'MESSAGE_DELETED'; messageId: number }
  | { type: 'MESSAGE_REPORTED'; messageId: number }
  | { type: 'SEND_STARTED'; messageRegisterReqId: string; messageText: string }
  | { type: 'UNSENT_MESSAGE_STAT_CHANGED'; messageRegisterReqId: string; unsentChatMessageStat: UnsentChatMessageStat }
  | { type: 'UNSENT_MESSAGE_REMOVED'; messageRegisterReqId: string }
  | { type: 'READY' };

export type ChatStreamStat = 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';

export interface UseChatStreamParams {
  clubId: number;
  chatRoomType: ChatRoomType;
  dispatch: (action: ChatMessageAction) => void;
  onChatChange: () => void;
  onAccessEnd: (code: string) => void;
}

export type UseChatMessagesParams = Omit<UseChatStreamParams, 'dispatch'>;

export interface UseChatReadParams {
  clubId: number;
  chatRoomType: ChatRoomType;
  lastMessageId: number | undefined;
  onAccessEnd: (code: string) => void;
}

export interface UseChatScrollParams {
  messageList: readonly ChatMessageResponse[];
  unsentMessageCount: number;
  onTopReach: () => void;
}

export interface ChatViewProps {
  club: ClubResponse;
  chatRoomType: ChatRoomType;
  chat: ChatRoomInfo | undefined;
  chatUnreadCountList: readonly ChatUnreadCountResponse[];
  firstMessageListStat: ChatMessageListStat;
  isInfoDialogOpen: boolean;
  onInfoDialogOpenChange: (open: boolean) => void;
  onNotificationEnabledChange: (notificationEnabled: boolean) => void;
  onLeaveClick?: () => void;
  children: ReactNode;
}

export interface ChatRoomProps {
  clubId: number;
  chatRoomType: ChatRoomType;
  chat: ChatRoomInfo;
  banner?: ReactNode;
  empty: ReactNode;
  messageTextRef: RefObject<string>;
  // 다시 들어온 직후라 불러온 뒤 입력칸에 초점을 둔다
  isMessageTextFocusRequested?: boolean;
  onMessageListStatChange: (messageListStat: ChatMessageListStat) => void;
  onChatChange: () => void;
  onAccessEnd: (code: string) => void;
  // 채팅을 볼 수 없게 된 실패면 true 를 돌려주고 화면을 그 상태로 바꾼다
  onRejected: (error: unknown) => boolean;
}

export interface ChatMobileHeaderProps {
  chatRoomType: ChatRoomType;
  clubId: number;
  clubName: string;
  onInfoClick: () => void;
}

export interface ChatEmptyProps {
  title: string;
  description?: string;
  variant?: 'default' | 'managerChatAlone';
  children?: ReactNode;
}

export interface ChatReenterSectionProps {
  isPending: boolean;
  onReenter: () => void;
}

export interface ChatMessageListProps extends Omit<ChatMessageState, 'messageListStat' | 'undrawnMessageList' | 'readyCount'> {
  chatRoomType: ChatRoomType;
  myAccountId: number;
  memberList: ChatMemberResponse[];
  empty: ReactNode;
  deletingMessageIdList: readonly number[];
  onPreviousLoad: () => void;
  onDelete: (messageId: number) => void;
  onReport: (messageId: number) => void;
  onResend: (unsentMessage: UnsentChatMessage) => void;
  onUnsentRemove: (messageRegisterReqId: string) => void;
}

export interface ChatDtDividerProps {
  dt: string;
  today: string;
}

export interface ChatMessageRowProps {
  chatMessage: ChatMessageResponse;
  isMyMessage: boolean;
  nickname: string;
  memberRole: ClubMemberRole | null;
  isMobile: boolean;
  isDeleting: boolean;
  onDelete: (messageId: number) => void;
  onReport: (messageId: number) => void;
}

export interface UnsentChatMessageRowProps {
  unsentMessage: UnsentChatMessage;
  onResend: (unsentMessage: UnsentChatMessage) => void;
  onRemove: (messageRegisterReqId: string) => void;
}

export interface ChatMessageMenuProps {
  messageId: number;
  isMyMessage: boolean;
  isDeleting: boolean;
  onDelete: (messageId: number) => void;
  onReport: (messageId: number) => void;
  className?: string;
}

export interface ChatMessageFormProps {
  // 입력줄이 다시 붙어도 쓰던 글을 지킨다
  messageTextRef: RefObject<string>;
  isMessageTextDisabled: boolean;
  isDisconnected: boolean;
  isSending: boolean;
  onSubmit: (messageText: string) => void;
}

export interface ChatAvatarProps {
  accountId: number;
  nickname: string;
  memberRole: ClubMemberRole | null;
  variant: 'message' | 'member';
}

export interface ChatMemberSectionProps {
  chatRoomType: ChatRoomType;
  myAccountId: number;
  memberList: ChatMemberResponse[];
  // 팝업은 제목 줄이 이 제목을 대신한다
  isTitleHidden?: boolean;
  className?: string;
}

export interface ChatSettingCardProps {
  chatRoomType: ChatRoomType;
  notificationEnabled: boolean;
  onNotificationEnabledChange: (notificationEnabled: boolean) => void;
  // 관리자 톡방은 주지 않는다. [채팅방 나가기] 가 없다
  onLeaveClick?: () => void;
  leaveButtonId?: string;
  className?: string;
}

export interface ChatInfoDialogProps {
  chatRoomType: ChatRoomType;
  chat: ChatRoomInfo;
  onNotificationEnabledChange: (notificationEnabled: boolean) => void;
  onLeaveClick?: () => void;
  onClose: () => void;
}

export interface ChatLeaveAlertProps {
  clubId: number;
  isOpen: boolean;
  onRejected: (error: unknown) => boolean;
  onClose: () => void;
}
