import { useRef } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import type { MyMeetingListResponse, MyMeetingResponse } from '@/services/club';

import type { HomeViewProps } from '../types';
import { FaqSection } from './faq-section';
import { HomeBanner } from './home-banner';
import { HomeEmpty } from './home-empty';
import { MyClubSection } from './my-club-section';
import { RecommendedClubSection } from './recommended-club-section';
import { RsvpTargetSection } from './rsvp-target-section';
import { UpcomingMeetingSection } from './upcoming-meeting-section';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:py-22.5',
  container: 'mx-auto flex w-full flex-col gap-12 md:max-w-360 md:gap-22.5',
  columns: 'grid grid-cols-1 gap-x-7.5 gap-y-12 md:grid-cols-[minmax(0,960fr)_minmax(0,450fr)]',
};

const toRsvpTargetMeetingList = ({ rsvpTargetMeetingIdList, upcomingMeetingList }: MyMeetingListResponse) =>
  rsvpTargetMeetingIdList
    .map((rsvpTargetMeetingId) => upcomingMeetingList.find(({ meetingId }) => meetingId === rsvpTargetMeetingId))
    .filter((meeting): meeting is MyMeetingResponse => meeting !== undefined);

export function HomeView({
  myClubList,
  chatUnreadCountList,
  myMeetings,
  recommendedClubList,
  isFailed,
  myRsvpMutationOptions,
  onRetry,
  onInviteCodeJoinClick,
}: HomeViewProps) {
  const upcomingMeetingTitleRef = useRef<HTMLHeadingElement>(null);

  const renderBody = () => {
    if (isFailed) return <SectionFailed onRetry={onRetry} />;
    if (myClubList?.length === 0) return <HomeEmpty onInviteCodeJoinClick={onInviteCodeJoinClick} />;
    if (!myClubList || !myMeetings) return <SectionSkeleton variant="list" />;
    return (
      <>
        <RsvpTargetSection
          meetingList={toRsvpTargetMeetingList(myMeetings)}
          myRsvpMutationOptions={myRsvpMutationOptions}
          focusFallbackRef={upcomingMeetingTitleRef}
        />
        <div className={styles.columns}>
          <UpcomingMeetingSection
            meetingList={myMeetings.upcomingMeetingList}
            preparingMeetingList={myMeetings.preparingMeetingList}
            titleRef={upcomingMeetingTitleRef}
          />
          <MyClubSection myClubList={myClubList} chatUnreadCountList={chatUnreadCountList} />
        </div>
      </>
    );
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <HomeBanner />
        {renderBody()}
        {/* 추천할 모임이 없거나 받지 못했으면 홈의 보조 구역이라 자리를 두지 않는다 */}
        {recommendedClubList !== undefined && recommendedClubList.length > 0 && (
          <RecommendedClubSection clubList={recommendedClubList} />
        )}
        <FaqSection />
      </div>
    </main>
  );
}
