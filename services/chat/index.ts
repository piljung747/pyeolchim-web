import { CLUB_ERROR_CODE, getErrorCode } from '@/services/club';
import { HttpError, httpClient, streamClient, type ApiResponse, type StreamEvent } from '@/shared/api';

import { CHAT_API, CHAT_UNREAD_COUNT_TEXT, MAX_CHAT_UNREAD_COUNT, MAX_VISIBLE_CHAT_UNREAD_COUNT } from './constants';
import { chatStreamEventSchema } from './schema';
import type {
  ChatMessageListResponse,
  ChatMessageRegisterRequest,
  ChatMessageResponse,
  ChatNotificationEnabledUpdateRequest,
  ChatReadUpdateRequest,
  ChatResponse,
  ChatRoomType,
  ChatStreamEvent,
  ChatUnreadCountResponse,
  ManagerChatResponse,
  ReportRegisterRequest,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';

// 봉투는 여기서 벗긴다. 훅과 화면은 data 만 본다
export const getChat = async (clubId: number): Promise<ChatResponse> => {
  const response = await httpClient.get<ApiResponse<ChatResponse>>(CHAT_API.CHAT(clubId));
  return response.data;
};

export const getManagerChat = async (clubId: number): Promise<ManagerChatResponse> => {
  const response = await httpClient.get<ApiResponse<ManagerChatResponse>>(CHAT_API.MANAGER_CHAT(clubId));
  return response.data;
};

export const getChatMessages = async (
  clubId: number,
  chatRoomType: ChatRoomType,
  { firstMessageId, signal }: { firstMessageId?: number; signal?: AbortSignal } = {}
): Promise<ChatMessageListResponse> => {
  const response = await httpClient.get<ApiResponse<ChatMessageListResponse>>(
    CHAT_API.MESSAGES[chatRoomType](clubId),
    { params: { firstMessageId }, signal }
  );
  return response.data;
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const toChatStreamEvent = ({ eventType, data }: StreamEvent): ChatStreamEvent | null =>
  chatStreamEventSchema.safeParse({ eventType, data: parseJson(data) }).data ?? null;

// 서버가 나중에 더한 이벤트나 모양이 다른 이벤트에 연결이 끝나지 않게 건너뛴다
export async function* openChatStream(
  clubId: number,
  chatRoomType: ChatRoomType,
  { lastChangeSeq, signal }: { lastChangeSeq: number; signal: AbortSignal }
): AsyncGenerator<ChatStreamEvent, void, undefined> {
  const path = CHAT_API.STREAM[chatRoomType](clubId);
  for await (const streamEvent of streamClient.open(path, { params: { lastChangeSeq }, signal })) {
    const chatStreamEvent = toChatStreamEvent(streamEvent);
    if (chatStreamEvent !== null) yield chatStreamEvent;
  }
}

export const registerChatMessage = async (
  clubId: number,
  chatRoomType: ChatRoomType,
  body: ChatMessageRegisterRequest
): Promise<ChatMessageResponse> => {
  const response = await httpClient.post<ApiResponse<ChatMessageResponse>>(
    CHAT_API.MESSAGES[chatRoomType](clubId),
    body
  );
  return response.data;
};

export const deleteChatMessage = async (
  clubId: number,
  chatRoomType: ChatRoomType,
  messageId: number
): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CHAT_API.MESSAGE[chatRoomType](clubId, messageId));
};

export const registerChatMessageReport = async (
  clubId: number,
  messageId: number,
  body: ReportRegisterRequest
): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CHAT_API.MESSAGE_REPORTS(clubId, messageId), body);
};

export const markChatRead = async (
  clubId: number,
  chatRoomType: ChatRoomType,
  body: ChatReadUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CHAT_API.READ[chatRoomType](clubId), body);
};

export const updateChatNotificationEnabled = async (
  clubId: number,
  chatRoomType: ChatRoomType,
  body: ChatNotificationEnabledUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CHAT_API.NOTIFICATION_ENABLED[chatRoomType](clubId), body);
};

export const reenterChat = async (clubId: number): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CHAT_API.MY_CHAT_MEMBER(clubId));
};

export const leaveChat = async (clubId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CHAT_API.MY_CHAT_MEMBER(clubId));
};

export const getChatUnreadCounts = async (): Promise<ChatUnreadCountResponse[]> => {
  const response = await httpClient.get<ApiResponse<ChatUnreadCountResponse[]>>(CHAT_API.UNREAD_COUNTS);
  return response.data;
};

export const isChatMessageNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.CHAT_MESSAGE_NOT_FOUND;

export const isReportAlreadyExistsError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.REPORT_ALREADY_EXISTS;

const CHAT_ACCESS_END_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.CLUB_MEMBER_REQUIRED,
  CLUB_ERROR_CODE.CHAT_DISABLED,
  CLUB_ERROR_CODE.CHAT_LEFT,
];

// 관리자 톡방은 볼 수 없는 까닭을 가리지 않고 없는 모임과 같은 코드를 준다. 모임 채팅의 이 코드는 접근 종료가 아니다
const MANAGER_CHAT_ACCESS_END_ERROR_CODE_LIST: readonly string[] = [CLUB_ERROR_CODE.CLUB_NOT_FOUND];

// 요청의 실패 코드와 ACCESS_ENDED 의 코드가 같은 값이라 함께 가른다
export const isChatAccessEndCode = (code: string | null, chatRoomType: ChatRoomType): code is string => {
  const errorCodeList =
    chatRoomType === 'MANAGER' ? MANAGER_CHAT_ACCESS_END_ERROR_CODE_LIST : CHAT_ACCESS_END_ERROR_CODE_LIST;
  return code !== null && errorCodeList.includes(code);
};

// 4xx 는 간격을 두고 되풀이해도 같은 답이 온다
export const isChatStreamRejectedError = (error: unknown): boolean =>
  error instanceof HttpError && error.status >= 400 && error.status < 500;

// 모임 채팅과 관리자 톡방의 수다. 100 에서 멈춘 수가 있는지 알 수 있게 더하지 않고 준다
export const findUnreadCountList = (
  chatUnreadCountList: readonly ChatUnreadCountResponse[],
  clubId: number
): [number, number] => {
  const chatUnreadCount = chatUnreadCountList.find((item) => item.clubId === clubId);
  return [chatUnreadCount?.unreadCount ?? 0, chatUnreadCount?.managerChatUnreadCount ?? 0];
};

export const findChatUnreadCount = (chatUnreadCountList: readonly ChatUnreadCountResponse[], clubId: number): number =>
  findUnreadCountList(chatUnreadCountList, clubId)[0];

export const findManagerChatUnreadCount = (
  chatUnreadCountList: readonly ChatUnreadCountResponse[],
  clubId: number
): number => findUnreadCountList(chatUnreadCountList, clubId)[1];

// 읽은 방의 수만 0 으로 바꾼다. 같은 모임의 다른 방에 안 읽은 메시지가 남아 있을 수 있다
export const clearChatUnreadCount = (
  chatUnreadCountList: readonly ChatUnreadCountResponse[],
  clubId: number,
  chatRoomType: ChatRoomType
): ChatUnreadCountResponse[] => {
  const clearedCount = chatRoomType === 'MANAGER' ? { managerChatUnreadCount: 0 } : { unreadCount: 0 };
  return chatUnreadCountList
    .map((chatUnreadCount) =>
      chatUnreadCount.clubId === clubId ? { ...chatUnreadCount, ...clearedCount } : chatUnreadCount
    )
    .filter(({ unreadCount, managerChatUnreadCount = 0 }) => unreadCount + managerChatUnreadCount > 0);
};

const sumUnreadCount = (unreadCountList: readonly number[]): number =>
  unreadCountList.reduce((sum, count) => sum + count, 0);

export const toVisibleChatUnreadCountText = (unreadCountList: readonly number[]): string => {
  const unreadCount = sumUnreadCount(unreadCountList);
  return unreadCount > MAX_VISIBLE_CHAT_UNREAD_COUNT ? `${MAX_VISIBLE_CHAT_UNREAD_COUNT}+` : `${unreadCount}`;
};

export const toChatUnreadCountText = (unreadCountList: readonly number[]): string => {
  const unreadCount = sumUnreadCount(unreadCountList);
  return unreadCountList.some((count) => count >= MAX_CHAT_UNREAD_COUNT)
    ? CHAT_UNREAD_COUNT_TEXT.COUNT_OR_MORE(unreadCount)
    : CHAT_UNREAD_COUNT_TEXT.COUNT(unreadCount);
};
