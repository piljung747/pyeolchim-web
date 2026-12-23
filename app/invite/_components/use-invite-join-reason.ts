import { useMyClubParticipation } from '@/hooks/queries/club/use-club-queries';
import type { JoinAvailability } from '@/services/club';

import { INVITE_TEXT } from '../constants';
import type { InviteJoinReason } from '../types';

// 참여 상한은 서버 설정 값이라 문구의 숫자를 참여 현황 응답에서 읽는다. 그 갈래일 때만 부른다
export const useInviteJoinReason = (
  joinAvailability: JoinAvailability | null,
  inviteCodeErrorMessage: string | null
): InviteJoinReason | null => {
  const isParticipatingClubCountExceeded = joinAvailability === 'PARTICIPATING_CLUB_COUNT_EXCEEDED';
  const participation = useMyClubParticipation({ enabled: isParticipatingClubCountExceeded });

  if (inviteCodeErrorMessage !== null) return { message: inviteCodeErrorMessage, isDanger: true };
  if (joinAvailability === 'REMOVED_MEMBER_JOIN_BLOCKED') {
    return { message: INVITE_TEXT.REMOVED_MEMBER_JOIN_BLOCKED, isDanger: false };
  }
  if (joinAvailability === 'JOIN_REQUEST_RECENTLY_REJECTED') {
    return { message: INVITE_TEXT.JOIN_REQUEST_RECENTLY_REJECTED, isDanger: false };
  }
  if (joinAvailability === 'PENDING_JOIN_REQUEST_COUNT_EXCEEDED') {
    return { message: INVITE_TEXT.PENDING_JOIN_REQUEST_COUNT_EXCEEDED, isDanger: false };
  }
  if (joinAvailability === 'CLUB_MEMBER_COUNT_EXCEEDED') {
    return { message: INVITE_TEXT.CLUB_MEMBER_COUNT_EXCEEDED, isDanger: false };
  }
  if (joinAvailability === 'RECRUIT_CLOSED' || joinAvailability === 'RECRUIT_CLOSED_BY_MANAGER') {
    return { message: INVITE_TEXT.RECRUIT_CLOSED, isDanger: false };
  }
  if (isParticipatingClubCountExceeded && participation.data) {
    return {
      message: INVITE_TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED(participation.data.maxParticipatingClubCount),
      isDanger: false,
    };
  }
  return null;
};
