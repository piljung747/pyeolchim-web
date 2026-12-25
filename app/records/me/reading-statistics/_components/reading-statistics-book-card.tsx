import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { ROUTES } from '@/constants/routes';

import { READING_STATISTICS_ID, READING_STATISTICS_TEXT } from '../constants';
import type { ReadingStatisticsBookCardProps } from '../types';

const styles = {
  root: 'flex flex-col gap-1.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-border-focus md:gap-2',
  cover: 'aspect-[120/174] w-full rounded-sm border border-border-default',
  bookTitle: 'truncate text-label-13-semibold text-text-primary md:text-label-14-semibold',
  month: 'text-caption-11-regular text-text-tertiary md:text-caption-12-regular',
} as const;

export function ReadingStatisticsBookCard({
  book: { meetingId, month, bookTitle, bookCoverUri },
}: ReadingStatisticsBookCardProps) {
  return (
    <Link id={READING_STATISTICS_ID.BOOK(meetingId)} href={ROUTES.BOOK_RECORD(meetingId)} className={styles.root}>
      <BookCover src={bookCoverUri} alt="" className={styles.cover} />
      <span className={styles.bookTitle}>{bookTitle}</span>
      <span className={styles.month}>{READING_STATISTICS_TEXT.MONTH(month)}</span>
    </Link>
  );
}
