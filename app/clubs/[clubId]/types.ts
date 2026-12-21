import type { ClubResponse } from '@/services/club';

export interface ClubHomeContentProps {
  clubId: number;
}

export interface ClubHomeViewProps {
  club: ClubResponse;
  onInviteClick?: () => void;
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
