import { z } from 'zod';

import { ANNOUNCEMENT_FIELD_ERROR_MESSAGE, TIME_MINUTE_STEP } from '@/services/club';
import { trimText } from '@/shared/lib/blank-text';
import { addMinutesToDtm, getKstNow } from '@/shared/lib/kst-dtm';

import { MAX_CANDIDATE_COUNT, VOTE_FIELD_ERROR_MESSAGE } from './constants';

export const VOTE_QUESTION_MAX_LENGTH = 50;
export const CANDIDATE_TEXT_MAX_LENGTH = 40;
export const RECOMMEND_REASON_MAX_LENGTH = 100;

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const MIN_DEADLINE_MINUTES = MINUTES_PER_HOUR;
const MAX_DEADLINE_MINUTES = 30 * MINUTES_PER_DAY;
const DEFAULT_DEADLINE_MINUTES = 7 * MINUTES_PER_DAY;

export const getVoteDeadlineErrorMessage = (voteDeadlineDtm: string, now: string): string | null => {
  if (voteDeadlineDtm < addMinutesToDtm(now, MIN_DEADLINE_MINUTES)) {
    return VOTE_FIELD_ERROR_MESSAGE.VOTE_DEADLINE_TOO_EARLY;
  }
  if (voteDeadlineDtm > addMinutesToDtm(now, MAX_DEADLINE_MINUTES)) {
    return VOTE_FIELD_ERROR_MESSAGE.VOTE_DEADLINE_TOO_LATE;
  }
  return null;
};

export const getDefaultVoteDeadlineDtm = (now: string): string => {
  const defaultDtm = addMinutesToDtm(now, DEFAULT_DEADLINE_MINUTES);
  const minuteDtm = `${defaultDtm.slice(0, 17)}00`;
  const extraMinutes = Number(defaultDtm.slice(14, 16)) % TIME_MINUTE_STEP;
  if (extraMinutes === 0 && defaultDtm === minuteDtm) return defaultDtm;
  return addMinutesToDtm(minuteDtm, TIME_MINUTE_STEP - extraMinutes);
};

const trimmedOrNull = z
  .string()
  .nullable()
  .transform((value) => trimText(value ?? '') || null);

const voteCandidateFields = {
  bookTitle: trimmedOrNull,
  bookAuthor: trimmedOrNull,
  bookIsbn: z.string().nullable(),
  candidateText: trimmedOrNull.refine((value) => value === null || value.length <= CANDIDATE_TEXT_MAX_LENGTH),
};

const isCandidateFilled = ({ bookTitle, candidateText }: { bookTitle: string | null; candidateText: string | null }) =>
  bookTitle !== null || candidateText !== null;

export const voteCandidateSchema = z
  .object({
    ...voteCandidateFields,
    recommendReason: trimmedOrNull.refine((value) => value === null || value.length <= RECOMMEND_REASON_MAX_LENGTH),
  })
  .refine(isCandidateFilled);

export const voteSchema = z.object({
  voteType: z.enum(['BOOK', 'TEXT']),
  voteQuestion: z
    .string()
    .overwrite(trimText)
    .min(1, VOTE_FIELD_ERROR_MESSAGE.VOTE_QUESTION_REQUIRED)
    .max(
      VOTE_QUESTION_MAX_LENGTH,
      ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(VOTE_QUESTION_MAX_LENGTH)
    ),
  candidateList: z.array(z.object(voteCandidateFields).refine(isCandidateFilled)).max(MAX_CANDIDATE_COUNT),
  candidateRegisterScope: z.enum(['ALL_MEMBER', 'MANAGER']),
  multipleBallotEnabled: z.boolean(),
  voteDeadlineDtm: z.string().superRefine((value, ctx) => {
    const message = getVoteDeadlineErrorMessage(value, getKstNow());
    if (message !== null) ctx.addIssue({ code: 'custom', message });
  }),
});

export type VoteFormValues = z.input<typeof voteSchema>;
export type VoteCandidateFormValues = z.input<typeof voteCandidateSchema>;
