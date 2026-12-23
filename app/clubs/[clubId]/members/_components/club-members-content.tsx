'use client';

import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  useClubMembers,
  useReleaseRemovedMember,
  useRemoveClubMember,
  useRemovedMembers,
  useTransferLeader,
  useUpdateClubMemberRole,
} from '@/hooks/queries/club/use-club-member-queries';
import { useClub, useClubIntroduction } from '@/hooks/queries/club/use-club-queries';
import {
  useApproveJoinRequest,
  useJoinRequests,
  useRejectJoinRequest,
} from '@/hooks/queries/club/use-join-request-queries';
import { isFocusLost, useReturnFocus } from '@/hooks/use-return-focus';
import { isUnauthorizedError } from '@/services/auth';
import {
  getClubClosedMessage,
  isClubClosedError,
  isClubManager,
  isClubMemberAlreadyLeftError,
  isClubMemberCountExceededError,
  isClubMemberNotFoundError,
  isClubMemberRequiredError,
  isForbiddenError,
  isJoinRequestNotFoundError,
  isMyMemberRoleChangedError,
  isParticipatingClubCountExceededError,
  isRecruitClosedError,
  isRemovedMemberAlreadyReleasedError,
  isUnknownResultError,
  toMemberNickname,
  type ClubMemberItemResponse,
  type ClubMemberMenuAction,
  type JoinRequestItemResponse,
  type RemovedMemberResponse,
} from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { CLUB_FRAME_TEXT } from '../../constants';
import { ClubFrame } from '../../_components/club-frame';
import {
  CLUB_MEMBER_REMOVE_ALERT_TEXT,
  CLUB_MEMBERS_TEXT,
  JOIN_REQUEST_SECTION_TEXT,
  LEADER_TRANSFER_ALERT_TEXT,
  REMOVED_MEMBER_SECTION_TEXT,
} from '../constants';
import type {
  ClubMemberAlertAction,
  ClubMemberAlertTarget,
  ClubMembersContentProps,
  ProcessingJoinRequest,
} from '../types';
import { ClubMemberRemoveAlert } from './club-member-remove-alert';
import { ClubMembersView } from './club-members-view';
import { LeaderTransferAlert } from './leader-transfer-alert';

export function ClubMembersContent({ clubId }: ClubMembersContentProps) {
  const { showToast } = useToast();
  const { data: club, refetch: refetchClub } = useClub(clubId);
  const isManager = club !== undefined && isClubManager(club.myMemberRole);
  // 끝난 모임에는 기다리는 신청이 남지 않고 새 신청도 받지 않는다
  const isJoinRequestReceivable = isManager && !club.clubClosed;
  // ClubFrame 콜백은 모임 조회가 온 뒤에야 불리므로, 콜백 안에서만 읽으면 TanStack 이 속성을 추적하지 않아 먼저 온 응답이 그려지지 않는다
  const { data: clubMembers, error: clubMembersError, refetch: refetchClubMembers } = useClubMembers(clubId);
  const {
    data: joinRequests,
    error: joinRequestsError,
    refetch: refetchJoinRequests,
  } = useJoinRequests(clubId, { enabled: isJoinRequestReceivable });
  const {
    data: removedMemberList,
    error: removedMembersError,
    refetch: refetchRemovedMembers,
  } = useRemovedMembers(clubId, { enabled: isManager });
  // 신청 목록 응답에는 신청 질문이 없어서 모임 소개 조회에서 읽는다
  const { data: clubIntroduction, isPending: isClubIntroductionPending } = useClubIntroduction(clubId, {
    enabled: isJoinRequestReceivable,
  });
  const approveMutation = useApproveJoinRequest(clubId);
  const rejectMutation = useRejectJoinRequest(clubId);
  const updateRoleMutation = useUpdateClubMemberRole(clubId);
  const transferLeaderMutation = useTransferLeader(clubId);
  const removeMemberMutation = useRemoveClubMember(clubId);
  const releaseMutation = useReleaseRemovedMember(clubId);

  const [openAlertAction, setOpenAlertAction] = useState<ClubMemberAlertAction | null>(null);
  // 대상이 목록에서 빠지거나 알럿이 닫혀도 문구가 비지 않게, 여는 때의 닉네임을 따로 두고 닫을 때 지우지 않는다
  const [alertTarget, setAlertTarget] = useState<ClubMemberAlertTarget | null>(null);
  // isPending 은 다음 렌더에야 버튼을 잠그므로, 그 사이의 둘째 클릭은 동기로 막는다
  const isMemberRequestStartedRef = useRef(false);
  const isReleaseStartedRef = useRef(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const focusTitle = () => titleRef.current?.focus({ preventScroll: true });

  const focusMenuButton = () => {
    const menuButton = menuButtonRef.current;
    if (menuButton?.isConnected && !menuButton.disabled) menuButton.focus({ preventScroll: true });
    else focusTitle();
  };

  // 지정·해제하는 동안 비활성이 된 ··· 버튼은 메뉴가 되돌리는 초점을 받지 못한다
  const returnFocusAfterRoleUpdate = useEffectEvent(() => {
    if (menuButtonRef.current !== null && isFocusLost()) focusMenuButton();
  });

  useEffect(() => {
    if (!updateRoleMutation.isPending) returnFocusAfterRoleUpdate();
  }, [updateRoleMutation.isPending]);

  const rememberReleaseButton = useReturnFocus(releaseMutation.isPending, focusTitle);

  // 관리자가 아니게 된 뒤에도 캐시에 남은 관리자 조회의 오류는 보지 않는다
  if (
    isClubMemberRequiredError(clubMembersError) ||
    (isManager && (isClubMemberRequiredError(joinRequestsError) || isClubMemberRequiredError(removedMembersError)))
  ) {
    return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  }

  const processingJoinRequest: ProcessingJoinRequest | null =
    approveMutation.isPending && approveMutation.variables !== undefined
      ? { joinRequestId: approveMutation.variables, action: 'approve' }
      : rejectMutation.isPending && rejectMutation.variables !== undefined
        ? { joinRequestId: rejectMutation.variables, action: 'reject' }
        : null;

  // 900005 는 그새 내 역할이 바뀐 것이라, 모임 조회를 다시 받아야 관리자 영역이 사라진다
  const retryManagerQuery = (error: unknown, refetch: () => Promise<unknown>) => {
    if (isForbiddenError(error)) void refetchClub();
    void refetch();
  };

  // 정원 참·시작한 한 번 모임은 훅이 다시 받은 목록이 [승인] 비활성으로 보인다
  const handleProcessError = (error: unknown) => {
    if (isUnauthorizedError(error) || isClubMemberCountExceededError(error) || isRecruitClosedError(error)) return;
    if (isJoinRequestNotFoundError(error)) {
      showToast({ message: JOIN_REQUEST_SECTION_TEXT.ALREADY_PROCESSED });
      return;
    }
    // 요청 번호가 없어 다시 보내면 처리된 신청이 '이미 처리된 신청이에요' 로 돌아온다. 목록을 다시 받아 결과를 보인다
    if (isUnknownResultError(error)) void refetchJoinRequests();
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

  const updateMemberRole = (
    { accountId, nickname }: ClubMemberItemResponse,
    memberRole: 'SUB_LEADER' | 'MEMBER',
    getUpdatedMessage: (nickname: string) => string
  ) => {
    if (isMemberRequestStartedRef.current) return;
    isMemberRequestStartedRef.current = true;
    updateRoleMutation.mutate(
      { accountId, memberRole },
      {
        onSuccess: () => showToast({ message: getUpdatedMessage(toMemberNickname(nickname)) }),
        onError: (error) => {
          if (isUnauthorizedError(error)) return;
          showToast({
            message: isClubMemberNotFoundError(error)
              ? CLUB_MEMBERS_TEXT.CLUB_MEMBER_NOT_FOUND
              : (getClubClosedMessage(error) ?? COMMON_MESSAGE.REQ_FAILED),
          });
        },
        onSettled: () => {
          isMemberRequestStartedRef.current = false;
        },
      }
    );
  };

  const handleMenuActionSelect = (
    member: ClubMemberItemResponse,
    action: ClubMemberMenuAction,
    menuButton: HTMLButtonElement | null
  ) => {
    menuButtonRef.current = menuButton;
    if (action === 'assignSubLeader') {
      return updateMemberRole(member, 'SUB_LEADER', CLUB_MEMBERS_TEXT.SUB_LEADER_ASSIGNED);
    }
    if (action === 'unassignSubLeader') {
      return updateMemberRole(member, 'MEMBER', CLUB_MEMBERS_TEXT.SUB_LEADER_UNASSIGNED);
    }
    setAlertTarget({ accountId: member.accountId, nickname: toMemberNickname(member.nickname) });
    setOpenAlertAction(action);
  };

  const closeAlert = () => setOpenAlertAction(null);

  const handleTransferLeader = () => {
    if (alertTarget === null || isMemberRequestStartedRef.current) return;
    isMemberRequestStartedRef.current = true;
    transferLeaderMutation.mutate(alertTarget.accountId, {
      onSuccess: () => {
        closeAlert();
        showToast({ message: LEADER_TRANSFER_ALERT_TEXT.TRANSFERRED(alertTarget.nickname) });
      },
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        if (isClubMemberNotFoundError(error)) {
          closeAlert();
          showToast({ message: CLUB_MEMBERS_TEXT.CLUB_MEMBER_NOT_FOUND });
          return;
        }
        // 내 역할이 바뀌었거나 모임에서 빠져서 다시 눌러도 넘길 수 없다
        if (isMyMemberRoleChangedError(error)) closeAlert();
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
      onSettled: () => {
        isMemberRequestStartedRef.current = false;
      },
    });
  };

  const handleRemoveMember = () => {
    if (alertTarget === null || isMemberRequestStartedRef.current) return;
    isMemberRequestStartedRef.current = true;
    removeMemberMutation.mutate(alertTarget.accountId, {
      onSuccess: () => {
        closeAlert();
        showToast({ message: CLUB_MEMBER_REMOVE_ALERT_TEXT.REMOVED(alertTarget.nickname) });
      },
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        if (isClubMemberAlreadyLeftError(error)) {
          closeAlert();
          showToast({ message: CLUB_MEMBER_REMOVE_ALERT_TEXT.ALREADY_LEFT });
          return;
        }
        // 내 역할이 바뀌었거나 모임에서 빠졌거나 모임이 끝나서 다시 눌러도 내보낼 수 없다
        if (isMyMemberRoleChangedError(error) || isClubClosedError(error)) closeAlert();
        showToast({ message: getClubClosedMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
      },
      onSettled: () => {
        isMemberRequestStartedRef.current = false;
      },
    });
  };

  const handleRelease = (
    { removedMemberId, nickname }: RemovedMemberResponse,
    event: MouseEvent<HTMLButtonElement>
  ) => {
    if (isReleaseStartedRef.current) return;
    isReleaseStartedRef.current = true;
    rememberReleaseButton(event);
    releaseMutation.mutate(removedMemberId, {
      onSuccess: () => showToast({ message: REMOVED_MEMBER_SECTION_TEXT.RELEASED(toMemberNickname(nickname)) }),
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        showToast({
          message: isRemovedMemberAlreadyReleasedError(error)
            ? REMOVED_MEMBER_SECTION_TEXT.ALREADY_RELEASED
            : (getClubClosedMessage(error) ?? COMMON_MESSAGE.REQ_FAILED),
        });
      },
      onSettled: () => {
        isReleaseStartedRef.current = false;
      },
    });
  };

  // 401 은 로그인으로 보내는 중이라 실패로 그리지 않는다
  const isFailed = (data: unknown, error: unknown): boolean =>
    data === undefined && error !== null && !isUnauthorizedError(error);

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="members">
        {({ myMemberRole, memberCount, clubClosed }, openInviteShareDialog) => (
          <ClubMembersView
            titleRef={titleRef}
            myMemberRole={myMemberRole}
            isClubClosed={clubClosed}
            memberCount={memberCount}
            clubMembers={clubMembers ?? null}
            isClubMembersFailed={isFailed(clubMembers, clubMembersError)}
            processingAccountId={updateRoleMutation.isPending ? updateRoleMutation.variables.accountId : null}
            joinQuestion={clubIntroduction?.joinQuestion ?? null}
            joinRequests={isClubIntroductionPending ? null : (joinRequests ?? null)}
            isJoinRequestsFailed={isFailed(joinRequests, joinRequestsError)}
            processingJoinRequest={processingJoinRequest}
            removedMemberList={removedMemberList ?? null}
            isRemovedMembersFailed={isFailed(removedMemberList, removedMembersError)}
            releasingRemovedMemberId={releaseMutation.isPending ? releaseMutation.variables : null}
            onInviteClick={openInviteShareDialog}
            onClubMembersRetry={() => void refetchClubMembers()}
            onMenuActionSelect={handleMenuActionSelect}
            onJoinRequestsRetry={() => retryManagerQuery(joinRequestsError, refetchJoinRequests)}
            onApprove={handleApprove}
            onReject={handleReject}
            onRemovedMembersRetry={() => retryManagerQuery(removedMembersError, refetchRemovedMembers)}
            onRelease={handleRelease}
          />
        )}
      </ClubFrame>
      <LeaderTransferAlert
        isOpen={openAlertAction === 'transferLeader'}
        nickname={alertTarget?.nickname ?? ''}
        isPending={transferLeaderMutation.isPending}
        onClose={closeAlert}
        onConfirm={handleTransferLeader}
        onFocusReturn={focusMenuButton}
      />
      <ClubMemberRemoveAlert
        isOpen={openAlertAction === 'removeClubMember'}
        nickname={alertTarget?.nickname ?? ''}
        isPending={removeMemberMutation.isPending}
        onClose={closeAlert}
        onConfirm={handleRemoveMember}
        onFocusReturn={focusMenuButton}
      />
    </>
  );
}
