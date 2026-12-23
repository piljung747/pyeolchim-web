import type { MouseEvent, Ref, RefObject } from 'react';

import type {
  ApproveAvailability,
  ClubMemberItemResponse,
  ClubMemberListResponse,
  ClubMemberMenuAction,
  ClubMemberRole,
  JoinRequestItemResponse,
  JoinRequestListResponse,
  RemovedMemberResponse,
} from '@/services/club';

export type JoinRequestAction = 'approve' | 'reject';

export interface ProcessingJoinRequest {
  joinRequestId: number;
  action: JoinRequestAction;
}

export interface ClubMembersContentProps {
  clubId: number;
}

export type ClubMemberAlertAction = Extract<ClubMemberMenuAction, 'transferLeader' | 'removeClubMember'>;

export interface ClubMemberAlertTarget {
  accountId: number;
  nickname: string;
}

// 알럿을 닫거나 처리를 마친 뒤 초점을 되돌리도록 메뉴를 연 버튼을 함께 넘긴다
export type ClubMemberMenuActionSelectHandler = (
  member: ClubMemberItemResponse,
  action: ClubMemberMenuAction,
  menuButton: HTMLButtonElement | null
) => void;

export type RemovedMemberReleaseHandler = (
  removedMember: RemovedMemberResponse,
  event: MouseEvent<HTMLButtonElement>
) => void;

// 목록 셋은 받지 못했으면 null 이고, 실패했을 때만 다시 시도를 그린다
export interface ClubMembersViewProps {
  titleRef: RefObject<HTMLHeadingElement | null>;
  myMemberRole: ClubMemberRole;
  isClubClosed: boolean;
  memberCount: number;
  clubMembers: ClubMemberListResponse | null;
  isClubMembersFailed: boolean;
  processingAccountId: number | null;
  joinQuestion: string | null;
  joinRequests: JoinRequestListResponse | null;
  isJoinRequestsFailed: boolean;
  processingJoinRequest: ProcessingJoinRequest | null;
  removedMemberList: RemovedMemberResponse[] | null;
  isRemovedMembersFailed: boolean;
  releasingRemovedMemberId: number | null;
  onInviteClick: () => void;
  onClubMembersRetry: () => void;
  onMenuActionSelect: ClubMemberMenuActionSelectHandler;
  onJoinRequestsRetry: () => void;
  onApprove: (joinRequest: JoinRequestItemResponse) => void;
  onReject: (joinRequest: JoinRequestItemResponse) => void;
  onRemovedMembersRetry: () => void;
  onRelease: RemovedMemberReleaseHandler;
}

export interface ClubMemberTableProps {
  titleId: string;
  memberList: ClubMemberItemResponse[];
  myMemberRole: ClubMemberRole;
  isClubClosed: boolean;
  processingAccountId: number | null;
  onMenuActionSelect: ClubMemberMenuActionSelectHandler;
}

export interface ClubMemberRowProps {
  // 더 보기로 새로 보인 첫 줄에만 준다. 그 줄은 초점을 받을 수 있다
  ref?: Ref<HTMLDivElement>;
  member: ClubMemberItemResponse;
  menuActionList: readonly ClubMemberMenuAction[];
  isProcessing: boolean;
  isMenuDisabled: boolean;
  onMenuActionSelect: ClubMemberMenuActionSelectHandler;
}

export interface ClubMemberMenuProps {
  nickname: string;
  menuActionList: readonly ClubMemberMenuAction[];
  isProcessing: boolean;
  isDisabled: boolean;
  onSelect: (action: ClubMemberMenuAction, menuButton: HTMLButtonElement | null) => void;
}

export interface ClubMemberAlertProps {
  isOpen: boolean;
  nickname: string;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
}

export interface RemovedMemberSectionProps {
  removedMemberList: RemovedMemberResponse[];
  isClubClosed: boolean;
  releasingRemovedMemberId: number | null;
  onRelease: RemovedMemberReleaseHandler;
}

export interface RemovedMemberRowProps {
  removedMember: RemovedMemberResponse;
  isReleaseVisible: boolean;
  isReleasing: boolean;
  isReleaseDisabled: boolean;
  onRelease: RemovedMemberReleaseHandler;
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
