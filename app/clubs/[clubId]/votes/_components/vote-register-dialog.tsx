'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCloseOnToastEscape } from '@/hooks/use-close-on-toast-escape';

import { BookSearchDialog } from '../../meetings/_components/meeting-form/book-search-dialog';
import { VOTE_REGISTER_ID, VOTE_REGISTER_DIALOG_TEXT } from '../constants';
import type { VoteRegisterDialogProps } from '../types';
import { useVoteRegisterForm } from './use-vote-register-form';
import { VoteRegisterCancelAlert } from './vote-register-cancel-alert';
import { VoteRegisterForm } from './vote-register-form';

const styles = {
  content: 'w-140 overflow-hidden shadow-dialog',
  fixed: 'shrink-0',
} as const;

export function VoteRegisterDialog({ clubId, onClose, onFocusReturn }: VoteRegisterDialogProps) {
  const {
    formProps,
    isSubmittable,
    isSubmitting,
    hasUnknownResult,
    isBookSearchDialogOpen,
    bookSearchDialogProps,
    cancelAlertProps,
    onSubmit,
    onCloseRequest,
  } = useVoteRegisterForm({ clubId, onClose });

  const escapeHandlers = useCloseOnToastEscape(onCloseRequest);

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    onFocusReturn();
  };

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) onCloseRequest();
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          className={styles.content}
          // 달력과 시각 목록이 닫으며 취소한 ESC 를 토스트의 것으로 보지 않게, 두 칸이 잠기는 결과 모름 중에만 붙인다
          {...(hasUnknownResult && escapeHandlers)}
          onCloseAutoFocus={handleCloseAutoFocus}
        >
          <DialogHeader closeLabel={VOTE_REGISTER_DIALOG_TEXT.CLOSE} isCloseDisabled={isSubmitting} className={styles.fixed}>
            <DialogTitle>{VOTE_REGISTER_DIALOG_TEXT.TITLE}</DialogTitle>
          </DialogHeader>
          <VoteRegisterForm {...formProps} />
          <DialogFooter className={styles.fixed}>
            <Button
              id={VOTE_REGISTER_ID.CANCEL}
              type="button"
              variant="secondary"
              size="lg"
              disabled={isSubmitting}
              onClick={onCloseRequest}
            >
              {VOTE_REGISTER_DIALOG_TEXT.CANCEL}
            </Button>
            <Button
              id={VOTE_REGISTER_ID.SUBMIT}
              type="button"
              size="lg"
              disabled={!isSubmittable}
              isPending={isSubmitting}
              onClick={onSubmit}
            >
              {VOTE_REGISTER_DIALOG_TEXT.SUBMIT}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {isBookSearchDialogOpen && <BookSearchDialog manualAuthorHelp={VOTE_REGISTER_DIALOG_TEXT.MANUAL_AUTHOR_HELP} {...bookSearchDialogProps} />}
      <VoteRegisterCancelAlert {...cancelAlertProps} />
    </>
  );
}
