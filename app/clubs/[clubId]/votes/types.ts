import type { MouseEvent } from 'react';

import type { BookItemResponse } from '@/services/club';
import type { CandidateRegisterScope, VoteItemResponse, VoteListResponse, VoteStat, VoteType } from '@/services/vote';

export interface VotesContentProps {
  clubId: number;
}

export interface VotesViewProps {
  clubId: number;
  votes: Omit<VoteListResponse, 'hasNext'> | null;
  selectedVoteStat: VoteStat;
  isFailed: boolean;
  hasNextPage: boolean;
  isMorePending: boolean;
  onRetry: () => void;
  onVoteStatChange: (voteStat: VoteStat) => void;
  onRegister: () => void;
  onMoreClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface VoteRowProps {
  vote: VoteItemResponse;
  href: string;
}

export interface VoteRegisterFormState {
  voteType: VoteType;
  voteQuestion: string;
  // 종류를 바꿨다 되돌아와도 고른 후보가 남도록 종류마다 따로 담는다
  bookList: readonly BookItemResponse[];
  candidateTextList: readonly string[];
  // 아직 [추가] 를 누르지 않은 글이다
  candidateText: string;
  candidateRegisterScope: CandidateRegisterScope;
  multipleBallotEnabled: boolean;
  deadlineDt: string;
  deadlineTm: string;
}

export type VoteRegisterFormChangeHandler = (patch: Partial<VoteRegisterFormState>) => void;

export interface VoteRegisterDialogProps {
  clubId: number;
  onClose: () => void;
  onFocusReturn: () => void;
}

export type UseVoteRegisterFormParams = Pick<VoteRegisterDialogProps, 'clubId' | 'onClose'>;

export interface UseVoteCandidateFieldParams {
  form: VoteRegisterFormState;
  onFormChange: VoteRegisterFormChangeHandler;
  requestFocus: (idList: readonly string[]) => void;
}

export interface VoteCandidateFieldProps {
  form: VoteRegisterFormState;
  isInputDisabled: boolean;
  isSameBookSelected: boolean;
  isSameTextTyped: boolean;
  onCandidateTextChange: (candidateText: string) => void;
  onCandidateTextAdd: () => void;
  onCandidateRemove: (index: number) => void;
  onBookSearchClick: () => void;
}

export interface VoteRegisterFormProps {
  form: VoteRegisterFormState;
  candidateFieldProps: Omit<VoteCandidateFieldProps, 'form' | 'isInputDisabled'>;
  today: string;
  deadlineErrorMessage: string | null;
  isInputDisabled: boolean;
  onFormChange: VoteRegisterFormChangeHandler;
}

export interface VoteRegisterCancelAlertProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
}
