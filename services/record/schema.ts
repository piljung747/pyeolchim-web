import { z } from 'zod';

import { trimText } from '@/shared/lib/blank-text';

import { RECORD_FIELD_ERROR_MESSAGE } from './constants';
import type { RecordType, RecordUpdateRequest } from './types';

export const PRESENTATION_TEXT_MAX_LENGTH = 5000;
export const REFLECTION_TEXT_MAX_LENGTH = 3000;
export const QUOTE_TEXT_MAX_LENGTH = 300;
export const QUOTE_PAGE_NO_MAX_LENGTH = 4;
export const RECORD_QUESTION_TEXT_MAX_LENGTH = 200;
export const MAX_RECORD_QUESTION_COUNT = 10;
export const RECORD_ANSWER_TEXT_MAX_LENGTH = 2000;
export const RECORD_COMMENT_TEXT_MAX_LENGTH = 500;
export const NOTE_SUMMARY_TEXT_MAX_LENGTH = 1000;

const QUOTE_PAGE_NO_PATTERN = new RegExp(`^([1-9]\\d{0,${QUOTE_PAGE_NO_MAX_LENGTH - 1}})?$`);

export const getRecordTextMaxLength = (recordType: RecordType): number =>
  recordType === 'PRESENTATION' ? PRESENTATION_TEXT_MAX_LENGTH : REFLECTION_TEXT_MAX_LENGTH;

// 글자 수는 서버와 같이 앞뒤 공백을 지운 값의 string.length 로 센다
const getTextSchema = (maxLength: number) =>
  z.string().overwrite(trimText).max(maxLength, RECORD_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(maxLength));

const getRequiredTextSchema = (maxLength: number) =>
  getTextSchema(maxLength).min(1, RECORD_FIELD_ERROR_MESSAGE.BLANK);

const recordQuestionSchema = z.object({
  questionId: z.number().nullable(),
  questionText: getRequiredTextSchema(RECORD_QUESTION_TEXT_MAX_LENGTH),
});

const presentationQuestionListSchema = z
  .array(recordQuestionSchema)
  .min(1, RECORD_FIELD_ERROR_MESSAGE.QUESTION_REQUIRED)
  .max(MAX_RECORD_QUESTION_COUNT, RECORD_FIELD_ERROR_MESSAGE.MAX_QUESTION_COUNT_EXCEEDED(MAX_RECORD_QUESTION_COUNT));

const reflectionQuestionListSchema = z.array(recordQuestionSchema).max(0);

// 빈 구절과 쪽수는 칸에서 빈 문자열이고 요청에서 null 이다. 칸마다 null 로 바꾸면 zod 가 다른 칸의 오류와 구절 규칙을 함께 내지 못해 마지막에 한 번에 바꾼다
export const getRecordSchema = (recordType: RecordType) =>
  z
    .object({
      recordText: getRequiredTextSchema(getRecordTextMaxLength(recordType)),
      quoteText: getTextSchema(QUOTE_TEXT_MAX_LENGTH),
      quotePageNo: z.string().regex(QUOTE_PAGE_NO_PATTERN),
      questionList: recordType === 'PRESENTATION' ? presentationQuestionListSchema : reflectionQuestionListSchema,
    })
    .superRefine(({ quoteText, quotePageNo }, ctx) => {
      if (quoteText === '' && quotePageNo !== '') {
        ctx.addIssue({ code: 'custom', path: ['quoteText'], message: RECORD_FIELD_ERROR_MESSAGE.QUOTE_TEXT_REQUIRED });
      }
    })
    .transform(
      ({ recordText, quoteText, quotePageNo, questionList }): RecordUpdateRequest => ({
        recordText,
        quoteText: quoteText === '' ? null : quoteText,
        quotePageNo: quotePageNo === '' ? null : Number(quotePageNo),
        questionList,
      })
    );

export type RecordFormValues = z.input<ReturnType<typeof getRecordSchema>>;

export const recordAnswerSchema = getRequiredTextSchema(RECORD_ANSWER_TEXT_MAX_LENGTH);

export const recordCommentSchema = getRequiredTextSchema(RECORD_COMMENT_TEXT_MAX_LENGTH);

// 빈 글은 정리를 지우는 요청이라 막지 않는다
export const noteSummarySchema = z.object({ summaryText: getTextSchema(NOTE_SUMMARY_TEXT_MAX_LENGTH) });

export type NoteSummaryFormValues = z.input<typeof noteSummarySchema>;
