import type { MeetingCountResponse, MeetingItemResponse, MeetingPeriod } from '@/services/club';

export interface MeetingsContentProps {
  clubId: number;
}

export interface MeetingsViewProps {
  clubId: number;
  meetingPeriod: MeetingPeriod;
  meetingCount: MeetingCountResponse;
  // 고른 탭의 첫 쪽을 받지 못했으면 null 이다. 받는 중이면 로딩을 그리고, 실패했으면 목록 자리를 비운다
  meetingList: MeetingItemResponse[] | null;
  isMeetingListPending: boolean;
  isMeetingRegisterVisible: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onMeetingPeriodChange: (meetingPeriod: MeetingPeriod) => void;
  onMoreClick: () => void;
}

export interface MeetingRowProps {
  meetingItem: MeetingItemResponse;
  href: string;
}
