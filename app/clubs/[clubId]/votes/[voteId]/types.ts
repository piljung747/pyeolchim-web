import type { useVote } from '@/hooks/queries/vote/use-vote-queries';
import type { BookItemResponse, ClubResponse } from '@/services/club';
import type { VoteCandidateResponse, VoteResponse, VoteType } from '@/services/vote';

export type VoteCandidateAction = 'updateBallot' | 'deleteBallot' | 'deleteCandidate';

export interface PendingVoteCandidateAction {
  action: VoteCandidateAction;
  candidateId: number;
}

export type RefetchVote = ReturnType<typeof useVote>['refetch'];

export interface VoteContentProps {
  clubId: number;
  voteId: number;
}

export interface VoteCandidateListProps {
  pendingAction: PendingVoteCandidateAction | null;
  isActionDisabled: boolean;
  onAction: (action: VoteCandidateAction, candidateId: number) => void;
}

export interface VoteViewProps extends VoteCandidateListProps {
  club: ClubResponse;
  vote: VoteResponse | undefined;
  isFailed: boolean;
  onRetry: () => void;
  onVoteClose: () => void;
  onCandidateRegister: () => void;
}

export interface VoteHeaderProps {
  vote: VoteResponse;
  onVoteClose: () => void;
}

export interface VoteCandidateRowProps {
  voteType: VoteType;
  candidate: VoteCandidateResponse;
  voterCount: number;
  isHighlighted: boolean;
  isVoteClosed: boolean;
  // 마감된 투표에서 다른 줄에 '투표함' 이 있으면 득표의 자리를 맞춘다
  isActionColumnVisible: boolean;
  pendingAction: VoteCandidateAction | null;
  isActionDisabled: boolean;
  onAction: (action: VoteCandidateAction) => void;
}

export interface VoteResultBoxProps {
  clubId: number;
  vote: VoteResponse;
  topBallotCount: number;
  isMeetingRegisterLinkVisible: boolean;
}

export interface VoteCloseAlertProps {
  voterCount: number;
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
}

export interface VoteCandidateFormState {
  book: BookItemResponse | null;
  candidateText: string;
  recommendReason: string;
}

export interface UseVoteCandidateFormParams {
  clubId: number;
  vote: VoteResponse;
  refetchVote: RefetchVote;
  onClose: () => void;
  // 다시 내도 받아 주지 않는 거부다
  onRejected: () => void;
}

export interface VoteCandidateRegisterDialogProps extends UseVoteCandidateFormParams {
  onFocusReturn: () => void;
}

export interface UseVoteCandidateActionsParams {
  clubId: number;
  voteId: number;
  voteType: VoteType;
  refetchVote: RefetchVote;
  focusNow: (idList: readonly string[]) => void;
  requestFocus: (idList: readonly string[]) => void;
}
