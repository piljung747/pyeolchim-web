import Link from 'next/link';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { isClubManager, type MeetingRegisterAvailability } from '@/services/club';

import { CLUB_HOME_TEXT, NEXT_MEETING_EMPTY_TEXT } from '../constants';
import type { ClubHomeViewProps } from '../types';
import { ClubHomeNextMeetingCard } from './club-home-next-meeting-card';
import { ClubMemberSection } from './club-member-section';
import { RecentRecordSection } from './recent-record-section';

const styles = {
  root: 'flex flex-col gap-12.25 pt-10 lg:flex-row lg:items-start lg:gap-12',
  main: 'flex min-w-0 flex-col gap-12.25 lg:flex-1',
  side: 'lg:w-100 lg:shrink-0',
  meetingRegister: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

const getNextMeetingEmptyText = (
  meetingRegisterAvailability: MeetingRegisterAvailability,
  isManager: boolean
): { title: string; description?: string } => {
  if (meetingRegisterAvailability === 'ONE_TIME_CLUB_MEETING_ALREADY_EXISTS') {
    return { title: NEXT_MEETING_EMPTY_TEXT.UPCOMING_EMPTY };
  }
  if (!isManager) return { title: NEXT_MEETING_EMPTY_TEXT.MEMBER };
  if (meetingRegisterAvailability === 'NEXT_REGISTER_AVAILABLE') return { title: NEXT_MEETING_EMPTY_TEXT.NEXT_REGISTER };
  return { title: NEXT_MEETING_EMPTY_TEXT.FIRST_REGISTER, description: NEXT_MEETING_EMPTY_TEXT.FIRST_REGISTER_GUIDE };
};

export function ClubHomeView({ club, clubHome, myRsvpMutationOptions }: ClubHomeViewProps) {
  const { nextMeeting, meetingRegisterAvailability, memberList } = clubHome;
  const isManager = isClubManager(club.myMemberRole);
  const isMeetingRegisterVisible =
    isManager && meetingRegisterAvailability !== 'ONE_TIME_CLUB_MEETING_ALREADY_EXISTS';

  return (
    <div className={styles.root}>
      <div className={styles.main}>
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
          {nextMeeting ? (
            // 저장하는 동안 다음 회차가 바뀌면 진행 중인 요청의 결과가 새 회차에 적히지 않게 카드를 새로 만든다
            <ClubHomeNextMeetingCard
              key={nextMeeting.meetingId}
              nextMeeting={nextMeeting}
              myRsvpMutationOptions={myRsvpMutationOptions}
            />
          ) : (
            <SectionEmpty {...getNextMeetingEmptyText(meetingRegisterAvailability, isManager)} />
          )}
        </SectionFrame>
        <RecentRecordSection />
      </div>
      <div className={styles.side}>
        <ClubMemberSection clubId={club.clubId} memberCount={club.memberCount} memberList={memberList} />
      </div>
    </div>
  );
}
