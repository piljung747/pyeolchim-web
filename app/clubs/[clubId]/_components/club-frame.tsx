'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { clearInviteShareClubId, readInviteShareClubId } from '@/features/club';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isClubManager, isClubNotFoundError } from '@/services/club';

import { NotFoundView } from '../../../_components/not-found-view';
import { CLUB_FRAME_TEXT } from '../constants';
import type { ClubFrameMobileHeaderProps, ClubFrameProps } from '../types';
import { ClubHeader } from './club-header';
import { InviteDialogs } from './invite-dialogs';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-0 md:pt-10 md:pb-30',
  mainClubHeaderMobileHidden: 'flex-1 bg-bg-page md:pt-10 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  clubHeaderMobileHidden: 'max-md:hidden',
  mobileHeader: 'flex h-14 items-center border-b border-border-default bg-bg-page px-2 md:hidden',
  back: 'relative flex size-10 shrink-0 items-center justify-center rounded-md text-icon-primary outline-none before:absolute before:inset-x-0 before:-inset-y-0.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  spinnerArea: 'flex justify-center pt-20',
  spinner: 'size-6 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
} as const;

export function ClubFrameSpinner() {
  return (
    <div className={styles.spinnerArea}>
      <span role="status" aria-label={CLUB_FRAME_TEXT.SPINNER_LABEL} className={styles.spinner} />
    </div>
  );
}

// 768 미만 회차 상세는 웹 머리말과 모임 머리를 모두 숨기므로, 상세가 자기 상단 바를 그리기 전의 화면에는 돌아갈 길을 따로 둔다
export function ClubFrameMobileHeader({ clubId }: ClubFrameMobileHeaderProps) {
  return (
    <div className={styles.mobileHeader}>
      <Link href={ROUTES.CLUB_HOME(clubId)} aria-label={CLUB_FRAME_TEXT.BACK} className={styles.back}>
        <ChevronLeftIcon />
      </Link>
    </div>
  );
}

// 회차 라우트에서는 모임 조회의 200003 도 404 가 아니라 모임원 전용 화면이다(최소 모임 홈은 그대로 404)
export function ClubFrame({
  clubId,
  isClubManagerRequired = false,
  isClubHeaderMobileHidden = false,
  children,
}: ClubFrameProps) {
  const club = useClub(clubId);
  const { showToast } = useToast();
  const [isInviteShareDialogOpen, setIsInviteShareDialogOpen] = useState(() => readInviteShareClubId() === clubId);
  const isClubMemberRequired = club.isError && isClubNotFoundError(club.error);
  const failedDtm =
    club.isError && !isClubMemberRequired && !isUnauthorizedError(club.error) && club.data === undefined
      ? club.errorUpdatedAt
      : 0;

  // 개발 모드의 엄격 모드는 초기값 함수를 두 번 부르므로, 신호는 초기값에서가 아니라 마운트 뒤에 지운다
  useEffect(() => {
    clearInviteShareClubId();
  }, []);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  const openInviteShareDialog = useCallback(() => setIsInviteShareDialogOpen(true), []);
  const closeInviteShareDialog = useCallback(() => setIsInviteShareDialogOpen(false), []);

  const withMobileHeader = (content: ReactNode) =>
    isClubHeaderMobileHidden ? (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        {content}
      </>
    ) : (
      content
    );

  if (isClubMemberRequired) return withMobileHeader(<NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />);

  const mainClassName = isClubHeaderMobileHidden ? styles.mainClubHeaderMobileHidden : styles.main;
  if (!club.data) {
    if (!club.isPending) return withMobileHeader(null);
    return withMobileHeader(
      <main className={mainClassName}>
        <ClubFrameSpinner />
      </main>
    );
  }

  const isManager = isClubManager(club.data.myMemberRole);
  if (isClubManagerRequired && !isManager) {
    return withMobileHeader(<NotFoundView title={CLUB_FRAME_TEXT.CLUB_MANAGER_REQUIRED} />);
  }

  const header = (
    <ClubHeader
      club={club.data}
      selectedTab="meetings"
      onInviteClick={isManager ? openInviteShareDialog : undefined}
    />
  );

  return (
    <>
      <main className={mainClassName}>
        <div className={styles.container}>
          {isClubHeaderMobileHidden ? <div className={styles.clubHeaderMobileHidden}>{header}</div> : header}
          {children(club.data)}
        </div>
      </main>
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
