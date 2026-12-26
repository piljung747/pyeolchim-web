'use client';

import { useState } from 'react';

import { InviteCodeConfirmDialog } from '@/components/common/invite-code-confirm-dialog/invite-code-confirm-dialog';
import { useChatUnreadCounts } from '@/hooks/queries/chat/use-chat-queries';
import { useMyClubs, useRecommendedClubs } from '@/hooks/queries/club/use-club-queries';
import { useMyMeetings } from '@/hooks/queries/club/use-meeting-queries';
import { useImportantServiceNotice } from '@/hooks/queries/service-notice/use-service-notice-queries';
import { useRsvpResult } from '@/hooks/use-rsvp-result';
import { isUnauthorizedError } from '@/services/auth';
import { HOME_REFETCH_INTERVAL_MS } from '@/services/club';

import {
  readClosedServiceNoticeIdList,
  saveClosedServiceNoticeIdList,
} from './closed-service-notice-id-list-storage';
import { HomeView } from './home-view';

const REFETCH_OPTIONS = { refetchInterval: HOME_REFETCH_INTERVAL_MS } as const;

const isLoadFailed = (data: unknown, error: Error | null): boolean =>
  data === undefined && error !== null && !isUnauthorizedError(error);

export function HomeContent() {
  const { data: myClubList, error: myClubsError, refetch: refetchMyClubs } = useMyClubs(REFETCH_OPTIONS);
  const { data: myMeetings, error: myMeetingsError, refetch: refetchMyMeetings } = useMyMeetings(REFETCH_OPTIONS);
  const chatUnreadCountList = useChatUnreadCounts();
  const { data: recommendedClubList } = useRecommendedClubs(REFETCH_OPTIONS);
  const { data: importantServiceNoticeData, isError: isImportantServiceNoticeFailed } =
    useImportantServiceNotice(REFETCH_OPTIONS);
  // 띠는 조회가 온 뒤 브라우저에서만 그려져, 저장소에서 읽은 첫 값이 서버 HTML 과 어긋나지 않는다
  const [closedServiceNoticeIdList, setClosedServiceNoticeIdList] = useState(readClosedServiceNoticeIdList);
  const { myRsvpMutationOptions } = useRsvpResult({ refetch: refetchMyMeetings });
  const [isInviteCodeConfirmDialogOpen, setIsInviteCodeConfirmDialogOpen] = useState(false);

  // 다시 받지 못하면 그 사이 내린 공지일 수 있어 받아 둔 띠도 두지 않는다
  const importantServiceNotice = isImportantServiceNoticeFailed
    ? null
    : (importantServiceNoticeData?.importantServiceNotice ?? null);
  const isServiceNoticeClosed =
    importantServiceNotice !== null && closedServiceNoticeIdList.includes(importantServiceNotice.serviceNoticeId);
  const participatingClubList = myClubList?.filter(({ clubClosed }) => !clubClosed);
  const isMyClubsFailed = isLoadFailed(myClubList, myClubsError);
  const isMyMeetingsFailed = isLoadFailed(myMeetings, myMeetingsError);
  // 참여 중인 모임이 있을 때만 회차 조회를 쓴다. 모임이 없거나 아직 받지 못했으면 회차 조회의 실패를 보이지 않는다
  const hasClub = participatingClubList !== undefined && participatingClubList.length > 0;
  const isFailed = isMyClubsFailed || (hasClub && isMyMeetingsFailed);

  const handleServiceNoticeClose = (serviceNoticeId: number) => {
    // 이 화면을 연 뒤 다른 탭에서 닫은 공지를 덮어쓰지 않도록 저장하기 직전에 다시 읽는다
    const nextClosedServiceNoticeIdList = [
      ...new Set([...readClosedServiceNoticeIdList(), ...closedServiceNoticeIdList, serviceNoticeId]),
    ];
    setClosedServiceNoticeIdList(nextClosedServiceNoticeIdList);
    saveClosedServiceNoticeIdList(nextClosedServiceNoticeIdList);
  };

  const handleRetry = () => {
    if (isMyClubsFailed) void refetchMyClubs();
    if (isMyMeetingsFailed) void refetchMyMeetings();
  };

  return (
    <>
      <HomeView
        importantServiceNotice={isServiceNoticeClosed ? null : importantServiceNotice}
        myClubList={participatingClubList}
        chatUnreadCountList={chatUnreadCountList}
        myMeetings={myMeetings}
        recommendedClubList={recommendedClubList}
        isFailed={isFailed}
        myRsvpMutationOptions={myRsvpMutationOptions}
        onServiceNoticeClose={handleServiceNoticeClose}
        onRetry={handleRetry}
        onInviteCodeJoinClick={() => setIsInviteCodeConfirmDialogOpen(true)}
      />
      {isInviteCodeConfirmDialogOpen && (
        <InviteCodeConfirmDialog onClose={() => setIsInviteCodeConfirmDialogOpen(false)} />
      )}
    </>
  );
}
