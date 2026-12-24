import { useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { useDeleteMyBallot, useDeleteVoteCandidate, useUpdateMyBallot } from '@/hooks/queries/vote/use-vote-queries';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isUnknownResultError } from '@/services/club';
import { isVoteRegisterRejectedError } from '@/services/vote';

import { VOTE_CANDIDATE_ACTION_DONE_TEXT, VOTE_ID } from '../constants';
import type { PendingVoteCandidateAction, UseVoteCandidateActionsParams, VoteCandidateAction } from '../types';
import { useRefetchVoteOnFailed } from './use-refetch-vote-on-failed';
import { isVoteInaccessibleError, useVoteErrorToast } from './use-vote-error-toast';

const getActionButtonIdList = (action: VoteCandidateAction, candidateId: number): readonly string[] =>
  action === 'deleteCandidate'
    ? [VOTE_ID.CANDIDATE_DELETE(candidateId), VOTE_ID.BALLOT(candidateId)]
    : [VOTE_ID.BALLOT(candidateId)];

export const useVoteCandidateActions = ({
  clubId,
  voteId,
  voteType,
  refetchVote,
  focusNow,
  requestFocus,
}: UseVoteCandidateActionsParams) => {
  const { showToast } = useToast();
  const showVoteErrorToast = useVoteErrorToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const { mutate: updateMyBallot } = useUpdateMyBallot(clubId, voteId);
  const { mutate: deleteMyBallot } = useDeleteMyBallot(clubId, voteId);
  const { mutate: deleteVoteCandidate } = useDeleteVoteCandidate(clubId, voteId);
  const { isRefetchingVote, refetchVoteOnFailed } = useRefetchVoteOnFailed(refetchVote);
  const singleRequest = useSingleRequest();
  const [pendingAction, setPendingAction] = useState<PendingVoteCandidateAction | null>(null);

  const refetchVoteOnUnknownResult = (buttonIdList: readonly string[]) => {
    if (!singleRequest.start()) return;
    // 토스트는 닫힐 때 안에 있던 초점을 토스트 영역으로 옮기므로 그 전에 빼낸다
    focusNow(buttonIdList);
    void refetchVoteOnFailed(({ error }) => {
      singleRequest.finish();
      requestFocus(buttonIdList);
      if (error === null || isVoteInaccessibleError(error)) return;
      showUnknownResultToast(() => refetchVoteOnUnknownResult(buttonIdList));
    });
  };

  const handleAction = (action: VoteCandidateAction, candidateId: number) => {
    if (!singleRequest.start()) return;
    hideUnknownResultToast();
    setPendingAction({ action, candidateId });
    const buttonIdList = getActionButtonIdList(action, candidateId);
    const mutate = { updateBallot: updateMyBallot, deleteBallot: deleteMyBallot, deleteCandidate: deleteVoteCandidate }[
      action
    ];
    mutate(candidateId, {
      onSuccess: () => {
        showToast({ message: VOTE_CANDIDATE_ACTION_DONE_TEXT[action] });
        requestFocus(action === 'deleteCandidate' ? [] : buttonIdList);
      },
      onError: (error) => {
        if (isUnknownResultError(error)) {
          requestFocus(buttonIdList);
          showUnknownResultToast(() => refetchVoteOnUnknownResult(buttonIdList));
          return;
        }
        // 거부되면 다시 받은 상세에서 누른 버튼이 사라질 수 있어 남아 있을 본문으로 옮긴다
        requestFocus(isVoteRegisterRejectedError(error) ? [VOTE_ID.CONTENT] : buttonIdList);
        showVoteErrorToast(error, voteType);
      },
      onSettled: () => {
        setPendingAction(null);
        singleRequest.finish();
      },
    });
  };

  return { pendingAction, isActionDisabled: pendingAction !== null || isRefetchingVote, handleAction };
};
