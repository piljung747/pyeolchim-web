'use client';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useClub, useClubIntroduction } from '@/hooks/queries/club/use-club-queries';
import {
  useApproveJoinRequest,
  useJoinRequests,
  useRejectJoinRequest,
} from '@/hooks/queries/club/use-join-request-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  isClubManager,
  isClubMemberCountExceededError,
  isClubMemberRequiredError,
  isForbiddenError,
  isJoinRequestNotFoundError,
  isParticipatingClubCountExceededError,
  isRecruitClosedError,
  isUnknownResultError,
  toMemberNickname,
  type JoinRequestItemResponse,
} from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { CLUB_FRAME_TEXT } from '../../constants';
import { ClubFrame } from '../../_components/club-frame';
import { JOIN_REQUEST_SECTION_TEXT } from '../constants';
import type { ClubMembersContentProps, ProcessingJoinRequest } from '../types';
import { ClubMembersView } from './club-members-view';

export function ClubMembersContent({ clubId }: ClubMembersContentProps) {
  const { showToast } = useToast();
  // ClubFrame 콜백은 모임 조회가 온 뒤에야 불리므로, 콜백 안에서만 읽으면 TanStack 이 속성을 추적하지 않아 먼저 온 응답이 그려지지 않는다
  const { data: joinRequests, error: joinRequestsError, isPending: isJoinRequestsPending, refetch } = useJoinRequests(clubId);
  // 신청 목록 응답에는 정원과 신청 질문이 없어서 모임원에게도 열리는 모임 소개 조회에서 읽는다
  const { data: clubIntroduction, isPending: isClubIntroductionPending } = useClubIntroduction(clubId);
  const myMemberRole = useClub(clubId).data?.myMemberRole;
  const approveMutation = useApproveJoinRequest(clubId);
  const rejectMutation = useRejectJoinRequest(clubId);

  // 관리자가 아닌 모임원도 모임원이 아닌 사람과 같은 문구로 막는 것이 계약이다. 모임 조회가 신청 목록보다 먼저 오면 그 역할로 앞당겨 막는다
  if (
    isClubMemberRequiredError(joinRequestsError) ||
    isForbiddenError(joinRequestsError) ||
    (myMemberRole !== undefined && !isClubManager(myMemberRole))
  ) {
    return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  }

  const processingJoinRequest: ProcessingJoinRequest | null =
    approveMutation.isPending && approveMutation.variables !== undefined
      ? { joinRequestId: approveMutation.variables, action: 'approve' }
      : rejectMutation.isPending && rejectMutation.variables !== undefined
        ? { joinRequestId: rejectMutation.variables, action: 'reject' }
        : null;

  // 정원 참·시작한 한 번 모임은 훅이 다시 받은 목록이 [승인] 비활성으로 보인다
  const handleProcessError = (error: unknown) => {
    if (isUnauthorizedError(error) || isClubMemberCountExceededError(error) || isRecruitClosedError(error)) return;
    if (isJoinRequestNotFoundError(error)) {
      showToast({ message: JOIN_REQUEST_SECTION_TEXT.ALREADY_PROCESSED });
      return;
    }
    // 요청 번호가 없어 다시 보내면 처리된 신청이 '이미 처리된 신청이에요' 로 돌아온다. 목록을 다시 받아 결과를 보인다
    if (isUnknownResultError(error)) void refetch();
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const handleApprove = ({ joinRequestId, nickname }: JoinRequestItemResponse) =>
    approveMutation.mutate(joinRequestId, {
      onSuccess: () => showToast({ message: JOIN_REQUEST_SECTION_TEXT.APPROVED(toMemberNickname(nickname)) }),
      onError: (error) => {
        if (isParticipatingClubCountExceededError(error)) {
          showToast({ message: JOIN_REQUEST_SECTION_TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED });
          return;
        }
        handleProcessError(error);
      },
    });

  const handleReject = ({ joinRequestId, nickname }: JoinRequestItemResponse) =>
    rejectMutation.mutate(joinRequestId, {
      onSuccess: () => showToast({ message: JOIN_REQUEST_SECTION_TEXT.REJECTED(toMemberNickname(nickname)) }),
      onError: handleProcessError,
    });

  return (
    <ClubFrame clubId={clubId} selectedTab="members">
      {(club, openInviteShareDialog) => (
        <ClubMembersView
          memberCount={club.memberCount}
          maxMemberCount={clubIntroduction?.maxMemberCount ?? null}
          joinQuestion={clubIntroduction?.joinQuestion ?? null}
          joinRequests={joinRequests ?? null}
          isJoinRequestsLoading={
            isJoinRequestsPending || isClubIntroductionPending || isUnauthorizedError(joinRequestsError)
          }
          processingJoinRequest={processingJoinRequest}
          onInviteClick={openInviteShareDialog}
          onJoinRequestsRetry={() => void refetch()}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </ClubFrame>
  );
}
