import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';

import { CLUB_MEMBERS_TEXT, JOIN_REQUEST_SECTION_TEXT } from '../constants';
import type { ClubMembersViewProps } from '../types';
import { JoinRequestSection } from './join-request-section';

const styles = {
  root: 'pt-10',
  invite: 'before:absolute before:inset-x-0 before:-inset-y-1.5',
} as const;

export function ClubMembersView({
  memberCount,
  maxMemberCount,
  joinQuestion,
  joinRequests,
  isJoinRequestsLoading,
  processingJoinRequest,
  onInviteClick,
  onJoinRequestsRetry,
  onApprove,
  onReject,
}: ClubMembersViewProps) {
  if (isJoinRequestsLoading) {
    return (
      <div className={styles.root}>
        <SectionSkeleton variant="list" />
      </div>
    );
  }

  const renderJoinRequests = () => {
    if (joinRequests === null) return <SectionFailed onRetry={onJoinRequestsRetry} />;
    if (joinRequests.joinRequestList.length === 0) return <SectionEmpty title={JOIN_REQUEST_SECTION_TEXT.EMPTY} />;
    return (
      <JoinRequestSection
        joinRequestList={joinRequests.joinRequestList}
        approveAvailability={joinRequests.approveAvailability}
        joinQuestion={joinQuestion}
        processingJoinRequest={processingJoinRequest}
        onApprove={onApprove}
        onReject={onReject}
      />
    );
  };

  return (
    <div className={styles.root}>
      <SectionFrame
        title={CLUB_MEMBERS_TEXT.MEMBER_COUNT(memberCount, maxMemberCount)}
        action={
          <Button type="button" variant="secondary" size="sm" className={styles.invite} onClick={onInviteClick}>
            {CLUB_MEMBERS_TEXT.INVITE}
          </Button>
        }
      >
        {renderJoinRequests()}
      </SectionFrame>
    </div>
  );
}
