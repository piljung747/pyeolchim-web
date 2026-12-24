import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

import { BOOKSHELF_TEXT } from '../constants';
import type { BookshelfViewProps } from '../types';
import { BookshelfCard } from './bookshelf-card';
import { BookshelfRow } from './bookshelf-row';
import { BookshelfToolbar } from './bookshelf-toolbar';

const styles = {
  root: 'flex flex-col gap-8 pt-6 md:gap-6 md:pt-10',
  rootEmpty: 'gap-6',
  title: 'flex min-h-9 items-center text-heading-24-bold text-text-primary md:min-h-13',
  searchEmpty: 'wrap-anywhere',
  cardGridContainer: '@container',
  cardGrid:
    'grid grid-cols-[repeat(auto-fill,minmax(min(150px,calc((100%-15px)/2)),1fr))] gap-x-3.75 gap-y-5 md:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] md:gap-x-5 md:gap-y-10 md:@min-[1420px]:grid-cols-[repeat(auto-fill,160px)]',
  listHead:
    'hidden gap-5 rounded-md bg-bg-table-header px-4 py-2.5 text-label-13-semibold text-text-tertiary md:flex',
  meetingNoHead: 'w-16 shrink-0',
  coverHead: 'w-9 shrink-0',
  bookHead: 'min-w-0 flex-1',
  dtHead: 'w-28 shrink-0 lg:w-40',
  recordCountHead: 'w-16 shrink-0 lg:w-30',
  meetingNoteLinkHead: 'w-20.5 shrink-0',
} as const;

export function BookshelfView({
  clubId,
  query,
  viewType,
  readBookCount,
  bookshelfItemList,
  isFailed,
  onQuerySubmit,
  onViewTypeChange,
  onRetry,
}: BookshelfViewProps) {
  if (readBookCount === 0) {
    return (
      <div className={cn(styles.root, styles.rootEmpty)}>
        <h2 className={styles.title}>{BOOKSHELF_TEXT.TITLE(readBookCount)}</h2>
        <SectionEmpty title={BOOKSHELF_TEXT.EMPTY} />
      </div>
    );
  }

  const renderBookshelfItemList = () => {
    if (isFailed) return <SectionFailed onRetry={onRetry} />;
    if (bookshelfItemList === null) return <SectionSkeleton variant="list" />;
    if (bookshelfItemList.length === 0) {
      return (
        <div className={styles.searchEmpty}>
          <SectionEmpty title={BOOKSHELF_TEXT.SEARCH_EMPTY(query)} />
        </div>
      );
    }
    if (viewType === 'cover') {
      return (
        <div className={styles.cardGridContainer}>
          <ul className={styles.cardGrid}>
            {bookshelfItemList.map((bookshelfItem) => (
              <li key={bookshelfItem.meetingId}>
                <BookshelfCard
                  bookshelfItem={bookshelfItem}
                  href={ROUTES.MEETING_NOTE(clubId, bookshelfItem.meetingId)}
                />
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return (
      <div>
        <div aria-hidden="true" className={styles.listHead}>
          <span className={styles.meetingNoHead}>{BOOKSHELF_TEXT.MEETING_NO_HEAD}</span>
          <span className={styles.coverHead} />
          <span className={styles.bookHead}>{BOOKSHELF_TEXT.BOOK_HEAD}</span>
          <span className={styles.dtHead}>{BOOKSHELF_TEXT.DT_HEAD}</span>
          <span className={styles.recordCountHead}>{BOOKSHELF_TEXT.RECORD_COUNT_HEAD}</span>
          <span className={styles.meetingNoteLinkHead} />
        </div>
        <ul>
          {bookshelfItemList.map((bookshelfItem) => (
            <li key={bookshelfItem.meetingId}>
              <BookshelfRow bookshelfItem={bookshelfItem} href={ROUTES.MEETING_NOTE(clubId, bookshelfItem.meetingId)} />
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className={styles.root}>
      {readBookCount !== null && (
        <BookshelfToolbar
          readBookCount={readBookCount}
          viewType={viewType}
          onQuerySubmit={onQuerySubmit}
          onViewTypeChange={onViewTypeChange}
        />
      )}
      {renderBookshelfItemList()}
    </div>
  );
}
