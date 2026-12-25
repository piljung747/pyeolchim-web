import {
  queryOptions,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type Mutation,
  type QueryKey,
} from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { CHAT_ROUTE_PATTERN, MANAGER_CHAT_ROUTE_PATTERN } from '@/constants/routes';
import { useIsDocumentVisible } from '@/hooks/use-is-document-visible';
import {
  CHAT_REFETCH_INTERVAL_MS,
  clearChatUnreadCount,
  deleteChatMessage,
  getChat,
  getChatUnreadCounts,
  getManagerChat,
  isChatAccessEndCode,
  isChatMessageNotFoundError,
  leaveChat,
  MANAGER_CHAT_REFETCH_INTERVAL_MS,
  markChatRead,
  reenterChat,
  registerChatMessageReport,
  updateChatNotificationEnabled,
  type ChatNotificationEnabledUpdateRequest,
  type ChatReadUpdateRequest,
  type ChatResponse,
  type ChatRoomType,
  type ChatUnreadCountResponse,
  type ManagerChatResponse,
  type ReportRegisterRequest,
} from '@/services/chat';
import { CLUB_ERROR_CODE, getErrorCode } from '@/services/club';
import { NOTIFICATION_UNREAD_COUNT_REFETCH_INTERVAL_MS } from '@/services/notification';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { getMyMemberRoleQueryKeyList, useInvalidateQueryKeyList } from '../club/use-club-member-queries';

// 모임원이 아니거나(200014) 채팅을 끈 모임이면(200064) 다시 물어도 같다
export const chatQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.chat.byClubId(clubId),
    queryFn: () => getChat(clubId),
    staleTime: 0,
    retry: false,
  });

// 모임 관리자가 아니면(200003) 다시 물어도 같다
export const managerChatQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.chat.managerChat(clubId),
    queryFn: () => getManagerChat(clubId),
    staleTime: 0,
    retry: false,
  });

const getChatQueryKey = (clubId: number, chatRoomType: ChatRoomType): QueryKey =>
  chatRoomType === 'MANAGER' ? queryKeys.chat.managerChat(clubId) : queryKeys.chat.byClubId(clubId);

// 실패하면 점과 숫자를 숨기고 다음 주기가 다시 부르므로 재시도하지 않는다
export const chatUnreadCountsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.chat.unreadCounts(),
    queryFn: getChatUnreadCounts,
    retry: false,
  });

// 처리 중인 값을 캐시에 넣으면 그 사이 다시 받은 앞의 값이 덮으므로, 마지막에 누른 값을 겹쳐 보인다
const useChatWithPendingNotificationEnabled = <T extends ManagerChatResponse>(
  chat: T | undefined,
  mutationKey: QueryKey
): T | undefined => {
  const notificationEnabled = useMutationState({
    filters: { mutationKey, status: 'pending' },
    select: ({ state }: Mutation<void, Error, ChatNotificationEnabledUpdateRequest>) =>
      state.variables?.notificationEnabled,
  }).at(-1);
  return chat && notificationEnabled !== undefined ? { ...chat, notificationEnabled } : chat;
};

// 채팅을 끈 모임에서는 부르지 않도록 화면이 enabled 를 준다. enabled 는 받아 둔 캐시를 지우지 않으므로 렌더 게이트를 함께 건다
export const useChat = (clubId: number, { enabled }: { enabled: boolean }) => {
  const query = useQuery({ ...chatQueryOptions(clubId), enabled, refetchInterval: CHAT_REFETCH_INTERVAL_MS });
  const chat = useChatWithPendingNotificationEnabled(query.data, chatQueryOptions(clubId).queryKey);
  return { ...query, data: enabled ? chat : undefined };
};

export const useManagerChat = (clubId: number, { enabled }: { enabled: boolean }) => {
  const queryClient = useQueryClient();
  const query = useQuery({
    ...managerChatQueryOptions(clubId),
    // 볼 수 없다는 답을 받은 화면은 창으로 돌아와도 다시 묻지 않는다
    enabled: ({ state }) => enabled && !isChatAccessEndCode(getErrorCode(state.error), 'MANAGER'),
    refetchInterval: ({ state }) => (state.data === undefined ? false : MANAGER_CHAT_REFETCH_INTERVAL_MS),
  });

  // 권한이 빠진 사람이 다시 열었을 때 옛 캐시로 방이 잠깐 보이지 않게 화면을 떠날 때 버린다
  useEffect(
    () => () => queryClient.removeQueries({ queryKey: queryKeys.chat.managerChat(clubId) }),
    [queryClient, clubId]
  );

  const chat = useChatWithPendingNotificationEnabled(query.data, managerChatQueryOptions(clubId).queryKey);
  return { ...query, data: chat };
};

// 구독하는 자리마다 다시 받으면 주소가 바뀔 때 요청이 그 수만큼 나가므로, 늘 붙어 있는 헤더 한 곳만 부른다
export const useRefetchChatUnreadCounts = ({ enabled }: { enabled: boolean }): void => {
  const queryClient = useQueryClient();
  // 채팅 화면이 보낸 읽음이 끝나면 다시 받으므로 그 전에는 받지 않는다
  const isChatReadPending = () => queryClient.isMutating({ mutationKey: queryKeys.chat.unreadCounts() }) > 0;
  const { refetch } = useQuery({
    ...chatUnreadCountsQueryOptions(),
    enabled,
    staleTime: 0,
    // 채팅 화면은 헤더를 감싸는 틀이 달라, 드나들 때 헤더가 다시 붙는다
    refetchOnMount: () => !isChatReadPending(),
    refetchInterval: NOTIFICATION_UNREAD_COUNT_REFETCH_INTERVAL_MS,
  });
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    if (enabled && !isChatReadPending()) void refetch();
  }, [pathname, enabled, refetch]);
};

// 답이 없는 앞의 읽음이 남아도 새 메시지의 수가 가려지지 않게, 방마다 마지막에 보낸 읽음만 본다
const usePendingChatReadRoomList = () => {
  const chatReadList = useMutationState({
    filters: { mutationKey: chatUnreadCountsQueryOptions().queryKey },
    select: ({
      state: { status, context },
    }: Mutation<void, Error, ChatReadUpdateRequest, { clubId: number; chatRoomType: ChatRoomType }>) => ({
      status,
      room: context,
    }),
  });
  const lastChatReadByRoom = new Map(
    chatReadList.map((chatRead) => [`${chatRead.room?.chatRoomType}-${chatRead.room?.clubId}`, chatRead])
  );
  return [...lastChatReadByRoom.values()].flatMap(({ status, room }) => (status === 'pending' && room ? [room] : []));
};

// 요청을 만들지 않고 헤더가 받아 둔 수를 읽는다. 보고 있거나 읽음을 보내는 중인 채팅방의 메시지는 읽음 응답이 오기 전에도 읽은 것으로 본다
export const useChatUnreadCounts = (): ChatUnreadCountResponse[] => {
  const { data, isError } = useQuery({ ...chatUnreadCountsQueryOptions(), enabled: false });
  const pendingChatReadRoomList = usePendingChatReadRoomList();
  const pathname = usePathname();
  const isDocumentVisible = useIsDocumentVisible();
  if (data === undefined || isError) return [];
  const chatUnreadCountList = pendingChatReadRoomList.reduce(
    (list, { clubId, chatRoomType }) => clearChatUnreadCount(list, clubId, chatRoomType),
    data
  );
  if (!isDocumentVisible) return chatUnreadCountList;
  const visibleChatClubId = Number(CHAT_ROUTE_PATTERN.exec(pathname)?.[1]);
  const visibleManagerChatClubId = Number(MANAGER_CHAT_ROUTE_PATTERN.exec(pathname)?.[1]);
  return clearChatUnreadCount(
    clearChatUnreadCount(chatUnreadCountList, visibleChatClubId, 'ALL_MEMBER'),
    visibleManagerChatClubId,
    'MANAGER'
  );
};

const CHAT_REJECTED_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.CLUB_MEMBER_REQUIRED,
  CLUB_ERROR_CODE.CLUB_CLOSED,
  CLUB_ERROR_CODE.CHAT_DISABLED,
  CLUB_ERROR_CODE.CHAT_LEFT,
];

const MANAGER_CHAT_REJECTED_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.CLUB_NOT_FOUND,
  CLUB_ERROR_CODE.CLUB_CLOSED,
];

const CHAT_REJECTED_PATCH: Readonly<Record<string, Partial<ChatResponse>>> = {
  [CLUB_ERROR_CODE.CLUB_CLOSED]: { clubClosed: true },
  [CLUB_ERROR_CODE.CHAT_LEFT]: { chatLeft: true },
};

const useChatCache = (clubId: number, chatRoomType: ChatRoomType) => {
  const queryClient = useQueryClient();
  const queryKey = getChatQueryKey(clubId, chatRoomType);
  const getChatUpdateCount = () => queryClient.getQueryState(queryKey)?.dataUpdateCount;
  // 앞의 횟수를 준 요청은, 그 사이 다른 쓰기나 조회가 값을 바꿨으면 늦게 온 응답이 아는 값이 그보다 옛것일 수 있어 넣지 않는다
  const patchChatInCache = (patch: Partial<ChatResponse>, previousChatUpdateCount = getChatUpdateCount()): boolean => {
    if (getChatUpdateCount() !== previousChatUpdateCount) return false;
    queryClient.setQueryData<ManagerChatResponse>(queryKey, (chat) => chat && { ...chat, ...patch });
    return true;
  };
  return { getChatUpdateCount, patchChatInCache };
};

// 스트림의 ACCESS_ENDED 도 같은 코드를 주므로 오류 대신 코드를 받는다. 누른 자리가 사라질 수 있어 기다리지 않는다
export const useRefetchOnChatRejected = (clubId: number, chatRoomType: ChatRoomType) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { patchChatInCache } = useChatCache(clubId, chatRoomType);
  const errorCodeList =
    chatRoomType === 'MANAGER' ? MANAGER_CHAT_REJECTED_ERROR_CODE_LIST : CHAT_REJECTED_ERROR_CODE_LIST;
  return (code: string | null, previousChatUpdateCount?: number): void => {
    if (code === null || !errorCodeList.includes(code)) return;
    // 다시 받기를 기다리거나 실패해도 옛 상태의 화면이 남지 않게 알게 된 값을 먼저 넣는다
    patchChatInCache(CHAT_REJECTED_PATCH[code] ?? {}, previousChatUpdateCount);
    void invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
  };
};

const deleteChatMessageOnce = async (
  clubId: number,
  chatRoomType: ChatRoomType,
  messageId: number
): Promise<void> => {
  try {
    await deleteChatMessage(clubId, chatRoomType, messageId);
  } catch (error) {
    if (!isChatMessageNotFoundError(error)) throw error;
  }
};

// 메시지는 화면이 쥐고 있으므로 지운 모습은 화면이 바꾼다
export const useDeleteChatMessage = (clubId: number, chatRoomType: ChatRoomType) => {
  const refetchOnChatRejected = useRefetchOnChatRejected(clubId, chatRoomType);
  const { getChatUpdateCount } = useChatCache(clubId, chatRoomType);
  return useMutation({
    mutationFn: (messageId: number) => deleteChatMessageOnce(clubId, chatRoomType, messageId),
    onMutate: getChatUpdateCount,
    onError: (error, _messageId, chatUpdateCount) => refetchOnChatRejected(getErrorCode(error), chatUpdateCount),
  });
};

const MANAGER_CHAT_CHECK_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.CLUB_MEMBER_REQUIRED,
  CLUB_ERROR_CODE.CHAT_DISABLED,
  CLUB_ERROR_CODE.CHAT_LEFT,
  CLUB_ERROR_CODE.CHAT_MESSAGE_NOT_FOUND,
];

// 신고는 모임 채팅과 같은 경로라 권한이 빠져도 모임 채팅의 코드를 준다. 관리자 톡방의 조회가 볼 수 없다고 답하면 그 실패로 바꾼다
const registerManagerChatMessageReport = async (
  clubId: number,
  messageId: number,
  body: ReportRegisterRequest
): Promise<void> => {
  try {
    await registerChatMessageReport(clubId, messageId, body);
  } catch (error) {
    if (!MANAGER_CHAT_CHECK_ERROR_CODE_LIST.includes(getErrorCode(error) ?? '')) throw error;
    await getManagerChat(clubId).catch((managerChatError: unknown) => {
      if (isChatAccessEndCode(getErrorCode(managerChatError), 'MANAGER')) throw managerChatError;
    });
    throw error;
  }
};

export const useRegisterChatMessageReport = (clubId: number, chatRoomType: ChatRoomType) => {
  const refetchOnChatRejected = useRefetchOnChatRejected(clubId, chatRoomType);
  const { getChatUpdateCount } = useChatCache(clubId, chatRoomType);
  const registerReport = chatRoomType === 'MANAGER' ? registerManagerChatMessageReport : registerChatMessageReport;
  return useMutation({
    // 끊긴 동안 멈춰 두면 붙을 때까지 팝업을 닫을 수 없으므로 바로 결과 모름으로 끝낸다
    networkMode: 'always',
    mutationFn: ({ messageId, ...body }: ReportRegisterRequest & { messageId: number }) =>
      registerReport(clubId, messageId, body),
    onMutate: getChatUpdateCount,
    onError: (error, _request, chatUpdateCount) => refetchOnChatRejected(getErrorCode(error), chatUpdateCount),
  });
};

// 화면을 떠날 때도 보내므로 캐시 처리를 mutate 콜백이 아니라 훅 옵션에 둔다
export const useMarkChatRead = (clubId: number, chatRoomType: ChatRoomType) => {
  const queryClient = useQueryClient();
  const { queryKey } = chatUnreadCountsQueryOptions();
  return useMutation({
    mutationKey: queryKey,
    mutationFn: (body: ChatReadUpdateRequest) => markChatRead(clubId, chatRoomType, body),
    onMutate: () => ({ clubId, chatRoomType }),
    // 진행 중에 받은 옛 수가, 성공해 가림이 풀린 뒤 다시 받은 답이 오기 전까지 보이지 않게 비운다
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(
        queryKey,
        (chatUnreadCountList) =>
          chatUnreadCountList && clearChatUnreadCount(chatUnreadCountList, clubId, chatRoomType)
      );
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey }),
  });
};

export const useUpdateChatNotificationEnabled = (clubId: number, chatRoomType: ChatRoomType) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const refetchOnChatRejected = useRefetchOnChatRejected(clubId, chatRoomType);
  const { getChatUpdateCount, patchChatInCache } = useChatCache(clubId, chatRoomType);
  const queryKey = getChatQueryKey(clubId, chatRoomType);
  return useMutation({
    mutationKey: queryKey,
    // 잇따라 누르면 요청이 뒤바뀌어 도착할 수 있어 누른 순서대로 보낸다
    scope: { id: `chat-notification-enabled-${chatRoomType}-${clubId}` },
    mutationFn: (body: ChatNotificationEnabledUpdateRequest) =>
      updateChatNotificationEnabled(clubId, chatRoomType, body),
    onMutate: getChatUpdateCount,
    onSuccess: (_data, { notificationEnabled }) => {
      patchChatInCache({ notificationEnabled });
    },
    onError: (error, _request, chatUpdateCount) => refetchOnChatRejected(getErrorCode(error), chatUpdateCount),
    onSettled: () => void invalidateQueryKeyList([queryKey, queryKeys.chat.unreadCounts()]),
  });
};

const useChatLeftMutation = (
  clubId: number,
  mutationFn: () => Promise<void>,
  { chatLeft }: Pick<ChatResponse, 'chatLeft'>
) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const refetchOnChatRejected = useRefetchOnChatRejected(clubId, 'ALL_MEMBER');
  const { getChatUpdateCount, patchChatInCache } = useChatCache(clubId, 'ALL_MEMBER');
  const { queryKey } = chatQueryOptions(clubId);
  return useMutation({
    mutationFn,
    onMutate: getChatUpdateCount,
    onSuccess: async (_data, _variables, chatUpdateCount) => {
      const isPatched = patchChatInCache({ chatLeft }, chatUpdateCount);
      const refetchChatUpdateCount = getChatUpdateCount();
      const refetch = invalidateQueryKeyList([queryKey, queryKeys.chat.unreadCounts()], [queryKey]);
      if (isPatched) return;
      await refetch;
      // 다시 받지 못했으면 성공한 결과와 옛 상태가 함께 보이지 않게 아는 값을 넣는다
      patchChatInCache({ chatLeft }, refetchChatUpdateCount);
    },
    onError: (error, _variables, chatUpdateCount) => refetchOnChatRejected(getErrorCode(error), chatUpdateCount),
  });
};

export const useLeaveChat = (clubId: number) =>
  useChatLeftMutation(clubId, () => leaveChat(clubId), { chatLeft: true });

export const useReenterChat = (clubId: number) =>
  useChatLeftMutation(clubId, () => reenterChat(clubId), { chatLeft: false });
