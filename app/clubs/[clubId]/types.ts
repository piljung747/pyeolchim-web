import type { ClubResponse } from '@/services/club';

export interface ClubHomeContentProps {
  clubId: number;
}

export interface ClubHomeViewProps {
  club: ClubResponse;
}
