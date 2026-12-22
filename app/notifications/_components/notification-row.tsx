import Image from 'next/image';
import Link from 'next/link';

import { cn } from '@/lib/utils';
import { toClubImageProps } from '@/services/club';
import { resolveNotificationRoute, toNotificationDtmText } from '@/services/notification';

import { NOTIFICATIONS_TEXT } from '../constants';
import type { NotificationRowProps } from '../types';

const styles = {
  row: 'flex w-full items-center gap-3 border-b border-border-default px-5 py-4.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
  unreadRow: 'bg-bg-brand-subtle',
  readRow: 'bg-bg-page',
  dot: 'size-2 shrink-0 rounded-full bg-accent-point',
  // 읽은 행도 점 자리를 남겨 사진과 글이 같은 x 에서 시작한다
  readDot: 'opacity-0',
  image: 'relative size-10 shrink-0 overflow-hidden rounded-full bg-bg-subtle',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5 break-keep wrap-break-word',
  clubName: 'text-label-14-medium text-text-secondary',
  unreadText: 'text-label-16-semibold text-text-primary',
  readText: 'text-label-16-regular text-text-primary',
  dtm: 'shrink-0 text-label-14-regular whitespace-nowrap text-text-tertiary',
} as const;

export function NotificationRow({ notification, now, onNotificationClick }: NotificationRowProps) {
  const { read, clubName, representativeImage, notificationText, notificationDtm } = notification;
  const route = resolveNotificationRoute(notification.screenType, notification.clubId, notification.meetingId);
  const imageProps = representativeImage && toClubImageProps(representativeImage, 'representativeImage');
  const className = cn(styles.row, read ? styles.readRow : styles.unreadRow);
  const handleClick = () => onNotificationClick(notification);

  const content = (
    <>
      <span aria-hidden="true" className={cn(styles.dot, read && styles.readDot)} />
      <span className={styles.image}>
        {imageProps && (
          <Image
            src={imageProps.src}
            alt=""
            fill
            sizes="40px"
            unoptimized={imageProps.unoptimized}
            className="object-cover"
          />
        )}
      </span>
      <span className={styles.body}>
        {!read && <span className="sr-only">{NOTIFICATIONS_TEXT.UNREAD}</span>}
        {clubName !== null && <span className={styles.clubName}>{clubName}</span>}
        <span className={read ? styles.readText : styles.unreadText}>{notificationText}</span>
      </span>
      <span className={styles.dtm}>{toNotificationDtmText(notificationDtm, now)}</span>
    </>
  );

  if (route === null) {
    return (
      <button type="button" className={className} onClick={handleClick}>
        {content}
      </button>
    );
  }
  return (
    <Link href={route} className={className} onClick={handleClick}>
      {content}
    </Link>
  );
}
