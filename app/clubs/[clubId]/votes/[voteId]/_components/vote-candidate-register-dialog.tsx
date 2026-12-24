import { BookCover } from '@/components/common/book-cover/book-cover';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { TextareaWithLength } from '@/components/ui/textarea';
import { useCloseOnToastEscape } from '@/hooks/use-close-on-toast-escape';
import { useMaxLength } from '@/hooks/use-max-length';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { ANNOUNCEMENT_FIELD_ERROR_MESSAGE } from '@/services/club';
import {
  CANDIDATE_TEXT_MAX_LENGTH,
  RECOMMEND_REASON_MAX_LENGTH,
  VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE,
} from '@/services/vote';

import { toBookInfoText } from '../../../meetings/_components/meeting-form/book-field';
import { BookSearchPanel } from '../../../meetings/_components/meeting-form/book-search-panel';
import { BOOK_SEARCH_DIALOG_TEXT } from '../../../meetings/_components/meeting-form/constants';
import { VOTE_CANDIDATE_REGISTER_DIALOG_TEXT, VOTE_ID } from '../constants';
import type { VoteCandidateRegisterDialogProps } from '../types';
import { useVoteCandidateForm } from './use-vote-candidate-form';

const styles = {
  content: 'w-140 overflow-hidden',
  body: 'flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto',
  selectedBook: 'flex flex-col gap-2',
  selectedBookLabel: 'text-label-14-semibold text-text-primary',
  selectedBookCard:
    'flex items-center gap-3.5 rounded-md border border-border-brand bg-bg-brand-subtle px-4 py-3',
  selectedBookCover: 'h-14.5 w-10 rounded-[3px]',
  selectedBookText: 'flex min-w-0 flex-col gap-0.5 wrap-anywhere',
  selectedBookTitle: 'text-label-15-bold text-text-primary',
  selectedBookInfo: 'text-label-13-regular text-text-secondary',
  selectedBookError: 'mt-0',
  recommendReasonLabel: 'text-label-15-semibold',
  attribution: 'text-caption-12-regular text-text-tertiary',
} as const;

export function VoteCandidateRegisterDialog({ onFocusReturn, ...params }: VoteCandidateRegisterDialogProps) {
  const { voteType } = params.vote;
  const { form, isSubmitting, isInputDisabled, isAlreadyExists, isSubmittable, patchForm, handleSubmit, handleCancel } =
    useVoteCandidateForm(params);
  const { book, candidateText, recommendReason } = form;
  const escapeHandlers = useCloseOnToastEscape(handleCancel);
  const candidateTextMaxLength = useMaxLength(CANDIDATE_TEXT_MAX_LENGTH);
  const recommendReasonMaxLength = useMaxLength(RECOMMEND_REASON_MAX_LENGTH);
  // 이미 있는 후보라 거부되면 누른 버튼이 비활성으로 남는다
  const rememberSubmitButton = useReturnFocus(isSubmitting, () =>
    document.getElementById(VOTE_ID.FORM_RECOMMEND_REASON)?.focus()
  );

  const alreadyExistsMessage = isAlreadyExists ? VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE[voteType] : undefined;
  const candidateTextError =
    alreadyExistsMessage ??
    (candidateTextMaxLength.isMaxLengthExceeded
      ? ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(CANDIDATE_TEXT_MAX_LENGTH)
      : undefined);

  const renderSelectedBook = () => {
    if (book === null) return null;
    const bookInfoText = toBookInfoText({ ...book, publishYear: null });
    return (
      <div className={styles.selectedBook}>
        <p className={styles.selectedBookLabel}>{VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.SELECTED_BOOK}</p>
        <div className={styles.selectedBookCard}>
          <BookCover src={book.bookCoverUri} alt="" className={styles.selectedBookCover} />
          <div className={styles.selectedBookText}>
            <p className={styles.selectedBookTitle}>{book.bookTitle}</p>
            {bookInfoText !== '' && <p className={styles.selectedBookInfo}>{bookInfoText}</p>}
          </div>
        </div>
        {alreadyExistsMessage !== undefined && (
          <FieldError className={styles.selectedBookError}>{alreadyExistsMessage}</FieldError>
        )}
      </div>
    );
  };

  const recommendReasonField = (
    <Field>
      <FieldLabel htmlFor={VOTE_ID.FORM_RECOMMEND_REASON} className={styles.recommendReasonLabel}>
        {VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.RECOMMEND_REASON_LABEL}
      </FieldLabel>
      <TextareaWithLength
        id={VOTE_ID.FORM_RECOMMEND_REASON}
        value={recommendReason}
        placeholder={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.RECOMMEND_REASON_PLACEHOLDER[voteType]}
        lengthText={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.RECOMMEND_REASON_LENGTH(
          recommendReason.length,
          RECOMMEND_REASON_MAX_LENGTH
        )}
        disabled={isInputDisabled}
        aria-describedby={
          recommendReasonMaxLength.isMaxLengthExceeded ? VOTE_ID.FORM_RECOMMEND_REASON_MESSAGE : undefined
        }
        onChange={(event) => patchForm({ recommendReason: recommendReasonMaxLength.limitLength(event.target) })}
      />
      {recommendReasonMaxLength.isMaxLengthExceeded && (
        <FieldError id={VOTE_ID.FORM_RECOMMEND_REASON_MESSAGE}>
          {ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(RECOMMEND_REASON_MAX_LENGTH)}
        </FieldError>
      )}
    </Field>
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) handleCancel();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className={styles.content}
        {...escapeHandlers}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onFocusReturn();
        }}
      >
        <DialogHeader closeLabel={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.CLOSE} isCloseDisabled={isSubmitting}>
          <DialogTitle>{VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.TITLE[voteType]}</DialogTitle>
        </DialogHeader>
        {voteType === 'BOOK' ? (
          <BookSearchPanel
            queryPlaceholder={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.QUERY_PLACEHOLDER}
            toBookCountText={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.BOOK_COUNT}
            manualAuthorHelp={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.MANUAL_AUTHOR_HELP}
            isResultScrollable
            selectedBook={book}
            disabled={isInputDisabled}
            onSelect={(selectedBook) => patchForm({ book: selectedBook })}
          >
            {renderSelectedBook()}
            {recommendReasonField}
          </BookSearchPanel>
        ) : (
          <div className={styles.body}>
            <Field>
              <FieldLabel htmlFor={VOTE_ID.FORM_CANDIDATE_TEXT}>
                {VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.CANDIDATE_TEXT_LABEL}
              </FieldLabel>
              <Input
                id={VOTE_ID.FORM_CANDIDATE_TEXT}
                type="text"
                autoComplete="off"
                value={candidateText}
                placeholder={VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.CANDIDATE_TEXT_PLACEHOLDER}
                disabled={isInputDisabled}
                aria-invalid={isAlreadyExists}
                aria-describedby={candidateTextError === undefined ? undefined : VOTE_ID.FORM_CANDIDATE_TEXT_MESSAGE}
                onChange={(event) => patchForm({ candidateText: candidateTextMaxLength.limitLength(event.target) })}
              />
              {candidateTextError !== undefined && (
                <FieldError id={VOTE_ID.FORM_CANDIDATE_TEXT_MESSAGE}>{candidateTextError}</FieldError>
              )}
            </Field>
            {recommendReasonField}
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="secondary" size="lg" disabled={isSubmitting} onClick={handleCancel}>
            {VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.CANCEL}
          </Button>
          <Button
            id={VOTE_ID.FORM_SUBMIT}
            type="button"
            size="lg"
            disabled={!isSubmittable}
            isPending={isSubmitting}
            onClick={(event) => {
              rememberSubmitButton(event);
              handleSubmit();
            }}
          >
            {VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.SUBMIT}
          </Button>
        </DialogFooter>
        {voteType === 'BOOK' && <p className={styles.attribution}>{BOOK_SEARCH_DIALOG_TEXT.ATTRIBUTION}</p>}
      </DialogContent>
    </Dialog>
  );
}
