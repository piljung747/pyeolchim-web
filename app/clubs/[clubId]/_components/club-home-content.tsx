'use client';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useChatUnreadCounts } from '@/hooks/queries/chat/use-chat-queries';
import { useClubHome } from '@/hooks/queries/club/use-club-queries';
import { useRsvpResult } from '@/hooks/use-rsvp-result';
import { isUnauthorizedError } from '@/services/auth';
import { HOME_REFETCH_INTERVAL_MS, isClubMemberRequiredError } from '@/services/club';

import { NotFoundView } from '../../../_components/not-found-view';
import { CLUB_FRAME_TEXT } from '../constants';
import type { ClubHomeContentProps } from '../types';
import { ClubFrame } from './club-frame';
import { ClubHomeView } from './club-home-view';

const REFETCH_OPTIONS = { refetchInterval: HOME_REFETCH_INTERVAL_MS } as const;

const styles = {
  placeholder: 'pt-10',
} as const;

export function ClubHomeContent({ clubId }: ClubHomeContentProps) {
  const { data: clubHome, error, isPending, refetch } = useClubHome(clubId, REFETCH_OPTIONS);
  const chatUnreadCountList = useChatUnreadCounts();
  const { myRsvpMutationOptions } = useRsvpResult({ refetch, isInaccessibleError: isClubMemberRequiredError });

  if (isClubMemberRequiredError(error)) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;

  return (
    <ClubFrame clubId={clubId} selectedTab="home" photoSelectable={clubHome?.photoSelectable}>
      {(club) => {
        if (clubHome) {
          return (
            <ClubHomeView
              club={club}
              clubHome={clubHome}
              chatUnreadCountList={chatUnreadCountList}
              myRsvpMutationOptions={myRsvpMutationOptions}
            />
          );
        }
        if (isPending || isUnauthorizedError(error)) {
          return (
            <div className={styles.placeholder}>
              <SectionSkeleton variant="card" />
            </div>
          );
        }
        return (
          <div className={styles.placeholder}>
            <SectionFailed onRetry={() => void refetch()} />
          </div>
        );
      }}
    </ClubFrame>
  );
}
