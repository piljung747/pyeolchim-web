'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useReloadOnRestore } from '@/features/auth';
import { clearInviteCode, readInviteCode } from '@/features/club';
import { useConfirmInviteCode, useJoinClubByInviteCode } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_ERROR_CODE, getErrorCode, getInviteCodeErrorMessage, isUnknownResultError } from '@/services/club';

import { INVITE_TEXT, JOIN_ERROR_JOIN_AVAILABILITY } from '../constants';
import { InviteView } from './invite-view';
import { useInviteJoinReason } from './use-invite-join-reason';

export function InviteCodeContent() {
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  useReloadOnRestore();
  // 세션 게이트 뒤라 서버 HTML 에는 그려지지 않으므로, 첫 렌더에서 탭 저장소를 읽어도 하이드레이션이 어긋나지 않는다
  const [inviteCode] = useState(readInviteCode);
  const { mutate: confirm, ...confirmMutation } = useConfirmInviteCode();
  const joinMutation = useJoinClubByInviteCode();
  const [joinError, setJoinError] = useState<unknown>(null);
  const [isRetryingJoinOnUsedCode, setIsRetryingJoinOnUsedCode] = useState(false);
  const hasConfirmedRef = useRef(false);
  const unknownResultToastIdRef = useRef<number | null>(null);

  const invite = confirmMutation.data;
  const confirmError = confirmMutation.error;
  const joinErrorCode = getErrorCode(joinError);
  const inviteCodeErrorMessage = getInviteCodeErrorMessage(joinError) ?? getInviteCodeErrorMessage(confirmError);
  const joinAvailability =
    (joinErrorCode === null ? undefined : JOIN_ERROR_JOIN_AVAILABILITY[joinErrorCode]) ?? invite?.joinAvailability ?? null;
  const joinReason = useInviteJoinReason(joinAvailability, inviteCodeErrorMessage);
  const memberClubId = invite && joinAvailability === 'CLUB_MEMBER_ALREADY_EXISTS' ? invite.clubId : null;
  const isConfirmFailed =
    confirmError !== null && inviteCodeErrorMessage === null && !isUnauthorizedError(confirmError);

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  // 요청 번호가 없다. 처리된 첫 요청 뒤의 같은 코드 재요청은 모임원으로 남아 있는 동안 서버가 같은 성공으로 돌려준다
  const submitJoin = (code: string) => {
    joinMutation.mutate(
      { inviteCode: code },
      {
        onSuccess: ({ clubId, nextMeetingId }) => {
          hideUnknownResultToast();
          clearInviteCode();
          if (invite) showToast({ message: INVITE_TEXT.JOINED(invite.clubName) });
          router.replace(nextMeetingId === null ? ROUTES.CLUB_HOME(clubId) : ROUTES.MEETING(clubId, nextMeetingId));
        },
        onError: (error) => handleJoinError(error, code),
      }
    );
  };

  const handleJoinError = (error: unknown, code: string) => {
    hideUnknownResultToast();
    if (isUnknownResultError(error)) {
      unknownResultToastIdRef.current = showToast({ variant: 'unknownResult', onRetry: () => submitJoin(code) });
      return;
    }
    if (isUnauthorizedError(error)) return;
    const errorCode = getErrorCode(error);
    if (getInviteCodeErrorMessage(error) !== null || (errorCode !== null && JOIN_ERROR_JOIN_AVAILABILITY[errorCode])) {
      setJoinError(error);
      return;
    }
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  // 결과 모름 뒤 새로고침하면 코드 확인은 내가 쓴 코드도 사용됨으로 답한다. 참여 요청은 모임원으로 남아 있는 동안 같은 성공으로 돌려주고 쓴 코드로는 새 참여를 만들지 않으므로 한 번 물어본다
  const retryJoinOnUsedCode = (code: string) => {
    joinMutation.mutate(
      { inviteCode: code },
      {
        onSuccess: ({ clubId, nextMeetingId }) => {
          hideUnknownResultToast();
          clearInviteCode();
          router.replace(nextMeetingId === null ? ROUTES.CLUB_HOME(clubId) : ROUTES.MEETING(clubId, nextMeetingId));
        },
        onError: (error) => {
          setIsRetryingJoinOnUsedCode(false);
          handleJoinError(error, code);
        },
      }
    );
  };

  // 새로고침해도 저장해 둔 코드로 다시 확인한다. 살아 있는 코드의 확인은 틀린 횟수에 세지 않는다
  useEffect(() => {
    if (hasConfirmedRef.current) return;
    hasConfirmedRef.current = true;
    if (inviteCode === null) {
      router.replace(ROUTES.MY_CLUBS);
      return;
    }
    confirm(
      { inviteCode },
      {
        onError: (error) => {
          if (getErrorCode(error) !== CLUB_ERROR_CODE.INVITE_CODE_USED) return;
          setIsRetryingJoinOnUsedCode(true);
          retryJoinOnUsedCode(inviteCode);
        },
      }
    );
  }, [confirm, inviteCode, retryJoinOnUsedCode, router]);

  useEffect(() => {
    if (isConfirmFailed) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [isConfirmFailed, showToast]);

  useEffect(() => {
    if (memberClubId === null) return;
    clearInviteCode();
    router.replace(ROUTES.CLUB_HOME(memberClubId));
  }, [memberClubId, router]);

  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast]
  );

  if (inviteCode === null || memberClubId !== null) return null;
  if (isRetryingJoinOnUsedCode) return null;
  if (!invite && inviteCodeErrorMessage === null) return null;

  return (
    <InviteView
      invite={invite ?? null}
      joinLabel={INVITE_TEXT.JOIN_BY_CODE}
      isJoinDisabled={inviteCodeErrorMessage !== null || joinAvailability !== 'AVAILABLE'}
      isJoinPending={joinMutation.isPending}
      joinReason={joinReason}
      onJoin={() => submitJoin(inviteCode)}
    />
  );
}
