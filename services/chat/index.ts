import { CLUB_ERROR_CODE, getErrorCode } from '@/services/club';
import { HttpError, httpClient, streamClient, type ApiResponse, type StreamEvent } from '@/shared/api';

import { CHAT_API, CHAT_UNREAD_COUNT_TEXT, MAX_CHAT_UNREAD_COUNT } from './constants';
import { chatStreamEventSchema } from './schema';
import type {
  ChatMessageListResponse,
  ChatMessageRegisterRequest,
  ChatMessageResponse,
  ChatNotificationEnabledUpdateRequest,
  ChatReadUpdateRequest,
  ChatResponse,
  ChatStreamEvent,
  ChatUnreadCountResponse,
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

export const getChatMessages = async (
  clubId: number,
  { firstMessageId, signal }: { firstMessageId?: number; signal?: AbortSignal } = {}
): Promise<ChatMessageListResponse> => {
  const response = await httpClient.get<ApiResponse<ChatMessageListResponse>>(CHAT_API.MESSAGES(clubId), {
    params: { firstMessageId },
    signal,
  });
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
  { lastChangeSeq, signal }: { lastChangeSeq: number; signal: AbortSignal }
): AsyncGenerator<ChatStreamEvent, void, undefined> {
  for await (const streamEvent of streamClient.open(CHAT_API.STREAM(clubId), { params: { lastChangeSeq }, signal })) {
    const chatStreamEvent = toChatStreamEvent(streamEvent);
    if (chatStreamEvent !== null) yield chatStreamEvent;
  }
}

export const registerChatMessage = async (
  clubId: number,
  body: ChatMessageRegisterRequest
): Promise<ChatMessageResponse> => {
  const response = await httpClient.post<ApiResponse<ChatMessageResponse>>(CHAT_API.MESSAGES(clubId), body);
  return response.data;
};

export const deleteChatMessage = async (clubId: number, messageId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(CHAT_API.MESSAGE(clubId, messageId));
};

export const registerChatMessageReport = async (
  clubId: number,
  messageId: number,
  body: ReportRegisterRequest
): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(CHAT_API.MESSAGE_REPORTS(clubId, messageId), body);
};

export const markChatRead = async (clubId: number, body: ChatReadUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CHAT_API.READ(clubId), body);
};

export const updateChatNotificationEnabled = async (
  clubId: number,
  body: ChatNotificationEnabledUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(CHAT_API.NOTIFICATION_ENABLED(clubId), body);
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

// 요청의 실패 코드와 ACCESS_ENDED 의 코드가 같은 값이라 함께 가른다
export const isChatAccessEndCode = (code: string | null): code is string =>
  code !== null && CHAT_ACCESS_END_ERROR_CODE_LIST.includes(code);

// 4xx 는 간격을 두고 되풀이해도 같은 답이 온다
export const isChatStreamRejectedError = (error: unknown): boolean =>
  error instanceof HttpError && error.status >= 400 && error.status < 500;

export const findChatUnreadCount = (
  chatUnreadCountList: readonly ChatUnreadCountResponse[],
  clubId: number
): number => chatUnreadCountList.find((chatUnreadCount) => chatUnreadCount.clubId === clubId)?.unreadCount ?? 0;

export const toChatUnreadCountText = (unreadCountList: readonly number[]): string => {
  const unreadCount = unreadCountList.reduce((sum, count) => sum + count, 0);
  return unreadCountList.some((count) => count >= MAX_CHAT_UNREAD_COUNT)
    ? CHAT_UNREAD_COUNT_TEXT.COUNT_OR_MORE(unreadCount)
    : CHAT_UNREAD_COUNT_TEXT.COUNT(unreadCount);
};
