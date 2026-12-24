'use client';

import { notFound } from 'next/navigation';
import { useEffect, useState } from 'react';

import { KakaoSdkScript } from '@/components/common/kakao-sdk-script/kakao-sdk-script';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import {
  useDeletePreparingMeeting,
  useMeeting,
  useSendReminder,
  useUpdateMemberRsvp,
  useUpdateMyRsvp,
} from '@/hooks/queries/club/use-meeting-queries';
import { usePreparingMeetingNotFound } from '@/hooks/use-preparing-meeting-not-found';
import { useRsvpResult } from '@/hooks/use-rsvp-result';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  isBadRequestError,
  isClubManager,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotFoundError,
  isMeetingRsvpNotClosedError,
  isMeetingRsvpNotOpenError,
  isReminderRejectedError,
  toClubImageProps,
  toMeetingDtmText,
  toMemberNickname,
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
import type { MeetingContentProps, MemberRsvpUpdateHandler } from '../types';
import { MeetingRecordsContent } from './meeting-records-content';
import { PreparingMeetingView } from './preparing-meeting-view';

const ONLINE_JOIN_OPEN_MINUTES_BEFORE_START = 30;
const BOOK_NEEDED_MINUTES_BEFORE_START = 7 * 24 * 60;

const REFETCH_OPTIONS = { refetchInterval: MEETING_REFETCH_INTERVAL_MS } as const;

const isOnlineJoinable = ({ meetingMethod, meetingStat, startDtm }: MeetingResponse, now: string): boolean =>
  meetingMethod === 'ONLINE' &&
  meetingStat !== 'CANCELLED' &&
  !(now < addMinutesToDtm(startDtm, -ONLINE_JOIN_OPEN_MINUTES_BEFORE_START));

// 서버가 책 알림을 보내는 조건과 같다. 정확히 7일 전도 든다
const isBookNeededSoon = ({ startDtm }: MeetingResponse, now: string): boolean =>
  !(now < addMinutesToDtm(startDtm, -BOOK_NEEDED_MINUTES_BEFORE_START));

// 이 오류들은 로그인 화면이나 없는 페이지 화면이 이유를 보이므로 토스트를 띄우지 않는다
const isMeetingInaccessibleError = (error: unknown): boolean =>
  isUnauthorizedError(error) || isClubMemberRequiredError(error) || isMeetingNotFoundError(error);

export function MeetingContent({ clubId, meetingId }: MeetingContentProps) {
  const meeting = useMeeting(clubId, meetingId, REFETCH_OPTIONS);
  const { refetch: refetchClub } = useClub(clubId);
  const { showToast } = useToast();
  // 아래 ClubFrame 콜백은 모임 조회가 온 뒤에야 불린다. 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 회차 응답이 먼저 오면 다시 그려지지 않으므로 여기서 꺼낸다
  const { data: meetingData, isPending: isMeetingPending, refetch: refetchMeeting } = meeting;
  const [now, setNow] = useState(getKstNow);
  const failedDtm =
    meeting.isError && meeting.data === undefined && !isMeetingInaccessibleError(meeting.error)
      ? meeting.errorUpdatedAt
      : 0;

  const { myRsvpMutationOptions, handleRsvpError, refetchOnRejected, hideUnknownResultToast, isUnmountedRef } =
    useRsvpResult({ refetch: refetchMeeting, isInaccessibleError: isMeetingInaccessibleError });

  // 상세는 마감·권한·없는 회차의 이유를 다시 받은 화면이 보이므로 그 거부에는 토스트를 띄우지 않는다
  const handleMutationError = (error: Error) => {
    if (isUnmountedRef.current) return;
    if (isMeetingRsvpNotClosedError(error)) return refetchOnRejected(CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH);
    if (isForbiddenError(error)) {
      void refetchClub();
      return refetchOnRejected();
    }
    if (
      isMeetingRsvpNotOpenError(error) ||
      isReminderRejectedError(error) ||
      isClubMemberRequiredError(error) ||
      isMeetingNotFoundError(error)
    ) {
      return refetchOnRejected();
    }
    return handleRsvpError(error);
  };

  // 화면이 싣는 나머지 두 칸은 늘 유효해서 이 요청의 900004 는 그 모임원이 명단에서 빠졌다는 뜻이다
  const handleMemberRsvpError = (error: Error) => {
    if (isUnmountedRef.current || !isBadRequestError(error)) return handleMutationError(error);
    return refetchOnRejected(CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH);
  };

  const myRsvpMutation = useUpdateMyRsvp(clubId, meetingId, {
    ...myRsvpMutationOptions,
    onError: handleMutationError,
  });
  const memberRsvpMutation = useUpdateMemberRsvp(clubId, meetingId, handleMemberRsvpError);
  const reminderMutation = useSendReminder(clubId, meetingId, handleMutationError);
  const deleteMutation = useDeletePreparingMeeting(clubId, meetingId);
  // 지우는 동안 다시 받은 상세도 없는 회차로 온다. 그때 화면을 내리면 목록이나 모임 홈으로 가는 이동 대신 없는 페이지가 남는다
  const { isMeetingNotFound, isLeavingToClubHome, leaveToClubHome } = usePreparingMeetingNotFound({
    clubId,
    meetingId,
    meeting,
    isScreenKept: deleteMutation.isDeleting,
  });

  // [참여하기] 와 준비 중 안내의 판정도 상세 재조회와 같은 주기로 다시 한다
  useEffect(() => {
    const timerId = window.setInterval(() => setNow(getKstNow()), MEETING_REFETCH_INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  // 모임 조회가 아니라 회차 조회가 200014 를 낼 수 있다. 모임 머리 없이 모임원 전용 화면을 그리고, 768 미만에는 돌아갈 상단 바를 함께 둔다
  if (isClubMemberRequiredError(meeting.error)) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  if (isMeetingNotFound) notFound();

  // 카드에는 모임 이름·커버 이미지·회차 번호·날짜·책 제목·회차 주소만 싣는다. 장소·링크·안내문은 모임원에게만 보이는 값이다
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

  const handleMemberRsvpUpdate: MemberRsvpUpdateHandler = ({ accountId, nickname, nextRsvpReqSeq }, rsvpStat, onUpdated) => {
    hideUnknownResultToast();
    memberRsvpMutation.mutate(
      { accountId, rsvpStat, rsvpReqSeq: nextRsvpReqSeq },
      {
        onSuccess: () => {
          onUpdated();
          showToast({ message: MEETING_TEXT.MEMBER_RSVP_UPDATED(toMemberNickname(nickname)) });
        },
      }
    );
  };

  const handleReminderSend = () => {
    hideUnknownResultToast();
    reminderMutation.mutate(undefined, {
      onSuccess: ({ reminderTargetCount }) => showToast({ message: MEETING_TEXT.REMINDER_SENT(reminderTargetCount) }),
    });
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
        const { meetingStat, bookTitle } = meetingData;
        // 책 제목은 준비 중 회차만 null 이다
        if (meetingStat === 'PREPARING' || bookTitle === null) {
          return (
            <PreparingMeetingView
              clubName={club.clubName}
              meeting={meetingData}
              isClubManager={isManager}
              isClubClosed={club.clubClosed}
              isBookNeededSoon={isBookNeededSoon(meetingData, now)}
              deleteMutation={deleteMutation}
              isLeavingToClubHome={isLeavingToClubHome}
              onForbidden={() => {
                void refetchClub();
                void refetchMeeting();
              }}
              onClubClosed={leaveToClubHome}
            />
          );
        }

        return (
          <>
            {isManager && meetingStat !== 'CANCELLED' && <KakaoSdkScript />}
            <MeetingRecordsContent
              clubId={clubId}
              clubName={club.clubName}
              clubType={club.clubType}
              meeting={meetingData}
              bookTitle={bookTitle}
              isClubManager={isManager}
              isClubClosed={club.clubClosed}
              isOnlineJoinable={isOnlineJoinable(meetingData, now)}
              isMyRsvpPending={myRsvpMutation.isPending}
              isMemberRsvpPending={memberRsvpMutation.isPending}
              isReminderPending={reminderMutation.isPending}
              onKakaoShare={() => shareMeeting(club, meetingData.meetingNo, meetingData.startDtm, bookTitle)}
              onMyRsvpUpdate={(rsvpStat) =>
                myRsvpMutation.mutate({ rsvpStat, rsvpReqSeq: meetingData.myRsvp.nextRsvpReqSeq })
              }
              onMemberRsvpUpdate={handleMemberRsvpUpdate}
              onReminderSend={handleReminderSend}
              onMeetingRefetch={refetchMeeting}
            />
          </>
        );
      }}
    </ClubFrame>
  );
}
