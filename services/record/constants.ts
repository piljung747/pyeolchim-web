import { CLUB_CLOSED_MESSAGE, CLUB_ERROR_CODE } from '@/services/club';

import type { MyRecordType, RecordType } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const RECORD_API = {
  RECORDS: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/records`,
  RECORD: (clubId: number, recordId: number) => `/v1/clubs/${clubId}/records/${recordId}`,
  RECORD_ANSWERS: (clubId: number, recordId: number, questionId: number) =>
    `/v1/clubs/${clubId}/records/${recordId}/questions/${questionId}/answers`,
  RECORD_ANSWER: (clubId: number, recordId: number, answerId: number) =>
    `/v1/clubs/${clubId}/records/${recordId}/answers/${answerId}`,
  RECORD_COMMENTS: (clubId: number, recordId: number) => `/v1/clubs/${clubId}/records/${recordId}/comments`,
  RECORD_COMMENT: (clubId: number, recordId: number, commentId: number) =>
    `/v1/clubs/${clubId}/records/${recordId}/comments/${commentId}`,
  MEETING_NOTE: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/note`,
  MEETING_NOTE_SUMMARY: (clubId: number, meetingId: number) =>
    `/v1/clubs/${clubId}/meetings/${meetingId}/note/summary`,
  MY_RECORDS: '/v1/clubs/me/records',
  MY_RECORD_SUMMARY: '/v1/clubs/me/record-summary',
  READING_STATISTICS: '/v1/clubs/me/reading-statistics',
  BOOK_RECORD: (meetingId: number) => `/v1/clubs/me/meetings/${meetingId}/book-record`,
  LEFT_CLUB_RECORD: (recordId: number) => `/v1/clubs/me/records/${recordId}`,
} as const;

export const RECORD_TYPE_TEXT: Readonly<Record<RecordType, string>> = {
  PRESENTATION: '발제',
  REFLECTION: '후기',
};

export const MY_RECORD_TYPE_TEXT: Readonly<Record<MyRecordType, string>> = {
  ...RECORD_TYPE_TEXT,
  ANSWER: '내 답',
};

export const MEETING_NOT_RECORDABLE_MESSAGE = '지금은 기록을 남길 수 없는 회차예요';
export const RECORD_ANSWER_NOT_FOUND_MESSAGE = '지워진 답이에요';

export const RECORD_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  [CLUB_ERROR_CODE.CLUB_CLOSED]: CLUB_CLOSED_MESSAGE,
  [CLUB_ERROR_CODE.RECORD_ALREADY_EXISTS]: '이미 올린 기록이 있어요',
  [CLUB_ERROR_CODE.RECORD_PERMISSION_REQUIRED]: '이 기록을 쓸 수 있는 사람이 아니에요',
  [CLUB_ERROR_CODE.MEETING_NOT_RECORDABLE]: MEETING_NOT_RECORDABLE_MESSAGE,
  [CLUB_ERROR_CODE.RECORD_QUESTION_ANSWER_EXISTS]: '답이 달린 질문은 지울 수 없어요',
  [CLUB_ERROR_CODE.RECORD_QUESTION_NOT_FOUND]: '지워진 질문이에요',
  [CLUB_ERROR_CODE.RECORD_ANSWER_ALREADY_EXISTS]: '이미 답을 남겼어요',
  [CLUB_ERROR_CODE.RECORD_ANSWER_NOT_FOUND]: RECORD_ANSWER_NOT_FOUND_MESSAGE,
};

// 한 칸에 규칙별로 문구가 갈려서 칸이 아니라 규칙으로 고른다
export const RECORD_FIELD_ERROR_MESSAGE = {
  BLANK: '내용을 입력해 주세요',
  QUOTE_TEXT_REQUIRED: '구절도 함께 적어 주세요',
  QUESTION_REQUIRED: '질문을 하나 이상 적어 주세요',
  MAX_QUESTION_COUNT_EXCEEDED: (maxQuestionCount: number) => `질문은 ${maxQuestionCount}개까지 쓸 수 있어요`,
  MAX_LENGTH_EXCEEDED: (maxLength: number) => `${maxLength.toLocaleString('ko-KR')}자까지 쓸 수 있어요`,
} as const;

export type RecordFieldErrorKey =
  | 'recordText'
  | 'quoteText'
  | 'quotePageNo'
  | 'questionList'
  | `questionList.${number}.questionText`;

export type RecordFieldErrorMessages = Partial<Record<RecordFieldErrorKey, string>>;
