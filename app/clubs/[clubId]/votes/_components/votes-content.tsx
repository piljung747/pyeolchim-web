'use client';

import { useRef, useState, type MouseEvent } from 'react';

import { useIsVotesInvalidated, useVotes } from '@/hooks/queries/vote/use-vote-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import type { VoteStat } from '@/services/vote';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame } from '../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../constants';
import { VOTES_ID } from '../constants';
import type { VotesContentProps } from '../types';
import { useVotesErrorToast } from './use-votes-error-toast';
import { VoteRegisterDialog } from './vote-register-dialog';
import { VotesView } from './votes-view';

const focusFirstById = (idList: readonly string[]) => focusFirst(idList.map((id) => document.getElementById(id)));

export function VotesContent({ clubId }: VotesContentProps) {
  const showVotesErrorToast = useVotesErrorToast();
  // ClubFrame 콜백은 모임 조회가 온 뒤에야 불리므로, 콜백 안에서만 읽으면 TanStack 이 속성을 추적하지 않아 먼저 온 응답이 그려지지 않는다
  const { data, error, isError, hasNextPage, fetchStatus, fetchNextPage, refetch } = useVotes(clubId);
  const isVotesInvalidated = useIsVotesInvalidated(clubId);
  const [selectedVoteStat, setSelectedVoteStat] = useState<VoteStat>('OPEN');
  // 거부된 뒤 다시 받은 목록에서 [투표 만들기] 가 사라져도 쓰던 내용을 지키도록, 버튼이 아니라 여기에 둔다
  const [isRegisterDialogOpen, setIsRegisterDialogOpen] = useState(false);
  const [isMorePending, setIsMorePending] = useState(false);
  const lastClosedVoteIdRef = useRef<number | null>(null);

  // 마지막 쪽을 받으면 누른 [더 보기] 가 사라지므로 새로 보인 첫 투표로 옮긴다
  const rememberMoreButton = useReturnFocus(isMorePending, () => {
    const closedVoteList = data?.closedVoteList ?? [];
    const lastIndex = closedVoteList.findIndex(({ voteId }) => voteId === lastClosedVoteIdRef.current);
    const nextVote = closedVoteList[lastIndex + 1];
    focusFirstById([...(nextVote === undefined ? [] : [VOTES_ID.ROW(nextVote.voteId)]), VOTES_ID.LIST]);
  });

  if (isClubMemberRequiredError(error)) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;

  const handleRegisterDialogClose = () => {
    setIsRegisterDialogOpen(false);
    // 결과를 모른 채 닫았으면 투표가 열렸는지 목록으로 보인다
    if (isVotesInvalidated()) void refetch({ cancelRefetch: false });
  };

  const handleMoreClick = async (event: MouseEvent<HTMLButtonElement>) => {
    rememberMoreButton(event);
    lastClosedVoteIdRef.current = data?.closedVoteList.at(-1)?.voteId ?? null;
    setIsMorePending(true);
    // fetchNextPage 는 돌거나 멈춘 다시 받기를 끊고, 다음 쪽만 받고도 낡음 표시를 지운다. 그래서 전체를 먼저 다시 받는다
    const isRefetchRequired = isVotesInvalidated() || fetchStatus !== 'idle';
    const refetched = isRefetchRequired ? await refetch({ cancelRefetch: false }) : null;
    const result = isVotesInvalidated() ? refetched : await fetchNextPage();
    setIsMorePending(false);
    if (result?.isError) showVotesErrorToast(result.error);
  };

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="votes">
        {() => (
          <VotesView
            clubId={clubId}
            votes={data ?? null}
            selectedVoteStat={selectedVoteStat}
            isFailed={isError && !isUnauthorizedError(error)}
            hasNextPage={hasNextPage}
            isMorePending={isMorePending}
            onRetry={() => void refetch()}
            onVoteStatChange={setSelectedVoteStat}
            onRegister={() => setIsRegisterDialogOpen(true)}
            onMoreClick={(event) => void handleMoreClick(event)}
          />
        )}
      </ClubFrame>
      {isRegisterDialogOpen && (
        <VoteRegisterDialog
          clubId={clubId}
          onClose={handleRegisterDialogClose}
          onFocusReturn={() => focusFirstById([VOTES_ID.REGISTER, VOTES_ID.LIST])}
        />
      )}
    </>
  );
}
