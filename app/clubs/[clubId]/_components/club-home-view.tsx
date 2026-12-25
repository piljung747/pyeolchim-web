import Link from 'next/link';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { findManagerChatUnreadCount } from '@/services/chat';
import { isClubManager, toDtText, type MeetingRegisterAvailability } from '@/services/club';

import { CLUB_HOME_TEXT, NEXT_MEETING_EMPTY_TEXT } from '../constants';
import type { ClubHomeViewProps } from '../types';
import { ClubClosedBanner } from './club-closed-banner';
import { ClubHomeNextMeetingCard } from './club-home-next-meeting-card';
import { ClubMemberSection } from './club-member-section';
import { ManagerChatUnreadLink } from './manager-chat-unread-link';
import { OpenVoteSection } from './open-vote-section';
import { PinnedAnnouncementCard } from './pinned-announcement-card';
import { RecentPhotoSection } from './recent-photo-section';
import { RecentRecordSection } from './recent-record-section';

const styles = {
  root: 'flex flex-col gap-12.25 pt-10 lg:flex-row lg:items-start lg:gap-12',
  main: 'flex min-w-0 flex-col gap-12.25 lg:flex-1',
  narrowGap: '-mb-6.25',
  side: 'flex flex-col gap-4 lg:w-100 lg:shrink-0',
  mainPinnedAnnouncement: 'lg:hidden',
  sidePinnedAnnouncement: 'max-lg:hidden',
  meetingRegister: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

const getNextMeetingEmptyText = (
  meetingRegisterAvailability: MeetingRegisterAvailability,
  isManager: boolean
): { title: string; description?: string } => {
  // 모임 조회보다 이 조회가 먼저 끝난 모임을 알리면 모임 조회를 다시 받을 때까지 끝난 모임도 이 빈 상태로 보인다
  if (
    meetingRegisterAvailability === 'ONE_TIME_CLUB_MEETING_ALREADY_EXISTS' ||
    meetingRegisterAvailability === 'CLUB_CLOSED'
  ) {
    return { title: NEXT_MEETING_EMPTY_TEXT.UPCOMING_EMPTY };
  }
  if (!isManager) return { title: NEXT_MEETING_EMPTY_TEXT.MEMBER };
  if (meetingRegisterAvailability === 'NEXT_REGISTER_AVAILABLE') return { title: NEXT_MEETING_EMPTY_TEXT.NEXT_REGISTER };
  return { title: NEXT_MEETING_EMPTY_TEXT.FIRST_REGISTER, description: NEXT_MEETING_EMPTY_TEXT.FIRST_REGISTER_GUIDE };
};

export function ClubHomeView({ club, clubHome, chatUnreadCountList, myRsvpMutationOptions }: ClubHomeViewProps) {
  const { nextMeeting, preparingMeeting, meetingRegisterAvailability, memberList, recentRecordList, pinnedAnnouncement } =
    clubHome;
  const isManager = isClubManager(club.myMemberRole);
  const managerChatUnreadCount = isManager ? findManagerChatUnreadCount(chatUnreadCountList, club.clubId) : 0;
  const isMeetingRegisterVisible =
    isManager &&
    (meetingRegisterAvailability === 'FIRST_REGISTER_AVAILABLE' ||
      meetingRegisterAvailability === 'NEXT_REGISTER_AVAILABLE');

  const renderNextMeeting = () => {
    if (nextMeeting) {
      return (
        // 저장하는 동안 다음 회차가 바뀌면 진행 중인 요청의 결과가 새 회차에 적히지 않게 카드를 새로 만든다
        <ClubHomeNextMeetingCard
          key={nextMeeting.meetingId}
          nextMeeting={nextMeeting}
          myRsvpMutationOptions={myRsvpMutationOptions}
        />
      );
    }
    if (preparingMeeting) {
      const { startDtm, meetingId } = preparingMeeting;
      return (
        <SectionEmpty
          title={NEXT_MEETING_EMPTY_TEXT.PREPARING(toDtText(startDtm, { hasDayOfWeek: true }))}
          action={
            isManager && meetingId !== null ? (
              <Button asChild>
                <Link href={ROUTES.MEETING_UPDATE(club.clubId, meetingId)}>{NEXT_MEETING_EMPTY_TEXT.BOOK_CHOOSE}</Link>
              </Button>
            ) : undefined
          }
        />
      );
    }
    return <SectionEmpty {...getNextMeetingEmptyText(meetingRegisterAvailability, isManager)} />;
  };

  // 한 열과 두 단에서 카드의 순서가 다르다. CSS 로 자리만 옮기면 읽는 순서가 화면과 어긋나므로 두 자리에 두고 하나만 보인다
  const renderPinnedAnnouncement = (className: string) =>
    pinnedAnnouncement && (
      <PinnedAnnouncementCard clubId={club.clubId} pinnedAnnouncement={pinnedAnnouncement} className={className} />
    );

  return (
    <div className={styles.root}>
      <div className={styles.main}>
        {managerChatUnreadCount > 0 && (
          <ManagerChatUnreadLink
            clubId={club.clubId}
            unreadCount={managerChatUnreadCount}
            className={styles.narrowGap}
          />
        )}
        {club.clubClosed ? (
          <ClubClosedBanner clubCloseDt={club.clubCloseDt} className={styles.narrowGap} />
        ) : (
          <>
            <OpenVoteSection
              clubId={club.clubId}
              openVoteCount={clubHome.openVoteCount}
              nextClosingVote={clubHome.nextClosingVote}
            />
            <SectionFrame
              title={CLUB_HOME_TEXT.NEXT_MEETING_TITLE}
              action={
                isMeetingRegisterVisible && (
                  <Button asChild variant="secondary" size="sm" className={styles.meetingRegister}>
                    <Link href={ROUTES.MEETING_REGISTER(club.clubId)}>{CLUB_HOME_TEXT.MEETING_REGISTER}</Link>
                  </Button>
                )
              }
            >
              {renderNextMeeting()}
            </SectionFrame>
          </>
        )}
        <RecentPhotoSection clubId={club.clubId} recentPhotoList={clubHome.recentPhotoList} />
        {renderPinnedAnnouncement(styles.mainPinnedAnnouncement)}
        <RecentRecordSection
          clubId={club.clubId}
          isClubClosed={club.clubClosed}
          recentRecordList={recentRecordList}
        />
      </div>
      <div className={styles.side}>
        {renderPinnedAnnouncement(styles.sidePinnedAnnouncement)}
        <ClubMemberSection clubId={club.clubId} memberCount={club.memberCount} memberList={memberList} />
      </div>
    </div>
  );
}
