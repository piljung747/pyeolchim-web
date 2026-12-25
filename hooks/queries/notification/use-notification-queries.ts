import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import {
  NOTIFICATION_UNREAD_COUNT_REFETCH_INTERVAL_MS,
  getNotificationUnreadCount,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationResponse,
} from '@/services/notification';
import { queryKeys } from '@/shared/lib/query-key-factory';

// 이어 불러오기가 실패하면 그 자리의 [다시 시도] 가 맡으므로 재시도로 실패 자리를 늦추지 않는다
export const notificationsQueryOptions = () =>
  infiniteQueryOptions({
    queryKey: queryKeys.notification.list(),
    queryFn: ({ pageParam }: { pageParam: number | undefined }) => getNotifications(pageParam),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.notificationList.at(-1)?.notificationId : undefined),
    retry: false,
  });

// 실패하면 점을 숨기고 다음 주기가 다시 부르므로 재시도하지 않는다
export const notificationUnreadCountQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.notification.unreadCount(),
    queryFn: getNotificationUnreadCount,
    retry: false,
  });

// 종의 점은 화면을 옮길 때마다 다시 받는다. 목록이 전역 staleTime 을 따르면 점은 있는데 그 알림이 없는 목록이 보인다
export const useNotifications = () => useInfiniteQuery({ ...notificationsQueryOptions(), staleTime: 0 });

// 창 복귀 때 늘 다시 부르려고 전역 staleTime 을 0 으로 덮는다. 숨은 탭에서는 주기가 멈춘다(refetchIntervalInBackground 기본값)
export const useNotificationUnreadCount = ({ enabled }: { enabled: boolean }) => {
  const query = useQuery({
    ...notificationUnreadCountQueryOptions(),
    enabled,
    staleTime: 0,
    refetchInterval: NOTIFICATION_UNREAD_COUNT_REFETCH_INTERVAL_MS,
  });
  const { refetch } = query;
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);

  // 헤더는 루트 레이아웃에 남아 다시 붙지 않으므로, 화면을 옮긴 직후의 수를 주기보다 먼저 맞추려면 주소 변화를 직접 받아야 한다
  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    if (enabled) void refetch();
  }, [pathname, enabled, refetch]);

  // enabled 는 받아 둔 캐시를 지우지 않아서 로그아웃 뒤 헤더에 옛 수가 남지 않게 렌더 게이트를 함께 건다
  return { ...query, data: enabled ? query.data : undefined };
};

const markNotificationReadInCache = (queryClient: QueryClient, notificationId: number): void => {
  queryClient.setQueryData(
    notificationsQueryOptions().queryKey,
    (notifications) =>
      notifications && {
        ...notifications,
        pages: notifications.pages.map((page) => ({
          ...page,
          notificationList: page.notificationList.map((notification) =>
            notification.notificationId === notificationId ? { ...notification, read: true } : notification
          ),
        })),
      }
  );
  queryClient.setQueryData(
    notificationUnreadCountQueryOptions().queryKey,
    (unreadCount) => unreadCount && { unreadCount: Math.max(unreadCount.unreadCount - 1, 0) }
  );
};

const markAllNotificationsReadInCache = (queryClient: QueryClient): void => {
  queryClient.setQueryData(
    notificationsQueryOptions().queryKey,
    (notifications) =>
      notifications && {
        ...notifications,
        pages: notifications.pages.map((page) => ({
          ...page,
          notificationList: page.notificationList.map((notification) => ({ ...notification, read: true })),
        })),
      }
  );
  queryClient.setQueryData(notificationUnreadCountQueryOptions().queryKey, { unreadCount: 0 });
};

const invalidateNotifications = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.notification.list() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() }),
  ]);

const getNotificationClickQueryKeyList = (clubId: number, meetingId: number | null): QueryKey[] => [
  queryKeys.club.byId(clubId),
  queryKeys.club.clubHome(clubId),
  queryKeys.club.clubSetting(clubId),
  queryKeys.club.clubMembers(clubId),
  queryKeys.club.joinRequests(clubId),
  queryKeys.club.introduction(clubId),
  ...(meetingId === null ? [] : [queryKeys.club.meeting(clubId, meetingId)]),
  queryKeys.record.clubRoot(clubId),
  queryKeys.club.announcements(clubId),
  queryKeys.club.bookshelfRoot(clubId),
  queryKeys.vote.clubRoot(clubId),
  queryKeys.photo.clubRoot(clubId),
  queryKeys.chat.clubRoot(clubId),
  queryKeys.club.searchRoot(),
  queryKeys.club.myClubs(),
  queryKeys.club.myParticipation(),
];

// 알림은 다른 사람이 바꾼 것을 알리므로 이동할 화면의 캐시는 바뀌기 전 값이다. 무효화만 하면 새 역할을 받기 전에 권한 없음 화면이 먼저 보여서 지운다
export const useRemoveClubQueriesOnNotificationClick = () => {
  const queryClient = useQueryClient();
  return ({ clubId, meetingId }: Pick<NotificationResponse, 'clubId' | 'meetingId'>): void => {
    if (clubId === null) return;
    for (const queryKey of getNotificationClickQueryKeyList(clubId, meetingId)) {
      queryClient.removeQueries({ queryKey, type: 'inactive' });
    }
  };
};

// 행을 누르면 응답을 기다리지 않고 이동하므로 캐시 처리를 mutate 콜백이 아니라 훅 옵션에 두어 화면을 떠난 뒤에도 돌게 하고, 실패는 이동한 화면이 대상 없음을 직접 그리므로 토스트 없이 다시 받기만 한다
export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onMutate: async (notificationId) => {
      // 진행 중이던 재조회가 고치기 전의 값으로 캐시를 덮지 않게 먼저 끊는다
      await queryClient.cancelQueries({ queryKey: queryKeys.notification.all });
      markNotificationReadInCache(queryClient, notificationId);
    },
    onSettled: () => invalidateNotifications(queryClient),
  });
};

export const useMarkAllNotificationsRead = (onError: (error: Error) => void) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notification.all });
      markAllNotificationsReadInCache(queryClient);
      return invalidateNotifications(queryClient);
    },
    onError,
  });
};
