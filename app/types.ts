import type { RefObject } from 'react';

import type { MyRsvpMutationOptions } from '@/hooks/queries/club/use-meeting-queries';
import type { ClubSearchItemResponse, MyClubResponse, MyMeetingListResponse, MyMeetingResponse } from '@/services/club';

export type UpcomingMeetingViewType = 'list' | 'calendar';

export interface Faq {
  question: string;
  answer: string;
}

export interface HomeViewProps {
  myClubList: MyClubResponse[] | undefined;
  myMeetings: MyMeetingListResponse | undefined;
  recommendedClubList: ClubSearchItemResponse[] | undefined;
  isFailed: boolean;
  myRsvpMutationOptions: MyRsvpMutationOptions;
  onRetry: () => void;
  onInviteCodeJoinClick: () => void;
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
  titleRef: RefObject<HTMLHeadingElement | null>;
}

export interface UpcomingMeetingViewTypeGroupProps {
  value: UpcomingMeetingViewType;
  onValueChange: (value: UpcomingMeetingViewType) => void;
}

export interface UpcomingMeetingCalendarProps {
  meetingList: MyMeetingResponse[];
}

export interface UpcomingMeetingCardProps {
  meeting: MyMeetingResponse;
}

export interface UpcomingMeetingRowProps {
  meeting: MyMeetingResponse;
}

export interface MyClubSectionProps {
  myClubList: MyClubResponse[];
}

export interface RecommendedClubSectionProps {
  clubList: ClubSearchItemResponse[];
}

export interface HomeClubCardProps {
  myClub: MyClubResponse;
}

export interface FaqItemProps {
  faq: Faq;
  isInitiallyOpen: boolean;
}

export interface NotFoundViewProps {
  title?: string;
  action?: { label: string; href: string };
}
