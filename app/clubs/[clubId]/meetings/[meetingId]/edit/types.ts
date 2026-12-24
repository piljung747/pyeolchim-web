import type { VoteCandidateRouteParams } from '@/constants/routes';

export interface MeetingUpdateContentProps {
  clubId: number;
  meetingId: number;
  voteCandidateParams: VoteCandidateRouteParams | null;
}

export interface MeetingCancelAlertProps {
  isOpen: boolean;
  meetingNo: number;
  rsvpCount: number;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}
