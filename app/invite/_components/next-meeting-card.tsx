import { BookCover } from '@/components/common/book-cover/book-cover';
import { MEETING_METHOD_TEXT, toMeetingDtmText } from '@/services/club';

import type { NextMeetingCardProps } from '../types';

const styles = {
  root: 'flex items-start gap-3.5 rounded-xl border border-border-default p-3.5',
  cover: 'h-23 w-16 rounded-sm',
  body: 'flex min-w-0 flex-1 flex-col gap-1',
  bookTitle: 'text-label-16-bold break-words text-text-primary',
  bookAuthor: 'text-label-13-regular text-text-tertiary',
  dtmRegion: 'text-label-13-medium text-text-secondary',
} as const;

export function NextMeetingCard({ nextMeeting }: NextMeetingCardProps) {
  const regionText = nextMeeting.meetingMethod === 'ONLINE' ? MEETING_METHOD_TEXT.ONLINE : nextMeeting.regionName;
  const dtmText = toMeetingDtmText(nextMeeting.startDtm);

  return (
    <div className={styles.root}>
      <BookCover src={nextMeeting.bookCoverUri} alt="" className={styles.cover} />
      <div className={styles.body}>
        <p className={styles.bookTitle}>{nextMeeting.bookTitle}</p>
        {nextMeeting.bookAuthor && <p className={styles.bookAuthor}>{nextMeeting.bookAuthor}</p>}
        <p className={styles.dtmRegion}>{regionText === null ? dtmText : `${dtmText} · ${regionText}`}</p>
      </div>
    </div>
  );
}
