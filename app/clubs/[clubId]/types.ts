import type { ReactNode } from 'react';

import type { MyRsvpMutationOptions } from '@/hooks/queries/club/use-meeting-queries';
import type { ChatUnreadCountResponse } from '@/services/chat';
import type {
  ClubHomeMemberResponse,
  ClubHomeResponse,
  ClubMemberRole,
  ClubResponse,
  MyMeetingResponse,
  NextClosingVoteResponse,
  PinnedAnnouncementResponse,
  RecentPhotoResponse,
  RecentRecordResponse,
} from '@/services/club';

export type ClubTab =
  | 'home'
  | 'meetings'
  | 'votes'
  | 'photos'
  | 'bookshelf'
  | 'chat'
  | 'manager-chat'
  | 'members'
  | 'announcements'
  | 'settings';

export interface ClubHomeContentProps {
  clubId: number;
}

export interface ClubHomeViewProps {
  club: ClubResponse;
  clubHome: ClubHomeResponse;
  chatUnreadCountList: readonly ChatUnreadCountResponse[];
  myRsvpMutationOptions: MyRsvpMutationOptions;
}

export interface ClubHomeNextMeetingCardProps {
  nextMeeting: MyMeetingResponse;
  myRsvpMutationOptions: MyRsvpMutationOptions;
}

export interface ManagerChatUnreadLinkProps {
  clubId: number;
  unreadCount: number;
  className?: string;
}

export interface OpenVoteSectionProps {
  clubId: number;
  openVoteCount: number;
  nextClosingVote: NextClosingVoteResponse | null;
}

export interface ClubHomeVoteCardProps {
  clubId: number;
  vote: NextClosingVoteResponse;
}

export interface PinnedAnnouncementCardProps {
  clubId: number;
  pinnedAnnouncement: PinnedAnnouncementResponse;
  className?: string;
}

export interface ClubMemberSectionProps {
  clubId: number;
  memberCount: number;
  memberList: ClubHomeMemberResponse[];
}

export interface PhotoThumbnailProps {
  previewFileId: string;
  // 누르는 칸은 버튼이 이름을 가지므로 주지 않는다
  alt?: string;
  isHidden?: boolean;
  // 비율과 반경은 쓰는 자리마다 다르다. 비율은 주지 않으면 정사각형이다
  className?: string;
}

export interface RecentPhotoSectionProps {
  clubId: number;
  recentPhotoList: RecentPhotoResponse[];
}

export interface RecentRecordSectionProps {
  clubId: number;
  isClubClosed: boolean;
  recentRecordList: RecentRecordResponse[];
}

export interface RecentRecordRowProps {
  clubId: number;
  recentRecord: RecentRecordResponse;
}

export interface ClubClosedBannerProps {
  clubCloseDt: string | null;
  className?: string;
}

export interface ClubCoverImageProps {
  club: ClubResponse;
  photoSelectable: boolean;
}

export interface ClubHeaderProps {
  club: ClubResponse;
  selectedTab: ClubTab;
  chatUnreadCountList: readonly ChatUnreadCountResponse[];
  onInviteClick?: () => void;
}

export interface ClubHeaderMenuProps {
  clubId: number;
}

export interface ClubTabsProps {
  club: ClubResponse;
  selectedTab: ClubTab;
  chatUnreadCountList: readonly ChatUnreadCountResponse[];
}

export interface ClubAlertFrameProps {
  isOpen: boolean;
  isPending: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
  overlayClassName?: string;
  children?: ReactNode;
}

export type FormCancelAlertProps = Pick<
  ClubAlertFrameProps,
  'isOpen' | 'isPending' | 'onClose' | 'onConfirm' | 'onFocusReturn'
>;

export interface RecordQuoteBoxProps {
  quoteText: string;
  quotePageNo: number | null;
  // 여러 사람의 구절을 모은 화면만 준다
  nickname?: string;
}

export interface ClubLeaveAlertProps {
  clubId: number;
  isOpen: boolean;
  onClose: () => void;
  onFocusReturn: () => void;
}

export interface ClubFrameMobileHeaderProps {
  clubId: number;
}

export interface ClubFrameProps {
  clubId: number;
  // 기본은 회차다. 모임 홈('home')은 머리 위에 커버 이미지를 두고, 불러오는 중과 실패를 스피너·토스트가 아니라 본문 자리에 보인다
  selectedTab?: ClubTab;
  // 모임 홈이 준다. 커버 이미지를 사진첩에서 고를 수 있는지다
  photoSelectable?: boolean;
  // 회차 만들기·수정과 모임 설정 화면이 준다. 모임 관리자가 아니면 본문 대신 권한 없음 화면을 그린다
  isClubManagerRequired?: boolean;
  // 768 미만에서 모임 머리·탭 줄과 본문 바깥 여백을 빼고 화면이 자기 상단 바를 그린다
  isClubHeaderMobileHidden?: boolean;
  // 기록 쓰기·고치기·상세가 준다. 모든 폭에서 모임 머리·탭 줄을 빼고 콘텐츠 열을 840 으로 좁힌다. 768 미만은 화면이 자기 상단 바와 여백을 그린다
  isClubHeaderHidden?: boolean;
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
  // 끝난 모임은 코드 기록만 볼 수 있다
  isClubClosed?: boolean;
  onClose: () => void;
  // 팝업이 닫힌 뒤에 불린다. 연 버튼으로 초점을 옮기는 화면만 준다
  onFocusReturn?: () => void;
}

export interface InviteCodeRowProps {
  inviteCode: string;
  info: string;
  isEnded?: boolean;
  onCopy?: () => void;
  onCancel?: () => void;
  isCancelPending?: boolean;
}
