'use client';

import { notFound } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { clearInviteShareClubId, readInviteShareClubId } from '@/features/club';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isClubManager, isClubNotFoundError } from '@/services/club';

import type { ClubHomeContentProps } from '../types';
import { ClubHomeView } from './club-home-view';
import { InviteDialogs } from './invite-dialogs';

export function ClubHomeContent({ clubId }: ClubHomeContentProps) {
  const club = useClub(clubId);
  const { showToast } = useToast();
  const [isInviteShareDialogOpen, setIsInviteShareDialogOpen] = useState(() => readInviteShareClubId() === clubId);
  const isNotFound = club.isError && isClubNotFoundError(club.error);
  const failedDtm =
    club.isError && !isNotFound && !isUnauthorizedError(club.error) && club.data === undefined ? club.errorUpdatedAt : 0;

  // 개발 모드의 엄격 모드는 초기값 함수를 두 번 부르므로, 신호는 초기값에서가 아니라 마운트 뒤에 지운다
  useEffect(() => {
    clearInviteShareClubId();
  }, []);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  const openInviteShareDialog = useCallback(() => setIsInviteShareDialogOpen(true), []);
  const closeInviteShareDialog = useCallback(() => setIsInviteShareDialogOpen(false), []);

  if (isNotFound) notFound();
  if (!club.data) return null;

  const isManager = isClubManager(club.data.myMemberRole);

  return (
    <>
      <ClubHomeView club={club.data} onInviteClick={isManager ? openInviteShareDialog : undefined} />
      {isManager && (
        <InviteDialogs
          clubId={clubId}
          isInviteShareDialogOpen={isInviteShareDialogOpen}
          onInviteShareDialogClose={closeInviteShareDialog}
        />
      )}
    </>
  );
}
