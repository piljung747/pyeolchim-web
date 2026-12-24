import {
  getDefaultVoteDeadlineDtm,
  toBookVoteCandidate,
  toTextVoteCandidate,
  type VoteFormValues,
} from '@/services/vote';
import { isBlankText } from '@/shared/lib/blank-text';
import { getKstNow } from '@/shared/lib/kst-dtm';

import type { VoteRegisterFormState } from '../types';

export const getInitialVoteRegisterFormState = (): VoteRegisterFormState => {
  const voteDeadlineDtm = getDefaultVoteDeadlineDtm(getKstNow());
  return {
    voteType: 'BOOK',
    voteQuestion: '',
    bookList: [],
    candidateTextList: [],
    candidateText: '',
    candidateRegisterScope: 'ALL_MEMBER',
    multipleBallotEnabled: false,
    deadlineDt: voteDeadlineDtm.slice(0, 10),
    deadlineTm: voteDeadlineDtm.slice(11, 16),
  };
};

export const toVoteFormValues = ({
  voteType,
  voteQuestion,
  bookList,
  candidateTextList,
  candidateRegisterScope,
  multipleBallotEnabled,
  deadlineDt,
  deadlineTm,
}: VoteRegisterFormState): VoteFormValues => ({
  voteType,
  voteQuestion,
  candidateList: voteType === 'BOOK' ? bookList.map(toBookVoteCandidate) : candidateTextList.map(toTextVoteCandidate),
  candidateRegisterScope,
  multipleBallotEnabled,
  voteDeadlineDtm: `${deadlineDt}T${deadlineTm}:00`,
});

export const isVoteRegisterFormChanged = (form: VoteRegisterFormState, initialForm: VoteRegisterFormState): boolean =>
  !isBlankText(form.voteQuestion) ||
  form.bookList.length > 0 ||
  form.candidateTextList.length > 0 ||
  !isBlankText(form.candidateText) ||
  form.voteType !== initialForm.voteType ||
  form.candidateRegisterScope !== initialForm.candidateRegisterScope ||
  form.multipleBallotEnabled !== initialForm.multipleBallotEnabled ||
  form.deadlineDt !== initialForm.deadlineDt ||
  form.deadlineTm !== initialForm.deadlineTm;
