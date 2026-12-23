import type { useDeletePreparingMeeting } from '@/hooks/queries/club/use-meeting-queries';
import type { MeetingCountResponse, MeetingItemResponse, MeetingPeriod, MeetingResponse } from '@/services/club';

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
  isBookChooseVisible: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onMeetingPeriodChange: (meetingPeriod: MeetingPeriod) => void;
  onMoreClick: () => void;
}

export interface PreparingMeetingDeleteAlertProps {
  meeting: Pick<MeetingResponse, 'clubId' | 'startDtm'>;
  // 알럿이 먼저 내려가도 결과를 받아 이동하고 토스트를 띄우도록 화면이 들고 있는다
  deleteMutation: ReturnType<typeof useDeletePreparingMeeting>;
  // 모임이 끝나 모임 홈으로 옮겨 가는 동안이다. 열려 있던 알럿으로 새 요청을 보내지 않게 잠근다
  isLeavingToClubHome: boolean;
  isOpen: boolean;
  onClose: () => void;
  // 그새 내 역할이 바뀌었거나 모임에서 빠졌다. 화면이 모임 조회를 다시 받는다
  onForbidden: () => void;
  onClubClosed: () => void;
  // 그새 다른 관리자가 응답을 열었다. 상세는 다시 받은 값으로 바뀌므로 주지 않는다
  onMeetingNotPreparing?: () => void;
  onFocusReturn: () => void;
}

export interface MeetingRowProps {
  meetingItem: MeetingItemResponse;
  href: string;
}

export interface PreparingMeetingRowProps extends MeetingRowProps {
  meetingUpdateHref: string | null;
}
