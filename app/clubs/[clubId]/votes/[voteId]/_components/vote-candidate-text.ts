import { toMemberNickname } from '@/services/club';
import type { VoteCandidateResponse } from '@/services/vote';

import { VOTE_CANDIDATE_ROW_TEXT } from '../constants';

export const toVoteCandidateName = ({
  bookTitle,
  candidateText,
}: Pick<VoteCandidateResponse, 'bookTitle' | 'candidateText'>): string => bookTitle ?? candidateText ?? '';

export const toRecommendedText = ({ nickname }: Pick<VoteCandidateResponse, 'nickname'>): string =>
  VOTE_CANDIDATE_ROW_TEXT.RECOMMENDED(toMemberNickname(nickname));
