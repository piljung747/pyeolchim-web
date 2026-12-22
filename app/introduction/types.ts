import type { ClubIntroductionResponse, ClubType, JoinAvailability, ReadBookResponse } from '@/services/club';

export interface ClubIntroductionContentProps {
  clubId: number;
  hasSessionMarker: boolean;
  hasOpenJoinRequestParam: boolean;
}

export interface JoinRequestBoxProps {
  clubType: ClubType;
  memberCount: number;
  maxMemberCount: number;
  joinAvailability: JoinAvailability;
  onJoinRequest: () => void;
  onJoinRequestCancel: () => void;
  onShare: () => void;
}

export interface ClubIntroductionViewProps
  extends Pick<JoinRequestBoxProps, 'onJoinRequest' | 'onJoinRequestCancel' | 'onShare'> {
  clubIntroduction: ClubIntroductionResponse;
}

export interface ReadBookListProps {
  readBookList: ReadBookResponse[];
}
