import type { VoteCandidateRouteParams } from '@/constants/routes';

export interface MeetingRegisterContentProps {
  clubId: number;
  voteCandidateParams: VoteCandidateRouteParams | null;
}
