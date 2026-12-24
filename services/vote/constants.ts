import { CLUB_CLOSED_MESSAGE, CLUB_ERROR_CODE } from '@/services/club';

import type { VoteStat, VoteType } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const VOTE_API = {
  VOTES: (clubId: number) => `/v1/clubs/${clubId}/votes`,
  VOTE: (clubId: number, voteId: number) => `/v1/clubs/${clubId}/votes/${voteId}`,
  VOTE_CLOSE: (clubId: number, voteId: number) => `/v1/clubs/${clubId}/votes/${voteId}/close`,
  VOTE_CANDIDATES: (clubId: number, voteId: number) => `/v1/clubs/${clubId}/votes/${voteId}/candidates`,
  VOTE_CANDIDATE: (clubId: number, voteId: number, candidateId: number) =>
    `/v1/clubs/${clubId}/votes/${voteId}/candidates/${candidateId}`,
  MY_BALLOT: (clubId: number, voteId: number, candidateId: number) =>
    `/v1/clubs/${clubId}/votes/${voteId}/candidates/${candidateId}/ballots/me`,
} as const;

export const MAX_OPEN_VOTE_COUNT = 5;
export const MAX_CANDIDATE_COUNT = 10;

export const VOTE_TYPE_TEXT: Readonly<Record<VoteType, string>> = {
  BOOK: '책',
  TEXT: '직접 쓰기',
};

export const VOTE_STAT_TEXT: Readonly<Record<VoteStat, string>> = {
  OPEN: '투표 중',
  CLOSED: '투표 마감',
};

export const OPEN_VOTE_COUNT_EXCEEDED_MESSAGE = `진행 중인 투표는 ${MAX_OPEN_VOTE_COUNT}개까지예요`;
export const VOTE_CANDIDATE_EMPTY_MESSAGE = '후보가 있어야 마감할 수 있어요';

export const VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE: Readonly<Record<VoteType, string>> = {
  BOOK: `후보는 ${MAX_CANDIDATE_COUNT}권까지예요`,
  TEXT: `후보는 ${MAX_CANDIDATE_COUNT}개까지예요`,
};

export const VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE: Readonly<Record<VoteType, string>> = {
  BOOK: '이미 후보에 있는 책이에요',
  TEXT: '이미 후보에 있어요',
};

const getVoteTypeErrorMessage = (voteType: VoteType): Readonly<Partial<Record<string, string>>> => ({
  [CLUB_ERROR_CODE.CLUB_CLOSED]: CLUB_CLOSED_MESSAGE,
  [CLUB_ERROR_CODE.VOTE_CANDIDATE_NOT_FOUND]: '내려간 후보예요',
  [CLUB_ERROR_CODE.VOTE_CLOSED]: '투표가 마감됐어요',
  [CLUB_ERROR_CODE.OPEN_VOTE_COUNT_EXCEEDED]: OPEN_VOTE_COUNT_EXCEEDED_MESSAGE,
  [CLUB_ERROR_CODE.VOTE_CANDIDATE_COUNT_EXCEEDED]: VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE[voteType],
  [CLUB_ERROR_CODE.VOTE_CANDIDATE_ALREADY_EXISTS]: VOTE_CANDIDATE_ALREADY_EXISTS_MESSAGE[voteType],
  [CLUB_ERROR_CODE.VOTE_CANDIDATE_BALLOT_EXISTS]: '표를 받은 후보는 내릴 수 없어요',
  [CLUB_ERROR_CODE.VOTE_CANDIDATE_EMPTY]: VOTE_CANDIDATE_EMPTY_MESSAGE,
});

export const VOTE_ERROR_MESSAGE: Readonly<Record<VoteType, Readonly<Partial<Record<string, string>>>>> = {
  BOOK: getVoteTypeErrorMessage('BOOK'),
  TEXT: getVoteTypeErrorMessage('TEXT'),
};

export const VOTE_FIELD_ERROR_MESSAGE = {
  VOTE_QUESTION_REQUIRED: '질문을 적어 주세요',
  VOTE_DEADLINE_TOO_EARLY: '지금부터 1시간 뒤로 정해 주세요',
  VOTE_DEADLINE_TOO_LATE: '30일 안으로 정해 주세요',
} as const;

export type VoteFieldErrorKey = 'voteQuestion' | 'voteDeadlineDtm';

export type VoteFieldErrorMessages = Partial<Record<VoteFieldErrorKey, string>>;
