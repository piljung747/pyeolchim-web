import type { KeyboardEvent } from 'react';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMaxLength } from '@/hooks/use-max-length';
import { cn } from '@/lib/utils';
import { ANNOUNCEMENT_FIELD_ERROR_MESSAGE } from '@/services/club';
import {
  CANDIDATE_TEXT_MAX_LENGTH,
  MAX_CANDIDATE_COUNT,
  VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE,
  VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE,
} from '@/services/vote';

import { toBookInfoText } from '../../meetings/_components/meeting-form/book-field';
import { VOTE_REGISTER_ID, VOTE_REGISTER_DIALOG_TEXT } from '../constants';
import type { VoteCandidateFieldProps } from '../types';

const styles = {
  label: 'text-label-14-semibold text-text-primary',
  empty:
    'flex flex-col items-center gap-1 rounded-md border border-dashed border-border-strong bg-bg-subtle px-4 py-6 text-center break-keep',
  emptyTitle: 'text-label-14-semibold text-text-primary',
  guide: 'text-label-13-regular text-text-tertiary',
  list: 'rounded-md border border-border-default',
  item: 'flex items-center border-b border-border-default pr-3 last:border-b-0',
  bookItem: 'gap-4 py-3 pl-2',
  textItem: 'min-h-12 gap-3 py-3 pl-4',
  cover: 'h-14.5 w-10 rounded-[3px] border border-border-default',
  book: 'flex min-w-0 flex-1 flex-col gap-0.5 wrap-anywhere',
  name: 'min-w-0 text-label-16-semibold wrap-break-word text-text-primary',
  textName: 'flex-1',
  remove:
    'relative shrink-0 rounded-sm text-icon-tertiary outline-none before:absolute before:-inset-3 focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled',
  searchRow: 'flex items-center gap-2',
  // 그림 32 는 그대로 두고 누르는 자리만 44 로 넓힌다
  search: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
  bookError: 'mt-0',
  textRow: 'flex gap-2',
  textInput: 'flex-1',
} as const;

export function VoteCandidateField({
  form: { voteType, bookList, candidateTextList, candidateText, candidateRegisterScope },
  isInputDisabled,
  isSameBookSelected,
  isSameTextTyped,
  onCandidateTextChange,
  onCandidateTextAdd,
  onCandidateRemove,
  onBookSearchClick,
}: VoteCandidateFieldProps) {
  const { isMaxLengthExceeded, limitLength } = useMaxLength(CANDIDATE_TEXT_MAX_LENGTH);
  const isBook = voteType === 'BOOK';
  const candidateCount = isBook ? bookList.length : candidateTextList.length;
  const isCountExceeded = candidateCount >= MAX_CANDIDATE_COUNT;
  // 후보에 넣으면 칸이 비므로 글자 수 안내도 함께 거둔다
  const textErrorMessage =
    isMaxLengthExceeded && candidateText !== ''
      ? ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(CANDIDATE_TEXT_MAX_LENGTH)
      : isSameTextTyped
        ? VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE.TEXT
        : undefined;

  const handleTextKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Safari 는 조합을 끝내는 Enter 에 isComposing 을 false 로 주고 keyCode 만 229 로 남긴다
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    onCandidateTextAdd();
  };

  const renderRemoveButton = (candidateName: string, index: number) => (
    <button
      id={VOTE_REGISTER_ID.CANDIDATE_REMOVE(index)}
      type="button"
      aria-label={VOTE_REGISTER_DIALOG_TEXT.CANDIDATE_REMOVE(candidateName)}
      disabled={isInputDisabled}
      className={styles.remove}
      onClick={() => onCandidateRemove(index)}
    >
      <XMarkIcon variant="voteCandidateField" />
    </button>
  );

  const renderBookList = () =>
    bookList.map((book, index) => {
      const info = toBookInfoText({ ...book, publishYear: null });
      return (
        <li key={book.bookIsbn ?? book.bookTitle} className={cn(styles.item, styles.bookItem)}>
          <BookCover src={book.bookCoverUri} alt="" className={styles.cover} />
          <span className={styles.book}>
            <span className={styles.name}>{book.bookTitle}</span>
            {info !== '' && <span className={styles.guide}>{info}</span>}
          </span>
          {renderRemoveButton(book.bookTitle, index)}
        </li>
      );
    });

  const renderTextList = () =>
    candidateTextList.map((text, index) => (
      <li key={text} className={cn(styles.item, styles.textItem)}>
        <span className={cn(styles.name, styles.textName)}>{text}</span>
        {renderRemoveButton(text, index)}
      </li>
    ));

  return (
    <Field aria-labelledby={VOTE_REGISTER_ID.CANDIDATE_LABEL}>
      <span id={VOTE_REGISTER_ID.CANDIDATE_LABEL} className={styles.label}>
        {VOTE_REGISTER_DIALOG_TEXT.CANDIDATE_LABEL[voteType]}
      </span>
      {candidateCount === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>{VOTE_REGISTER_DIALOG_TEXT.CANDIDATE_EMPTY}</p>
          <p className={styles.guide}>{VOTE_REGISTER_DIALOG_TEXT.CANDIDATE_EMPTY_GUIDE[voteType][candidateRegisterScope]}</p>
        </div>
      ) : (
        <ul className={styles.list}>{isBook ? renderBookList() : renderTextList()}</ul>
      )}
      {isBook ? (
        <>
          <div className={styles.searchRow}>
            <Button
              id={VOTE_REGISTER_ID.BOOK_SEARCH}
              type="button"
              variant="secondary"
              size="sm"
              className={styles.search}
              disabled={isInputDisabled || isCountExceeded}
              onClick={onBookSearchClick}
            >
              {VOTE_REGISTER_DIALOG_TEXT.BOOK_SEARCH}
            </Button>
            {isCountExceeded && <p className={styles.guide}>{VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE.BOOK}</p>}
          </div>
          {isSameBookSelected && (
            <FieldError className={styles.bookError}>{VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE.BOOK}</FieldError>
          )}
        </>
      ) : (
        <>
          <div className={styles.textRow}>
            <Input
              id={VOTE_REGISTER_ID.CANDIDATE_TEXT}
              type="text"
              autoComplete="off"
              placeholder={VOTE_REGISTER_DIALOG_TEXT.CANDIDATE_TEXT_PLACEHOLDER}
              value={candidateText}
              disabled={isInputDisabled || isCountExceeded}
              className={styles.textInput}
              aria-labelledby={VOTE_REGISTER_ID.CANDIDATE_LABEL}
              aria-describedby={
                textErrorMessage !== undefined || isCountExceeded ? VOTE_REGISTER_ID.CANDIDATE_MESSAGE : undefined
              }
              onChange={(event) => onCandidateTextChange(limitLength(event.target))}
              onKeyDown={handleTextKeyDown}
            />
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={isInputDisabled || isCountExceeded}
              onClick={onCandidateTextAdd}
            >
              {VOTE_REGISTER_DIALOG_TEXT.CANDIDATE_TEXT_ADD}
            </Button>
          </div>
          {isCountExceeded ? (
            <FieldDescription id={VOTE_REGISTER_ID.CANDIDATE_MESSAGE}>
              {VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE.TEXT}
            </FieldDescription>
          ) : (
            textErrorMessage !== undefined && (
              <FieldError id={VOTE_REGISTER_ID.CANDIDATE_MESSAGE}>{textErrorMessage}</FieldError>
            )
          )}
        </>
      )}
    </Field>
  );
}
