import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { requestByApi, type ClubTestAccount } from './club';
import { addMinutesToDtm, getKstNow, roundUpToTmStep } from './meeting';

export const VOTE_API_PATH = {
  VOTES: (clubId: number) => `/v1/clubs/${clubId}/votes`,
  VOTE: (clubId: number, voteId: number) => `/v1/clubs/${clubId}/votes/${voteId}`,
  VOTE_CLOSE: (clubId: number, voteId: number) => `/v1/clubs/${clubId}/votes/${voteId}/close`,
  VOTE_CANDIDATES: (clubId: number, voteId: number) => `/v1/clubs/${clubId}/votes/${voteId}/candidates`,
  MY_BALLOT: (clubId: number, voteId: number, candidateId: number) =>
    `/v1/clubs/${clubId}/votes/${voteId}/candidates/${candidateId}/ballots/me`,
} as const;

export const VOTE_ROUTE = {
  VOTES: (clubId: number) => `/clubs/${clubId}/votes`,
  VOTE: (clubId: number, voteId: number) => `/clubs/${clubId}/votes/${voteId}`,
} as const;

const DAY_MINUTES = 24 * 60;
const DEFAULT_DEADLINE_DAYS = 7;

export interface VoteCandidateInput {
  bookTitle?: string;
  bookAuthor?: string;
  bookIsbn?: string;
  candidateText?: string;
}

export interface VoteInput {
  voteQuestion: string;
  voteType?: 'BOOK' | 'TEXT';
  candidateList?: readonly VoteCandidateInput[];
  candidateRegisterScope?: 'ALL_MEMBER' | 'MANAGER';
  multipleBallotEnabled?: boolean;
  // 서버는 30일 뒤까지 받는다
  deadlineDays?: number;
}

export interface RegisteredVote {
  voteId: number;
  voteDeadlineDtm: string;
}

interface E2eVoteResponse {
  candidateList: { candidateId: number; bookTitle: string | null; candidateText: string | null }[];
}

const toCandidateRequestBody = ({ bookTitle, bookAuthor, bookIsbn, candidateText }: VoteCandidateInput) => ({
  bookTitle: bookTitle ?? null,
  bookAuthor: bookAuthor ?? null,
  bookIsbn: bookIsbn ?? null,
  candidateText: candidateText ?? null,
});

export function buildVoteDeadlineDtm(days: number): string {
  return roundUpToTmStep(addMinutesToDtm(getKstNow(), days * DAY_MINUTES));
}

export async function registerVoteByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  {
    voteQuestion,
    voteType = 'BOOK',
    candidateList = [],
    candidateRegisterScope = 'ALL_MEMBER',
    multipleBallotEnabled = false,
    deadlineDays = DEFAULT_DEADLINE_DAYS,
  }: VoteInput
): Promise<RegisteredVote> {
  const voteDeadlineDtm = buildVoteDeadlineDtm(deadlineDays);
  const { voteId } = await requestByApi<{ voteId: number }>(apiPage, manager, 'POST', VOTE_API_PATH.VOTES(clubId), {
    voteRegisterReqId: randomUUID(),
    voteType,
    voteQuestion,
    candidateList: candidateList.map(toCandidateRequestBody),
    candidateRegisterScope,
    multipleBallotEnabled,
    voteDeadlineDtm,
  });
  return { voteId, voteDeadlineDtm };
}

export async function registerVoteCandidateByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  voteId: number,
  candidate: VoteCandidateInput
): Promise<void> {
  await requestByApi(apiPage, member, 'POST', VOTE_API_PATH.VOTE_CANDIDATES(clubId, voteId), {
    ...toCandidateRequestBody(candidate),
    recommendReason: null,
  });
}

export async function readCandidateIdByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  voteId: number,
  candidateName: string
): Promise<number> {
  const { candidateList } = await requestByApi<E2eVoteResponse>(
    apiPage,
    member,
    'GET',
    VOTE_API_PATH.VOTE(clubId, voteId)
  );
  const candidate = candidateList.find(({ bookTitle, candidateText }) => (bookTitle ?? candidateText) === candidateName);
  if (!candidate) throw new Error(`투표 ${voteId} 에 '${candidateName}' 후보가 없다`);
  return candidate.candidateId;
}

export async function updateMyBallotByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  voteId: number,
  candidateName: string
): Promise<void> {
  const candidateId = await readCandidateIdByApi(apiPage, member, clubId, voteId, candidateName);
  await requestByApi(apiPage, member, 'PUT', VOTE_API_PATH.MY_BALLOT(clubId, voteId, candidateId));
}

// 후보가 하나는 있어야 마감할 수 있다
export async function closeVoteByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  voteId: number
): Promise<void> {
  await requestByApi(apiPage, manager, 'POST', VOTE_API_PATH.VOTE_CLOSE(clubId, voteId));
}
