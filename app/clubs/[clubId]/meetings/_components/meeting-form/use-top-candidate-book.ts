import { useState } from 'react';

import type { VoteCandidateRouteParams } from '@/constants/routes';
import { useVote } from '@/hooks/queries/vote/use-vote-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import { isVoteNotFoundError, type VoteResponse } from '@/services/vote';

import type { TopCandidateBook } from './types';

const toTopCandidateBook = (
  { voteQuestion, topCandidateIdList, candidateList }: VoteResponse,
  candidateId: number
): TopCandidateBook | null => {
  const candidate = topCandidateIdList.includes(candidateId)
    ? candidateList.find((voteCandidate) => voteCandidate.candidateId === candidateId)
    : undefined;
  if (candidate === undefined || candidate.bookTitle === null) return null;
  const { bookTitle, bookAuthor, bookIsbn, bookCoverUri } = candidate;
  return {
    voteQuestion,
    book: { bookTitle, bookAuthor, bookIsbn, bookCoverUri, publisherName: null, publishYear: null },
  };
};

// 처음 책을 한 번 정하면 투표를 더 받지 않아, 고치던 폼과 안내 줄이 재조회로 바뀌지 않는다
export const useTopCandidateBook = (
  clubId: number,
  voteCandidateParams: VoteCandidateRouteParams | null,
  { enabled }: { enabled: boolean }
) => {
  const [settled, setSettled] = useState<{ topCandidateBook: TopCandidateBook | null } | null>(
    voteCandidateParams === null ? { topCandidateBook: null } : null
  );
  const isVoteNeeded = enabled && voteCandidateParams !== null && settled === null;
  const { data: vote, error, errorUpdatedAt, isStale, isFetching } = useVote(clubId, voteCandidateParams?.voteId ?? 0, {
    enabled: isVoteNeeded,
  });
  const isClubMemberRequired = isVoteNeeded && isClubMemberRequiredError(error);

  if (isVoteNeeded && !isClubMemberRequired && !(isStale && isFetching)) {
    if (isVoteNotFoundError(error)) setSettled({ topCandidateBook: null });
    else if (vote !== undefined) {
      setSettled({ topCandidateBook: toTopCandidateBook(vote, voteCandidateParams.candidateId) });
    }
  }

  const isFailed = isVoteNeeded && error !== null && vote === undefined && !isVoteNotFoundError(error);
  return {
    topCandidateBook: settled?.topCandidateBook ?? null,
    isReady: settled !== null,
    isClubMemberRequired,
    isFailed,
    failedDtm: isFailed && !isClubMemberRequired && !isUnauthorizedError(error) ? errorUpdatedAt : 0,
  };
};
