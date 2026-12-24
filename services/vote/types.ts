// 필드명은 서버 JSON 키 그대로라 임의로 개명하지 않는다
export type VoteType = 'BOOK' | 'TEXT';

export type VoteStat = 'OPEN' | 'CLOSED';

export type VoteResultType = 'NO_CANDIDATE' | 'NO_BALLOT' | 'TOP_CANDIDATE';

export type CandidateRegisterScope = 'ALL_MEMBER' | 'MANAGER';

export type VoteRegisterAvailability =
  | 'AVAILABLE'
  | 'OPEN_VOTE_COUNT_EXCEEDED'
  | 'CLUB_MANAGER_REQUIRED'
  | 'CLUB_CLOSED';

export type CandidateRegisterAvailability =
  | 'AVAILABLE'
  | 'CLUB_MANAGER_REQUIRED'
  | 'VOTE_CANDIDATE_COUNT_EXCEEDED'
  | 'VOTE_CLOSED';

export interface VoteItemResponse {
  voteId: number;
  voteType: VoteType;
  voteQuestion: string;
  voteStat: VoteStat;
  voteDeadlineDtm: string;
  // 실제로 마감된 일시다. OPEN 이면 null 이다
  voteCloseDtm: string | null;
  memberCount: number;
  voterCount: number;
  voted: boolean;
}

export interface VoteListResponse {
  // 이어 읽는 응답에도 온다
  openVoteList: VoteItemResponse[];
  closedVoteList: VoteItemResponse[];
  closedVoteCount: number;
  hasNext: boolean;
  voteRegisterAvailability: VoteRegisterAvailability;
}

export interface VoteCandidateResponse {
  candidateId: number;
  bookTitle: string | null;
  bookAuthor: string | null;
  bookIsbn: string | null;
  bookCoverUri: string | null;
  candidateText: string | null;
  nickname: string | null;
  recommendReason: string | null;
  myself: boolean;
  voted: boolean;
  // 볼 수 없으면 null 이고 0표는 0 이다
  ballotCount: number | null;
  deletable: boolean;
}

export interface VoteResponse extends VoteItemResponse {
  nickname: string | null;
  voteOpenDtm: string;
  multipleBallotEnabled: boolean;
  candidateList: VoteCandidateResponse[];
  candidateRegisterAvailability: CandidateRegisterAvailability;
  voteClosable: boolean;
  // OPEN 이면 null 이다
  voteResultType: VoteResultType | null;
  topCandidateIdList: number[];
  topBallotCount: number | null;
  // 보는 사람의 역할과 관계없는 값이다
  meetingRegisterable: boolean;
  preparingMeetingId: number | null;
}

export interface VoteCandidateRequest {
  bookTitle: string | null;
  bookAuthor: string | null;
  bookIsbn: string | null;
  candidateText: string | null;
}

export interface VoteRegisterRequest {
  voteRegisterReqId: string;
  voteType: VoteType;
  voteQuestion: string;
  candidateList: VoteCandidateRequest[];
  candidateRegisterScope: CandidateRegisterScope;
  multipleBallotEnabled: boolean;
  voteDeadlineDtm: string;
}

export interface VoteCandidateRegisterRequest extends VoteCandidateRequest {
  recommendReason: string | null;
}

export interface VoteRegisterResponse {
  voteId: number;
}

export interface VoteCandidateRegisterResponse {
  candidateId: number;
}

export interface VoteCandidateBallotResponse {
  candidateId: number;
  voted: boolean;
  ballotCount: number | null;
  deletable: boolean;
}

export interface BallotUpdateResponse {
  memberCount: number;
  voterCount: number;
  voted: boolean;
  candidateBallotList: VoteCandidateBallotResponse[];
}
