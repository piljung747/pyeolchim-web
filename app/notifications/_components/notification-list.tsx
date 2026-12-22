import type { NotificationListProps } from '../types';
import { NotificationRow } from './notification-row';

export function NotificationList({ notificationList, now, onNotificationClick }: NotificationListProps) {
  return (
    <ul>
      {notificationList.map((notification) => (
        <li key={notification.notificationId}>
          <NotificationRow notification={notification} now={now} onNotificationClick={onNotificationClick} />
        </li>
      ))}
    </ul>
  );
}
