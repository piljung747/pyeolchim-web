'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { BookSearchPanel } from './book-search-panel';
import { BOOK_SEARCH_DIALOG_TEXT } from './constants';
import type { BookSearchDialogProps } from './types';

const styles = {
  content: 'w-130 overflow-hidden',
  attribution: 'text-caption-12-regular text-text-tertiary',
} as const;

export function BookSearchDialog({ manualAuthorHelp, onSelect, onClose }: BookSearchDialogProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent aria-describedby={undefined} className={styles.content}>
        <DialogHeader closeLabel={BOOK_SEARCH_DIALOG_TEXT.CLOSE}>
          <DialogTitle>{BOOK_SEARCH_DIALOG_TEXT.TITLE}</DialogTitle>
        </DialogHeader>
        <BookSearchPanel manualAuthorHelp={manualAuthorHelp} onSelect={onSelect}>
          <p className={styles.attribution}>{BOOK_SEARCH_DIALOG_TEXT.ATTRIBUTION}</p>
        </BookSearchPanel>
      </DialogContent>
    </Dialog>
  );
}
