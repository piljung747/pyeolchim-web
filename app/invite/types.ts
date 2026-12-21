import type { ClubInviteResponse, InviteNextMeetingResponse } from '@/services/club';

export interface InviteLinkContentProps {
  inviteLinkToken: string;
  hasSessionMarker: boolean;
}

export interface InviteJoinReason {
  message: string;
  isDanger: boolean;
}

export interface InviteBottomBarProps {
  joinLabel: string;
  isJoinDisabled: boolean;
  isJoinPending: boolean;
  joinReason: InviteJoinReason | null;
  onJoin: () => void;
}

export interface InviteViewProps extends InviteBottomBarProps {
  invite: ClubInviteResponse | null;
}

export interface NextMeetingCardProps {
  nextMeeting: InviteNextMeetingResponse;
}
