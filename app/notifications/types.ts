import type { NotificationResponse } from '@/services/notification';

export type NotificationClickHandler = (notification: NotificationResponse) => void;

export interface NotificationsViewProps {
  notificationList: NotificationResponse[] | undefined;
  now: string;
  isFailed: boolean;
  hasNextPage: boolean;
  isLoadingMore: boolean;
  isLoadMoreFailed: boolean;
  loadMoreRef: (element: HTMLElement | null) => void;
  onRetry: () => void;
  onLoadMoreRetry: () => void;
  onAllReadClick: () => void;
  onNotificationClick: NotificationClickHandler;
}

export interface NotificationListProps {
  notificationList: NotificationResponse[];
  now: string;
  onNotificationClick: NotificationClickHandler;
}

export interface NotificationRowProps {
  notification: NotificationResponse;
  now: string;
  onNotificationClick: NotificationClickHandler;
}
