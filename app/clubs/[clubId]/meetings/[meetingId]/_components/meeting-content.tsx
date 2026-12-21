'use client';

import { notFound } from 'next/navigation';
import { useEffect, useState } from 'react';

import { KakaoSdkScript } from '@/components/common/kakao-sdk-script/kakao-sdk-script';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useMeeting } from '@/hooks/queries/club/use-meeting-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  isClubManager,
  isClubMemberRequiredError,
  isMeetingNotFoundError,
  toClubImageProps,
  toMeetingDtmText,
  type ClubResponse,
  type MeetingResponse,
} from '@/services/club';
import { sendKakaoShare } from '@/shared/lib/kakao/kakao-share';
import { addMinutesToDtm, getKstNow } from '@/shared/lib/kst-dtm';

import { NotFoundView } from '../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader, ClubFrameSpinner } from '../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../constants';
import { MEETING_REFETCH_INTERVAL_MS } from '../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingContentProps } from '../types';
import { MeetingView } from './meeting-view';

const ONLINE_JOIN_OPEN_MINUTES_BEFORE_START = 30;

const REFETCH_OPTIONS = { refetchInterval: MEETING_REFETCH_INTERVAL_MS } as const;

const isOnlineJoinable = ({ meetingMethod, meetingStat, startDtm }: MeetingResponse, now: string): boolean =>
  meetingMethod === 'ONLINE' &&
  meetingStat !== 'CANCELLED' &&
  !(now < addMinutesToDtm(startDtm, -ONLINE_JOIN_OPEN_MINUTES_BEFORE_START));

export function MeetingContent({ clubId, meetingId }: MeetingContentProps) {
  const meeting = useMeeting(clubId, meetingId, REFETCH_OPTIONS);
  const { showToast } = useToast();
  // 아래 ClubFrame 콜백은 모임 조회가 온 뒤에야 불린다. 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 회차 응답이 먼저 오면 다시 그려지지 않으므로 여기서 꺼낸다
  const { data: meetingData, isPending: isMeetingPending } = meeting;
  const [now, setNow] = useState(getKstNow);
  const isClubMemberRequired = isClubMemberRequiredError(meeting.error);
  const isMeetingNotFound = isMeetingNotFoundError(meeting.error);
  const failedDtm =
    meeting.isError &&
    meeting.data === undefined &&
    !isClubMemberRequired &&
    !isMeetingNotFound &&
    !isUnauthorizedError(meeting.error)
      ? meeting.errorUpdatedAt
      : 0;

  // [참여하기] 판정도 상세 재조회와 같은 주기로 다시 한다
  useEffect(() => {
    const timerId = window.setInterval(() => setNow(getKstNow()), MEETING_REFETCH_INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  // 모임 조회가 아니라 회차 조회가 200014 를 낼 수 있다. 모임 머리 없이 모임원 전용 화면을 그리고, 768 미만에는 돌아갈 상단 바를 함께 둔다
  if (isClubMemberRequired) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  if (isMeetingNotFound) notFound();

  // 카드에는 모임 이름·회차 번호·날짜·책 제목·회차 주소만 싣는다. 장소·링크·안내문은 모임원에게만 보이는 값이다
  const shareMeeting = (club: ClubResponse, meetingNo: number, startDtm: string, bookTitle: string) => {
    const meetingUri = `${window.location.origin}${ROUTES.MEETING(clubId, meetingId)}`;
    const isSent = sendKakaoShare({
      title: club.clubName,
      description: MEETING_TEXT.KAKAO_SHARE_DESCRIPTION(meetingNo, toMeetingDtmText(startDtm), bookTitle),
      imageUri: toClubImageProps(club.coverImage, 'coverImage')?.src ?? '',
      linkUri: meetingUri,
      buttonTitle: MEETING_TEXT.KAKAO_SHARE_BUTTON,
    });
    if (isSent) return;
    void navigator.clipboard.writeText(meetingUri).then(
      () => showToast({ message: MEETING_TEXT.KAKAO_SHARE_FAILED }),
      () => showToast({ message: COMMON_MESSAGE.REQ_FAILED })
    );
  };

  return (
    <ClubFrame clubId={clubId} isClubHeaderMobileHidden>
      {(club) => {
        // 상세의 상단 바는 회차를 받은 뒤에 그려지므로, 그 전의 768 미만 화면에는 모임 틀의 바를 둔다
        if (!meetingData) {
          return (
            <>
              <ClubFrameMobileHeader clubId={clubId} />
              {isMeetingPending && <ClubFrameSpinner />}
            </>
          );
        }
        const isManager = isClubManager(club.myMemberRole);

        return (
          <>
            {isManager && meetingData.meetingStat !== 'CANCELLED' && <KakaoSdkScript />}
            <MeetingView
              clubId={clubId}
              clubName={club.clubName}
              meeting={meetingData}
              isClubManager={isManager}
              isOnlineJoinable={isOnlineJoinable(meetingData, now)}
              onKakaoShare={() =>
                shareMeeting(club, meetingData.meetingNo, meetingData.startDtm, meetingData.bookTitle)
              }
            />
          </>
        );
      }}
    </ClubFrame>
  );
}
