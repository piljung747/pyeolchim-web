'use client';

import { notFound } from 'next/navigation';
import { useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { useCloseVote, useIsVoteInvalidated, useVote } from '@/hooks/queries/vote/use-vote-queries';
import { useSingleRequest } from '@/hooks/use-single-request';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import { isVoteCandidateEmptyError, isVoteClosedError, isVoteNotFoundError } from '@/services/vote';

import { NotFoundView } from '../../../../../_components/not-found-view';
import { ClubFrame } from '../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../constants';
import { VOTE_CLOSE_ALERT_TEXT, VOTE_ID } from '../constants';
import type { VoteContentProps } from '../types';
import { useVoteCandidateActions } from './use-vote-candidate-actions';
import { useVoteErrorToast } from './use-vote-error-toast';
import { useVoteFocus } from './use-vote-focus';
import { VoteCandidateRegisterDialog } from './vote-candidate-register-dialog';
import { VoteCloseAlert } from './vote-close-alert';
import { VoteView } from './vote-view';

export function VoteContent({ clubId, voteId }: VoteContentProps) {
  const { showToast } = useToast();
  const showVoteErrorToast = useVoteErrorToast();
  // 아래 ClubFrame 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 다시 그려지지 않을 수 있으므로 여기서 꺼낸다
  const { data: vote, error: voteError, refetch: refetchVote } = useVote(clubId, voteId);
  const isVoteInvalidated = useIsVoteInvalidated(clubId, voteId);
  const { setFocusTarget, focusTarget, focusNow, requestFocus } = useVoteFocus();
  const closeMutation = useCloseVote(clubId, voteId);
  const closeRequest = useSingleRequest();
  const { pendingAction, isActionDisabled, handleAction } = useVoteCandidateActions({
    clubId,
    voteId,
    voteType: vote?.voteType ?? 'BOOK',
    refetchVote,
    focusNow,
    requestFocus,
  });
  const [isCloseAlertOpen, setIsCloseAlertOpen] = useState(false);
  const [isCandidateRegisterDialogOpen, setIsCandidateRegisterDialogOpen] = useState(false);

  if (isClubMemberRequiredError(voteError)) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  if (isVoteNotFoundError(voteError)) notFound();

  // 결과를 모르는 채 닫으면 저장됐는지 보이게 다시 받는다
  const refetchInvalidatedVote = () => {
    if (isVoteInvalidated()) void refetchVote({ cancelRefetch: false });
  };

  const handleCloseAlertClose = () => {
    setIsCloseAlertOpen(false);
    refetchInvalidatedVote();
  };

  const handleCandidateRegisterDialogClose = () => {
    setIsCandidateRegisterDialogOpen(false);
    refetchInvalidatedVote();
  };

  const handleVoteClose = () => {
    if (vote === undefined || !closeRequest.start()) return;
    closeMutation.mutate(undefined, {
      onSuccess: () => {
        setFocusTarget([VOTE_ID.CONTENT]);
        setIsCloseAlertOpen(false);
        showToast({ message: VOTE_CLOSE_ALERT_TEXT.CLOSED });
      },
      onError: (error) => {
        if (isVoteClosedError(error) || isVoteCandidateEmptyError(error)) {
          setFocusTarget([VOTE_ID.CONTENT]);
          setIsCloseAlertOpen(false);
        }
        showVoteErrorToast(error, vote.voteType);
      },
      onSettled: closeRequest.finish,
    });
  };

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="votes">
        {(club) => (
          <VoteView
            club={club}
            vote={vote}
            isFailed={voteError !== null && !isUnauthorizedError(voteError)}
            pendingAction={pendingAction}
            isActionDisabled={isActionDisabled}
            onRetry={() => void refetchVote()}
            onVoteClose={() => {
              setFocusTarget([VOTE_ID.VOTE_CLOSE]);
              setIsCloseAlertOpen(true);
            }}
            onCandidateRegister={() => {
              setFocusTarget([VOTE_ID.CANDIDATE_REGISTER]);
              setIsCandidateRegisterDialogOpen(true);
            }}
            onAction={handleAction}
          />
        )}
      </ClubFrame>
      {vote !== undefined && (
        <>
          <VoteCloseAlert
            voterCount={vote.voterCount}
            isOpen={isCloseAlertOpen}
            isPending={closeMutation.isPending}
            onClose={handleCloseAlertClose}
            onConfirm={handleVoteClose}
            onFocusReturn={focusTarget}
          />
          {isCandidateRegisterDialogOpen && (
            <VoteCandidateRegisterDialog
              clubId={clubId}
              vote={vote}
              refetchVote={refetchVote}
              onClose={handleCandidateRegisterDialogClose}
              onRejected={() => {
                setFocusTarget([VOTE_ID.CONTENT]);
                setIsCandidateRegisterDialogOpen(false);
              }}
              onFocusReturn={focusTarget}
            />
          )}
        </>
      )}
    </>
  );
}
