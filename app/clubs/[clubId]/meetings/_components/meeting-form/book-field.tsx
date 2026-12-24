import { BookCover } from '@/components/common/book-cover/book-cover';
import { BookIcon } from '@/components/common/icons/book-icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { MEETING_FORM_TEXT } from './constants';
import type { BookFieldProps } from './types';

const styles = {
  root: 'flex min-h-30 items-center gap-5 rounded-xl px-5 py-4',
  picked: 'border border-border-default bg-bg-page',
  empty: 'border border-dashed border-border-strong bg-bg-subtle',
  emptyInvalid: 'border-text-danger',
  cover: 'h-21.5 w-15 rounded-sm border border-border-default',
  emptyCover:
    'flex h-21.5 w-15 shrink-0 items-center justify-center rounded-sm border border-dashed border-border-strong bg-bg-page text-text-tertiary',
  group: 'flex min-w-0 flex-1 flex-col gap-1 wrap-anywhere',
  title: 'text-label-18-semibold text-text-primary',
  emptyTitle: 'text-label-18-semibold text-text-secondary',
  info: 'text-label-14-regular text-text-tertiary',
} as const;

const INFO_SEPARATOR = ' · ';

// 출판사·출간년은 검색으로 고른 직후에만 상태에 있다. 저장된 회차를 열면 저자만 남는다
export const toBookInfoText = ({ bookAuthor, publisherName, publishYear }: NonNullable<BookFieldProps['book']>) =>
  [bookAuthor, publisherName, publishYear].filter((value) => value !== null && value !== '').join(INFO_SEPARATOR);

export function BookField({
  book,
  isInvalid,
  disabled,
  onSearchClick,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
}: BookFieldProps) {
  if (book === null) {
    return (
      <div
        role="group"
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        className={cn(styles.root, styles.empty, isInvalid && styles.emptyInvalid)}
      >
        <span className={styles.emptyCover}>
          <BookIcon />
        </span>
        <span className={styles.group}>
          <span className={styles.emptyTitle}>{MEETING_FORM_TEXT.BOOK_EMPTY_TITLE}</span>
          <span className={styles.info}>{MEETING_FORM_TEXT.BOOK_EMPTY_DESCRIPTION}</span>
        </span>
        <Button type="button" disabled={disabled} onClick={onSearchClick}>
          {MEETING_FORM_TEXT.BOOK_SEARCH}
        </Button>
      </div>
    );
  }

  const info = toBookInfoText(book);

  return (
    <div
      role="group"
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
      className={cn(styles.root, styles.picked)}
    >
      <BookCover src={book.bookCoverUri} alt="" className={styles.cover} />
      <span className={styles.group}>
        <span className={styles.title}>{book.bookTitle}</span>
        {info !== '' && <span className={styles.info}>{info}</span>}
      </span>
      <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={onSearchClick}>
        {MEETING_FORM_TEXT.BOOK_CHANGE}
      </Button>
    </div>
  );
}
