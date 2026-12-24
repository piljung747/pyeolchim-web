import { useState } from 'react';

import type { BookItemResponse } from '@/services/club';
import { isSameVoteCandidate, toBookVoteCandidate, toTextVoteCandidate } from '@/services/vote';
import { trimText } from '@/shared/lib/blank-text';

import { VOTE_REGISTER_ID } from '../constants';
import type { UseVoteCandidateFieldParams } from '../types';

export const useVoteCandidateField = ({ form, onFormChange, requestFocus }: UseVoteCandidateFieldParams) => {
  const { voteType, bookList, candidateTextList, candidateText } = form;
  const [isBookSearchDialogOpen, setIsBookSearchDialogOpen] = useState(false);
  const [isSameBookSelected, setIsSameBookSelected] = useState(false);

  const isSameTextTyped = candidateTextList.some((text) =>
    isSameVoteCandidate(toTextVoteCandidate(text), toTextVoteCandidate(candidateText))
  );

  const handleBookSelect = (selectedBook: BookItemResponse) => {
    const isSameBook = bookList.some((book) =>
      isSameVoteCandidate(toBookVoteCandidate(book), toBookVoteCandidate(selectedBook))
    );
    setIsSameBookSelected(isSameBook);
    if (!isSameBook) onFormChange({ bookList: [...bookList, selectedBook] });
    setIsBookSearchDialogOpen(false);
    requestFocus([VOTE_REGISTER_ID.BOOK_SEARCH, VOTE_REGISTER_ID.CANDIDATE_REMOVE(bookList.length)]);
  };

  const handleBookSearchDialogClose = () => {
    setIsBookSearchDialogOpen(false);
    requestFocus([VOTE_REGISTER_ID.BOOK_SEARCH]);
  };

  const handleCandidateTextAdd = () => {
    document.getElementById(VOTE_REGISTER_ID.CANDIDATE_TEXT)?.focus();
    const text = trimText(candidateText);
    if (text === '' || isSameTextTyped) return;
    onFormChange({ candidateTextList: [...candidateTextList, text], candidateText: '' });
    requestFocus([VOTE_REGISTER_ID.CANDIDATE_REMOVE(candidateTextList.length)]);
  };

  const handleCandidateRemove = (removedIndex: number) => {
    setIsSameBookSelected(false);
    onFormChange(
      voteType === 'BOOK'
        ? { bookList: bookList.filter((_, index) => index !== removedIndex) }
        : { candidateTextList: candidateTextList.filter((_, index) => index !== removedIndex) }
    );
    requestFocus([
      VOTE_REGISTER_ID.CANDIDATE_REMOVE(removedIndex),
      VOTE_REGISTER_ID.CANDIDATE_REMOVE(removedIndex - 1),
      VOTE_REGISTER_ID.BOOK_SEARCH,
      VOTE_REGISTER_ID.CANDIDATE_TEXT,
    ]);
  };

  return {
    candidateFieldProps: {
      isSameBookSelected,
      isSameTextTyped,
      onCandidateTextChange: (text: string) => onFormChange({ candidateText: text }),
      onCandidateTextAdd: handleCandidateTextAdd,
      onCandidateRemove: handleCandidateRemove,
      onBookSearchClick: () => setIsBookSearchDialogOpen(true),
    },
    isBookSearchDialogOpen,
    bookSearchDialogProps: { onSelect: handleBookSelect, onClose: handleBookSearchDialogClose },
  };
};
