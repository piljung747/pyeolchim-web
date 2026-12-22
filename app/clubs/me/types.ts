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
