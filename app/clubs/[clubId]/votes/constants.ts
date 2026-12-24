import { MAX_CANDIDATE_COUNT, type CandidateRegisterScope, type VoteType } from '@/services/vote';

export const VOTES_ID = {
  REGISTER: 'vote-register',
  REGISTER_GUIDE: 'vote-register-guide',
  LIST: 'vote-list',
  ROW: (voteId: number) => `vote-row-${voteId}`,
} as const;

export const VOTES_TEXT = {
  OPEN_CHIP: (openVoteCount: number) => `진행 중 ${openVoteCount}`,
  CLOSED_CHIP: (closedVoteCount: number) => `끝난 투표 ${closedVoteCount}`,
  REGISTER: '투표 만들기',
  GUIDE: '투표는 모임 관리자가 만들어요. 마감되면 결과가 모임원에게 알려져요',
  MORE: '더 보기',
  EMPTY: '아직 투표가 없어요',
  EMPTY_MANAGER_GUIDE: '읽을 책이나 모임 장소를 투표로 정해 보세요',
  EMPTY_MEMBER_GUIDE: '투표가 열리면 알려 드릴게요',
  OPEN_EMPTY: '진행 중인 투표가 없어요',
  CLOSED_EMPTY: '아직 끝난 투표가 없어요',
  BALLOT_UPDATE: '투표하기',
  VOTED: '투표함',
  RESULT_SHOW: '결과 보기',
} as const;

export const VOTE_REGISTER_ID = {
  VOTE_TYPE_LABEL: 'vote-register-type-label',
  QUESTION: 'vote-register-question',
  QUESTION_MESSAGE: 'vote-register-question-message',
  CANDIDATE_LABEL: 'vote-register-candidate-label',
  CANDIDATE_TEXT: 'vote-register-candidate-text',
  CANDIDATE_MESSAGE: 'vote-register-candidate-message',
  CANDIDATE_REMOVE: (index: number) => `vote-register-candidate-remove-${index}`,
  BOOK_SEARCH: 'vote-register-book-search',
  SCOPE_LABEL: 'vote-register-scope-label',
  SCOPE: (candidateRegisterScope: CandidateRegisterScope) => `vote-register-scope-${candidateRegisterScope}`,
  MULTIPLE_BALLOT: 'vote-register-multiple-ballot',
  DEADLINE_LABEL: 'vote-register-deadline-label',
  DEADLINE_DT: 'vote-register-deadline-dt',
  DEADLINE_MESSAGE: 'vote-register-deadline-message',
  CANCEL: 'vote-register-cancel',
  SUBMIT: 'vote-register-submit',
} as const;

export const VOTE_REGISTER_DIALOG_TEXT = {
  TITLE: '투표 만들기',
  CLOSE: '닫기',
  VOTE_TYPE_LABEL: '종류',
  QUESTION_LABEL: '질문',
  QUESTION_PLACEHOLDER: {
    BOOK: '13회차 책 뭐 읽을까?',
    TEXT: '송년 번개 장소 어디로 할까요?',
  } satisfies Record<VoteType, string>,
  CANDIDATE_LABEL: {
    BOOK: `처음 후보 (선택, ${MAX_CANDIDATE_COUNT}권까지)`,
    TEXT: `처음 후보 (선택, ${MAX_CANDIDATE_COUNT}개까지)`,
  } satisfies Record<VoteType, string>,
  CANDIDATE_EMPTY: '아직 후보가 없어요',
  CANDIDATE_EMPTY_GUIDE: {
    BOOK: {
      ALL_MEMBER: '책 찾기로 넣거나, 비워 두고 열면 모임원이 후보를 올려요',
      MANAGER: '책 찾기로 넣거나, 비워 두고 연 뒤에 올릴 수 있어요',
    },
    TEXT: {
      ALL_MEMBER: '아래에 적어 넣거나, 비워 두고 열면 모임원이 후보를 올려요',
      MANAGER: '아래에 적어 넣거나, 비워 두고 연 뒤에 올릴 수 있어요',
    },
  } satisfies Record<VoteType, Record<CandidateRegisterScope, string>>,
  CANDIDATE_REMOVE: (candidateName: string) => `${candidateName} 빼기`,
  BOOK_SEARCH: '책 찾기',
  MANUAL_AUTHOR_HELP: '표지는 빈 칸으로 보여요',
  CANDIDATE_TEXT_PLACEHOLDER: '예: 합정역 카페 ○○ 2층',
  CANDIDATE_TEXT_ADD: '추가',
  SCOPE_LABEL: '후보는 누가 올리나요?',
  MULTIPLE_BALLOT: '여러 개 고를 수 있게',
  DEADLINE_LABEL: '마감',
  DEADLINE_DT: '날짜',
  DEADLINE_TM: '마감 시간',
  DEADLINE_GUIDE: '기본은 7일 뒤 같은 시간이에요. 30일 안으로 정해 주세요',
  NOTIFICATION_GUIDE: '투표를 열면 모임원에게 알림이 가요',
  CANCEL: '취소',
  SUBMIT: '투표 열기',
  REGISTERED: '투표를 열었어요',
} as const;

export const VOTE_TYPE_OPTION_LIST: readonly { value: VoteType; label: string }[] = [
  { value: 'BOOK', label: '책 고르기' },
  { value: 'TEXT', label: '직접 쓰기 (장소 · 날짜 등)' },
];

export const CANDIDATE_REGISTER_SCOPE_OPTION_LIST: readonly { value: CandidateRegisterScope; label: string }[] = [
  { value: 'ALL_MEMBER', label: '모임원 모두' },
  { value: 'MANAGER', label: '모임 관리자만' },
];

export const VOTE_REGISTER_CANCEL_ALERT_TEXT = {
  TITLE: '작성한 내용이 사라져요.',
  DESCRIPTION: '나갈까요?',
  CANCEL: '계속 쓰기',
  CONFIRM: '나가기',
} as const;
