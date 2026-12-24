import type { VoteType } from '@/services/vote';

import type { VoteCandidateAction } from './types';

export const VOTE_ID = {
  CONTENT: 'vote-content',
  VOTE_CLOSE: 'vote-close',
  CANDIDATE_REGISTER: 'vote-candidate-register',
  BALLOT: (candidateId: number) => `vote-ballot-${candidateId}`,
  CANDIDATE_DELETE: (candidateId: number) => `vote-candidate-delete-${candidateId}`,
  TOP_CANDIDATE_NAME: (candidateId: number) => `vote-top-candidate-name-${candidateId}`,
  FORM_CANDIDATE_TEXT: 'vote-candidate-form-text',
  FORM_CANDIDATE_TEXT_MESSAGE: 'vote-candidate-form-text-message',
  FORM_RECOMMEND_REASON: 'vote-candidate-form-recommend-reason',
  FORM_RECOMMEND_REASON_MESSAGE: 'vote-candidate-form-recommend-reason-message',
  FORM_SUBMIT: 'vote-candidate-form-submit',
} as const;

export const VOTE_TEXT = {
  BACK: '투표 목록',
  OPEN_INFO: (voteTypeText: string, nickname: string, openDtText: string) =>
    `${voteTypeText} 투표 · ${nickname}님이 ${openDtText}에 엶`,
  DEADLINE: (voteDeadlineDtmText: string) => `마감 ${voteDeadlineDtmText}`,
  CLOSED_DTM: (voteCloseDtmText: string) => `${voteCloseDtmText} 마감`,
  VOTE_CLOSE: '지금 마감하기',
  SINGLE_BALLOT_GUIDE: '한 사람 1표, 마감 전까지 바꿀 수 있어요. 표 수는 투표한 뒤에 보여요',
  MULTIPLE_BALLOT_GUIDE: '여러 개 고를 수 있고, 마감 전까지 바꿀 수 있어요. 표 수는 투표한 뒤에 보여요',
  NO_BALLOT: '아무도 투표하지 않았어요',
  NO_CANDIDATE: '후보가 없어 투표를 닫았어요',
  CANDIDATE_EMPTY: '아직 후보가 없어요',
  CANDIDATE_EMPTY_GUIDE: {
    BOOK: '같이 읽고 싶은 책을 첫 후보로 올려 보세요',
    TEXT: '첫 후보를 올려 보세요',
  } satisfies Record<VoteType, string>,
  CANDIDATE_REGISTER: '후보 올리기',
  CANDIDATE_REGISTER_MANAGER_REQUIRED: '후보는 모임 관리자가 올려요',
} as const;

export const VOTE_CANDIDATE_ROW_TEXT = {
  RECOMMENDED: (nickname: string) => `${nickname}님 추천`,
  BALLOT_COUNT: (ballotCount: number) => `${ballotCount}표`,
  BALLOT_PERCENT: (ballotPercent: number) => `${ballotPercent}%`,
  BALLOT_UPDATE: '투표하기',
  VOTED: '투표함',
  CANDIDATE_DELETE: '내리기',
  ACTION_LABEL: (candidateName: string, actionText: string) => `${candidateName} ${actionText}`,
} as const;

export const VOTE_CANDIDATE_ACTION_DONE_TEXT: Readonly<Record<VoteCandidateAction, string>> = {
  updateBallot: '투표했어요',
  deleteBallot: '투표를 거뒀어요',
  deleteCandidate: '후보를 내렸어요',
};

export const VOTE_RESULT_TEXT = {
  TITLE: { BOOK: '가장 많이 받은 책', TEXT: '가장 많이 받은 후보' } satisfies Record<VoteType, string>,
  INFO: (ballotCountText: string, recommendedText: string) => `${ballotCountText} · ${recommendedText}`,
  MEETING_REGISTER_GUIDE: '모임 관리자는 이 책으로 바로 회차를 만들 수 있어요',
  MEETING_REGISTER: '이 책으로 회차 만들기',
} as const;

export const VOTE_CLOSE_ALERT_TEXT = {
  TITLE: '지금 마감할까요?',
  DESCRIPTION: (voterCount: number) =>
    `${voterCount}명이 투표했어요. 마감하면 더는 투표할 수 없고\n결과가 모임원에게 알려져요.`,
  CONFIRM: '마감하기',
  CLOSED: '투표를 마감했어요',
} as const;

export const VOTE_CANDIDATE_REGISTER_DIALOG_TEXT = {
  TITLE: { BOOK: '후보 책 올리기', TEXT: '후보 올리기' } satisfies Record<VoteType, string>,
  CLOSE: '닫기',
  QUERY_PLACEHOLDER: '제목이나 저자를 입력해 주세요',
  BOOK_COUNT: (bookCount: number) => `검색 결과 ${bookCount.toLocaleString('ko-KR')}개`,
  MANUAL_AUTHOR_HELP: '표지는 빈 칸으로 보여요',
  SELECTED_BOOK: '고른 책',
  CANDIDATE_TEXT_LABEL: '후보',
  CANDIDATE_TEXT_PLACEHOLDER: '예: 합정역 카페 ○○ 2층',
  RECOMMEND_REASON_LABEL: '추천 이유 (선택)',
  RECOMMEND_REASON_PLACEHOLDER: {
    BOOK: '이 책을 같이 읽고 싶은 이유',
    TEXT: '이 후보를 올리는 이유',
  } satisfies Record<VoteType, string>,
  RECOMMEND_REASON_LENGTH: (length: number, maxLength: number) => `${length} / ${maxLength}`,
  CANCEL: '취소',
  SUBMIT: '후보로 올리기',
  REGISTERED: '후보에 올렸어요',
} as const;
