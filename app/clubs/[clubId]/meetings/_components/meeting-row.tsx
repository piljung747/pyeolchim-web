import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { MEETING_STAT_TEXT, toMeetingDtmText } from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT, MEETINGS_TEXT } from '../constants';
import type { MeetingRowProps } from '../types';

const styles = {
  row: 'flex h-full items-center gap-6 px-6 py-4 outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
  meetingNo: 'w-14 shrink-0 text-label-15-semibold text-text-primary',
  cover: 'h-20 w-14 rounded-sm border border-border-default',
  cancelledCover: 'opacity-45',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  badgeRow: 'flex gap-1.5 pb-1',
  bookTitle: 'truncate text-label-18-semibold text-text-primary',
  meta: 'truncate text-label-14-regular text-text-secondary',
  metaAttendeeCount: 'md:hidden',
  attendeeCount: 'w-40 shrink-0 text-right text-label-14-medium text-text-primary max-md:hidden',
  cancelledText: 'text-text-tertiary',
  arrow: 'shrink-0',
} as const;

export function MeetingRow({ meetingItem, href }: MeetingRowProps) {
  const { meetingNo, meetingStat, bookTitle, bookCoverUri, startDtm, attendeeCount } = meetingItem;
  const isCancelled = meetingStat === 'CANCELLED';

  return (
    <Link href={href} className={styles.row}>
      <span className={cn(styles.meetingNo, isCancelled && styles.cancelledText)}>
        {MEETINGS_TEXT.MEETING_NO(meetingNo)}
      </span>
      <BookCover src={bookCoverUri} alt="" className={cn(styles.cover, isCancelled && styles.cancelledCover)} />
      <span className={styles.body}>
        <span className={styles.badgeRow}>
          <Badge variant={MEETING_STAT_BADGE_VARIANT[meetingStat]}>{MEETING_STAT_TEXT[meetingStat]}</Badge>
        </span>
        <span className={cn(styles.bookTitle, isCancelled && styles.cancelledText)}>{bookTitle}</span>
        <span className={styles.meta}>
          {toMeetingDtmText(startDtm)}
          {!isCancelled && (
            <span className={styles.metaAttendeeCount}>
              {MEETINGS_TEXT.INFO_SEPARATOR}
              {MEETINGS_TEXT.ATTENDEE_COUNT(attendeeCount)}
            </span>
          )}
        </span>
      </span>
      <span className={cn(styles.attendeeCount, isCancelled && styles.cancelledText)}>
        {isCancelled ? MEETINGS_TEXT.CANCELLED_ATTENDEE_COUNT : MEETINGS_TEXT.ATTENDEE_COUNT(attendeeCount)}
      </span>
      <ChevronRightIcon variant="meetingRow" className={styles.arrow} />
    </Link>
  );
}
