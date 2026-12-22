import type { ReactNode } from 'react';

import type { MyRsvpMutationOptions } from '@/hooks/queries/club/use-meeting-queries';
import type {
  ClubHomeMemberResponse,
  ClubHomeResponse,
  ClubImage,
  ClubResponse,
  MyMeetingResponse,
} from '@/services/club';

export type ClubTab = 'home' | 'meetings' | 'members';

export interface ClubHomeContentProps {
  clubId: number;
}

export interface ClubHomeViewProps {
  club: ClubResponse;
  clubHome: ClubHomeResponse;
  myRsvpMutationOptions: MyRsvpMutationOptions;
}

export interface ClubHomeNextMeetingCardProps {
  nextMeeting: MyMeetingResponse;
  myRsvpMutationOptions: MyRsvpMutationOptions;
}

export interface ClubMemberSectionProps {
  memberCount: number;
  memberList: ClubHomeMemberResponse[];
}

export interface ClubCoverImageProps {
  coverImage: ClubImage;
}

export interface ClubHeaderProps {
  club: ClubResponse;
  selectedTab: ClubTab;
  onInviteClick?: () => void;
}

export interface ClubTabsProps {
  clubId: number;
  selectedTab: ClubTab;
  isManager: boolean;
}

export interface ClubFrameMobileHeaderProps {
  clubId: number;
}

export interface ClubFrameProps {
  clubId: number;
  // 기본은 회차다. 모임 홈('home')은 머리 위에 커버 이미지를 두고, 불러오는 중과 실패를 스피너·토스트가 아니라 본문 자리에 보인다
  selectedTab?: ClubTab;
  // 만들기·수정 화면이 준다. 모임 관리자가 아니면 본문 대신 권한 없음 화면을 그린다
  isClubManagerRequired?: boolean;
  // 회차 상세가 준다. 768 미만에서 모임 머리·탭 줄과 본문 바깥 여백을 빼고 상세가 자기 상단 바를 그린다
  isClubHeaderMobileHidden?: boolean;
  // 머리의 [초대하기] 와 같은 공유 팝업을 본문에서도 열 수 있게 여는 함수를 함께 넘긴다
  children: (club: ClubResponse, openInviteShareDialog: () => void) => ReactNode;
}

export interface InviteDialogsProps {
  clubId: number;
  isInviteShareDialogOpen: boolean;
  onInviteShareDialogClose: () => void;
}

export interface InviteShareDialogProps {
  clubId: number;
  onInviteCodeManageClick: () => void;
  onClose: () => void;
}

export interface InviteCodeManageDialogProps {
  clubId: number;
  onClose: () => void;
}

export interface InviteCodeRowProps {
  inviteCode: string;
  info: string;
  isEnded?: boolean;
  onCopy?: () => void;
  onCancel?: () => void;
  isCancelPending?: boolean;
}
