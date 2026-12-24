import type { VoteCandidateRouteParams } from '@/constants/routes';
import { resolveRouteId } from '@/shared/lib/route-id';

type RawRouteParam = string | string[] | undefined;

const resolveQueryId = (rawId: RawRouteParam): number | null =>
  typeof rawId === 'string' ? resolveRouteId(rawId) : null;

export const resolveVoteCandidateRouteParams = (
  query: Record<string, RawRouteParam>
): VoteCandidateRouteParams | null => {
  const voteId = resolveQueryId(query.voteId);
  const candidateId = resolveQueryId(query.candidateId);
  return voteId === null || candidateId === null ? null : { voteId, candidateId };
};
