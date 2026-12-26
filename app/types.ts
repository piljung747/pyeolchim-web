import type { RefObject } from 'react';

import type { MyRsvpMutationOptions } from '@/hooks/queries/club/use-meeting-queries';
import type { ChatUnreadCountResponse } from '@/services/chat';
import type {
  ClubSearchItemResponse,
  ClubType,
  MyClubResponse,
  MyMeetingListResponse,
  MyMeetingResponse,
  MyPreparingMeetingResponse,
} from '@/services/club';
import type { ImportantServiceNotice } from '@/services/service-notice';

export type UpcomingMeetingViewType = 'list' | 'calendar';

export interface Faq {
  question: string;
  answer: string;
}

export interface ExampleClub {
  clubName: string;
  clubType: ClubType;
  defaultImageId: number;
  bookTitle: string;
  scheduleRegionText: string;
  memberCount: number;
  maxMemberCount: number;
}

export interface UsageStep {
  title: string;
  description: string;
}

export interface HomeViewProps {
  importantServiceNotice: ImportantServiceNotice | null;
  myClubList: MyClubResponse[] | undefined;
  chatUnreadCountList: ChatUnreadCountResponse[];
  myMeetings: MyMeetingListResponse | undefined;
  recommendedClubList: ClubSearchItemResponse[] | undefined;
  isFailed: boolean;
  myRsvpMutationOptions: MyRsvpMutationOptions;
  onServiceNoticeClose: (serviceNoticeId: number) => void;
  onRetry: () => void;
  onInviteCodeJoinClick: () => void;
}

export interface HomeBannerProps {
  titleRef?: RefObject<HTMLHeadingElement | null>;
}

export interface HomeEmptyProps {
  onInviteCodeJoinClick: () => void;
}

export interface RsvpTargetSectionProps {
  meetingList: MyMeetingResponse[];
  myRsvpMutationOptions: MyRsvpMutationOptions;
  focusFallbackRef: RefObject<HTMLElement | null>;
}

export interface RsvpTargetCardProps {
  meeting: MyMeetingResponse;
  myRsvpMutationOptions: MyRsvpMutationOptions;
  onRsvpSelect: () => void;
}

export interface UpcomingMeetingCardBodyProps {
  meeting: MyMeetingResponse;
  variant: 'rsvpTarget' | 'selectedDt';
}

export interface UpcomingMeetingSectionProps {
  meetingList: MyMeetingResponse[];
  preparingMeetingList: MyPreparingMeetingResponse[];
  titleRef: RefObject<HTMLHeadingElement | null>;
}

export interface UpcomingMeetingCalendarProps {
  meetingList: MyMeetingResponse[];
  preparingMeetingList: MyPreparingMeetingResponse[];
}

export interface UpcomingMeetingCardProps {
  meeting: MyMeetingResponse;
}

export interface PreparingMeetingCardProps {
  meeting: MyPreparingMeetingResponse;
}

export interface UpcomingMeetingRowProps {
  meeting: MyMeetingResponse;
}

export interface MyClubSectionProps {
  myClubList: MyClubResponse[];
  chatUnreadCountList: ChatUnreadCountResponse[];
}

export interface RecommendedClubSectionProps {
  clubList: ClubSearchItemResponse[];
}

export interface HomeClubCardProps {
  myClub: MyClubResponse;
  unreadCountList: readonly number[];
}

export interface ServiceNoticeBannerProps {
  importantServiceNotice: ImportantServiceNotice;
  onClose: () => void;
}

export interface ExampleClubCardProps {
  exampleClub: ExampleClub;
}

export interface FaqSectionProps {
  faqList: readonly Faq[];
}

export interface FaqItemProps {
  faq: Faq;
  isInitiallyOpen: boolean;
}

export interface FirstScreenContentProps {
  hasSessionMarker: boolean;
}

export interface NotFoundViewProps {
  title?: string;
  action?: { label: string; href: string };
}
