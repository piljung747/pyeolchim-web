import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';

import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordHeaderProps } from '../types';

const styles = {
  root: 'flex items-center gap-7 rounded-lg bg-bg-subtle p-7 max-md:gap-4 max-md:rounded-none max-md:bg-transparent max-md:px-5 max-md:py-6',
  cover: 'h-37.75 w-26 rounded-sm shadow-book-cover max-md:h-26 max-md:w-18',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5 wrap-anywhere max-md:gap-1',
  label: 'text-label-13-semibold text-text-brand max-md:hidden',
  title: 'text-heading-28-bold text-text-primary max-md:text-heading-20-bold',
  bookInfo: 'text-label-15-regular text-text-secondary max-md:text-label-13-regular',
  attendedMeetingCount:
    'max-md:mt-3 max-md:border-0 max-md:bg-accent-point max-md:py-0.75 max-md:text-text-on-brand',
} as const;

export function BookRecordHeader({
  bookTitle,
  bookAuthor,
  publisherName,
  bookCoverUri,
  attendedMeetingCount,
}: BookRecordHeaderProps) {
  const bookInfoList = [bookAuthor, publisherName].filter((text) => text !== null);

  return (
    <div className={styles.root}>
      <BookCover src={bookCoverUri} alt="" className={styles.cover} />
      <div className={styles.body}>
        <p className={styles.label}>{BOOK_RECORD_TEXT.TITLE}</p>
        <h1 className={styles.title}>{bookTitle}</h1>
        {bookInfoList.length > 0 && (
          <p className={styles.bookInfo}>{bookInfoList.join(BOOK_RECORD_TEXT.BOOK_INFO_SEPARATOR)}</p>
        )}
        <Badge className={styles.attendedMeetingCount}>
          {BOOK_RECORD_TEXT.ATTENDED_MEETING_COUNT(attendedMeetingCount)}
        </Badge>
      </div>
    </div>
  );
}
