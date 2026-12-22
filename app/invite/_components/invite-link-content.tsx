'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { withReturnTo } from '@/features/auth';
import {
  JOIN_REQUEST_CANCEL_ALERT_TEXT,
  JOIN_REQUEST_DIALOG_TEXT,
  JoinRequestCancelAlert,
  JoinRequestDialog,
} from '@/features/club';
import { useClubInvite, useJoinClubByInviteLink, usePublicClubInvite } from '@/hooks/queries/club/use-club-queries';
import {
  useCancelMyJoinRequest,
  useRegisterJoinRequestByInviteLink,
} from '@/hooks/queries/club/use-join-request-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  getErrorCode,
  isClubMemberCountExceededError,
  isJoinRequestAlreadyApprovedError,
  isJoinRequestAlreadyExistsError,
  isJoinRequestRegisterRejectedError,
  isUnknownResultError,
} from '@/services/club';

import { INVITE_TEXT, JOIN_ERROR_JOIN_AVAILABILITY } from '../constants';
import type { InviteLinkContentProps } from '../types';
import { InviteView } from './invite-view';
import { useInviteJoinReason } from './use-invite-join-reason';

export function InviteLinkContent({ inviteLinkToken, hasSessionMarker }: InviteLinkContentProps) {
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  const [isClubInviteUnauthorized, setIsClubInviteUnauthorized] = useState(false);
  // 비로그인 방문에 401 과 리프레시 실패를 만들지 않으려고, 로그인 조회는 세션 마커가 있을 때만 먼저 부른다.
  // 401 로 공개 조회에 내려간 뒤에 다시 부르면 데이터 없는 쿼리가 pending 으로 돌아가 화면이 비고 401 이 또 나므로 끈다
  const clubInvite = useClubInvite(inviteLinkToken, { enabled: hasSessionMarker && !isClubInviteUnauthorized });
  if (!isClubInviteUnauthorized && clubInvite.isError && isUnauthorizedError(clubInvite.error)) {
    setIsClubInviteUnauthorized(true);
  }
  const isGuest = !hasSessionMarker || isClubInviteUnauthorized;
  const publicClubInvite = usePublicClubInvite(inviteLinkToken, { enabled: isGuest });
  const inviteQuery = isGuest ? publicClubInvite : clubInvite;
  const joinMutation = useJoinClubByInviteLink();
  const registerJoinRequestMutation = useRegisterJoinRequestByInviteLink(inviteLinkToken);
  const cancelMyJoinRequestMutation = useCancelMyJoinRequest();
  const [joinErrorCode, setJoinErrorCode] = useState<string | null>(null);
  const [isJoinRequestDialogOpen, setIsJoinRequestDialogOpen] = useState(false);
  const [isJoinRequestCancelAlertOpen, setIsJoinRequestCancelAlertOpen] = useState(false);
  const unknownResultToastIdRef = useRef<number | null>(null);

  const invite = inviteQuery.data;
  const isLinkChanged =
    joinErrorCode === CLUB_ERROR_CODE.INVITE_LINK_NOT_FOUND ||
    (inviteQuery.isError && getErrorCode(inviteQuery.error) === CLUB_ERROR_CODE.INVITE_LINK_NOT_FOUND);
  const joinAvailability =
    (joinErrorCode === null ? undefined : JOIN_ERROR_JOIN_AVAILABILITY[joinErrorCode]) ?? invite?.joinAvailability ?? null;
  const joinReason = useInviteJoinReason(joinAvailability, null);
  const memberClubId = invite && joinAvailability === 'CLUB_MEMBER_ALREADY_EXISTS' ? invite.clubId : null;
  const failedDtm =
    inviteQuery.isError && !isLinkChanged && !isUnauthorizedError(inviteQuery.error) && invite === undefined
      ? inviteQuery.errorUpdatedAt
      : 0;

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  // 참여가 성공하면 초대 조회가 다시 불려 '이미 모임원' 으로 바뀐다. 그 응답이 참여 뒤 이동(회차 상세)을 모임 홈으로 덮지 않게 한다
  const isJoinNavigating = joinMutation.isPending || joinMutation.isSuccess;
  useEffect(() => {
    if (memberClubId !== null && !isJoinNavigating) router.replace(ROUTES.CLUB_HOME(memberClubId));
  }, [memberClubId, isJoinNavigating, router]);

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast]
  );

  if (isLinkChanged) notFound();
  if (!invite || memberClubId !== null) return null;

  const loginUri = withReturnTo(ROUTES.LOGIN, ROUTES.INVITE(inviteLinkToken));
  // 공개 모임과 가입 승인을 켠 비공개 모임은 링크로 바로 들어오지 않고 승인 대기 신청을 만든다
  const isJoinRequestRequired = invite.visibility === 'PUBLIC' || invite.joinApprovalEnabled;

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  // 요청 번호가 없다. 처리된 첫 요청 뒤의 같은 토큰 재요청은 200012 로 돌아와 모임 홈으로 간다
  const submitJoin = () => {
    joinMutation.mutate(inviteLinkToken, {
      onSuccess: ({ clubId, nextMeetingId }) => {
        hideUnknownResultToast();
        router.replace(nextMeetingId === null ? ROUTES.CLUB_HOME(clubId) : ROUTES.MEETING(clubId, nextMeetingId));
      },
      onError: (error) => {
        hideUnknownResultToast();
        if (isUnknownResultError(error)) {
          unknownResultToastIdRef.current = showToast({ variant: 'unknownResult', onRetry: submitJoin });
          return;
        }
        if (isUnauthorizedError(error)) return router.push(loginUri);
        const code = getErrorCode(error);
        // 조회 뒤에 모임이 가입 승인을 켰다. 다시 받은 초대 정보가 [참여 신청] 으로 그린다
        if (code === CLUB_ERROR_CODE.JOIN_APPROVAL_REQUIRED) {
          void inviteQuery.refetch();
          return;
        }
        if (code === CLUB_ERROR_CODE.INVITE_LINK_NOT_FOUND || (code !== null && JOIN_ERROR_JOIN_AVAILABILITY[code])) {
          setJoinErrorCode(code);
          return;
        }
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });
  };

  // 요청 번호가 없다. 처리된 첫 요청 뒤의 재요청은 200028 로 돌아와 팝업을 닫고 승인 대기를 그린다
  const submitJoinRequest = (joinAnswer: string | null) => {
    registerJoinRequestMutation.mutate(
      { joinAnswer },
      {
        onSuccess: () => {
          hideUnknownResultToast();
          setIsJoinRequestDialogOpen(false);
          showToast({ message: JOIN_REQUEST_DIALOG_TEXT.SUBMITTED });
        },
        onError: (error) => {
          hideUnknownResultToast();
          if (isUnknownResultError(error)) {
            unknownResultToastIdRef.current = showToast({
              variant: 'unknownResult',
              onRetry: () => submitJoinRequest(joinAnswer),
            });
            return;
          }
          if (isUnauthorizedError(error)) return router.push(loginUri);
          if (getErrorCode(error) === CLUB_ERROR_CODE.INVITE_LINK_NOT_FOUND) {
            setJoinErrorCode(CLUB_ERROR_CODE.INVITE_LINK_NOT_FOUND);
            return;
          }
          if (isClubMemberCountExceededError(error)) {
            setIsJoinRequestDialogOpen(false);
            showToast({ message: JOIN_REQUEST_DIALOG_TEXT.CLUB_MEMBER_COUNT_EXCEEDED });
            return;
          }
          // 훅이 초대 정보를 다시 받으므로 바뀐 참여 가능 상태가 이유를 보인다
          if (isJoinRequestAlreadyExistsError(error) || isJoinRequestRegisterRejectedError(error)) {
            setIsJoinRequestDialogOpen(false);
            return;
          }
          showToast({ message: COMMON_MESSAGE.REQ_FAILED });
        },
      }
    );
  };

  const cancelJoinRequest = () => {
    const { clubId } = invite;
    cancelMyJoinRequestMutation.mutate(clubId, {
      onSuccess: () => {
        setIsJoinRequestCancelAlertOpen(false);
        showToast({ message: JOIN_REQUEST_CANCEL_ALERT_TEXT.CANCELLED });
      },
      onError: (error) => {
        if (isUnauthorizedError(error)) return router.push(loginUri);
        if (isJoinRequestAlreadyApprovedError(error)) {
          setIsJoinRequestCancelAlertOpen(false);
          showToast({ message: JOIN_REQUEST_CANCEL_ALERT_TEXT.ALREADY_APPROVED });
          router.replace(ROUTES.CLUB_HOME(clubId));
          return;
        }
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });
  };

  const handleJoin = () => {
    // 그 사이 다른 탭에서 로그인했으면 middleware 가 이 페이지로 되돌린다. 소프트 이동은 마커 없음으로 받은 props 와
    // 401 고정을 그대로 살려 다시 비로그인 화면이 되므로, 문서를 새로 열어 마커를 다시 읽게 한다
    if (isGuest) return window.location.assign(loginUri);
    if (isJoinRequestRequired) return setIsJoinRequestDialogOpen(true);
    submitJoin();
  };

  return (
    <>
      <InviteView
        invite={invite}
        joinLabel={isJoinRequestRequired ? INVITE_TEXT.JOIN_REQUEST : INVITE_TEXT.JOIN_BY_LINK}
        isJoinDisabled={joinAvailability !== 'AVAILABLE'}
        isJoinPending={joinMutation.isPending}
        joinReason={joinReason}
        onJoin={handleJoin}
        pendingJoinRequest={
          joinAvailability === 'JOIN_REQUEST_ALREADY_EXISTS'
            ? { requestDtm: invite.requestDtm, hasJoinAnswer: invite.hasJoinAnswer }
            : null
        }
        onJoinRequestCancelClick={() => setIsJoinRequestCancelAlertOpen(true)}
      />
      {isJoinRequestRequired && (
        <>
          <JoinRequestDialog
            open={isJoinRequestDialogOpen}
            onOpenChange={setIsJoinRequestDialogOpen}
            clubName={invite.clubName}
            leaderNickname={invite.leaderNickname}
            joinQuestion={invite.joinQuestion}
            oneTimeMeetingStartDtm={invite.clubType === 'ONE_TIME' ? (invite.nextMeeting?.startDtm ?? null) : null}
            isSubmitting={registerJoinRequestMutation.isPending}
            onSubmit={submitJoinRequest}
          />
          <JoinRequestCancelAlert
            open={isJoinRequestCancelAlertOpen}
            onOpenChange={setIsJoinRequestCancelAlertOpen}
            isSubmitting={cancelMyJoinRequestMutation.isPending}
            onConfirm={cancelJoinRequest}
          />
        </>
      )}
    </>
  );
}
