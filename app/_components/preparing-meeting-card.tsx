import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { MEETING_STAT_TEXT, toMeetingDtmText } from '@/services/club';

import { HOME_TEXT } from '../constants';
import type { PreparingMeetingCardProps } from '../types';

const styles = {
  root: 'flex flex-col gap-2 rounded-lg border border-border-default bg-bg-page px-4 py-3',
  head: 'flex items-center gap-3',
  clubName: 'min-w-0 flex-1 text-label-15-medium break-keep wrap-break-word text-text-secondary',
  badge: 'h-6 text-caption-12-semibold',
  bookPreparing: 'text-label-19-semibold text-text-primary',
  dtm: 'flex flex-col gap-1.5 text-label-14-regular break-keep wrap-break-word text-text-primary',
  rsvpDeadline: 'text-text-secondary',
  detail: 'self-end',
};

export function PreparingMeetingCard({ meeting }: PreparingMeetingCardProps) {
  const { clubId, clubName, meetingId, meetingNo, startDtm, rsvpDeadlineDtm } = meeting;

  return (
    <article className={styles.root}>
      <div className={styles.head}>
        <p className={styles.clubName}>
          {clubName}
          {HOME_TEXT.MEETING_NO(meetingNo)}
        </p>
        <Badge variant="muted" className={styles.badge}>
          {MEETING_STAT_TEXT.PREPARING}
        </Badge>
      </div>
      <p className={styles.bookPreparing}>{HOME_TEXT.BOOK_PREPARING}</p>
      <div className={styles.dtm}>
        <p>{toMeetingDtmText(startDtm)}</p>
        <p className={styles.rsvpDeadline}>{HOME_TEXT.RSVP_DEADLINE(toMeetingDtmText(rsvpDeadlineDtm))}</p>
      </div>
      <Button asChild variant="link" className={styles.detail}>
        <Link href={ROUTES.MEETING(clubId, meetingId)}>
          {HOME_TEXT.MEETING_DETAIL}
          <ChevronRightIcon />
        </Link>
      </Button>
    </article>
  );
}
