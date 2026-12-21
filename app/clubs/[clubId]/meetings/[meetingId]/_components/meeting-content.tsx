'use client';

import { notFound } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { KakaoSdkScript } from '@/components/common/kakao-sdk-script/kakao-sdk-script';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import {
  useMeeting,
  useSendReminder,
  useUpdateMemberRsvp,
  useUpdateMyRsvp,
} from '@/hooks/queries/club/use-meeting-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  CLUB_ERROR_MESSAGE,
  isAttendeeCountExceededError,
  isBadRequestError,
  isClubManager,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotFoundError,
  isMeetingRsvpNotClosedError,
  isMeetingRsvpNotOpenError,
  isReminderRejectedError,
  isRsvpReqSeqMismatchError,
  isUnknownResultError,
  RSVP_UPDATED_MESSAGE,
  toClubImageProps,
  toMeetingDtmText,
  toMemberNickname,
  type ClubResponse,
  type MeetingResponse,
  type RsvpUpdateRequest,
} from '@/services/club';
import { sendKakaoShare } from '@/shared/lib/kakao/kakao-share';
import { addMinutesToDtm, getKstNow } from '@/shared/lib/kst-dtm';

import { NotFoundView } from '../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader, ClubFrameSpinner } from '../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../constants';
import { MEETING_REFETCH_INTERVAL_MS } from '../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingContentProps, MemberRsvpUpdateHandler } from '../types';
import { MeetingView } from './meeting-view';

const ONLINE_JOIN_OPEN_MINUTES_BEFORE_START = 30;

const REFETCH_OPTIONS = { refetchInterval: MEETING_REFETCH_INTERVAL_MS } as const;

const isOnlineJoinable = ({ meetingMethod, meetingStat, startDtm }: MeetingResponse, now: string): boolean =>
  meetingMethod === 'ONLINE' &&
  meetingStat !== 'CANCELLED' &&
  !(now < addMinutesToDtm(startDtm, -ONLINE_JOIN_OPEN_MINUTES_BEFORE_START));

// 이 오류들은 로그인 화면이나 없는 페이지 화면이 이유를 보이므로 토스트를 띄우지 않는다
const isMeetingInaccessibleError = (error: unknown): boolean =>
  isUnauthorizedError(error) || isClubMemberRequiredError(error) || isMeetingNotFoundError(error);

export function MeetingContent({ clubId, meetingId }: MeetingContentProps) {
  const meeting = useMeeting(clubId, meetingId, REFETCH_OPTIONS);
  const { refetch: refetchClub } = useClub(clubId);
  const { showToast, hideToast } = useToast();
  // 아래 ClubFrame 콜백은 모임 조회가 온 뒤에야 불린다. 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 회차 응답이 먼저 오면 다시 그려지지 않으므로 여기서 꺼낸다
  const { data: meetingData, isPending: isMeetingPending, refetch: refetchMeeting } = meeting;
  const [now, setNow] = useState(getKstNow);
  const unknownResultToastIdRef = useRef<number | null>(null);
  const isUnmountedRef = useRef(false);
  const failedDtm =
    meeting.isError && meeting.data === undefined && !isMeetingInaccessibleError(meeting.error)
      ? meeting.errorUpdatedAt
      : 0;

  const showUnknownResultToast = () => {
    unknownResultToastIdRef.current = showToast({
      variant: 'unknownResult',
      onRetry: () => void refetchMeetingOnUnknownResult(),
    });
  };

  // [다시 확인] 은 저장 요청을 다시 내지 않고 상세만 다시 받는다. 받지 못하면 아직 확인하지 못한 것이라 토스트를 다시 보인다
  const refetchMeetingOnUnknownResult = async () => {
    const toastId = unknownResultToastIdRef.current;
    const { error } = await refetchMeeting();
    // 기다리는 동안 새로 저장했으면 그 결과가 이 토스트를 대신한다
    if (unknownResultToastIdRef.current !== toastId || isUnmountedRef.current) return;
    if (error !== null && !isMeetingInaccessibleError(error)) showUnknownResultToast();
  };

  // 거부는 화면이 낡았다는 뜻이라 상세를 다시 받는다. toastErrorCode 가 없는 거부는 다시 받은 화면이 이유를 보이므로 받지 못했을 때만 토스트를 띄운다
  const refetchMeetingOnRejected = async (toastErrorCode?: string) => {
    const { error } = await refetchMeeting();
    if (isUnmountedRef.current || isMeetingInaccessibleError(error)) return;
    if (toastErrorCode !== undefined) {
      showToast({ message: CLUB_ERROR_MESSAGE[toastErrorCode] ?? COMMON_MESSAGE.REQ_FAILED });
    } else if (error !== null) {
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    }
  };

  const handleMutationError = (error: Error) => {
    if (isUnmountedRef.current || isUnauthorizedError(error)) return;
    if (isUnknownResultError(error)) return showUnknownResultToast();
    if (isRsvpReqSeqMismatchError(error) || isMeetingRsvpNotClosedError(error)) {
      return refetchMeetingOnRejected(CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH);
    }
    if (isAttendeeCountExceededError(error)) return refetchMeetingOnRejected(CLUB_ERROR_CODE.ATTENDEE_COUNT_EXCEEDED);
    if (isForbiddenError(error)) {
      void refetchClub();
    } else if (
      !isMeetingRsvpNotOpenError(error) &&
      !isReminderRejectedError(error) &&
      !isMeetingInaccessibleError(error)
    ) {
      return void showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    }
    return refetchMeetingOnRejected();
  };

  // 화면이 싣는 나머지 두 칸은 늘 유효해서 이 요청의 900004 는 그 모임원이 명단에서 빠졌다는 뜻이다
  const handleMemberRsvpError = (error: Error) => {
    if (isUnmountedRef.current || !isBadRequestError(error)) return handleMutationError(error);
    return refetchMeetingOnRejected(CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH);
  };

  const myRsvpMutation = useUpdateMyRsvp(clubId, meetingId, handleMutationError);
  const memberRsvpMutation = useUpdateMemberRsvp(clubId, meetingId, handleMemberRsvpError);
  const reminderMutation = useSendReminder(clubId, meetingId, handleMutationError);

  // [참여하기] 판정도 상세 재조회와 같은 주기로 다시 한다
  useEffect(() => {
    const timerId = window.setInterval(() => setNow(getKstNow()), MEETING_REFETCH_INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    };
  }, [hideToast]);

  // 모임 조회가 아니라 회차 조회가 200014 를 낼 수 있다. 모임 머리 없이 모임원 전용 화면을 그리고, 768 미만에는 돌아갈 상단 바를 함께 둔다
  if (isClubMemberRequiredError(meeting.error)) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  if (isMeetingNotFoundError(meeting.error)) notFound();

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

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  const handleMyRsvpUpdate = (body: RsvpUpdateRequest) => {
    hideUnknownResultToast();
    myRsvpMutation.mutate(body, {
      onSuccess: ({ rsvpStat }) => {
        if (rsvpStat !== 'NO_RSVP') showToast({ message: RSVP_UPDATED_MESSAGE[rsvpStat] });
      },
    });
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

        return (
          <>
            {isManager && meetingData.meetingStat !== 'CANCELLED' && <KakaoSdkScript />}
            <MeetingView
              clubId={clubId}
              clubName={club.clubName}
              clubType={club.clubType}
              meeting={meetingData}
              isClubManager={isManager}
              isOnlineJoinable={isOnlineJoinable(meetingData, now)}
              isMyRsvpPending={myRsvpMutation.isPending}
              isMemberRsvpPending={memberRsvpMutation.isPending}
              isReminderPending={reminderMutation.isPending}
              onKakaoShare={() =>
                shareMeeting(club, meetingData.meetingNo, meetingData.startDtm, meetingData.bookTitle)
              }
              onMyRsvpUpdate={(rsvpStat) =>
                handleMyRsvpUpdate({ rsvpStat, rsvpReqSeq: meetingData.myRsvp.nextRsvpReqSeq })
              }
              onMemberRsvpUpdate={handleMemberRsvpUpdate}
              onReminderSend={handleReminderSend}
            />
          </>
        );
      }}
    </ClubFrame>
  );
}
