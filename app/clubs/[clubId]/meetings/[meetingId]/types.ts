import type { ReactNode } from 'react';

import type { MeetingResponse, MeetingStat } from '@/services/club';

export interface MeetingContentProps {
  clubId: number;
  meetingId: number;
}

export interface MeetingViewProps {
  clubId: number;
  clubName: string;
  meeting: MeetingResponse;
  isClubManager: boolean;
  // 온라인 회차가 시작 30분 전에 들어섰는지다. 한국 시각 '지금' 으로 content 가 판정한다
  isOnlineJoinable: boolean;
  onKakaoShare: () => void;
}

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
}

export interface MeetingSectionProps {
  title: string;
  className?: string;
  children: ReactNode;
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

export interface MeetingSidePanelProps {
  attendeeCountText: string;
  // 둘 다 모임 관리자에게만 준다. 시작한 회차에는 수정 주소가 없다
  meetingUpdateHref: string | null;
  onKakaoShare?: () => void;
}

export interface MeetingMobileHeaderProps {
  clubName: string;
  backHref: string;
  // 아래 둘은 모임 관리자이고 취소되지 않은 회차에만 준다. 시작한 회차에는 수정 주소가 없다
  meetingUpdateHref: string | null;
  onKakaoShare?: () => void;
}
