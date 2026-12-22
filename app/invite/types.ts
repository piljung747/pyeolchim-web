import type { ClubInviteResponse, InviteNextMeetingResponse } from '@/services/club';

export interface InviteLinkContentProps {
  inviteLinkToken: string;
  hasSessionMarker: boolean;
}

export interface InviteJoinReason {
  message: string;
  isDanger: boolean;
}

export type InvitePendingJoinRequest = Pick<ClubInviteResponse, 'requestDtm' | 'hasJoinAnswer'>;

export interface InviteBottomBarProps {
  joinLabel: string;
  isJoinDisabled: boolean;
  isJoinPending: boolean;
  joinReason: InviteJoinReason | null;
  onJoin: () => void;
  // 승인 대기 신청이 있으면 참여 버튼 대신 안내 상자와 [신청 취소] 를 그린다
  pendingJoinRequest?: InvitePendingJoinRequest | null;
  onJoinRequestCancelClick?: () => void;
}

export interface InviteViewProps extends InviteBottomBarProps {
  invite: ClubInviteResponse | null;
}

export interface NextMeetingCardProps {
  nextMeeting: InviteNextMeetingResponse;
}
