import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { MEETING_METHOD_TEXT, RSVP_STAT_TEXT, toMeetingDtmText } from '@/services/club';

import { HOME_TEXT } from '../constants';
import type { UpcomingMeetingCardBodyProps } from '../types';

const styles = {
  head: 'flex items-center gap-3',
  clubName: 'min-w-0 flex-1 text-label-15-medium break-keep wrap-break-word text-text-secondary',
  book: 'flex items-center gap-3.5',
  cover: 'h-15.5 w-11 rounded-sm',
  bookText: 'flex min-w-0 flex-1 flex-col gap-0.5',
  bookTitle: 'truncate text-text-primary',
  bookAuthor: 'truncate text-text-secondary',
  dtm: 'flex flex-col gap-1.5 break-keep wrap-break-word text-text-primary',
  rsvpDeadline: 'text-text-secondary',
};

const UPCOMING_MEETING_CARD_BODY_VARIANT = {
  rsvpTarget: {
    badge: 'h-7.5 w-17.5 text-label-15-semibold',
    bookTitle: 'text-label-18-semibold',
    bookAuthor: 'text-special-13-regular-16',
    dtm: 'text-special-14-regular-17',
  },
  selectedDt: {
    badge: 'h-6 text-caption-12-semibold',
    bookTitle: 'text-label-19-semibold',
    bookAuthor: 'text-label-13-regular',
    dtm: 'text-label-14-regular',
  },
} as const satisfies Record<UpcomingMeetingCardBodyProps['variant'], Record<string, string>>;

export function UpcomingMeetingCardBody({ meeting, variant }: UpcomingMeetingCardBodyProps) {
  const { clubName, meetingNo, myRsvp, bookCoverUri, bookTitle, bookAuthor, startDtm, place, rsvpDeadlineDtm } = meeting;
  const variantStyles = UPCOMING_MEETING_CARD_BODY_VARIANT[variant];

  return (
    <>
      <div className={styles.head}>
        <p className={styles.clubName}>
          {clubName}
          {HOME_TEXT.MEETING_NO(meetingNo)}
        </p>
        <Badge className={variantStyles.badge}>{RSVP_STAT_TEXT[myRsvp.rsvpStat]}</Badge>
      </div>
      <div className={styles.book}>
        <BookCover src={bookCoverUri} alt="" className={styles.cover} />
        <div className={styles.bookText}>
          <p className={cn(styles.bookTitle, variantStyles.bookTitle)}>{bookTitle}</p>
          {bookAuthor !== null && <p className={cn(styles.bookAuthor, variantStyles.bookAuthor)}>{bookAuthor}</p>}
        </div>
      </div>
      <div className={cn(styles.dtm, variantStyles.dtm)}>
        <p>{HOME_TEXT.MEETING_DTM_PLACE(toMeetingDtmText(startDtm), place ?? MEETING_METHOD_TEXT.ONLINE)}</p>
        <p className={styles.rsvpDeadline}>{HOME_TEXT.RSVP_DEADLINE(toMeetingDtmText(rsvpDeadlineDtm))}</p>
      </div>
    </>
  );
}
