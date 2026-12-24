import { SearchField } from '@/components/common/search-field/search-field';
import { ViewTypeGroup } from '@/components/common/view-type-group/view-type-group';

import { BOOKSHELF_QUERY_MAX_LENGTH, BOOKSHELF_TEXT, BOOKSHELF_VIEW_TYPE_OPTION_LIST } from '../constants';
import type { BookshelfToolbarProps } from '../types';

const styles = {
  root: 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:flex',
  title: 'min-w-0 text-heading-24-bold break-keep text-text-primary md:flex-1',
  searchField: 'col-span-2 row-start-2 md:w-80 md:shrink-0',
  viewType: 'col-start-2 row-start-1 md:shrink-0',
} as const;

export function BookshelfToolbar({ readBookCount, viewType, onQuerySubmit, onViewTypeChange }: BookshelfToolbarProps) {
  return (
    <div className={styles.root}>
      <h2 className={styles.title}>{BOOKSHELF_TEXT.TITLE(readBookCount)}</h2>
      <SearchField
        maxLength={BOOKSHELF_QUERY_MAX_LENGTH}
        aria-label={BOOKSHELF_TEXT.SEARCH_PLACEHOLDER}
        placeholder={BOOKSHELF_TEXT.SEARCH_PLACEHOLDER}
        className={styles.searchField}
        onQuerySubmit={onQuerySubmit}
      />
      <div className={styles.viewType}>
        <ViewTypeGroup
          value={viewType}
          onValueChange={onViewTypeChange}
          options={BOOKSHELF_VIEW_TYPE_OPTION_LIST}
          aria-label={BOOKSHELF_TEXT.VIEW_TYPE}
        />
      </div>
    </div>
  );
}
