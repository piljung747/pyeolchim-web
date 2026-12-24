import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { MEETING_STAT_TEXT, toMeetingDtmText } from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT, MEETINGS_TEXT } from '../constants';
import type { MeetingRowProps } from '../types';

const styles = {
  row: 'flex h-full items-center gap-6 px-6 py-4 outline-none max-md:flex-wrap max-md:content-center max-md:gap-y-0.5 focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
  meetingNo: 'w-14 shrink-0 text-label-15-semibold text-text-primary',
  cover: 'h-20 w-14 rounded-sm border border-border-default',
  cancelledCover: 'opacity-45',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  badgeRow: 'flex gap-1.5 pb-1',
  bookTitle: 'truncate text-label-18-semibold text-text-primary',
  meta: 'truncate text-label-14-regular text-text-secondary',
  // 취소된 행은 한 줄이다. 두 줄의 높이를 지켜 '-' 를 다른 행의 '참석 {n}' 과 같은 줄에 둔다
  count: 'flex min-h-8.75 w-40 shrink-0 flex-col gap-0.5 text-right max-md:hidden',
  attendeeCount: 'text-label-14-medium text-text-primary',
  recordCount: 'text-label-13-regular text-text-tertiary',
  // 앞의 빈칸(160)이 책 제목과 왼쪽을 맞춘다. 320 폭에서 모자란 폭은 행의 오른쪽 안쪽 여백을 쓴다
  mobileCount: 'flex w-full before:w-40 before:shrink-0 md:hidden',
  mobileCountText: 'shrink-0 text-label-13-regular text-text-tertiary',
  cancelledText: 'text-text-tertiary',
  arrow: 'shrink-0',
} as const;

export function MeetingRow({ meetingItem, href }: MeetingRowProps) {
  const { meetingNo, meetingStat, bookTitle, bookCoverUri, startDtm, attendeeCount, recordCount } = meetingItem;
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
        <span className={styles.meta}>{toMeetingDtmText(startDtm)}</span>
      </span>
      <span className={styles.count}>
        <span className={cn(styles.attendeeCount, isCancelled && styles.cancelledText)}>
          {isCancelled ? MEETINGS_TEXT.CANCELLED_ATTENDEE_COUNT : MEETINGS_TEXT.ATTENDEE_COUNT(attendeeCount)}
        </span>
        {!isCancelled && <span className={styles.recordCount}>{MEETINGS_TEXT.RECORD_COUNT(recordCount)}</span>}
      </span>
      <ChevronRightIcon variant="meetingRow" className={styles.arrow} />
      {!isCancelled && (
        <span className={styles.mobileCount}>
          <span className={styles.mobileCountText}>
            {MEETINGS_TEXT.ATTENDEE_COUNT(attendeeCount)}
            {MEETINGS_TEXT.INFO_SEPARATOR}
            {MEETINGS_TEXT.RECORD_COUNT(recordCount)}
          </span>
        </span>
      )}
    </Link>
  );
}
