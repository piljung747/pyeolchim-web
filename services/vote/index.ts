import { z } from 'zod';

import {
  CLUB_ERROR_CODE,
  getErrorCode,
  isAnnouncementRegisterRejectedError,
  toDtTextWithYear,
  toTmText,
  type BookItemResponse,
} from '@/services/club';
import { httpClient, type ApiResponse } from '@/shared/api';
import { trimText } from '@/shared/lib/blank-text';

import { VOTE_API, VOTE_ERROR_MESSAGE, type VoteFieldErrorKey, type VoteFieldErrorMessages } from './constants';
import type {
  BallotUpdateResponse,
  VoteCandidateRegisterRequest,
  VoteCandidateRegisterResponse,
  VoteCandidateRequest,
  VoteCandidateResponse,
  VoteItemResponse,
  VoteListResponse,
  VoteRegisterRequest,
  VoteRegisterResponse,
  VoteResponse,
  VoteType,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';

// 봉투는 여기서 벗긴다. 훅과 화면은 data 만 본다
export const getVotes = async (clubId: number, lastVoteId?: number): Promise<VoteListResponse> => {
  const response = await httpClient.get<ApiResponse<VoteListResponse>>(VOTE_API.VOTES(clubId), {
    params: { lastVoteId },
  });
  return response.data;
};

export const registerVote = async (clubId: number, body: VoteRegisterRequest): Promise<VoteRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<VoteRegisterResponse>>(VOTE_API.VOTES(clubId), body);
  return response.data;
};

export const getVote = async (clubId: number, voteId: number): Promise<VoteResponse> => {
  const response = await httpClient.get<ApiResponse<VoteResponse>>(VOTE_API.VOTE(clubId, voteId));
  return response.data;
};

export const closeVote = async (clubId: number, voteId: number): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(VOTE_API.VOTE_CLOSE(clubId, voteId));
};

export const registerVoteCandidate = async (
  clubId: number,
  voteId: number,
  body: VoteCandidateRegisterRequest
): Promise<VoteCandidateRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<VoteCandidateRegisterResponse>>(
    VOTE_API.VOTE_CANDIDATES(clubId, voteId),
    body
  );
  return response.data;
};

export const deleteVoteCandidate = async (clubId: number, voteId: number, candidateId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(VOTE_API.VOTE_CANDIDATE(clubId, voteId, candidateId));
};

export const updateMyBallot = async (
  clubId: number,
  voteId: number,
  candidateId: number
): Promise<BallotUpdateResponse> => {
  const response = await httpClient.put<ApiResponse<BallotUpdateResponse>>(
    VOTE_API.MY_BALLOT(clubId, voteId, candidateId)
  );
  return response.data;
};

export const deleteMyBallot = async (
  clubId: number,
  voteId: number,
  candidateId: number
): Promise<BallotUpdateResponse> => {
  const response = await httpClient.delete<ApiResponse<BallotUpdateResponse>>(
    VOTE_API.MY_BALLOT(clubId, voteId, candidateId)
  );
  return response.data;
};

export const isVoteNotFoundError = (error: unknown): boolean => getErrorCode(error) === CLUB_ERROR_CODE.VOTE_NOT_FOUND;

export const isVoteCandidateNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.VOTE_CANDIDATE_NOT_FOUND;

export const isVoteClosedError = (error: unknown): boolean => getErrorCode(error) === CLUB_ERROR_CODE.VOTE_CLOSED;

export const isVoteCandidateCountExceededError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.VOTE_CANDIDATE_COUNT_EXCEEDED;

export const isVoteCandidateAlreadyExistsError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.VOTE_CANDIDATE_ALREADY_EXISTS;

export const isVoteCandidateEmptyError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.VOTE_CANDIDATE_EMPTY;

const VOTE_CHANGED_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.VOTE_NOT_FOUND,
  CLUB_ERROR_CODE.VOTE_CANDIDATE_NOT_FOUND,
  CLUB_ERROR_CODE.VOTE_CLOSED,
  CLUB_ERROR_CODE.OPEN_VOTE_COUNT_EXCEEDED,
  CLUB_ERROR_CODE.VOTE_CANDIDATE_COUNT_EXCEEDED,
  CLUB_ERROR_CODE.VOTE_CANDIDATE_ALREADY_EXISTS,
  CLUB_ERROR_CODE.VOTE_CANDIDATE_BALLOT_EXISTS,
  CLUB_ERROR_CODE.VOTE_CANDIDATE_EMPTY,
];

// 화면이 갖고 있던 투표가 그새 바뀌어 거부된 것이다
export const isVoteChangedError = (error: unknown): boolean => {
  const code = getErrorCode(error);
  return code !== null && VOTE_CHANGED_ERROR_CODE_LIST.includes(code);
};

export const isVoteRegisterRejectedError = (error: unknown): boolean => isAnnouncementRegisterRejectedError(error);

export const getVoteErrorMessage = (error: unknown, voteType: VoteType): string | null => {
  const code = getErrorCode(error);
  return code === null ? null : (VOTE_ERROR_MESSAGE[voteType][code] ?? null);
};

export const getVoteFieldErrorMessages = (error: unknown): VoteFieldErrorMessages => {
  const messages: VoteFieldErrorMessages = {};
  if (!(error instanceof z.ZodError)) return messages;
  for (const { path, message } of error.issues) {
    const key = path.join('.');
    if (key === 'voteQuestion' || key === 'voteDeadlineDtm') messages[key satisfies VoteFieldErrorKey] ??= message;
  }
  return messages;
};

// 출판사는 서버가 받지 않는다
export const toBookVoteCandidate = ({
  bookTitle,
  bookAuthor,
  bookIsbn,
}: Pick<BookItemResponse, 'bookTitle' | 'bookAuthor' | 'bookIsbn'>): VoteCandidateRequest => ({
  bookTitle,
  bookAuthor,
  bookIsbn,
  candidateText: null,
});

export const toTextVoteCandidate = (candidateText: string): VoteCandidateRequest => ({
  bookTitle: null,
  bookAuthor: null,
  bookIsbn: null,
  candidateText,
});

type VoteCandidateIdentity = Pick<VoteCandidateRequest, 'bookTitle' | 'bookIsbn' | 'candidateText'>;

const isSameText = (a: string | null, b: string | null): boolean => a !== null && b !== null && trimText(a) === trimText(b);

// 서버와 같은 규칙이다. 한쪽에만 ISBN 이 있어도 제목으로 견준다
export const isSameVoteCandidate = (a: VoteCandidateIdentity, b: VoteCandidateIdentity): boolean => {
  if (a.candidateText !== null || b.candidateText !== null) return isSameText(a.candidateText, b.candidateText);
  if (a.bookIsbn !== null && b.bookIsbn !== null) return a.bookIsbn === b.bookIsbn;
  return isSameText(a.bookTitle, b.bookTitle);
};

export const findMyVoteCandidate = (
  { candidateList }: Pick<VoteResponse, 'candidateList'>,
  candidate: VoteCandidateIdentity
): VoteCandidateResponse | undefined =>
  candidateList.find((voteCandidate) => voteCandidate.myself && isSameVoteCandidate(voteCandidate, candidate));

// 투표하기 응답에는 표지와 닉네임이 없어 갖고 있던 후보에 표만 옮겨 적는다
export const mergeBallotUpdate = (
  vote: VoteResponse,
  { candidateBallotList, ...counts }: BallotUpdateResponse
): VoteResponse => {
  const candidateBallotById = new Map(
    candidateBallotList.map((candidateBallot) => [candidateBallot.candidateId, candidateBallot])
  );
  return {
    ...vote,
    ...counts,
    candidateList: vote.candidateList.map((candidate) => ({
      ...candidate,
      ...candidateBallotById.get(candidate.candidateId),
    })),
  };
};

export const hasSameCandidateIdList = (
  { candidateList }: Pick<VoteResponse, 'candidateList'>,
  { candidateBallotList }: Pick<BallotUpdateResponse, 'candidateBallotList'>
): boolean => {
  const candidateIdSet = new Set(candidateList.map(({ candidateId }) => candidateId));
  return (
    candidateIdSet.size === candidateBallotList.length &&
    candidateBallotList.every(({ candidateId }) => candidateIdSet.has(candidateId))
  );
};

// 투표한 사람 수가 분모라 여러 개 고르기에서는 합이 100 을 넘을 수 있다
export const getBallotPercent = (ballotCount: number, voterCount: number): number =>
  voterCount === 0 ? 0 : Math.round((ballotCount / voterCount) * 100);

export const toVoteDtmText = (dtm: string): string =>
  `${toDtTextWithYear(dtm, { hasDayOfWeek: true })} ${toTmText(dtm.slice(11, 16))}`;

export const toVoterCountText = ({
  memberCount,
  voterCount,
}: Pick<VoteItemResponse, 'memberCount' | 'voterCount'>): string => `${memberCount}명 중 ${voterCount}명 투표`;

// 모임 홈의 투표는 진행 중이라 마감된 일시가 없다
export const toVoteInfoText = ({
  voteDeadlineDtm,
  voteCloseDtm = null,
  ...counts
}: Pick<VoteItemResponse, 'voteDeadlineDtm' | 'memberCount' | 'voterCount'> &
  Partial<Pick<VoteItemResponse, 'voteCloseDtm'>>): string =>
  `마감 ${toVoteDtmText(voteCloseDtm ?? voteDeadlineDtm)} · ${toVoterCountText(counts)}`;
