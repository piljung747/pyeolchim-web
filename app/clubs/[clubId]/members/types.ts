import type { ApproveAvailability, JoinRequestItemResponse, JoinRequestListResponse } from '@/services/club';

export type JoinRequestAction = 'approve' | 'reject';

export interface ProcessingJoinRequest {
  joinRequestId: number;
  action: JoinRequestAction;
}

export interface ClubMembersContentProps {
  clubId: number;
}

export interface ClubMembersViewProps {
  memberCount: number;
  // 모임 소개 조회를 받지 못했으면 null 이다. 정원 없이 모임원 수만 보인다
  maxMemberCount: number | null;
  joinQuestion: string | null;
  // 신청 목록을 받지 못했으면 null 이다. 받는 중이면 로딩을, 실패했으면 다시 시도를 그린다
  joinRequests: JoinRequestListResponse | null;
  isJoinRequestsLoading: boolean;
  processingJoinRequest: ProcessingJoinRequest | null;
  onInviteClick: () => void;
  onJoinRequestsRetry: () => void;
  onApprove: (joinRequest: JoinRequestItemResponse) => void;
  onReject: (joinRequest: JoinRequestItemResponse) => void;
}

export interface JoinRequestSectionProps {
  joinRequestList: JoinRequestItemResponse[];
  approveAvailability: ApproveAvailability;
  joinQuestion: string | null;
  processingJoinRequest: ProcessingJoinRequest | null;
  onApprove: (joinRequest: JoinRequestItemResponse) => void;
  onReject: (joinRequest: JoinRequestItemResponse) => void;
}

export interface JoinRequestRowProps {
  joinRequest: JoinRequestItemResponse;
  joinQuestion: string | null;
  isApproveDisabled: boolean;
  // 한 신청을 처리하는 동안에는 다른 신청의 버튼도 누를 수 없다
  isActionDisabled: boolean;
  processingAction: JoinRequestAction | null;
  onApprove: () => void;
  onReject: () => void;
}
