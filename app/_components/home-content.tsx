'use client';

import { useState } from 'react';

import { InviteCodeConfirmDialog } from '@/components/common/invite-code-confirm-dialog/invite-code-confirm-dialog';
import { useChatUnreadCounts } from '@/hooks/queries/chat/use-chat-queries';
import { useMyClubs, useRecommendedClubs } from '@/hooks/queries/club/use-club-queries';
import { useMyMeetings } from '@/hooks/queries/club/use-meeting-queries';
import { useRsvpResult } from '@/hooks/use-rsvp-result';
import { isUnauthorizedError } from '@/services/auth';
import { HOME_REFETCH_INTERVAL_MS } from '@/services/club';

import { HomeView } from './home-view';

const REFETCH_OPTIONS = { refetchInterval: HOME_REFETCH_INTERVAL_MS } as const;

const isLoadFailed = (data: unknown, error: Error | null): boolean =>
  data === undefined && error !== null && !isUnauthorizedError(error);

export function HomeContent() {
  const { data: myClubList, error: myClubsError, refetch: refetchMyClubs } = useMyClubs(REFETCH_OPTIONS);
  const { data: myMeetings, error: myMeetingsError, refetch: refetchMyMeetings } = useMyMeetings(REFETCH_OPTIONS);
  const chatUnreadCountList = useChatUnreadCounts();
  const { data: recommendedClubList } = useRecommendedClubs(REFETCH_OPTIONS);
  const { myRsvpMutationOptions } = useRsvpResult({ refetch: refetchMyMeetings });
  const [isInviteCodeConfirmDialogOpen, setIsInviteCodeConfirmDialogOpen] = useState(false);

  const participatingClubList = myClubList?.filter(({ clubClosed }) => !clubClosed);
  const isMyClubsFailed = isLoadFailed(myClubList, myClubsError);
  const isMyMeetingsFailed = isLoadFailed(myMeetings, myMeetingsError);
  // 참여 중인 모임이 있을 때만 회차 조회를 쓴다. 모임이 없거나 아직 받지 못했으면 회차 조회의 실패를 보이지 않는다
  const hasClub = participatingClubList !== undefined && participatingClubList.length > 0;
  const isFailed = isMyClubsFailed || (hasClub && isMyMeetingsFailed);

  const handleRetry = () => {
    if (isMyClubsFailed) void refetchMyClubs();
    if (isMyMeetingsFailed) void refetchMyMeetings();
  };

  return (
    <>
      <HomeView
        myClubList={participatingClubList}
        chatUnreadCountList={chatUnreadCountList}
        myMeetings={myMeetings}
        recommendedClubList={recommendedClubList}
        isFailed={isFailed}
        myRsvpMutationOptions={myRsvpMutationOptions}
        onRetry={handleRetry}
        onInviteCodeJoinClick={() => setIsInviteCodeConfirmDialogOpen(true)}
      />
      {isInviteCodeConfirmDialogOpen && (
        <InviteCodeConfirmDialog onClose={() => setIsInviteCodeConfirmDialogOpen(false)} />
      )}
    </>
  );
}
