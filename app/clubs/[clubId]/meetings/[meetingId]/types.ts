import type { MouseEvent, ReactNode } from 'react';

import type { useDeletePreparingMeeting } from '@/hooks/queries/club/use-meeting-queries';
import type {
  ClubType,
  MeetingResponse,
  MeetingStat,
  MemberRsvpResponse,
  ReminderAvailability,
  RsvpOption,
} from '@/services/club';
import type { RecordItemResponse, RecordListResponse } from '@/services/record';

export interface MeetingContentProps {
  clubId: number;
  meetingId: number;
}

// 기록 조회는 회차 조회와 따로 실패한다. 받지 못했으면 records 가 null 이다
export interface MeetingRecordsProps {
  records: RecordListResponse | null;
  isRecordsPending: boolean;
  onRecordsRetry: () => void;
}

export interface MeetingRecordsContentProps extends Omit<MeetingViewProps, keyof MeetingRecordsProps> {
  onMeetingRefetch: () => void;
}

export interface RecordSectionProps extends MeetingRecordsProps {
  clubId: number;
  meetingId: number;
  isCancelled: boolean;
  variant: MeetingLayoutVariant;
  className?: string;
}

export interface MeetingPhotoBoxProps {
  clubId: number;
  meetingId: number;
  photoCount: number;
  className?: string;
}

export interface RecordCardProps {
  clubId: number;
  recordItem: RecordItemResponse;
  variant: MeetingLayoutVariant;
}

export interface MeetingViewProps extends MeetingRecordsProps {
  clubId: number;
  clubName: string;
  clubType: ClubType;
  meeting: MeetingResponse;
  // meeting.bookTitle 과 같은 값이다. 준비 중 회차의 null 은 content 가 거른다
  bookTitle: string;
  isClubManager: boolean;
  isClubClosed: boolean;
  // 온라인 회차가 시작 30분 전에 들어섰는지다. 한국 시각 '지금' 으로 content 가 판정한다
  isOnlineJoinable: boolean;
  isMyRsvpPending: boolean;
  isMemberRsvpPending: boolean;
  isReminderPending: boolean;
  onKakaoShare: () => void;
  onMyRsvpUpdate: (rsvpStat: RsvpOption['value']) => void;
  onMemberRsvpUpdate: MemberRsvpUpdateHandler;
  onReminderSend: () => void;
}

export interface PreparingMeetingViewProps {
  clubName: string;
  meeting: MeetingResponse;
  isClubManager: boolean;
  isClubClosed: boolean;
  // 책 알림이 나가는 시작 7일 전에 들어섰는지다
  isBookNeededSoon: boolean;
  deleteMutation: ReturnType<typeof useDeletePreparingMeeting>;
  isLeavingToClubHome: boolean;
  onForbidden: () => void;
  onClubClosed: () => void;
}

export interface PreparingMeetingPanelProps {
  meetingUpdateHref: string;
  isBookNeededSoon: boolean;
  onDeleteClick: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

export interface PreparingBookCoverProps {
  className?: string;
}

// onUpdated 는 명단을 다시 받은 뒤에 불린다
export type MemberRsvpUpdateHandler = (
  memberRsvp: MemberRsvpResponse,
  rsvpStat: RsvpOption['value'],
  onUpdated: () => void
) => void;

export interface MeetingInfoRow {
  label: string;
  value: ReactNode;
}

export interface MeetingHeaderProps {
  meetingStat: MeetingStat;
  meetingNo: number;
  bookTitle: string;
  bookCoverUri: string | null;
  bookAuthorText: string | null;
  infoRowList: MeetingInfoRow[];
  variant: MeetingLayoutVariant;
}

export type MeetingLayoutVariant = 'web' | 'mobile';

export interface MeetingNoticeProps {
  notice: string;
  variant: MeetingLayoutVariant;
}

export interface MeetingCancelledBannerProps {
  cancelDtm: string | null;
  variant: MeetingLayoutVariant;
}

export interface MyRsvpProps {
  rsvpText: string | null;
  reflectionMessage?: string;
  optionList: RsvpOption[];
  disabled: boolean;
  isPending: boolean;
  onSelect: (rsvpStat: RsvpOption['value']) => void;
}

export interface MeetingBottomBarProps {
  label?: string;
  children: ReactNode;
}

export interface RsvpBottomBarProps extends Omit<MyRsvpProps, 'reflectionMessage'> {
  rsvpMessage: string | null;
}

export interface ReminderProps {
  reminderAvailability: ReminderAvailability | null;
  isReminderPending: boolean;
  onReminderSend: () => void;
}

export interface ReminderButtonProps {
  reminderAvailability: ReminderAvailability;
  isPending: boolean;
  onSend: () => void;
  onFocusFallback: () => void;
}

export interface MemberRsvpSectionProps extends ReminderProps {
  attendeeCount: number;
  memberRsvpList: MemberRsvpResponse[];
  isMeetingFull: boolean;
  isMemberRsvpUpdatable: boolean;
  isMemberRsvpPending: boolean;
  onMemberRsvpUpdate: MemberRsvpUpdateHandler;
  className?: string;
}

export interface MemberAvatarListProps {
  label: string;
  memberRsvpList: MemberRsvpResponse[];
}

export interface MemberRsvpRowProps {
  memberRsvp: MemberRsvpResponse;
  isMeetingFull: boolean;
  isOpen: boolean;
  isPending: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (rsvpStat: RsvpOption['value']) => void;
}

export interface AttendeeMobileAvatarListProps {
  attendeeCount: number;
  waitingCount: number;
  memberRsvpList: MemberRsvpResponse[];
  isStarted: boolean;
}

export interface MeetingSidePanelProps {
  myRsvpProps: MyRsvpProps;
  rsvpMessage: string | null;
  attendeeCountText: string;
  // 후기를 쓸 수 없으면 null 이다
  reflectionRegisterHref: string | null;
  // 시작한 회차가 아니면 null 이다
  meetingNoteHref: string | null;
  // 아래 둘은 모임 관리자에게만 준다. 시작한 회차에는 수정 주소가 없다
  meetingUpdateHref: string | null;
  onKakaoShare?: () => void;
  className?: string;
}

export interface MeetingMobileHeaderProps extends Partial<ReminderProps> {
  clubName: string;
  backHref: string;
  // 아래 둘은 모임 관리자이고 준비 중이거나 취소된 회차가 아닐 때만 준다. 시작한 회차에는 수정 주소가 없다
  meetingUpdateHref?: string | null;
  onKakaoShare?: () => void;
}
