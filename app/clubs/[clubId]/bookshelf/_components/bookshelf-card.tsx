import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { toDtTextWithYear } from '@/services/club';

import { BOOKSHELF_TEXT } from '../constants';
import type { BookshelfItemProps } from '../types';

const styles = {
  root: 'block rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  cover: 'aspect-[160/232] w-full rounded-[6px] border border-border-default',
  // 768 이상은 기록이 없는 카드도 기록 줄이 있는 카드와 높이가 같다
  body: 'mt-3 flex flex-col md:mt-4 md:min-h-14.25',
  bookTitle: 'truncate text-label-14-bold text-text-primary md:text-label-15-semibold',
  info: 'mt-1 text-caption-12-regular break-keep text-text-tertiary md:mt-0.75 md:flex md:flex-col md:gap-1 md:text-label-13-regular',
  meetingNoAndDt: 'md:text-text-secondary',
  recordCount: 'whitespace-nowrap',
  recordCountSeparator: 'md:hidden',
  meetingNoteLink: 'mt-1 block text-caption-12-semibold text-text-brand md:mt-7 md:text-label-13-semibold',
} as const;

export function BookshelfCard({ bookshelfItem, href }: BookshelfItemProps) {
  const { meetingNo, startDtm, bookTitle, bookCoverUri, recordCount } = bookshelfItem;
  const meetingNoText = BOOKSHELF_TEXT.MEETING_NO(meetingNo);
  const dtText = toDtTextWithYear(startDtm);
  const recordCountText = recordCount > 0 ? BOOKSHELF_TEXT.RECORD_COUNT(recordCount) : null;
  const linkLabel = [bookTitle, meetingNoText, dtText, recordCountText, BOOKSHELF_TEXT.MEETING_NOTE_LINK_LABEL]
    .filter((text) => text !== null)
    .join(BOOKSHELF_TEXT.LINK_LABEL_SEPARATOR);

  return (
    <Link href={href} aria-label={linkLabel} className={styles.root}>
      <BookCover src={bookCoverUri} alt="" className={styles.cover} />
      <span className={styles.body}>
        <span className={styles.bookTitle}>{bookTitle}</span>
        <span className={styles.info}>
          <span className={styles.meetingNoAndDt}>
            {[meetingNoText, dtText].join(BOOKSHELF_TEXT.INFO_SEPARATOR)}
          </span>
          {recordCountText !== null && (
            <>
              {' '}
              <span className={styles.recordCount}>
                <span className={styles.recordCountSeparator}>· </span>
                <span>{recordCountText}</span>
              </span>
            </>
          )}
        </span>
      </span>
      <span className={styles.meetingNoteLink}>{BOOKSHELF_TEXT.MEETING_NOTE_LINK}</span>
    </Link>
  );
}
