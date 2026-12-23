import { useId } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { isClubManager } from '@/services/club';

import { CLUB_MEMBERS_TEXT } from '../constants';
import type { ClubMembersViewProps } from '../types';
import { ClubMemberTable } from './club-member-table';
import { JoinRequestSection } from './join-request-section';
import { RemovedMemberSection } from './removed-member-section';

const styles = {
  root: 'flex flex-col gap-6 pt-10',
  headGroup: 'flex flex-col gap-4',
  head: 'flex items-center justify-between gap-4',
  title:
    'rounded-sm text-heading-24-bold text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  invite: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

export function ClubMembersView({
  titleRef,
  myMemberRole,
  isClubClosed,
  memberCount,
  clubMembers,
  isClubMembersFailed,
  processingAccountId,
  joinQuestion,
  joinRequests,
  isJoinRequestsFailed,
  processingJoinRequest,
  removedMemberList,
  isRemovedMembersFailed,
  releasingRemovedMemberId,
  onInviteClick,
  onClubMembersRetry,
  onMenuActionSelect,
  onJoinRequestsRetry,
  onApprove,
  onReject,
  onRemovedMembersRetry,
  onRelease,
}: ClubMembersViewProps) {
  const titleId = useId();
  const isManager = isClubManager(myMemberRole);

  const renderJoinRequests = () => {
    if (isJoinRequestsFailed) return <SectionFailed onRetry={onJoinRequestsRetry} />;
    if (joinRequests === null || joinRequests.joinRequestList.length === 0) return null;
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

  const renderClubMembers = () => {
    if (isClubMembersFailed) return <SectionFailed onRetry={onClubMembersRetry} />;
    if (clubMembers === null) return <SectionSkeleton variant="list" />;
    return (
      <ClubMemberTable
        titleId={titleId}
        memberList={clubMembers.memberList}
        myMemberRole={myMemberRole}
        isClubClosed={isClubClosed}
        processingAccountId={processingAccountId}
        onMenuActionSelect={onMenuActionSelect}
      />
    );
  };

  const renderRemovedMembers = () => {
    if (isRemovedMembersFailed) return <SectionFailed onRetry={onRemovedMembersRetry} />;
    if (removedMemberList === null || removedMemberList.length === 0) return null;
    return (
      <RemovedMemberSection
        removedMemberList={removedMemberList}
        isClubClosed={isClubClosed}
        releasingRemovedMemberId={releasingRemovedMemberId}
        onRelease={onRelease}
      />
    );
  };

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.headGroup}>
        <div className={styles.head}>
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className={styles.title}>
            {clubMembers === null
              ? CLUB_MEMBERS_TEXT.MEMBER_COUNT(memberCount, null)
              : CLUB_MEMBERS_TEXT.MEMBER_COUNT(clubMembers.memberList.length, clubMembers.maxMemberCount)}
          </h2>
          {isManager && !isClubClosed && (
            <Button type="button" variant="secondary" size="sm" className={styles.invite} onClick={onInviteClick}>
              {CLUB_MEMBERS_TEXT.INVITE}
            </Button>
          )}
        </div>
        {isManager && !isClubClosed && renderJoinRequests()}
      </div>
      {renderClubMembers()}
      {isManager && renderRemovedMembers()}
    </section>
  );
}
