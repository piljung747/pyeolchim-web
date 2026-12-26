import { useRef } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import type { MyMeetingListResponse, MyMeetingResponse } from '@/services/club';

import { HOME_FAQ_LIST } from '../constants';
import type { HomeViewProps } from '../types';
import { FaqSection } from './faq-section';
import { HomeBanner } from './home-banner';
import { HomeEmpty } from './home-empty';
import { MyClubSection } from './my-club-section';
import { RecommendedClubSection } from './recommended-club-section';
import { RsvpTargetSection } from './rsvp-target-section';
import { ServiceNoticeBanner } from './service-notice-banner';
import { UpcomingMeetingSection } from './upcoming-meeting-section';

const styles = {
  main: 'relative flex-1 bg-bg-page',
  content: 'px-5 pt-6 pb-12 md:px-10 md:py-22.5',
  container: 'mx-auto flex w-full flex-col gap-12 md:max-w-360 md:gap-22.5',
  columns: 'grid grid-cols-1 gap-x-7.5 gap-y-12 md:grid-cols-[minmax(0,960fr)_minmax(0,450fr)]',
};

const toRsvpTargetMeetingList = ({ rsvpTargetMeetingIdList, upcomingMeetingList }: MyMeetingListResponse) =>
  rsvpTargetMeetingIdList
    .map((rsvpTargetMeetingId) => upcomingMeetingList.find(({ meetingId }) => meetingId === rsvpTargetMeetingId))
    .filter((meeting): meeting is MyMeetingResponse => meeting !== undefined);

export function HomeView({
  importantServiceNotice,
  myClubList,
  chatUnreadCountList,
  myMeetings,
  recommendedClubList,
  isFailed,
  myRsvpMutationOptions,
  onServiceNoticeClose,
  onRetry,
  onInviteCodeJoinClick,
}: HomeViewProps) {
  const bannerTitleRef = useRef<HTMLHeadingElement>(null);
  const upcomingMeetingTitleRef = useRef<HTMLHeadingElement>(null);

  // 누른 버튼이 띠와 함께 사라지기 전에 옮겨야 포커스가 body 로 떨어지지 않는다
  const handleServiceNoticeClose = (serviceNoticeId: number) => {
    bannerTitleRef.current?.focus({ preventScroll: true });
    onServiceNoticeClose(serviceNoticeId);
  };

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
      {importantServiceNotice !== null && (
        <ServiceNoticeBanner
          importantServiceNotice={importantServiceNotice}
          onClose={() => handleServiceNoticeClose(importantServiceNotice.serviceNoticeId)}
        />
      )}
      <div className={styles.content}>
        <div className={styles.container}>
          <HomeBanner titleRef={bannerTitleRef} />
          {renderBody()}
          {/* 추천할 모임이 없거나 받지 못했으면 홈의 보조 구역이라 자리를 두지 않는다 */}
          {recommendedClubList !== undefined && recommendedClubList.length > 0 && (
            <RecommendedClubSection clubList={recommendedClubList} />
          )}
          <FaqSection faqList={HOME_FAQ_LIST} />
        </div>
      </div>
    </main>
  );
}
