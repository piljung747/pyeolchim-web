import { BookCover } from '@/components/common/book-cover/book-cover';

import { toBookInfoText } from './book-field';
import type { BookRowProps } from './types';

const styles = {
  root: 'flex w-full items-center gap-4 rounded-lg px-2 py-3 text-left outline-none hover:bg-bg-subtle focus-visible:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-border-focus',
  cover: 'h-14.5 w-10 rounded-[3px] border border-border-default',
  group: 'flex min-w-0 flex-col gap-0.5',
  title: 'text-label-16-semibold break-words text-text-primary',
  info: 'text-label-13-regular text-text-tertiary',
} as const;

export function BookRow({ book, onSelect }: BookRowProps) {
  const info = toBookInfoText(book);

  return (
    <button type="button" className={styles.root} onClick={() => onSelect(book)}>
      <BookCover src={book.bookCoverUri} alt="" className={styles.cover} />
      <span className={styles.group}>
        <span className={styles.title}>{book.bookTitle}</span>
        {info !== '' && <span className={styles.info}>{info}</span>}
      </span>
    </button>
  );
}
