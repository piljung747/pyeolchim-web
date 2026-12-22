import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';

import { NOTIFICATIONS_TEXT } from '../constants';
import type { NotificationsViewProps } from '../types';
import { NotificationList } from './notification-list';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-14 pb-30 md:px-10',
  container: 'mx-auto w-full max-w-190',
  head: 'flex items-center justify-between gap-3 border-b border-text-primary pb-5',
  title: 'text-heading-32-bold text-text-primary',
  // 글자 그림은 그대로 두고 누르는 영역만 세로 44 로 넓힌다
  allRead:
    'relative shrink-0 text-label-15-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus',
  box: 'mt-4',
  retentionGuide: 'mt-4 text-body-14-regular text-text-tertiary',
} as const;

export function NotificationsView({
  notificationList,
  now,
  isFailed,
  hasNextPage,
  isLoadingMore,
  isLoadMoreFailed,
  loadMoreRef,
  onRetry,
  onLoadMoreRetry,
  onAllReadClick,
  onNotificationClick,
}: NotificationsViewProps) {
  const renderBody = () => {
    if (isFailed) {
      return (
        <div className={styles.box}>
          <SectionFailed onRetry={onRetry} />
        </div>
      );
    }
    if (notificationList === undefined) return <SectionSkeleton variant="list" />;
    if (notificationList.length === 0) {
      return (
        <div className={styles.box}>
          <SectionEmpty title={NOTIFICATIONS_TEXT.EMPTY} />
        </div>
      );
    }
    return (
      <>
        <NotificationList notificationList={notificationList} now={now} onNotificationClick={onNotificationClick} />
        {hasNextPage && <div ref={loadMoreRef} />}
        {isLoadMoreFailed && (
          <div className={styles.box}>
            <SectionFailed onRetry={onLoadMoreRetry} />
          </div>
        )}
        {isLoadingMore && <SectionSkeleton variant="list" />}
      </>
    );
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.head}>
          <h1 className={styles.title}>{NOTIFICATIONS_TEXT.TITLE}</h1>
          <button type="button" className={styles.allRead} onClick={onAllReadClick}>
            {NOTIFICATIONS_TEXT.ALL_READ}
          </button>
        </div>
        {renderBody()}
        <p className={styles.retentionGuide}>{NOTIFICATIONS_TEXT.RETENTION_GUIDE}</p>
      </div>
    </main>
  );
}
