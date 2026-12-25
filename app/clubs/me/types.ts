import type { ChatUnreadCountResponse } from '@/services/chat';
import type { ClubParticipationResponse, MyClubResponse, MyJoinRequestResponse } from '@/services/club';

export type MyClubsTab = 'participating' | 'joinRequested' | 'ended';

export interface MyClubsViewProps {
  myClubList: MyClubResponse[];
  chatUnreadCountList: ChatUnreadCountResponse[];
  // 내 신청 목록을 받지 못했으면 null 이다. 받는 중이면 신청 중 탭만 로딩을, 실패했으면 다시 시도를 그린다
  myJoinRequestList: MyJoinRequestResponse[] | null;
  isMyJoinRequestsLoading: boolean;
  participation: ClubParticipationResponse;
  onInviteCodeJoinClick: () => void;
  onMyJoinRequestsRetry: () => void;
  onJoinRequestCancelClick: (clubId: number) => void;
}

export type ClubCardProps =
  | { myClub: MyClubResponse; unreadCountList: readonly number[] }
  | { myJoinRequest: MyJoinRequestResponse; onJoinRequestCancelClick: () => void };
