'use client';

import { useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useMyClubParticipation, useMyClubs } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';

import { InviteCodeConfirmDialog } from './invite-code-confirm-dialog';
import { MyClubsView } from './my-clubs-view';

export function MyClubsContent() {
  const myClubs = useMyClubs();
  const participation = useMyClubParticipation();
  const { showToast } = useToast();
  const [isInviteCodeConfirmDialogOpen, setIsInviteCodeConfirmDialogOpen] = useState(false);

  const failedQuery = [myClubs, participation].find(
    (query) => query.isError && query.data === undefined && !isUnauthorizedError(query.error)
  );
  const failedDtm = failedQuery?.errorUpdatedAt ?? 0;

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  if (!myClubs.data || !participation.data) return null;

  return (
    <>
      <MyClubsView
        myClubList={myClubs.data}
        participation={participation.data}
        onInviteCodeJoinClick={() => setIsInviteCodeConfirmDialogOpen(true)}
      />
      {isInviteCodeConfirmDialogOpen && (
        <InviteCodeConfirmDialog onClose={() => setIsInviteCodeConfirmDialogOpen(false)} />
      )}
    </>
  );
}
