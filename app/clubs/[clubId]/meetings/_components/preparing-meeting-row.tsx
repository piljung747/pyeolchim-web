import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MEETING_STAT_TEXT, toMeetingDtmText } from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT, MEETINGS_TEXT } from '../constants';
import type { PreparingMeetingRowProps } from '../types';

const styles = {
  root: 'relative flex h-full items-center gap-6 bg-bg-subtle px-6 py-4',
  // 행 전체가 눌리게 링크의 의사요소를 행에 펼치고, [책 정하기] 는 링크 밖에 두어 그 위에 올린다
  link: 'flex min-w-0 flex-1 items-center gap-6 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-border-focus focus-visible:after:ring-inset',
  meetingNo: 'w-14 shrink-0 text-label-15-semibold text-text-tertiary',
  cover:
    'flex h-20 w-14 shrink-0 items-center justify-center rounded-sm border border-dashed border-border-strong bg-bg-page text-caption-11-medium text-text-tertiary',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  badgeRow: 'flex pb-1',
  bookTitle: 'truncate text-label-18-semibold text-text-tertiary',
  meta: 'truncate text-label-14-regular text-text-secondary',
  attendeeCount: 'w-40 shrink-0 text-right text-label-14-medium text-text-tertiary max-md:hidden',
  bookChoose: 'before:absolute before:inset-x-0 before:-inset-y-1.75 max-md:hidden',
  arrow: 'shrink-0',
} as const;

export function PreparingMeetingRow({ meetingItem, href, meetingUpdateHref }: PreparingMeetingRowProps) {
  const { meetingNo, meetingStat, startDtm } = meetingItem;

  return (
    <div className={styles.root}>
      <Link href={href} className={styles.link}>
        <span className={styles.meetingNo}>{MEETINGS_TEXT.MEETING_NO(meetingNo)}</span>
        <span aria-hidden="true" className={styles.cover}>
          {MEETINGS_TEXT.PREPARING_BOOK_TITLE}
        </span>
        <span className={styles.body}>
          <span className={styles.badgeRow}>
            <Badge variant={MEETING_STAT_BADGE_VARIANT[meetingStat]}>{MEETING_STAT_TEXT[meetingStat]}</Badge>
          </span>
          <span className={styles.bookTitle}>{MEETINGS_TEXT.PREPARING_BOOK_TITLE}</span>
          <span className={styles.meta}>{MEETINGS_TEXT.PREPARING_META(toMeetingDtmText(startDtm))}</span>
        </span>
        <span className={styles.attendeeCount}>{MEETINGS_TEXT.PREPARING_ATTENDEE_COUNT}</span>
      </Link>
      {meetingUpdateHref !== null && (
        <Button asChild variant="secondary" size="sm" className={styles.bookChoose}>
          <Link href={meetingUpdateHref}>{MEETINGS_TEXT.BOOK_CHOOSE}</Link>
        </Button>
      )}
      <ChevronRightIcon variant="meetingRow" className={styles.arrow} />
    </div>
  );
}
