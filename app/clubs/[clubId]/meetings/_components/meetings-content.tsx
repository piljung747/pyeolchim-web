'use client';

import { useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useMeetingCount, useMeetings } from '@/hooks/queries/club/use-meeting-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  isClubManager,
  isClubMemberRequiredError,
  type MeetingItemResponse,
  type MeetingPeriod,
} from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame, ClubFrameSpinner } from '../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../constants';
import { MEETING_REFETCH_INTERVAL_MS } from '../constants';
import type { MeetingsContentProps } from '../types';
import { MeetingsView } from './meetings-view';

const REFETCH_OPTIONS = { refetchInterval: MEETING_REFETCH_INTERVAL_MS } as const;

const isToastFailure = (error: unknown): boolean => !isUnauthorizedError(error) && !isClubMemberRequiredError(error);

// 1쪽을 받은 뒤 회차가 시작해 지난 회차로 넘어오면 다음 쪽의 경계가 밀려 같은 회차가 두 쪽에 실린다. 먼저 받은 행을 남긴다
const toUniqueMeetingList = (pageList: { list: MeetingItemResponse[] }[]): MeetingItemResponse[] => {
  const meetingIdSet = new Set<number>();
  return pageList
    .flatMap((page) => page.list)
    .filter(({ meetingId }) => {
      if (meetingIdSet.has(meetingId)) return false;
      meetingIdSet.add(meetingId);
      return true;
    });
};

export function MeetingsContent({ clubId }: MeetingsContentProps) {
  const [meetingPeriod, setMeetingPeriod] = useState<MeetingPeriod>('UPCOMING');
  const meetings = useMeetings(clubId, meetingPeriod, REFETCH_OPTIONS);
  const meetingCount = useMeetingCount(clubId, REFETCH_OPTIONS);
  const { showToast } = useToast();
  // 아래 ClubFrame 콜백은 모임 조회가 온 뒤에야 불린다. 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 회차 응답이 먼저 오면 다시 그려지지 않으므로 여기서 꺼낸다
  const { data: meetingCountData, isPending: isMeetingCountPending } = meetingCount;
  const { data: meetingsData, isPending: isMeetingsPending, hasNextPage, isFetchingNextPage } = meetings;

  const isClubMemberRequired = [meetings.error, meetingCount.error].some(isClubMemberRequiredError);
  const failedQuery = [meetings, meetingCount].find(
    (query) => query.isError && query.data === undefined && isToastFailure(query.error)
  );
  const failedDtm = failedQuery?.errorUpdatedAt ?? 0;

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  const handleMoreClick = () =>
    void meetings.fetchNextPage().then((result) => {
      if (result.isError && isToastFailure(result.error)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    });

  // 모임 조회가 아니라 회차 조회가 200014 를 낼 수 있다. 모임 머리 없이 모임원 전용 화면만 그린다
  if (isClubMemberRequired) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;

  return (
    <ClubFrame clubId={clubId}>
      {(club) => {
        if (!meetingCountData) return isMeetingCountPending ? <ClubFrameSpinner /> : null;
        const isBookChooseVisible = isClubManager(club.myMemberRole) && !club.clubClosed;
        const isMeetingRegisterVisible =
          isBookChooseVisible &&
          !(club.clubType === 'ONE_TIME' && meetingCountData.hasNotCancelledMeeting);

        return (
          <MeetingsView
            clubId={clubId}
            meetingPeriod={meetingPeriod}
            meetingCount={meetingCountData}
            meetingList={meetingsData ? toUniqueMeetingList(meetingsData.pages) : null}
            isMeetingListPending={isMeetingsPending}
            isMeetingRegisterVisible={isMeetingRegisterVisible}
            isBookChooseVisible={isBookChooseVisible}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            onMeetingPeriodChange={setMeetingPeriod}
            onMoreClick={handleMoreClick}
          />
        );
      }}
    </ClubFrame>
  );
}
