import type { ClubParticipationResponse, MyClubResponse } from '@/services/club';

export type MyClubsTab = 'participating' | 'joinRequested' | 'ended';

export interface MyClubsViewProps {
  myClubList: MyClubResponse[];
  participation: ClubParticipationResponse;
  onInviteCodeJoinClick: () => void;
}

export interface ClubCardProps {
  myClub: MyClubResponse;
}

export interface InviteCodeConfirmDialogProps {
  onClose: () => void;
}

export type InviteCodeFieldVariant = 'default' | 'invalid' | 'locked';

export interface InviteCodeFieldProps {
  id: string;
  value: string;
  variant: InviteCodeFieldVariant;
  describedBy: string;
  onChange: (value: string) => void;
}
