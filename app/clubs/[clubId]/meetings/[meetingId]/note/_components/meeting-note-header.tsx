import { BookCover } from '@/components/common/book-cover/book-cover';
import { Button } from '@/components/ui/button';
import { toDtTextWithYear } from '@/services/club';

import { MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteHeaderProps } from '../types';

const styles = {
  root: 'flex items-center gap-6 max-md:gap-3.5 max-md:px-5 max-md:py-6',
  cover: 'h-32 w-22 rounded-sm shadow-book-cover max-md:h-20.5 max-md:w-14',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5 wrap-anywhere max-md:gap-1',
  title: 'text-heading-30-bold text-text-primary max-md:hidden',
  mobileMeetingNo: 'mb-3 text-caption-12-bold text-text-brand md:hidden',
  book: 'text-label-16-medium text-text-secondary max-md:text-label-18-bold max-md:text-text-primary',
  info: 'text-label-14-regular text-text-tertiary max-md:text-caption-12-regular',
  webOnly: 'max-md:hidden',
  mobileOnly: 'md:hidden',
  linkCopy: 'before:absolute before:inset-x-0 before:-inset-y-1.75 max-md:hidden',
} as const;

export function MeetingNoteHeader({
  meetingNo,
  startDtm,
  bookTitle,
  bookAuthor,
  bookCoverUri,
  attendeeCount,
  onLinkCopy,
}: MeetingNoteHeaderProps) {
  return (
    <div className={styles.root}>
      <BookCover src={bookCoverUri} alt="" className={styles.cover} />
      <div className={styles.body}>
        <h2 className={styles.title}>{MEETING_NOTE_TEXT.TITLE(meetingNo)}</h2>
        <p className={styles.mobileMeetingNo}>{MEETING_NOTE_TEXT.MEETING_NO(meetingNo)}</p>
        <p className={styles.book}>
          {bookTitle}
          {bookAuthor !== null && (
            <span className={styles.webOnly}>
              {MEETING_NOTE_TEXT.INFO_SEPARATOR}
              {bookAuthor}
            </span>
          )}
        </p>
        <p className={styles.info}>
          {bookAuthor !== null && (
            <span className={styles.mobileOnly}>
              {bookAuthor}
              {MEETING_NOTE_TEXT.INFO_SEPARATOR}
            </span>
          )}
          {toDtTextWithYear(startDtm, { hasDayOfWeek: true })}
          {MEETING_NOTE_TEXT.INFO_SEPARATOR}
          {MEETING_NOTE_TEXT.ATTENDEE_COUNT(attendeeCount)}
        </p>
      </div>
      {onLinkCopy && (
        <Button type="button" variant="secondary" size="sm" className={styles.linkCopy} onClick={onLinkCopy}>
          {MEETING_NOTE_TEXT.LINK_COPY}
        </Button>
      )}
    </div>
  );
}
