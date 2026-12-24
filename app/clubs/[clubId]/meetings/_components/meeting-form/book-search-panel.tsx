'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSearchBooks } from '@/hooks/queries/club/use-meeting-queries';
import { cn } from '@/lib/utils';
import {
  BOOK_SEARCH_QUERY_MAX_LENGTH,
  BOOK_SEARCH_QUERY_MIN_LENGTH,
  BOOK_AUTHOR_MAX_LENGTH,
  BOOK_TITLE_MAX_LENGTH,
  MANUAL_BOOK_AUTHOR_MAX_LENGTH,
  MANUAL_BOOK_TITLE_MAX_LENGTH,
  MEETING_FIELD_ERROR_MESSAGE,
  type BookItemResponse,
} from '@/services/club';
import { isBlankText, trimText } from '@/shared/lib/blank-text';

import { BookRow } from './book-row';
import { BOOK_SEARCH_DIALOG_TEXT, BOOK_SEARCH_SLOW_DURATION_MS } from './constants';
import type { BookSearchPanelProps } from './types';

const ID = {
  MANUAL_TITLE: 'book-search-manual-title',
  MANUAL_TITLE_MESSAGE: 'book-search-manual-title-message',
  MANUAL_AUTHOR: 'book-search-manual-author',
  MANUAL_AUTHOR_MESSAGE: 'book-search-manual-author-message',
} as const;

const styles = {
  root: 'contents',
  searchRow: 'flex shrink-0 items-center gap-2',
  queryInput: 'flex-1',
  body: 'flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto',
  bookCount: 'text-label-13-medium text-text-secondary',
  result: 'flex flex-col gap-5',
  scrollableResult: 'max-h-61.5 shrink-0 overflow-y-auto',
  resultList: 'flex flex-col',
  loading: 'flex flex-col items-center gap-2 py-8',
  spinner: 'size-4 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
  slowGuide: 'text-label-13-regular text-text-tertiary',
  status: 'text-body-14-regular text-text-secondary',
  fullWidth: 'w-full',
  manualPrompt: 'flex items-center gap-2 border-t border-border-default pt-3',
  manualPromptText: 'text-body-14-regular text-text-secondary',
  // 글자 높이 21 은 그대로 두고 누르는 자리만 44 로 넓힌다
  manualLink:
    'relative text-body-14-semibold text-text-brand outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 focus-visible:ring-2 focus-visible:ring-border-focus',
  manualGuide: 'text-body-14-regular text-text-secondary',
  manualActions: 'flex flex-wrap gap-2',
  manualAction: 'flex-1 max-md:px-4',
} as const;

type BookSearchVariant = 'search' | 'manual';

// 서버는 ISBN 이 없는 책을 직접 입력과 같은 길이 규칙으로, 있는 책을 255자 규칙으로 받는다. 출판사·출간년은 요청에 싣지 않는다
const isSavableBook = ({ bookTitle, bookAuthor, bookIsbn }: BookItemResponse): boolean => {
  const titleMaxLength = bookIsbn === null ? MANUAL_BOOK_TITLE_MAX_LENGTH : BOOK_TITLE_MAX_LENGTH;
  const authorMaxLength = bookIsbn === null ? MANUAL_BOOK_AUTHOR_MAX_LENGTH : BOOK_AUTHOR_MAX_LENGTH;
  return bookTitle.trim().length <= titleMaxLength && (bookAuthor ?? '').trim().length <= authorMaxLength;
};

const toManualTitleError = (title: string, isTouched: boolean): string | undefined => {
  if (trimText(title).length > MANUAL_BOOK_TITLE_MAX_LENGTH) return BOOK_SEARCH_DIALOG_TEXT.MANUAL_TITLE_LENGTH;
  if (isBlankText(title) && (isTouched || title !== '')) return MEETING_FIELD_ERROR_MESSAGE.BLANK;
  return undefined;
};

export function BookSearchPanel({
  queryPlaceholder = BOOK_SEARCH_DIALOG_TEXT.QUERY_PLACEHOLDER,
  toBookCountText = BOOK_SEARCH_DIALOG_TEXT.BOOK_COUNT,
  manualAuthorHelp = BOOK_SEARCH_DIALOG_TEXT.MANUAL_AUTHOR_HELP,
  isResultScrollable = false,
  selectedBook,
  disabled,
  children,
  onSelect,
}: BookSearchPanelProps) {
  const [inputQuery, setInputQuery] = useState('');
  // 입력칸의 실시간 값이 아니라 Enter 나 [검색] 으로 확정한 값만 조회한다
  const [query, setQuery] = useState<string | null>(null);
  const [searchSeq, setSearchSeq] = useState(0);
  const [slowSearchSeq, setSlowSearchSeq] = useState<number | null>(null);
  const [variant, setVariant] = useState<BookSearchVariant>('search');
  const [manualGuide, setManualGuide] = useState<string>(BOOK_SEARCH_DIALOG_TEXT.MANUAL_GUIDE);
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [isManualTitleTouched, setIsManualTitleTouched] = useState(false);
  const books = useSearchBooks(query);

  // 요청을 보낸 시각부터 센다. 다음 쪽 요청에는 걸지 않는다
  useEffect(() => {
    if (query === null) return;
    const timerId = window.setTimeout(() => setSlowSearchSeq(searchSeq), BOOK_SEARCH_SLOW_DURATION_MS);
    return () => window.clearTimeout(timerId);
  }, [query, searchSeq]);

  const trimmedInputQuery = inputQuery.trim();
  const isSearchable = trimmedInputQuery.length >= BOOK_SEARCH_QUERY_MIN_LENGTH;
  const bookList = books.data?.pages.flatMap((page) => page.bookList) ?? [];
  const bookCount = books.data?.pages[0]?.bookCount ?? null;
  const isFirstPageLoading = query !== null && books.data === undefined && books.isFetching;
  const isFirstPageFailed = query !== null && books.data === undefined && books.isError && !books.isFetching;
  const isNoResult = books.data !== undefined && bookList.length === 0;
  const isSlow = isFirstPageLoading && slowSearchSeq === searchSeq;

  const manualTitleError = toManualTitleError(manualTitle, isManualTitleTouched);
  const manualAuthorError =
    trimText(manualAuthor).length > MANUAL_BOOK_AUTHOR_MAX_LENGTH ? BOOK_SEARCH_DIALOG_TEXT.MANUAL_AUTHOR_LENGTH : undefined;
  const isManualSubmittable = !isBlankText(manualTitle) && manualTitleError === undefined && manualAuthorError === undefined;

  const submitSearch = () => {
    if (!isSearchable) return;
    setVariant('search');
    setSearchSeq((current) => current + 1);
    // 같은 검색어의 실패는 캐시에 남아 있어 키가 같으면 다시 부르지 않는다
    if (trimmedInputQuery === query) {
      if (books.isError) void books.refetch();
      return;
    }
    setQuery(trimmedInputQuery);
  };

  const handleQueryKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Safari 는 조합을 끝내는 Enter 에 isComposing 을 false 로 주고 keyCode 만 229 로 남긴다
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    submitSearch();
  };

  const openManual = (guide: string, title: string, author = '') => {
    setVariant('manual');
    setManualGuide(guide);
    setManualTitle(title);
    setManualAuthor(author);
    setIsManualTitleTouched(false);
  };

  // 길이가 넘치는 결과를 그대로 고르면 저장이 이유 없는 실패 토스트로 끝나므로, 고르지 않고 직접 입력 칸으로 옮겨 길이 오류를 보인다
  const handleBookSelect = (book: BookItemResponse) => {
    if (!isSavableBook(book)) {
      openManual(BOOK_SEARCH_DIALOG_TEXT.MANUAL_GUIDE, book.bookTitle, book.bookAuthor ?? '');
      return;
    }
    onSelect(book);
  };

  const handleManualSubmit = () => {
    if (!isManualSubmittable) return;
    onSelect({
      bookTitle: trimText(manualTitle),
      bookAuthor: trimText(manualAuthor) || null,
      bookIsbn: null,
      bookCoverUri: null,
      publisherName: null,
      publishYear: null,
    });
    setVariant('search');
  };

  const manualOpenButton = (guide: string) => (
    <Button
      type="button"
      variant="secondary"
      className={styles.fullWidth}
      onClick={() => openManual(guide, trimmedInputQuery)}
    >
      {BOOK_SEARCH_DIALOG_TEXT.MANUAL_OPEN}
    </Button>
  );

  const renderNextPage = () => {
    if (books.isFetchNextPageError) {
      return (
        <>
          <p role="alert" className={styles.status}>
            {BOOK_SEARCH_DIALOG_TEXT.SEARCH_FAILED}
          </p>
          {manualOpenButton(BOOK_SEARCH_DIALOG_TEXT.MANUAL_GUIDE)}
        </>
      );
    }
    if (!books.hasNextPage) return null;
    return (
      <Button
        type="button"
        variant="secondary"
        className={styles.fullWidth}
        isPending={books.isFetchingNextPage}
        onClick={() => void books.fetchNextPage()}
      >
        {BOOK_SEARCH_DIALOG_TEXT.MORE}
      </Button>
    );
  };

  const renderSearchBody = () => {
    if (isFirstPageLoading) {
      return (
        <div className={styles.loading}>
          <span role="status" aria-label={BOOK_SEARCH_DIALOG_TEXT.SEARCHING} className={styles.spinner} />
          {isSlow && <p className={styles.slowGuide}>{BOOK_SEARCH_DIALOG_TEXT.SLOW_GUIDE}</p>}
        </div>
      );
    }
    if (isFirstPageFailed) {
      return (
        <>
          <p role="alert" className={styles.status}>
            {BOOK_SEARCH_DIALOG_TEXT.SEARCH_FAILED}
          </p>
          {manualOpenButton(BOOK_SEARCH_DIALOG_TEXT.MANUAL_GUIDE)}
        </>
      );
    }
    if (isNoResult && query !== null) {
      return (
        <>
          <p role="status" className={styles.status}>
            {BOOK_SEARCH_DIALOG_TEXT.NO_RESULT}
          </p>
          {manualOpenButton(BOOK_SEARCH_DIALOG_TEXT.NO_RESULT_MANUAL_GUIDE(query))}
        </>
      );
    }
    return (
      <>
        {bookList.length > 0 && bookCount !== null && (
          <p className={styles.bookCount}>{toBookCountText(bookCount)}</p>
        )}
        {bookList.length > 0 && (
          <div key={query} className={cn(styles.result, isResultScrollable && styles.scrollableResult)}>
            <ul className={styles.resultList}>
              {bookList.map((book, index) => (
                <li key={`${book.bookIsbn ?? book.bookTitle}-${index}`}>
                  <BookRow
                    book={book}
                    isSelected={selectedBook === undefined ? undefined : book === selectedBook}
                    onSelect={handleBookSelect}
                  />
                </li>
              ))}
            </ul>
            {renderNextPage()}
          </div>
        )}
        {!books.isFetchNextPageError && (
          <div className={styles.manualPrompt}>
            <span className={styles.manualPromptText}>{BOOK_SEARCH_DIALOG_TEXT.MANUAL_PROMPT}</span>
            <button
              type="button"
              className={styles.manualLink}
              onClick={() => openManual(BOOK_SEARCH_DIALOG_TEXT.MANUAL_GUIDE, trimmedInputQuery)}
            >
              {BOOK_SEARCH_DIALOG_TEXT.MANUAL_LINK}
            </button>
          </div>
        )}
      </>
    );
  };

  const renderManualBody = () => (
    <>
      <p className={styles.manualGuide}>{manualGuide}</p>
      <Field>
        <FieldLabel htmlFor={ID.MANUAL_TITLE}>{BOOK_SEARCH_DIALOG_TEXT.MANUAL_TITLE_LABEL}</FieldLabel>
        <Input
          id={ID.MANUAL_TITLE}
          value={manualTitle}
          maxLength={MANUAL_BOOK_TITLE_MAX_LENGTH}
          aria-invalid={manualTitleError !== undefined}
          aria-describedby={manualTitleError === undefined ? undefined : ID.MANUAL_TITLE_MESSAGE}
          onChange={(event) => setManualTitle(event.target.value)}
          onBlur={() => setIsManualTitleTouched(true)}
        />
        {manualTitleError !== undefined && (
          <FieldError id={ID.MANUAL_TITLE_MESSAGE}>{manualTitleError}</FieldError>
        )}
      </Field>
      <Field>
        <FieldLabel htmlFor={ID.MANUAL_AUTHOR}>{BOOK_SEARCH_DIALOG_TEXT.MANUAL_AUTHOR_LABEL}</FieldLabel>
        <Input
          id={ID.MANUAL_AUTHOR}
          value={manualAuthor}
          maxLength={MANUAL_BOOK_AUTHOR_MAX_LENGTH}
          aria-invalid={manualAuthorError !== undefined}
          aria-describedby={ID.MANUAL_AUTHOR_MESSAGE}
          onChange={(event) => setManualAuthor(event.target.value)}
        />
        {manualAuthorError === undefined ? (
          <FieldDescription id={ID.MANUAL_AUTHOR_MESSAGE}>{manualAuthorHelp}</FieldDescription>
        ) : (
          <FieldError id={ID.MANUAL_AUTHOR_MESSAGE}>{manualAuthorError}</FieldError>
        )}
      </Field>
      <div className={styles.manualActions}>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className={styles.manualAction}
          onClick={() => setVariant('search')}
        >
          {BOOK_SEARCH_DIALOG_TEXT.BACK_TO_SEARCH}
        </Button>
        <Button
          type="button"
          size="lg"
          className={styles.manualAction}
          disabled={!isManualSubmittable}
          onClick={handleManualSubmit}
        >
          {BOOK_SEARCH_DIALOG_TEXT.MANUAL_SUBMIT}
        </Button>
      </div>
    </>
  );

  return (
    <fieldset disabled={disabled} className={styles.root}>
      <div className={styles.searchRow}>
        <Input
          aria-label={BOOK_SEARCH_DIALOG_TEXT.QUERY_LABEL}
          placeholder={queryPlaceholder}
          value={inputQuery}
          maxLength={BOOK_SEARCH_QUERY_MAX_LENGTH}
          className={styles.queryInput}
          onChange={(event) => setInputQuery(event.target.value)}
          onKeyDown={handleQueryKeyDown}
        />
        <Button type="button" variant="secondary" size="lg" disabled={!isSearchable} onClick={submitSearch}>
          {BOOK_SEARCH_DIALOG_TEXT.SEARCH}
        </Button>
      </div>
      <div className={styles.body}>
        {variant === 'manual' ? renderManualBody() : renderSearchBody()}
        {children}
      </div>
    </fieldset>
  );
}
