'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { withReturnTo } from '@/features/auth';
import { useClubInvite, useJoinClubByInviteLink, usePublicClubInvite } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_ERROR_CODE, getErrorCode, isUnknownResultError } from '@/services/club';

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
  const [joinErrorCode, setJoinErrorCode] = useState<string | null>(null);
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
        if (code === CLUB_ERROR_CODE.INVITE_LINK_NOT_FOUND || (code !== null && JOIN_ERROR_JOIN_AVAILABILITY[code])) {
          setJoinErrorCode(code);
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
    submitJoin();
  };

  return (
    <InviteView
      invite={invite}
      joinLabel={INVITE_TEXT.JOIN_BY_LINK}
      isJoinDisabled={joinAvailability !== 'AVAILABLE'}
      isJoinPending={joinMutation.isPending}
      joinReason={joinReason}
      onJoin={handleJoin}
    />
  );
}
