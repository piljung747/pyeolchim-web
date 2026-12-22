import Link from 'next/link';

import { RsvpStatBadge } from '@/components/common/rsvp-stat-badge/rsvp-stat-badge';
import { ROUTES } from '@/constants/routes';
import { toDayOfWeekText } from '@/services/club';

import { HOME_TEXT } from '../constants';
import type { UpcomingMeetingRowProps } from '../types';

const styles = {
  root: 'flex h-24.25 items-center gap-5 border-y border-border-default px-1 outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
  dt: 'flex w-14 shrink-0 flex-col items-center rounded-md bg-bg-subtle py-1.5 text-text-warm',
  month: 'text-label-14-regular',
  day: 'text-heading-20-bold',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  clubName: 'line-clamp-2 text-label-15-regular break-keep wrap-break-word text-text-secondary',
  bookTitle: 'truncate text-label-18-semibold text-text-primary',
};

export function UpcomingMeetingRow({ meeting }: UpcomingMeetingRowProps) {
  const { clubId, clubName, meetingId, meetingNo, bookTitle, startDtm, myRsvp } = meeting;

  return (
    <Link href={ROUTES.MEETING(clubId, meetingId)} className={styles.root}>
      <span className={styles.dt}>
        <span className={styles.month}>{HOME_TEXT.MONTH(Number(startDtm.slice(5, 7)))}</span>
        <span className={styles.day}>{startDtm.slice(8, 10)}</span>
      </span>
      <span className={styles.body}>
        <span className={styles.clubName}>
          {clubName}
          {HOME_TEXT.MEETING_NO_DAY_OF_WEEK(meetingNo, toDayOfWeekText(startDtm))}
        </span>
        <span className={styles.bookTitle}>{bookTitle}</span>
      </span>
      <RsvpStatBadge rsvpStat={myRsvp.rsvpStat} />
    </Link>
  );
}
