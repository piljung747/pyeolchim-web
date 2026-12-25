'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { InviteCodeConfirmDialog } from '@/components/common/invite-code-confirm-dialog/invite-code-confirm-dialog';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { JOIN_REQUEST_CANCEL_ALERT_TEXT, JoinRequestCancelAlert } from '@/features/club';
import { useChatUnreadCounts } from '@/hooks/queries/chat/use-chat-queries';
import { useMyClubParticipation, useMyClubs } from '@/hooks/queries/club/use-club-queries';
import { useCancelMyJoinRequest, useMyJoinRequests } from '@/hooks/queries/club/use-join-request-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isJoinRequestAlreadyApprovedError } from '@/services/club';

import { MyClubsView } from './my-clubs-view';

export function MyClubsContent() {
  const router = useRouter();
  const myClubs = useMyClubs();
  const participation = useMyClubParticipation();
  const myJoinRequests = useMyJoinRequests();
  const chatUnreadCountList = useChatUnreadCounts();
  const cancelMyJoinRequest = useCancelMyJoinRequest();
  const { showToast } = useToast();
  const [isInviteCodeConfirmDialogOpen, setIsInviteCodeConfirmDialogOpen] = useState(false);
  const [joinRequestCancelClubId, setJoinRequestCancelClubId] = useState<number | null>(null);

  const failedQuery = [myClubs, participation].find(
    (query) => query.isError && query.data === undefined && !isUnauthorizedError(query.error)
  );
  const failedDtm = failedQuery?.errorUpdatedAt ?? 0;

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  if (!myClubs.data || !participation.data) return null;

  const handleJoinRequestCancel = () => {
    if (joinRequestCancelClubId === null) return;
    const clubId = joinRequestCancelClubId;
    cancelMyJoinRequest.mutate(clubId, {
      onSuccess: () => {
        setJoinRequestCancelClubId(null);
        showToast({ message: JOIN_REQUEST_CANCEL_ALERT_TEXT.CANCELLED });
      },
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        if (isJoinRequestAlreadyApprovedError(error)) {
          setJoinRequestCancelClubId(null);
          showToast({ message: JOIN_REQUEST_CANCEL_ALERT_TEXT.ALREADY_APPROVED });
          router.push(ROUTES.CLUB_HOME(clubId));
          return;
        }
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });
  };

  return (
    <>
      <MyClubsView
        myClubList={myClubs.data}
        chatUnreadCountList={chatUnreadCountList}
        myJoinRequestList={myJoinRequests.data ?? null}
        isMyJoinRequestsLoading={myJoinRequests.isPending || isUnauthorizedError(myJoinRequests.error)}
        participation={participation.data}
        onInviteCodeJoinClick={() => setIsInviteCodeConfirmDialogOpen(true)}
        onMyJoinRequestsRetry={() => void myJoinRequests.refetch()}
        onJoinRequestCancelClick={setJoinRequestCancelClubId}
      />
      {isInviteCodeConfirmDialogOpen && (
        <InviteCodeConfirmDialog onClose={() => setIsInviteCodeConfirmDialogOpen(false)} />
      )}
      <JoinRequestCancelAlert
        open={joinRequestCancelClubId !== null}
        onOpenChange={(open) => {
          if (!open) setJoinRequestCancelClubId(null);
        }}
        isSubmitting={cancelMyJoinRequest.isPending}
        onConfirm={handleJoinRequestCancel}
      />
    </>
  );
}
