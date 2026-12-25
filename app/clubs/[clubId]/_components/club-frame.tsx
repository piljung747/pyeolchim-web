'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { clearInviteShareClubId, readInviteShareClubId } from '@/features/club';
import { useChatUnreadCounts } from '@/hooks/queries/chat/use-chat-queries';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { cn } from '@/lib/utils';
import { isUnauthorizedError } from '@/services/auth';
import { findChatUnreadCount } from '@/services/chat';
import { HOME_REFETCH_INTERVAL_MS, isClubManager, isClubNotFoundError } from '@/services/club';

import { NotFoundView } from '../../../_components/not-found-view';
import { CLUB_FRAME_TEXT } from '../constants';
import type { ClubFrameMobileHeaderProps, ClubFrameProps } from '../types';
import { ClubCoverImage } from './club-cover-image';
import { ClubHeader } from './club-header';
import { InviteDialogs } from './invite-dialogs';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-10 md:pb-30',
  mainClubSetting: 'md:pb-20',
  mainClubHeaderMobileHidden: 'flex-1 bg-bg-page md:px-10 md:pt-10 md:pb-30',
  mainClubHeaderHidden: 'flex-1 bg-bg-page md:px-10 md:pt-10 md:pb-20',
  container: 'mx-auto w-full md:max-w-360',
  containerClubHeaderHidden: 'mx-auto w-full md:max-w-210',
  sectionStateClubHeaderHidden: 'max-md:px-5 max-md:pt-6',
  clubHeaderMobileHidden: 'max-md:hidden',
  mobileHeader: 'flex h-14 items-center border-b border-border-default bg-bg-page px-2 md:hidden',
  // 화면이 그리는 상단 바로 바뀔 때 뒤로 아이콘이 움직이지 않게 같은 자리에 둔다. 옆에 제목이 없어 누르는 영역은 오른쪽으로도 넓힌다
  back: 'relative flex size-6 shrink-0 items-center justify-center rounded-sm text-icon-primary outline-none before:absolute before:-right-3 before:-left-2 before:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  spinnerArea: 'flex justify-center pt-20',
  spinner: 'size-6 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
} as const;

// 모임 홈은 모임원 얼굴을 4분마다 다시 받으므로, 머리의 모임원 수도 같은 주기로 받아야 둘이 어긋나지 않는다
const CLUB_HOME_REFETCH_OPTIONS = { refetchInterval: HOME_REFETCH_INTERVAL_MS } as const;
const NO_REFETCH_OPTIONS = {} as const;

export function ClubFrameSpinner() {
  return (
    <div className={styles.spinnerArea}>
      <span role="status" aria-label={CLUB_FRAME_TEXT.SPINNER_LABEL} className={styles.spinner} />
    </div>
  );
}

// 768 미만에서 웹 머리말과 모임 머리를 모두 숨기는 화면은, 자기 상단 바를 그리기 전에 돌아갈 길이 없어 따로 둔다
export function ClubFrameMobileHeader({ clubId }: ClubFrameMobileHeaderProps) {
  return (
    <div className={styles.mobileHeader}>
      <Link href={ROUTES.CLUB_HOME(clubId)} aria-label={CLUB_FRAME_TEXT.BACK} className={styles.back}>
        <ChevronLeftIcon />
      </Link>
    </div>
  );
}

const getMainClassName = ({
  selectedTab,
  isClubHeaderMobileHidden,
  isClubHeaderHidden,
}: Pick<ClubFrameProps, 'selectedTab' | 'isClubHeaderMobileHidden' | 'isClubHeaderHidden'>): string => {
  if (isClubHeaderHidden) return styles.mainClubHeaderHidden;
  if (isClubHeaderMobileHidden) return styles.mainClubHeaderMobileHidden;
  return cn(styles.main, selectedTab === 'settings' && styles.mainClubSetting);
};

// 모임 조회의 200003 은 없는 페이지가 아니라 모임원 전용 화면이다. 비공개 모임이 있는지 드러내지 않는다
export function ClubFrame({
  clubId,
  selectedTab = 'meetings',
  photoSelectable = false,
  isClubManagerRequired = false,
  isClubHeaderMobileHidden = false,
  isClubHeaderHidden = false,
  children,
}: ClubFrameProps) {
  const isClubHome = selectedTab === 'home';
  const club = useClub(clubId, isClubHome ? CLUB_HOME_REFETCH_OPTIONS : NO_REFETCH_OPTIONS);
  const chatUnreadCountList = useChatUnreadCounts();
  const { showToast } = useToast();
  const [isInviteShareDialogOpen, setIsInviteShareDialogOpen] = useState(() => readInviteShareClubId() === clubId);
  const isClubMemberRequired = club.isError && isClubNotFoundError(club.error);
  const isFailed =
    club.isError && !isClubMemberRequired && !isUnauthorizedError(club.error) && club.data === undefined;
  const isSectionStateVisible = isClubHome || isClubHeaderHidden;
  const failedDtm = isFailed && !isSectionStateVisible ? club.errorUpdatedAt : 0;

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
    isClubHeaderMobileHidden || isClubHeaderHidden ? (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        {content}
      </>
    ) : (
      content
    );

  if (isClubMemberRequired) return withMobileHeader(<NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />);

  const mainClassName = getMainClassName({ selectedTab, isClubHeaderMobileHidden, isClubHeaderHidden });
  const containerClassName = isClubHeaderHidden ? styles.containerClubHeaderHidden : styles.container;
  if (!club.data) {
    if (isSectionStateVisible && (club.isPending || isFailed)) {
      return withMobileHeader(
        <main className={mainClassName}>
          <div className={cn(containerClassName, isClubHeaderHidden && styles.sectionStateClubHeaderHidden)}>
            {isFailed ? <SectionFailed onRetry={() => void club.refetch()} /> : <SectionSkeleton variant="card" />}
          </div>
        </main>
      );
    }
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

  const isInviteVisible = isManager && !club.data.clubClosed;
  const header = (
    <ClubHeader
      club={club.data}
      selectedTab={selectedTab}
      chatUnreadCount={findChatUnreadCount(chatUnreadCountList, clubId)}
      onInviteClick={isInviteVisible ? openInviteShareDialog : undefined}
    />
  );

  return (
    <>
      <main className={mainClassName}>
        <div className={containerClassName}>
          {isClubHome && <ClubCoverImage club={club.data} photoSelectable={photoSelectable} />}
          {!isClubHeaderHidden &&
            (isClubHeaderMobileHidden ? <div className={styles.clubHeaderMobileHidden}>{header}</div> : header)}
          {children(club.data, openInviteShareDialog)}
        </div>
      </main>
      {isInviteVisible && (
        <InviteDialogs
          clubId={clubId}
          isInviteShareDialogOpen={isInviteShareDialogOpen}
          onInviteShareDialogClose={closeInviteShareDialog}
        />
      )}
    </>
  );
}
