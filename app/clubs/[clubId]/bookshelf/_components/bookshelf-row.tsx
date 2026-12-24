import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { toDtTextWithYear } from '@/services/club';

import { BOOKSHELF_TEXT } from '../constants';
import type { BookshelfItemProps } from '../types';

const styles = {
  root: 'flex items-center gap-3.5 border-b border-border-default py-3 outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset md:gap-5 md:px-4',
  meetingNo: 'hidden w-16 shrink-0 text-label-14-medium text-text-secondary md:block',
  cover: 'h-14.5 w-10 rounded-[3px] border border-border-default md:h-13 md:w-9',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  mobileMeetingNo: 'text-caption-12-semibold text-text-brand md:hidden',
  bookTitle: 'truncate text-label-15-bold text-text-primary md:text-label-15-semibold',
  bookAuthor: 'hidden truncate text-label-13-regular text-text-tertiary md:block',
  mobileInfo: 'truncate text-caption-12-regular text-text-tertiary md:hidden',
  dt: 'hidden w-28 shrink-0 text-label-14-regular text-text-secondary md:block lg:w-40',
  recordCount: 'hidden w-16 shrink-0 text-label-14-regular text-text-secondary md:block lg:w-30',
  meetingNoteLink:
    'shrink-0 text-caption-12-semibold whitespace-nowrap text-text-brand md:w-20.5 md:text-label-13-semibold',
} as const;

export function BookshelfRow({ bookshelfItem, href }: BookshelfItemProps) {
  const { meetingNo, startDtm, bookTitle, bookAuthor, bookCoverUri, recordCount } = bookshelfItem;
  const meetingNoText = BOOKSHELF_TEXT.MEETING_NO(meetingNo);
  const dtText = toDtTextWithYear(startDtm);
  const recordCountText = recordCount > 0 ? BOOKSHELF_TEXT.RECORD_COUNT(recordCount) : null;
  const infoList = [bookAuthor, dtText, recordCountText].filter((text) => text !== null);
  const linkLabel = [bookTitle, meetingNoText, ...infoList, BOOKSHELF_TEXT.MEETING_NOTE_LINK_LABEL].join(
    BOOKSHELF_TEXT.LINK_LABEL_SEPARATOR
  );

  return (
    <Link href={href} aria-label={linkLabel} className={styles.root}>
      <span className={styles.meetingNo}>{meetingNoText}</span>
      <BookCover src={bookCoverUri} alt="" className={styles.cover} />
      <span className={styles.body}>
        <span className={styles.mobileMeetingNo}>{meetingNoText}</span>
        <span className={styles.bookTitle}>{bookTitle}</span>
        {bookAuthor !== null && <span className={styles.bookAuthor}>{bookAuthor}</span>}
        <span className={styles.mobileInfo}>{infoList.join(BOOKSHELF_TEXT.INFO_SEPARATOR)}</span>
      </span>
      <span className={styles.dt}>{dtText}</span>
      <span className={styles.recordCount}>{recordCountText ?? BOOKSHELF_TEXT.RECORD_EMPTY}</span>
      <span className={styles.meetingNoteLink}>{BOOKSHELF_TEXT.MEETING_NOTE_LINK}</span>
    </Link>
  );
}
