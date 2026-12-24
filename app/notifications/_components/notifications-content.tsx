'use client';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useRemoveClubQueriesOnNotificationClick,
} from '@/hooks/queries/notification/use-notification-queries';
import { useLoadMoreOnVisible } from '@/hooks/use-load-more-on-visible';
import { isUnauthorizedError } from '@/services/auth';
import type { NotificationResponse } from '@/services/notification';
import { getKstNow } from '@/shared/lib/kst-dtm';

import { NotificationsView } from './notifications-view';

export function NotificationsContent() {
  const { data, error, refetch, fetchNextPage, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError } =
    useNotifications();
  const markNotificationReadMutation = useMarkNotificationRead();
  const removeClubQueriesOnNotificationClick = useRemoveClubQueriesOnNotificationClick();
  const { showToast } = useToast();
  const markAllNotificationsReadMutation = useMarkAllNotificationsRead((markAllError) => {
    if (isUnauthorizedError(markAllError)) return;
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  });
  // 이어 받기는 돌고 있던 재조회를 끊어 새 알림이 빠진 목록을 남기므로 재조회가 끝난 뒤에 잇는다
  const loadMoreRef = useLoadMoreOnVisible(
    () => void fetchNextPage(),
    hasNextPage && !isFetching && !isFetchNextPageError
  );

  const handleNotificationClick = (notification: NotificationResponse) => {
    removeClubQueriesOnNotificationClick(notification);
    if (!notification.read) markNotificationReadMutation.mutate(notification.notificationId);
  };

  return (
    <NotificationsView
      notificationList={data?.pages.flatMap((page) => page.notificationList)}
      now={getKstNow()}
      isFailed={data === undefined && error !== null && !isUnauthorizedError(error)}
      hasNextPage={hasNextPage}
      isLoadingMore={isFetchingNextPage}
      isLoadMoreFailed={isFetchNextPageError && !isFetchingNextPage}
      loadMoreRef={loadMoreRef}
      onRetry={() => void refetch()}
      onLoadMoreRetry={() => void fetchNextPage()}
      onAllReadClick={() => markAllNotificationsReadMutation.mutate()}
      onNotificationClick={handleNotificationClick}
    />
  );
}
