export interface MeetingUpdateContentProps {
  clubId: number;
  meetingId: number;
}

export interface MeetingCancelAlertProps {
  isOpen: boolean;
  meetingNo: number;
  rsvpCount: number;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}
